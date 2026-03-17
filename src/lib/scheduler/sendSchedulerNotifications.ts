/* ======================================================================
   src/lib/scheduler/sendSchedulerNotifications.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler notification delivery service for the Confirm step.

   This module is responsible for:
   - grouping published schedule slots by worker
   - building worker-friendly weekly WhatsApp message content
   - resolving worker mobile mapping from candidate data / configured map
   - dispatching notifications through mock or Twilio WhatsApp channel
   - returning aggregated worker-level delivery results for MVP feedback

   This service is tenant-aware and accepts tenant context so downstream
   worker mobile resolution can remain tenant-scoped when needed.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-11
   - ✅ ADD: initial worker notification batching
   - ✅ ADD: Twilio WhatsApp send integration

   2026-03-12
   - ✅ UPDATE: improved WhatsApp message format for readability
   - ✅ UPDATE: remove internal worker id from worker display name
   - ✅ ADD: display total number of shifts assigned per worker
   - ✅ UPDATE: schedule lines formatted as "Day Date | Time | Outlet"

   2026-03-17
   - ✅ ADD: support tenantId in notification send args
       • Enables tenant-aware notification delivery flow
       • Preserves backward compatibility for existing callers
   - ✅ UPDATE: add notification send debug logging
       • Logs tenantId, worker count, and missing mobile cases for MVP debugging
   - ✅ KEEP: existing mobile resolution logic unchanged
       • candidate.mobile still has highest priority
       • env-based worker mobile map remains supported
   ====================================================================== */

import type { SchedulerNotificationCandidate } from "@/lib/scheduler/publishSchedule";

export type SchedulerSendNotificationItem = {
  slotId: string;
  workerId: string;
  workerLabel: string;
  outlet: string;
  day: string;
  date?: string;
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

function formatShortDate(dateText?: string): string {
  const raw = asString(dateText);
  if (!raw) return "";

  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";

  const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
  const day = d.getDate();
  const month = d.toLocaleDateString("en-US", { month: "short" });

  return `${weekday} ${day} ${month}`;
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
    date: asString(x.date) || undefined,
    shift: asString(x.shift),
    timeLabel: asString(x.timeLabel),
    messageText: asString(x.messageText),
    mobile: asString(x.mobile) || undefined,
  };
}

function dedupeSlotsBySlotId(
  slots: SchedulerSendNotificationItem[]
): SchedulerSendNotificationItem[] {
  const seen = new Set<string>();
  const out: SchedulerSendNotificationItem[] = [];

  for (const slot of slots) {
    const slotId = asString(slot.slotId);
    if (!slotId) continue;
    if (seen.has(slotId)) continue;
    seen.add(slotId);
    out.push(slot);
  }

  return out;
}

function sortSlotsForWorker(
  slots: SchedulerSendNotificationItem[]
): SchedulerSendNotificationItem[] {
  return [...slots].sort((a, b) => {
    const ka = `${asString(a.date)}|${a.timeLabel}|${a.outlet}|${a.slotId}`;
    const kb = `${asString(b.date)}|${b.timeLabel}|${b.outlet}|${b.slotId}`;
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
    const candidateMobile = asString(item.mobile);
    const fallbackMobile = asString(mobileMap[item.workerId]);
    const resolvedMobile = candidateMobile || fallbackMobile;

    if (!out[key]) {
      out[key] = {
        workerId: item.workerId,
        workerLabel: item.workerLabel || item.workerId,
        weekLabel,
        mobile: resolvedMobile || undefined,
        slots: [],
      };
    }

    out[key].slots.push(item);

    if (item.workerLabel && item.workerLabel.length > out[key].workerLabel.length) {
      out[key].workerLabel = item.workerLabel;
    }

    if (!out[key].weekLabel && weekLabel) {
      out[key].weekLabel = weekLabel;
    }

    if (!out[key].mobile && resolvedMobile) {
      out[key].mobile = resolvedMobile;
    }
  }

  return out;
}

function buildWorkerSummaryLines(slots: SchedulerSendNotificationItem[]): string[] {
  return sortSlotsForWorker(dedupeSlotsBySlotId(slots)).map((s) => {
    const shortDate = formatShortDate(s.date);
    const left = shortDate || s.day || "Unknown Day";
    const mid = s.timeLabel || "Unknown Time";
    const right = s.outlet || "Unknown Outlet";
    return `${left} | ${mid} | ${right}`;
  });
}

function buildWorkerMessage(batch: WorkerBatch): string {
  const lines = buildWorkerSummaryLines(batch.slots);
  const shiftCount = lines.length;

  let workerText = batch.workerLabel || batch.workerId || "";

  if (workerText.includes("—")) {
    workerText = workerText.split("—").pop()?.trim() || workerText;
  }

  return [
    "📅 Infinix Scheduler",
    "",
    workerText,
    "",
    `You have ${shiftCount} shift${shiftCount > 1 ? "s" : ""} this week:`,
    "",
    ...lines,
    "",
    "Reply YES to confirm",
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
  tenantId?: string | null;
  notificationCandidates: SchedulerNotificationCandidate[];
}): Promise<SchedulerSendNotificationsResult> {
  const tenantId = asString(input.tenantId).toLowerCase() || null;

  const candidates = Array.isArray(input.notificationCandidates)
    ? input.notificationCandidates
    : [];

  const mobileMap = parseWorkerMobileMap();
  const realSend = isRealSendEnabled();

  const batchMap = buildWorkerBatchMap(candidates, mobileMap);
  const workerIds = Object.keys(batchMap).sort();

  console.log("[sendSchedulerNotifications] START", {
    tenantId,
    totalCandidates: candidates.length,
    workerCount: workerIds.length,
    realSend,
  });

  const items: SchedulerSendNotificationResultItem[] = [];

  for (const workerId of workerIds) {
    const batch = batchMap[workerId];
    const dedupedSlots = dedupeSlotsBySlotId(batch.slots);
    const slotIds = dedupedSlots.map((s) => s.slotId).filter(Boolean);
    const messageText = buildWorkerMessage({
      ...batch,
      slots: dedupedSlots,
    });

    if (!batch.mobile) {
      console.log("[sendSchedulerNotifications] SKIP_MISSING_MOBILE", {
        tenantId,
        workerId: batch.workerId,
        workerLabel: batch.workerLabel,
        slotCount: slotIds.length,
      });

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