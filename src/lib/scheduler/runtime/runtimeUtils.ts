import type { JobSlot } from "@/components/scheduler/types";
import {
  getWorkerId,
  isAssignedSlot,
} from "@/components/scheduler/workspace/utils/weeklyBoardHelpers";

export type RuntimeSlotResponseState =
  | "accepted"
  | "pending"
  | "rejected"
  | "sent"
  | "none";

export function getString(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

export function normalizeId(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

function getNormalizedField(record: Record<string, unknown>, key: string): string {
  return getString(record[key]).trim();
}

function isValueOff(value: string): boolean {
  const normalized = value.trim().toUpperCase();
  return normalized === "OFF" || normalized.includes(" OFF ") || normalized.endsWith(" OFF");
}

function isValueSchool(value: string): boolean {
  const normalized = value.trim().toUpperCase();
  return normalized === "SCHOOL" || normalized.includes("SCHOOL");
}

export function getResolvedAssignedWorkerId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  const assignedLabel = getNormalizedField(record, "assigned_worker_label");
  const workerLabel = getNormalizedField(record, "worker_label");

  const assignedLabelId =
    assignedLabel.split("—")[0]?.trim() ||
    assignedLabel.split("-")[0]?.trim() ||
    "";

  const workerLabelId =
    workerLabel.split("—")[0]?.trim() ||
    workerLabel.split("-")[0]?.trim() ||
    "";

  return (
    getNormalizedField(record, "assigned_worker_id") ||
    getNormalizedField(record, "worker_id") ||
    assignedLabelId ||
    workerLabelId ||
    getNormalizedField(record, "assigned_worker_name") ||
    getNormalizedField(record, "worker_name") ||
    getWorkerId(slot) ||
    ""
  );
}

export function getSlotDurationHours(slot: JobSlot): number {
  if (isOffSlot(slot) || isSchoolSlot(slot)) return 0;

  const record = slot as unknown as Record<string, unknown>;
  const start = getNormalizedField(record, "start");
  const end = getNormalizedField(record, "end");

  if (!start || !end) return 0;

  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);

  if (
    Number.isNaN(startHour) ||
    Number.isNaN(startMinute) ||
    Number.isNaN(endHour) ||
    Number.isNaN(endMinute)
  ) {
    return 0;
  }

  const startTotalMinutes = startHour * 60 + startMinute;
  const endTotalMinutes = endHour * 60 + endMinute;

  return Math.max(0, (endTotalMinutes - startTotalMinutes) / 60);
}

export function isOffSlot(slot: JobSlot): boolean {
  const record = slot as unknown as Record<string, unknown>;

  const values = [
    getNormalizedField(record, "status"),
    getNormalizedField(record, "raw_status"),
    getNormalizedField(record, "assignment_status"),
    getNormalizedField(record, "shift"),
    getNormalizedField(record, "shift_label"),
    getNormalizedField(record, "outlet_id"),
    getNormalizedField(record, "outlet_name"),
    getNormalizedField(record, "location_id"),
    getNormalizedField(record, "location_name"),
    getNormalizedField(record, "remarks"),
    getNormalizedField(record, "note"),
  ];

  return values.some(isValueOff);
}

export function isSchoolSlot(slot: JobSlot): boolean {
  const record = slot as unknown as Record<string, unknown>;

  const values = [
    getNormalizedField(record, "status"),
    getNormalizedField(record, "raw_status"),
    getNormalizedField(record, "assignment_status"),
    getNormalizedField(record, "shift"),
    getNormalizedField(record, "shift_label"),
    getNormalizedField(record, "outlet_id"),
    getNormalizedField(record, "outlet_name"),
    getNormalizedField(record, "location_id"),
    getNormalizedField(record, "location_name"),
    getNormalizedField(record, "remarks"),
    getNormalizedField(record, "note"),
  ];

  return values.some(isValueSchool);
}

export function isAssignedLikeRuntimeSlot(slot: JobSlot): boolean {
  if (isAssignedSlot(slot)) {
    return true;
  }

  if (
    isOffSlot(slot) ||
    isSchoolSlot(slot)
  ) {
    return true;
  }

  const record = slot as unknown as Record<string, unknown>;

  const status =
    getNormalizedField(record, "status").toLowerCase();

  const assignmentStatus =
    getNormalizedField(
      record,
      "assignment_status"
    ).toLowerCase();

  const category =
    getNormalizedField(
      record,
      "category"
    ).toUpperCase();

  const workerId =
    getResolvedAssignedWorkerId(slot).trim();

  if (
    category === "STANDBY" ||
    category === "DISCIPLINE_ISSUE"
  ) {
    return true;
  }

  if (!workerId) {
    return false;
  }

  return (
    status === "assigned" ||
    assignmentStatus === "assigned" ||
    status === "discipline_issue"
  );
}

export function getSlotResponseState(slot: JobSlot): RuntimeSlotResponseState {
  const record = slot as unknown as Record<string, unknown>;

  const status = (
    getNormalizedField(record, "dispatch_status") ||
    getNormalizedField(record, "raw_dispatch_status") ||
    getNormalizedField(record, "display_state") ||
    getNormalizedField(record, "worker_response_status") ||
    getNormalizedField(record, "worker_response") ||
    getNormalizedField(record, "response_status")
  ).toLowerCase();

  if (status === "accepted") return "accepted";

  if (
    status === "pending" ||
    status === "awaiting" ||
    status === "awaiting_response"
  ) {
    return "pending";
  }

  if (status === "rejected") return "rejected";
  if (status === "sent" || status === "notified") return "sent";

  return "none";
}