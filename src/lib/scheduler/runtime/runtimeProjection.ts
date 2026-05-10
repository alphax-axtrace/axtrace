import type {
  JobSlot,
  SchedulerState,
} from "@/components/scheduler/types";

import type {
  RuntimeNotifyState,
  RuntimeOutletShiftGroup,
  RuntimeWorkerWeek,
} from "./runtimeTypes";

import {
  getResolvedAssignedWorkerId,
  getSlotDurationHours,
  getSlotResponseState,
  getString,
  isAssignedLikeRuntimeSlot,
  isOffSlot,
  isSchoolSlot,
  normalizeId,
} from "./runtimeUtils";

function resolveNotifyState(slots: JobSlot[]): RuntimeNotifyState {
  const states = slots.map((slot) => getSlotResponseState(slot));

  if (states.includes("pending")) return "pending";

  if (states.length > 0 && states.every((state) => state === "accepted")) {
    return "accepted";
  }

  if (states.includes("sent")) return "sendable";

  return "unavailable";
}

function getSlotDate(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["date"]).trim() ||
    getString(record["schedule_date"]).trim() ||
    getString(record["shift_date"]).trim() ||
    getString(record["slot_date"]).trim() ||
    getString(record["work_date"]).trim()
  );
}

function getSlotOutletId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return getString(record["outlet_id"]).trim();
}

function getSlotOutletLabel(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["outlet_name"]).trim() ||
    getString(record["outlet_id"]).trim()
  );
}

function getSlotStart(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return getString(record["start"]).trim();
}

function getSlotEnd(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return getString(record["end"]).trim();
}

function getSlotShiftLabel(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["shift"]).trim() ||
    [getSlotStart(slot), getSlotEnd(slot)].filter(Boolean).join(" → ")
  );
}

function isOpenRuntimeSlot(slot: JobSlot): boolean {
  const record = slot as unknown as Record<string, unknown>;
  const status = getString(record["status"]).trim().toLowerCase();

  if (isOffSlot(slot) || isSchoolSlot(slot)) {
    return false;
  }

  return (
    status === "open" ||
    status === "unassigned" ||
    status === "pending_assignment" ||
    !getResolvedAssignedWorkerId(slot).trim()
  );
}

function getOutletGroupKey(slot: JobSlot): string {
  return [
    normalizeId(getSlotOutletId(slot) || getSlotOutletLabel(slot)),
    getSlotDate(slot),
    getSlotShiftLabel(slot),
    getSlotStart(slot),
    getSlotEnd(slot),
  ].join("__");
}

function sortWorkerSlots(slots: JobSlot[]): JobSlot[] {
  return [...slots].sort((a, b) => {
    const aDate = getSlotDate(a);
    const bDate = getSlotDate(b);

    if (aDate !== bDate) return aDate.localeCompare(bDate);

    const aStart = getSlotStart(a);
    const bStart = getSlotStart(b);

    return aStart.localeCompare(bStart);
  });
}

export function buildRuntimeWorkerWeeks(input: {
  workers: SchedulerState["workers"];
  slots: JobSlot[];
}): RuntimeWorkerWeek[] {
  const { workers, slots } = input;

  const groupedSlots = new Map<string, JobSlot[]>();

  for (const slot of slots) {
    if (!isAssignedLikeRuntimeSlot(slot)) {
      continue;
    }

    const workerId = normalizeId(getResolvedAssignedWorkerId(slot));

    if (!workerId) {
      continue;
    }

    const current = groupedSlots.get(workerId) ?? [];
    current.push(slot);
    groupedSlots.set(workerId, current);
  }

  return workers.map((worker) => {
    const workerKey = normalizeId(worker.id);
    const workerSlots = groupedSlots.get(workerKey) ?? [];
    const sortedSlots = sortWorkerSlots(workerSlots);

    const totalHours = sortedSlots.reduce(
      (sum, slot) => sum + getSlotDurationHours(slot),
      0
    );

    return {
      worker,
      slots: sortedSlots,
      totalHours,
      notifyState: resolveNotifyState(sortedSlots),
    };
  });
}

export function buildRuntimeOutletShiftGroups(input: {
  slots: JobSlot[];
}): RuntimeOutletShiftGroup[] {
  const { slots } = input;

  const groups = new Map<string, RuntimeOutletShiftGroup>();

  for (const slot of slots) {
    if (isOffSlot(slot) || isSchoolSlot(slot)) {
      continue;
    }

    const outletId = getSlotOutletId(slot);
    const outletLabel = getSlotOutletLabel(slot);

    if (!outletId && !outletLabel) {
      continue;
    }

    const key = getOutletGroupKey(slot);
    const existing = groups.get(key);

    const assigned = isAssignedLikeRuntimeSlot(slot);
    const open = isOpenRuntimeSlot(slot);

    const current: RuntimeOutletShiftGroup =
      existing ??
      {
        outletId,
        outletLabel,
        date: getSlotDate(slot),
        shiftLabel: getSlotShiftLabel(slot),
        start: getSlotStart(slot),
        end: getSlotEnd(slot),
        assignedSlots: [],
        openSlots: [],
        assignedWorkers: 0,
        requiredWorkers: 0,
        missingWorkers: 0,
      };

    if (assigned) {
      current.assignedSlots.push(slot);
    }

    if (open) {
      current.openSlots.push(slot);
    }

    current.assignedWorkers = current.assignedSlots.length;
    current.requiredWorkers = current.assignedSlots.length + current.openSlots.length;
    current.missingWorkers = current.openSlots.length;

    groups.set(key, current);
  }

  return Array.from(groups.values()).sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.outletLabel !== b.outletLabel) return a.outletLabel.localeCompare(b.outletLabel);
    return a.start.localeCompare(b.start);
  });
}