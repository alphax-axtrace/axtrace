/* ======================================================================
   src/components/scheduler/workspace/utils/weeklyBoardHelpers.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared helper utilities for SchedulerWeeklyBoard.

   DESIGN
   ----------------------------------------------------------------------
   - pure helper functions only
   - no React hooks
   - no component rendering
   - safe to reuse across desktop / mobile / workspace layers

   2026-04-17
   - FIX: Slot duration calculation missing for shift-only schedules
   - FIX: Normalize time handling for shift-based schedules across Weekly Board

   2026-05-27
    - FIX: guard assigned-slot sorting against undefined start time and slot id
    - FIX: prevent Plan board crash when patched runtime rows contain incomplete fields
    - KEEP: existing sort order unchanged: start time first, slot id second
   ====================================================================== */

import type { DayOfWeek, JobSlot, SchedulerState } from "../../types";

export type WeeklyBoardDay = {
  key: string;
  label: string;
  raw: DayOfWeek;
  sortValue: number;
  dateLabel: string;
};

export function getString(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;

    if (typeof record["S"] === "string") {
      return record["S"];
    }
  }

  return "";
}

export function getStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

export function getSlotStatus(slot: JobSlot): string {
  const raw = (slot as unknown as Record<string, unknown>)["status"];
  return getString(raw).toUpperCase();
}

export function isUnassignedSlot(slot: JobSlot): boolean {
  const raw = (slot as unknown as Record<string, unknown>)["status"];
  const status = String(raw ?? "").toUpperCase();
  return !status || status === "UNASSIGNED" || status === "OPEN";
}

export function isAssignedSlot(slot: JobSlot): boolean {
  const status = getSlotStatus(slot);
  return status === "ASSIGNED" || status === "OFF";
}

export function formatTimeRange(slot: JobSlot): string {
  const start = getString((slot as unknown as Record<string, unknown>)["start"]);
  const end = getString((slot as unknown as Record<string, unknown>)["end"]);

  if (start && end) return `${start} - ${end}`;
  if (start) return start;

  const shift = getString((slot as unknown as Record<string, unknown>)["shift"]);
  return shift || "Shift";
}

export function parseHourMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hh = Number(match[1]);
  const mm = Number(match[2]);

  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
}

function parseShiftToTimeRange(shift?: string): {
  start?: string;
  end?: string;
} {
  if (!shift) return {};

  const parts = shift.split("-");
  if (parts.length !== 2) return {};

  return {
    start: parts[0]?.trim(),
    end: parts[1]?.trim(),
  };
}

function getEffectiveSlotStartEnd(slot: JobSlot): {
  start: string;
  end: string;
} {
  const record = slot as unknown as Record<string, unknown>;

  const startRaw = getString(record["start"]);
  const endRaw = getString(record["end"]);
  const shiftRaw = getString(record["shift"]);
  const parsed = parseShiftToTimeRange(shiftRaw);

  return {
    start: startRaw || parsed.start || "",
    end: endRaw || parsed.end || "",
  };
}

export function getSlotDurationHours(slot: JobSlot): number {
  const { start, end } = getEffectiveSlotStartEnd(slot);

  const startMin = parseHourMinutes(start);
  const endMin = parseHourMinutes(end);

  if (startMin === null || endMin === null) return 0;
  if (endMin <= startMin) return 0;

  return (endMin - startMin) / 60;
}

export function formatDurationHours(slot: JobSlot): string {
  const hours = getSlotDurationHours(slot);
  if (!hours) return "";

  const rounded = Math.round(hours * 10) / 10;

  if (Number.isInteger(rounded)) {
    return `${rounded}hrs`;
  }

  return `${rounded.toFixed(1)}hrs`;
}

export function getSlotRemarks(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["remarks"]) ||
    getString(record["remark"]) ||
    getString(record["notes"]) ||
    ""
  );
}

export function getShiftLabel(slot: JobSlot): string {
  const shift = getString((slot as unknown as Record<string, unknown>)["shift"]);
  return shift || "Shift";
}

export function getOutletLabel(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  return (
    getString(record["outlet_name"]) ||
    getString(record["outlet"]) ||
    getString(record["outlet_id"]) ||
    "Outlet"
  );
}

export function getWorkerId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  return getString(record["assigned_worker_id"]);
}

export function getWorkerDisplayLabel(
  worker: SchedulerState["workers"][number]
): string {
  return getString(worker.id).trim() || "-";
}

export function getWorkerPersonName(
  worker: SchedulerState["workers"][number]
): string {
  const record = worker as unknown as Record<string, unknown>;

  return (
    getString(record["worker_person_name"]) ||
    getString(record["name"]) ||
    getString(worker.name) ||
    "-"
  ).trim();
}

export function getWorkerLabel(
  worker: SchedulerState["workers"][number]
): string {
  return getWorkerDisplayLabel(worker);
}

export function getWorkerType(
  worker: SchedulerState["workers"][number]
): string {
  const record = worker as unknown as Record<string, unknown>;
  return getString(record["worker_type"]) || getString(record["type"]) || "";
}

export function getWorkerLocationPreferences(
  worker: SchedulerState["workers"][number]
): string[] {
  const record = worker as unknown as Record<string, unknown>;
  return [
    ...getStringArray(record["preferred_locations"]),
    ...getStringArray(record["zones"]),
    ...getStringArray(record["zone"]),
    ...getStringArray(record["preferred_outlets"]),
  ]
    .map((v) => v.trim())
    .filter(Boolean);
}

export function getOutletZoneBySlot(
  slot: JobSlot,
  outlets: SchedulerState["outlets"]
): string {
  const record = slot as unknown as Record<string, unknown>;
  const slotOutletId = getString(record["outlet_id"]);
  const slotOutletName =
    getString(record["outlet_name"]) || getString(record["outlet"]);

  const outlet =
    outlets.find((o) => {
      const outletRecord = o as unknown as Record<string, unknown>;
      const outletId = getString(outletRecord["id"]);
      const outletName = getString(outletRecord["name"]);
      return (
        (slotOutletId && outletId === slotOutletId) ||
        (slotOutletName && outletName === slotOutletName)
      );
    }) ?? null;

  if (!outlet) return "";

  const outletRecord = outlet as unknown as Record<string, unknown>;
  return (
    getString(outletRecord["zone"]) ||
    getString(outletRecord["location"]) ||
    ""
  );
}

export function getOutletLocationTokensBySlot(
  slot: JobSlot,
  outlets: SchedulerState["outlets"]
): string[] {
  const record = slot as unknown as Record<string, unknown>;
  const slotOutletId = getString(record["outlet_id"]).trim();
  const slotOutletName =
    (getString(record["outlet_name"]) || getString(record["outlet"])).trim();

  const outlet =
    outlets.find((o) => {
      const outletRecord = o as unknown as Record<string, unknown>;
      const outletId = getString(outletRecord["id"]).trim();
      const outletName = getString(outletRecord["name"]).trim();
      return (
        (slotOutletId && outletId === slotOutletId) ||
        (slotOutletName && outletName === slotOutletName)
      );
    }) ?? null;

  const outletRecord = outlet as unknown as Record<string, unknown> | null;

  const tokens = [
    slotOutletId,
    slotOutletName,
    outletRecord ? getString(outletRecord["zone"]).trim() : "",
    outletRecord ? getString(outletRecord["location"]).trim() : "",
    outletRecord ? getString(outletRecord["name"]).trim() : "",
  ];

  return tokens.filter(Boolean);
}

export function workerAllowsSlotLocation(
  worker: SchedulerState["workers"][number],
  slot: JobSlot,
  outlets: SchedulerState["outlets"]
): boolean {
  const preferences = getWorkerLocationPreferences(worker).map((v) =>
    v.toLowerCase()
  );
  if (!preferences.length) return true;

  const outletTokens = getOutletLocationTokensBySlot(slot, outlets).map((v) =>
    v.toLowerCase()
  );

  return outletTokens.some((token) => preferences.includes(token));
}

export function sortAssignedSlots(slots: JobSlot[]): JobSlot[] {
  if (slots.length <= 1) return slots;

  const next = [...slots];

  next.sort((a, b) => {
    const aTime = getEffectiveSlotStartEnd(a);
    const bTime = getEffectiveSlotStartEnd(b);

    return (
      String(aTime?.start ?? "").localeCompare(String(bTime?.start ?? "")) ||
      String(a?.id ?? "").localeCompare(String(b?.id ?? ""))
    );
  });

  return next;
}

export function sortSlotsWithinDay(slots: JobSlot[]): JobSlot[] {
  const next = [...slots];

  next.sort((a, b) => {
    const aTime = getEffectiveSlotStartEnd(a);
    const bTime = getEffectiveSlotStartEnd(b);

    const timeCompare = aTime.start.localeCompare(bTime.start);
    if (timeCompare !== 0) return timeCompare;

    const outletCompare = getOutletLabel(a).localeCompare(getOutletLabel(b));
    if (outletCompare !== 0) return outletCompare;

    return a.id.localeCompare(b.id);
  });

  return next;
}

export function buildOpenShiftAggregateKey(slot: JobSlot): string {
  const time = getEffectiveSlotStartEnd(slot);

  return [
    String(slot.dow),
    getOutletLabel(slot),
    time.start,
    time.end,
    getShiftLabel(slot),
  ].join("||");
}

export function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const aStartMin = parseHourMinutes(aStart);
  const aEndMin = parseHourMinutes(aEnd);
  const bStartMin = parseHourMinutes(bStart);
  const bEndMin = parseHourMinutes(bEnd);

  if (
    aStartMin === null ||
    aEndMin === null ||
    bStartMin === null ||
    bEndMin === null
  ) {
    return false;
  }

  return aStartMin < bEndMin && bStartMin < aEndMin;
}

export function slotConflictsWithAssignedSlot(
  candidateSlot: JobSlot,
  assignedSlot: JobSlot
): boolean {
  const candidateRecord =
    candidateSlot as unknown as Record<string, unknown>;

  const assignedRecord =
    assignedSlot as unknown as Record<string, unknown>;

  const candidateCategory = getString(
    candidateRecord["category"]
  ).toUpperCase();

  const assignedCategory = getString(
    assignedRecord["category"]
  ).toUpperCase();

  const nonBlockingCategories = new Set([
    "OFF",
    "SCHOOL",
    "STANDBY",
    "DISCIPLINE_ISSUE",
  ]);

  if (
    nonBlockingCategories.has(candidateCategory) ||
    nonBlockingCategories.has(assignedCategory)
  ) {
    return false;
  }

  const candidateTime = getEffectiveSlotStartEnd(candidateSlot);
  const assignedTime = getEffectiveSlotStartEnd(assignedSlot);

  return rangesOverlap(
    candidateTime.start,
    candidateTime.end,
    assignedTime.start,
    assignedTime.end
  );
}

export function canAssignWorkerToSlot(args: {
  worker: SchedulerState["workers"][number];
  dayKey: string;
  candidateSlot: JobSlot;
  assignedSlots: JobSlot[];
  outlets: SchedulerState["outlets"];
  maxHoursPerDay: number;
}): boolean {
  const { worker, dayKey, candidateSlot, assignedSlots, outlets, maxHoursPerDay } =
    args;

  if (!isUnassignedSlot(candidateSlot)) return false;
  if (String(candidateSlot.dow) !== dayKey) return false;
  if (!workerAllowsSlotLocation(worker, candidateSlot, outlets)) return false;

  let assignedHours = 0;

  for (const slot of assignedSlots) {
    if (!isAssignedSlot(slot)) continue;
    if (getWorkerId(slot) !== worker.id) continue;
    if (String(slot.dow) !== dayKey) continue;

    assignedHours += getSlotDurationHours(slot);
  }

  const candidateHours = getSlotDurationHours(candidateSlot);
  const remainingHours = maxHoursPerDay - assignedHours;

  if (candidateHours <= 0) return false;
  if (candidateHours > remainingHours) return false;

  for (const slot of assignedSlots) {
    if (!isAssignedSlot(slot)) continue;
    if (getWorkerId(slot) !== worker.id) continue;
    if (String(slot.dow) !== dayKey) continue;
    if (slot.id === candidateSlot.id) continue;

    if (slotConflictsWithAssignedSlot(candidateSlot, slot)) {
      return false;
    }
  }

  return true;
}

export function getEligibleOpenSlotsForWorkerDay(args: {
  worker: SchedulerState["workers"][number];
  dayKey: string;
  unassignedSlots: JobSlot[];
  assignedSlots: JobSlot[];
  outlets: SchedulerState["outlets"];
  maxHoursPerDay: number;
}): JobSlot[] {
  const { worker, dayKey, unassignedSlots, assignedSlots, outlets, maxHoursPerDay } =
    args;

  return unassignedSlots
    .filter((slot) => String(slot.dow) === dayKey)
    .filter((slot) =>
      canAssignWorkerToSlot({
        worker,
        dayKey,
        candidateSlot: slot,
        assignedSlots,
        outlets,
        maxHoursPerDay,
      })
    );
}

export function formatHoursLabel(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}h` : `${rounded.toFixed(1)}h`;
}

export function parseIsoDateAsUtc(isoDate: string): Date | null {
  const m = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;

  const year = Number(m[1]);
  const monthIndex = Number(m[2]) - 1;
  const day = Number(m[3]);

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(monthIndex) ||
    !Number.isFinite(day)
  ) {
    return null;
  }

  return new Date(Date.UTC(year, monthIndex, day));
}

export function addDaysUtc(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function formatShortDateUtc(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function isPastSchedulerDay(dayKey: string, weekStartIso: string): boolean {
  const base = parseIsoDateAsUtc(weekStartIso);
  if (!base) return false;

  const targetDate = addDaysUtc(base, Number(dayKey));

  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  );

  return targetDate < todayUtc;
}

export function isTodayBoardDay(
  day: WeeklyBoardDay,
  weekStartIso: string
): boolean {
  const weekStart = parseIsoDateAsUtc(weekStartIso);
  if (!weekStart) return false;

  const targetDate = addDaysUtc(weekStart, Number(day.raw));

  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  );

  return targetDate.getTime() === todayUtc.getTime();
}

export function buildPaginationItems(
  currentPage: number,
  totalPages: number
): Array<number | "..."> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, "...", totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [
      1,
      "...",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
}