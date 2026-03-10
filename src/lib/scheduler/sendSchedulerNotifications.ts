// src/lib/scheduler/sendSchedulerNotifications.ts

import type { SchedulerNotificationCandidate } from "@/lib/scheduler/publishSchedule";

export type SchedulerSendNotificationItem = {
  slotId: string;
  workerId: string;
  workerLabel: string;
  outlet: string;
  day: string;
  shift: string;
  timeLabel: string;
  messageText: string;
  mobile?: string;
};

export type SchedulerSendNotificationResultItem = {
  slotId: string;
  workerId: string;
  workerLabel: string;
  ok: boolean;
  channel: "mock_whatsapp" | "twilio_whatsapp";
  status: "queued" | "sent" | "skipped" | "failed";
  messagePreview: string;
  mobile?: string;
  providerMessageId?: string;
  reason?: string;

  // additive: worker-level batching visibility
  slotCount?: number;
  slotIds?: string[];
};

export type SchedulerSendNotificationsResult = {
  /**
   * total original slot-level candidates received
   */
  total: number;

  /**
   * number of worker-level messages queued/sent
   */
  queued: number;

  /**
   * number of worker-level messages failed
   */
  failed: number;

  /**
   * worker-level send results
   */
  items: SchedulerSendNotificationResultItem[];
};

type WorkerBatch = {
  workerId: string;
  workerLabel: string;
  weekLabel: string;
  mobile?: string;
  slots: SchedulerSendNotificationItem[];
};

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function normalizeWhatsappTo(v: string): string {
  const raw = asString(v);
  if (!raw) return "";
  if (raw.startsWith("whatsapp:")) return raw;
  if (raw.startsWith("+")) return `whatsapp:${raw}`;
  return `whatsapp:+${raw}`;
}

function isRealSendEnabled(): boolean {
  const v = asString(process.env.ENABLE_REAL_WHATSAPP_SEND).toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "on";
}

function parseWorkerMobileMap(): Record<string, string> {
  const raw = asString(process.env.SCHEDULER_WORKER_MOBILE_MAP);
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const kk = asString(k);
      const vv = asString(v);
      if (!kk || !vv) continue;
      out[kk] = vv;
    }
    return out;
  } catch {
    return {};
  }
}

function toSendItem(
  x: SchedulerNotificationCandidate
): SchedulerSendNotificationItem {
  return {
    slotId: asString(x.slotId),
    workerId: asString(x.workerId),
    workerLabel: asString(x.workerLabel),
    outlet: asString(x.outlet),
    day: asString(x.day),
    shift: asString(x.shift),
    timeLabel: asString(x.timeLabel),
    messageText: asString(x.messageText),
  };
}

function sortSlotsForWorker(slots: SchedulerSendNotificationItem[]): SchedulerSendNotificationItem[] {
  return [...slots].sort((a, b) => {
    const ka = `${a.day}|${a.shift}|${a.timeLabel}|${a.outlet}|${a.slotId}`;
    const kb = `${b.day}|${b.shift}|${b.timeLabel}|${b.outlet}|${b.slotId}`;
    return ka.localeCompare(kb);
  });
}

function buildWorkerBatchMap(
  candidates: SchedulerNotificationCandidate[],
  mobileMap: Record<string, string>
): Record<string, WorkerBatch> {
  const out: Record<string, WorkerBatch> = {};

  for (const c of candidates) {
    const item = toSendItem(c);
    if (!item.slotId || !item.workerId) continue;

    const key = item.workerId;
    const weekLabel = asString(c.weekLabel);
    const mobile = asString(mobileMap[item.workerId]);

    if (!out[key]) {
      out[key] = {
        workerId: item.workerId,
        workerLabel: item.workerLabel || item.workerId,
        weekLabel,
        mobile: mobile || undefined,
        slots: [],
      };
    }

    out[key].slots.push(item);

    // prefer better label if later item has richer workerLabel
    if (item.workerLabel && item.workerLabel.length > out[key].workerLabel.length) {
      out[key].workerLabel = item.workerLabel;
    }

    // keep first non-empty week label
    if (!out[key].weekLabel && weekLabel) {
      out[key].weekLabel = weekLabel;
    }

    // keep first non-empty mobile
    if (!out[key].mobile && mobile) {
      out[key].mobile = mobile;
    }
  }

  return out;
}

function buildWorkerSummaryLines(slots: SchedulerSendNotificationItem[]): string[] {
  return sortSlotsForWorker(slots).map((s) => {
    const left = [s.day || "DAY?", s.shift || "SHIFT?"].filter(Boolean).join(" ");
    const mid = s.timeLabel || "Unknown Time";
    const right = s.outlet || "Unknown Outlet";
    return `- ${left} • ${mid} • ${right}`;
  });
}

function buildWorkerMessage(batch: WorkerBatch): string {
  const lines = buildWorkerSummaryLines(batch.slots);

  return [
    "Infinix Scheduler",
    "",
    `Worker: ${batch.workerLabel || batch.workerId}`,
    `Week: ${batch.weekLabel || "-"}`,
    "",
    "Assigned shifts:",
    ...lines,
    "",
    "Reply YES to confirm all",
    "Reply NO if unavailable",
  ].join("\n");
}

async function sendViaTwilio(input: {
  to: string;
  body: string;
}): Promise<{
  ok: boolean;
  status: "sent" | "failed";
  providerMessageId?: string;
  reason?: string;
}> {
  const accountSid = asString(process.env.TWILIO_ACCOUNT_SID);
  const authToken = asString(process.env.TWILIO_AUTH_TOKEN);
  const from = asString(process.env.TWILIO_WHATSAPP_FROM);

  if (!accountSid || !authToken || !from) {
    return {
      ok: false,
      status: "failed",
      reason: "Missing Twilio environment variables.",
    };
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

  const form = new URLSearchParams();
  form.set("From", from.startsWith("whatsapp:") ? from : `whatsapp:${from}`);
  form.set("To", normalizeWhatsappTo(input.to));
  form.set("Body", input.body);

  const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${auth}`,
    },
    body: form.toString(),
  });

  const text = await resp.text();

  let json: Record<string, unknown> | null = null;
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    json = null;
  }

  if (!resp.ok) {
    return {
      ok: false,
      status: "failed",
      reason:
        asString(json?.message) ||
        asString(json?.error_message) ||
        `Twilio HTTP ${resp.status}`,
    };
  }

  return {
    ok: true,
    status: "sent",
    providerMessageId: asString(json?.sid) || undefined,
  };
}

export async function sendSchedulerNotifications(input: {
  notificationCandidates: SchedulerNotificationCandidate[];
}): Promise<SchedulerSendNotificationsResult> {
  const candidates = Array.isArray(input.notificationCandidates)
    ? input.notificationCandidates
    : [];

  const mobileMap = parseWorkerMobileMap();
  const realSend = isRealSendEnabled();

  const batchMap = buildWorkerBatchMap(candidates, mobileMap);
  const workerIds = Object.keys(batchMap).sort();

  const items: SchedulerSendNotificationResultItem[] = [];

  for (const workerId of workerIds) {
    const batch = batchMap[workerId];
    const slotIds = batch.slots.map((s) => s.slotId).filter(Boolean);
    const messageText = buildWorkerMessage(batch);

    if (!batch.mobile) {
      items.push({
        slotId: slotIds[0] || "",
        workerId: batch.workerId,
        workerLabel: batch.workerLabel || batch.workerId,
        ok: false,
        channel: realSend ? "twilio_whatsapp" : "mock_whatsapp",
        status: "skipped",
        messagePreview: messageText,
        reason: "Missing worker mobile mapping.",
        slotCount: slotIds.length,
        slotIds,
      });
      continue;
    }

    if (!realSend) {
      items.push({
        slotId: slotIds[0] || "",
        workerId: batch.workerId,
        workerLabel: batch.workerLabel || batch.workerId,
        ok: true,
        channel: "mock_whatsapp",
        status: "queued",
        messagePreview: messageText,
        mobile: batch.mobile,
        slotCount: slotIds.length,
        slotIds,
      });
      continue;
    }

    const sendRes = await sendViaTwilio({
      to: batch.mobile,
      body: messageText,
    });

    items.push({
      slotId: slotIds[0] || "",
      workerId: batch.workerId,
      workerLabel: batch.workerLabel || batch.workerId,
      ok: sendRes.ok,
      channel: "twilio_whatsapp",
      status: sendRes.status,
      messagePreview: messageText,
      mobile: batch.mobile,
      providerMessageId: sendRes.providerMessageId,
      reason: sendRes.reason,
      slotCount: slotIds.length,
      slotIds,
    });
  }

  const queued = items.filter((x) => x.status === "queued" || x.status === "sent").length;
  const failed = items.filter((x) => x.status === "failed").length;

  return {
    total: candidates.length,
    queued,
    failed,
    items,
  };
}