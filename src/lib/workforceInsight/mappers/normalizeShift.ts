/* ======================================================================
   src/lib/workforceInsight/mappers/normalizeShift.ts
   ====================================================================== */

import type { ShiftRecord } from "../types";

type SchedulerSlot = {
  assigned_worker_id?: string;
  assigned_worker_label?: string;

  worker_id?: string;
  worker_name?: string;
  worker_label?: string;

  outlet_id?: string;
  outlet_name?: string;
  restaurant_name?: string;

  date?: string;
  start?: string;
  end?: string;

  duration_hours?: number;
  durationHours?: number;

  status?: string;
  shift?: string;
  remarks?: string;
};

function normalizeToken(value?: string | null): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, "_");
}

function includesDiscipline(value?: string | null): boolean {
  const normalized = normalizeToken(value);

  return normalized === "discipline_issue" || normalized.includes("discipline");
}

function isOffToken(value?: string | null): boolean {
  return normalizeToken(value) === "off";
}

function parseTimeToMinutes(value?: string | null): number | null {
  const normalized = (value ?? "").trim();

  const match = /^(\d{1,2}):(\d{2})$/.exec(normalized);

  if (!match) {
    return null;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  if (
    !Number.isFinite(hour) ||
    !Number.isFinite(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  return hour * 60 + minute;
}

function calculateDurationHours(start?: string, end?: string): number {
  const startMinutes = parseTimeToMinutes(start);
  const endMinutes = parseTimeToMinutes(end);

  if (startMinutes === null || endMinutes === null) {
    return 0;
  }

  const adjustedEndMinutes =
    endMinutes >= startMinutes ? endMinutes : endMinutes + 24 * 60;

  return Math.max(0, (adjustedEndMinutes - startMinutes) / 60);
}

function resolveDurationHours(slot: SchedulerSlot): number {
  if (
    typeof slot.duration_hours === "number" &&
    Number.isFinite(slot.duration_hours)
  ) {
    return slot.duration_hours;
  }

  if (
    typeof slot.durationHours === "number" &&
    Number.isFinite(slot.durationHours)
  ) {
    return slot.durationHours;
  }

  return calculateDurationHours(slot.start, slot.end);
}

export function normalizeShift(
  slot: SchedulerSlot,
  workerNameMap: Record<string, string> = {},
): ShiftRecord {
  const status = normalizeToken(slot.status);
  const shift = normalizeToken(slot.shift);

  const isOff =
    isOffToken(slot.status) ||
    isOffToken(slot.shift) ||
    isOffToken(slot.remarks);

  const isDisciplineIssue =
    includesDiscipline(slot.status) ||
    includesDiscipline(slot.shift) ||
    includesDiscipline(slot.remarks);

  const workerId =
    (slot.assigned_worker_id ?? slot.worker_id ?? "").trim() || "UNKNOWN";

  const resolvedWorkerName =
    workerNameMap[workerId]?.trim() || (slot.worker_name ?? "").trim();

  const workerLabel =
    (slot.assigned_worker_label ?? slot.worker_label ?? "").trim() || workerId;

  return {
    workerId,
    workerLabel,
    workerName: resolvedWorkerName || workerId,

    outletId: slot.outlet_id ?? "UNKNOWN",
    outletName:
      slot.outlet_name ?? slot.restaurant_name ?? slot.outlet_id ?? "UNKNOWN",

    date: slot.date ?? "",

    start: slot.start ?? "",
    end: slot.end ?? "",

    durationHours: isOff || isDisciplineIssue ? 0 : resolveDurationHours(slot),

    status,

    shift:
      slot.shift ?? (slot.start && slot.end ? `${slot.start}-${slot.end}` : ""),

    remarks: slot.remarks ?? "",

    isProductive: !isOff && !isDisciplineIssue,
    isDisciplineIssue,
    isOff,
  };
}
