/* ======================================================================
   src/lib/workforceInsight/mappers/normalizeShift.ts

   PURPOSE
   ----------------------------------------------------------------------
   Normalize Scheduler slot into ShiftRecord

   SOURCE
   ----------------------------------------------------------------------
   output_json.state.slots (from scheduler run)

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - SUPPORT: scheduler slot shape (assigned_worker_id, etc.)
   - ADD: workerNameMap support for real name resolution
   - REMOVE: DynamoDB-only parsing
   - ALIGN: Workforce Insight → Scheduler output

   2026-04-18
   - FIX: normalize discipline issue and OFF using status / shift / remarks
   - FIX: prevent discipline issue and OFF slots from being treated as productive
   - KEEP: single normalization source for scoring and UI consistency
   ====================================================================== */

import type { ShiftRecord } from "../types";

type SchedulerSlot = {
  assigned_worker_id?: string;
  assigned_worker_label?: string;
  outlet_id?: string;
  outlet_name?: string;
  date?: string;
  start?: string;
  end?: string;
  duration_hours?: number;
  status?: string;
  shift?: string;
  remarks?: string;
};

function normalizeToken(value?: string | null): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, "_");
}

function includesDiscipline(value?: string | null): boolean {
  const normalized = normalizeToken(value);
  return (
    normalized === "discipline_issue" ||
    normalized.includes("discipline")
  );
}

function isOffToken(value?: string | null): boolean {
  return normalizeToken(value) === "off";
}

export function normalizeShift(
  slot: SchedulerSlot,
  workerNameMap: Record<string, string> = {}
): ShiftRecord {
  const status = normalizeToken(slot.status);
  const shift = normalizeToken(slot.shift);
  const remarks = normalizeToken(slot.remarks);

  const isOff =
    isOffToken(slot.status) ||
    isOffToken(slot.shift) ||
    isOffToken(slot.remarks);

  const isDisciplineIssue =
    includesDiscipline(slot.status) ||
    includesDiscipline(slot.shift) ||
    includesDiscipline(slot.remarks);

  const workerId =
    (slot.assigned_worker_id ?? "").trim() || "UNKNOWN";

  const resolvedWorkerName =
    workerNameMap[workerId]?.trim() || "";

  return {
    workerId,

    workerLabel:
      (slot.assigned_worker_label ?? "").trim() ||
      workerId,

    workerName:
      resolvedWorkerName ||
      workerId,

    outletId: slot.outlet_id ?? "UNKNOWN",
    outletName: slot.outlet_name ?? slot.outlet_id ?? "UNKNOWN",

    date: slot.date ?? "",

    start: slot.start ?? "",
    end: slot.end ?? "",

    durationHours: slot.duration_hours ?? 0,

    status,

    shift:
      slot.shift ??
      (slot.start && slot.end ? `${slot.start}-${slot.end}` : ""),

    remarks: slot.remarks ?? "",

    isProductive: !isOff && !isDisciplineIssue,
    isDisciplineIssue,
    isOff,
  };
}