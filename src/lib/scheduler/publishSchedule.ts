// src/lib/scheduler/publishSchedule.ts

type PublishSlot = {
  id?: string;
  status?: string;
  assigned_worker_id?: string;
  assigned_worker_label?: string;
  outlet?: string;
  outlet_name?: string;
  shift?: string;
  start?: string;
  end?: string;
  dow?: string | number;
  day?: string;
};

type PublishWorker = {
  id?: string;
  name?: string;
};

type PublishState = {
  week?: {
    label?: string;
    week_start?: string;
  };
  workers?: PublishWorker[];
  slots?: PublishSlot[];
};

type PublishPolicy = Record<string, unknown>;

export type SchedulerPublishInput = {
  outputJson?: {
    state?: PublishState;
    policy?: PublishPolicy;
    meta?: Record<string, unknown>;
  };
};

export type SchedulerPublishSummary = {
  totalSlots: number;
  assignedSlots: number;
  unassignedSlots: number;
};

export type SchedulerNotificationCandidate = {
  slotId: string;
  workerId: string;
  workerLabel: string;
  weekLabel: string;
  outlet: string;
  shift: string;
  day: string;
  start?: string;
  end?: string;
  timeLabel: string;
  messageText: string;
};

export type SchedulerPublishResult = {
  weekLabel: string;
  summary: SchedulerPublishSummary;
  notificationCandidates: SchedulerNotificationCandidate[];
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function asNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function isAssigned(slot: PublishSlot): boolean {
  const status = asString(slot.status).toUpperCase();
  if (status === "ASSIGNED") return true;
  if (asString(slot.assigned_worker_id)) return true;
  return false;
}

function summarizeSlots(slots: PublishSlot[]): SchedulerPublishSummary {
  let assignedSlots = 0;

  for (const slot of slots) {
    if (isAssigned(slot)) assignedSlots += 1;
  }

  const totalSlots = slots.length;
  const unassignedSlots = totalSlots - assignedSlots;

  return {
    totalSlots,
    assignedSlots,
    unassignedSlots,
  };
}

function pickOutlet(slot: PublishSlot): string {
  return asString(slot.outlet_name) || asString(slot.outlet) || "Unknown Outlet";
}

function pickShift(slot: PublishSlot): string {
  return asString(slot.shift) || "Unknown Shift";
}

function formatDow(dow: unknown): string {
  const n = asNumber(dow);
  if (n === 0) return "MON";
  if (n === 1) return "TUE";
  if (n === 2) return "WED";
  if (n === 3) return "THU";
  if (n === 4) return "FRI";
  if (n === 5) return "SAT";
  if (n === 6) return "SUN";
  return "";
}

function pickDay(slot: PublishSlot): string {
  const byText = asString(slot.day);
  if (byText) return byText;

  const byDowText = typeof slot.dow === "string" ? asString(slot.dow) : "";
  if (byDowText) return byDowText;

  const byDowNumber = formatDow(slot.dow);
  if (byDowNumber) return byDowNumber;

  return "Unknown Day";
}

function pickTimeLabel(slot: PublishSlot): string {
  const start = asString(slot.start);
  const end = asString(slot.end);

  if (start && end) return `${start}–${end}`;
  if (start) return start;
  if (end) return end;

  return "Unknown Time";
}

function buildWorkerNameMap(workers: PublishWorker[]): Record<string, string> {
  const out: Record<string, string> = {};

  for (const w of workers) {
    const id = asString(w.id);
    const name = asString(w.name);
    if (!id) continue;
    out[id] = name;
  }

  return out;
}

function pickWorkerLabel(
  slot: PublishSlot,
  workerNameMap: Record<string, string>
): string {
  const explicit = asString(slot.assigned_worker_label);
  if (explicit) return explicit;

  const workerId = asString(slot.assigned_worker_id);
  if (!workerId) return "";

  const workerName = workerNameMap[workerId] || "";
  if (workerName) return `${workerId} — ${workerName}`;

  return workerId;
}

function buildMessageText(input: {
  workerLabel: string;
  outlet: string;
  day: string;
  shift: string;
  timeLabel: string;
  weekLabel: string;
}): string {
  return [
    "Infinix Scheduler",
    "",
    `Worker: ${input.workerLabel}`,
    `Outlet: ${input.outlet}`,
    `Day: ${input.day}`,
    `Shift: ${input.shift}`,
    `Time: ${input.timeLabel}`,
    `Week: ${input.weekLabel}`,
    "",
    "Reply YES to confirm",
    "Reply NO if unavailable",
  ].join("\n");
}

export function publishSchedule(input: SchedulerPublishInput): SchedulerPublishResult {
  const outputJson = input.outputJson;

  if (!isRecord(outputJson)) {
    throw new Error("Missing outputJson.");
  }

  const state = outputJson.state;
  if (!isRecord(state)) {
    throw new Error("Missing outputJson.state.");
  }

  const week = isRecord(state.week) ? state.week : null;
  const weekLabel = week ? asString(week.label) : "";

  const workersRaw = Array.isArray(state.workers) ? state.workers : [];
  const workers: PublishWorker[] = workersRaw
    .filter((x) => isRecord(x))
    .map((x) => ({
      id: asString(x.id) || undefined,
      name: asString(x.name) || undefined,
    }));

  const workerNameMap = buildWorkerNameMap(workers);

  const slotsRaw = state.slots;
  if (!Array.isArray(slotsRaw)) {
    throw new Error("Missing outputJson.state.slots.");
  }

  const slots: PublishSlot[] = slotsRaw
    .filter((x) => isRecord(x))
    .map((x) => ({
      id: asString(x.id) || undefined,
      status: asString(x.status) || undefined,
      assigned_worker_id: asString(x.assigned_worker_id) || undefined,
      assigned_worker_label: asString(x.assigned_worker_label) || undefined,
      outlet: asString(x.outlet) || undefined,
      outlet_name: asString(x.outlet_name) || undefined,
      shift: asString(x.shift) || undefined,
      start: asString(x.start) || undefined,
      end: asString(x.end) || undefined,
      dow:
        typeof x.dow === "number"
          ? x.dow
          : asString(x.dow) || undefined,
      day: asString(x.day) || undefined,
    }));

  const summary = summarizeSlots(slots);

  const notificationCandidates: SchedulerNotificationCandidate[] = slots
    .filter((slot) => isAssigned(slot))
    .map((slot) => {
      const slotId = slot.id || "";
      const workerId = asString(slot.assigned_worker_id);
      const workerLabel = pickWorkerLabel(slot, workerNameMap);
      const outlet = pickOutlet(slot);
      const shift = pickShift(slot);
      const day = pickDay(slot);
      const timeLabel = pickTimeLabel(slot);

      return {
        slotId,
        workerId,
        workerLabel,
        weekLabel,
        outlet,
        shift,
        day,
        start: asString(slot.start) || undefined,
        end: asString(slot.end) || undefined,
        timeLabel,
        messageText: buildMessageText({
          workerLabel,
          outlet,
          day,
          shift,
          timeLabel,
          weekLabel,
        }),
      };
    })
    .filter((x) => x.slotId && x.workerId);

  return {
    weekLabel,
    summary,
    notificationCandidates,
  };
}