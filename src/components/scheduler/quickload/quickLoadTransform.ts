// src/components/scheduler/quickload/quickLoadTransform.ts

import type {
  QuickLoadOutlet,
  QuickLoadOutletGroup,
  QuickLoadShift,
  QuickLoadState,
  QuickLoadWorker,
  QuickLoadWorkerMonthRow,
  QuickLoadWorkerWeekRow,
} from "./types";

type RawWorker = {
  id?: string;
  worker_id?: string;
  name?: string;
  worker_name?: string;
  worker_type?: string;
  type?: string;
  active?: boolean;
  worker_display_label?: string;
  planning_label?: string;
  display_label?: string;
};

type RawOutlet = {
  id?: string;
  name?: string;
  zone?: string;
};

type RawSlot = Record<string, unknown> & {
  id?: string;
  slot_id?: string;
  original_slot_id?: string;

  date?: string;

  outlet_id?: string;
  outlet_name?: string;
  location_id?: string;
  location_name?: string;

  shift?: string;
  start?: string;
  end?: string;
  duration_hours?: number;

  status?: string;

  assigned_worker_id?: string;
  assigned_worker_label?: string;
  assigned_worker_name?: string;

  worker_id?: string;
  worker_label?: string;
  worker_name?: string;

  remarks?: string;
};

type RawSchedulerState = {
  workers?: RawWorker[];
  outlets?: RawOutlet[];
  slots?: RawSlot[];
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeWorkerKey(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

function getRawWorkerId(slot: RawSlot): string {
  const assignedLabel = text(slot.assigned_worker_label);
  const workerLabel = text(slot.worker_label);

  const assignedLabelId = assignedLabel.split(/—/)[0]?.trim() || "";
  const workerLabelId = workerLabel.split(/—/)[0]?.trim() || "";

  return (
    text(slot.assigned_worker_id) ||
    text(slot.worker_id) ||
    assignedLabelId ||
    workerLabelId ||
    ""
  );
}

function getRawWorkerName(slot: RawSlot, workerId: string): string {
  const assignedLabel = text(slot.assigned_worker_label);
  const workerLabel = text(slot.worker_label);

  const assignedLabelName = assignedLabel.split(/—/)[1]?.trim() || "";
  const workerLabelName = workerLabel.split(/—/)[1]?.trim() || "";

  return (
    text(slot.assigned_worker_name) ||
    text(slot.worker_name) ||
    assignedLabelName ||
    workerLabelName ||
    workerId
  );
}

function getRawOutletId(slot: RawSlot): string {
  return (
    text(slot.outlet_id) ||
    text(slot.location_id) ||
    text(slot.outlet_name) ||
    text(slot.location_name) ||
    ""
  );
}

function getRawOutletName(slot: RawSlot, fallbackId: string): string {
  return (
    text(slot.outlet_name) ||
    text(slot.location_name) ||
    text(slot.outlet_id) ||
    text(slot.location_id) ||
    fallbackId
  );
}

function isRawOffSlot(slot: RawSlot): boolean {
  return (
    text(slot.status).toUpperCase() === "OFF" ||
    text(slot.shift).toUpperCase() === "OFF" ||
    text(slot.outlet_id).toUpperCase() === "OFF" ||
    text(slot.outlet_name).toUpperCase() === "OFF" ||
    text(slot.location_id).toUpperCase() === "OFF" ||
    text(slot.location_name).toUpperCase() === "OFF" ||
    text(slot.remarks).toUpperCase().includes("OFF")
  );
}

function getQuickLoadSlotMapKey(slot: RawSlot): string {
  const workerId = getRawWorkerId(slot) || "UNKNOWN_WORKER";
  const date = text(slot.date);
  const outlet = getRawOutletId(slot) || (isRawOffSlot(slot) ? "OFF" : "UNKNOWN_OUTLET");
  const shift = text(slot.shift) || text(slot.status) || "UNKNOWN_SHIFT";

  return `${normalizeWorkerKey(workerId)}__${date}__${outlet}__${shift}`;
}

function isRawAssignedLikeSlot(slot: RawSlot): boolean {
  const status = text(slot.status).toUpperCase();
  const workerId = getRawWorkerId(slot);

  return (
    !!workerId &&
    (status === "ASSIGNED" ||
      status === "OFF" ||
      status === "DISCIPLINE_ISSUE" ||
      isRawOffSlot(slot))
  );
}

const lastQuickLoadRawSlotMap = new Map<string, RawSlot>();

function dedupeSlots(slots: RawSlot[]): RawSlot[] {
  const map = new Map<string, RawSlot>();

  for (const slot of slots) {
    const key = getQuickLoadSlotMapKey(slot);
    if (!key.trim()) continue;
    map.set(key, slot);
  }

  for (const [key, previousSlot] of lastQuickLoadRawSlotMap.entries()) {
    if (map.has(key)) continue;
    if (!isRawAssignedLikeSlot(previousSlot)) continue;
    map.set(key, previousSlot);
  }

  lastQuickLoadRawSlotMap.clear();
  for (const [key, slot] of map.entries()) {
    lastQuickLoadRawSlotMap.set(key, slot);
  }

  return Array.from(map.values());
}

function addDaysIsoDate(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (![year, month, day].every(Number.isFinite)) return isoDate;

  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function buildWeekDates(startDate: string): string[] {
  return Array.from({ length: 7 }, (_, index) =>
    addDaysIsoDate(startDate, index)
  );
}

function matchesSelectedIds(selectedIds: string[], id: string): boolean {
  return selectedIds.includes("all") || selectedIds.includes(id);
}

function buildOutletShortCode(name: string, fallbackId: string): string {
  const clean = name
    .replace(/^IFM\s*-\s*/i, "")
    .replace(/^IHM\s*-\s*/i, "")
    .replace(/^IS\s*-\s*/i, "")
    .replace(/^OCD\s*-\s*/i, "")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim();

  const words = clean.split(/\s+/).filter(Boolean);
  const code = words
    .slice(0, 3)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return code || fallbackId.slice(0, 4).toUpperCase();
}

function parseOutletHierarchy(name: string): {
  company: string;
  brand: string;
} {
  const normalized = text(name);

  const parts = normalized
    .split(/\s+-\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    return {
      company: parts[0].toUpperCase(),
      brand: parts[1].toUpperCase(),
    };
  }

  return {
    company: "OTHER",
    brand: normalized.toUpperCase() || "GENERAL",
  };
}

function calculateDurationHours(
  start: string,
  end: string,
  fallback: number
): number {
  if (fallback > 0) return fallback;

  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);

  if (![sh, sm, eh, em].every(Number.isFinite)) return 0;

  const startMinutes = sh * 60 + sm;
  let endMinutes = eh * 60 + em;

  if (endMinutes <= startMinutes) endMinutes += 24 * 60;

  return Math.round(((endMinutes - startMinutes) / 60) * 100) / 100;
}

function normalizeOutlets(rawOutlets: RawOutlet[]): QuickLoadOutlet[] {
  return rawOutlets
    .map((outlet) => {
      const id = text(outlet.id);
      const name = text(outlet.name) || id;

      return {
        id,
        name,
        shortCode: buildOutletShortCode(name, id),
        zone: text(outlet.zone),
      };
    })
    .filter((outlet) => outlet.id);
}

function buildOutletGroups(outlets: QuickLoadOutlet[]): QuickLoadOutletGroup[] {
  const companyMap = new Map<string, Map<string, string[]>>();

  for (const outlet of outlets) {
    const { company, brand } = parseOutletHierarchy(outlet.name);

    const brandMap = companyMap.get(company) ?? new Map<string, string[]>();
    const outletIds = brandMap.get(brand) ?? [];

    brandMap.set(brand, [...outletIds, outlet.id]);
    companyMap.set(company, brandMap);
  }

  return Array.from(companyMap.entries())
    .map(([company, brandMap]) => ({
      company,
      brands: Array.from(brandMap.entries())
        .map(([brand, outletIds]) => ({
          brand,
          outletIds,
        }))
        .sort((a, b) => a.brand.localeCompare(b.brand)),
    }))
    .sort((a, b) => a.company.localeCompare(b.company));
}

function normalizeWorkers(rawWorkers: RawWorker[]): QuickLoadWorker[] {
  return rawWorkers
    .map((worker) => {
      const id = text(worker.worker_id) || text(worker.id);
      const name = text(worker.worker_name) || text(worker.name) || id;

      return {
        id,
        name,
        label:
          text(worker.planning_label) ||
          text(worker.worker_display_label) ||
          text(worker.display_label) ||
          name,
        workerType: text(worker.worker_type) || text(worker.type),
        active: worker.active !== false,
      };
    })
    .filter((worker) => worker.id);
}
function normalizeOutletLookupKey(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

function buildOutletAliasMap(
  outlets: QuickLoadOutlet[]
): Map<string, QuickLoadOutlet> {
  const map = new Map<string, QuickLoadOutlet>();

  for (const outlet of outlets) {
    const idKey = normalizeOutletLookupKey(outlet.id);
    const nameKey = normalizeOutletLookupKey(outlet.name);

    if (idKey) map.set(idKey, outlet);
    if (nameKey) map.set(nameKey, outlet);
  }

  return map;
}
function normalizeShifts(
  rawSlots: RawSlot[],
  outletByAlias: Map<string, QuickLoadOutlet>
): QuickLoadShift[] {
  return dedupeSlots(rawSlots)
    .map((slot) => {
      const originalSlotId = text(slot.original_slot_id) || text(slot.id) || text(slot.slot_id);
      const id = getQuickLoadSlotMapKey(slot);
      const date = text(slot.date);

const rawOutletId = getRawOutletId(slot);
const rawOutletName = getRawOutletName(slot, rawOutletId);
const isOff = isRawOffSlot(slot);

const outlet =
  outletByAlias.get(normalizeOutletLookupKey(rawOutletId)) ||
  outletByAlias.get(normalizeOutletLookupKey(rawOutletName));

const outletId = isOff ? "OFF" : outlet?.id || rawOutletId;
const outletName = isOff ? "OFF" : outlet?.name || rawOutletName || outletId;

      const workerId = getRawWorkerId(slot);
      const workerName = getRawWorkerName(slot, workerId);

      const start = text(slot.start);
      const end = text(slot.end);
      const status = text(slot.status).toUpperCase();
      const shiftLabel = text(slot.shift);
      const remarks = text(slot.remarks);

      return {
        id,
        original_slot_id: originalSlotId,
        date,
        outletId,
        outletName,
        outletShortCode:
          outlet?.shortCode || buildOutletShortCode(outletName, outletId),
        workerId,
        workerName,
        shift: shiftLabel,
        start,
        end,
        durationHours: calculateDurationHours(
          start,
          end,
          slot.duration_hours ?? 0
        ),
        status,
        remarks,
        isOff,
        isClosed: normalizeWorkerKey(workerId) === "RESTAURANT_CLOSED",
      };
    })
    .filter((shift) => shift.id && shift.date && shift.workerId && (shift.outletId || shift.isOff));
}

function buildWorkersWithShiftFallback(params: {
  workers: QuickLoadWorker[];
  shifts: QuickLoadShift[];
}): QuickLoadWorker[] {
  const { workers, shifts } = params;
  const workerMap = new Map<string, QuickLoadWorker>();

  for (const worker of workers) {
    workerMap.set(normalizeWorkerKey(worker.id), worker);
  }

  for (const shift of shifts) {
    const workerKey = normalizeWorkerKey(shift.workerId);
    if (!workerKey || workerMap.has(workerKey)) continue;

    workerMap.set(workerKey, {
      id: shift.workerId,
      name: shift.workerName || shift.workerId,
      label: shift.workerName || shift.workerId,
      workerType: "",
      active: true,
    });
  }

  return Array.from(workerMap.values());
}

function isAllOutletFilter(outletIds: string[]): boolean {
  return outletIds.length === 0 || outletIds.includes("all");
}

function isVisibleShift(
  shift: QuickLoadShift,
  outletIds: string[]
): boolean {
  const isAllOutlet = isAllOutletFilter(outletIds);

  if (!(shift.status === "ASSIGNED" || shift.status === "UNASSIGNED" || shift.isOff)) {
    return false;
  }

  if (isAllOutlet) return true;

  const selectedKeys = outletIds.map(normalizeOutletLookupKey);

  if (shift.isOff) {
    return selectedKeys.includes("OFF") || selectedKeys.includes("__OFF__");
  }

  const shiftOutletId = normalizeOutletLookupKey(shift.outletId);
  const shiftOutletName = normalizeOutletLookupKey(shift.outletName);

  return (
    selectedKeys.includes(shiftOutletId) ||
    selectedKeys.includes(shiftOutletName)
  );
}
function compareQuickLoadShifts(
  a: QuickLoadShift,
  b: QuickLoadShift
): number {
  if (a.isOff && !b.isOff) return 1;
  if (!a.isOff && b.isOff) return -1;

  const outletCompare = a.outletName.localeCompare(b.outletName);
  if (outletCompare !== 0) return outletCompare;

  const startCompare = a.start.localeCompare(b.start);
  if (startCompare !== 0) return startCompare;

  return a.id.localeCompare(b.id);
}

function summarizeShifts(days: Array<{ shifts: QuickLoadShift[] }>): {
  totalShifts: number;
  totalHours: number;
} {
  const totalShifts = days.reduce((sum, day) => sum + day.shifts.length, 0);

  const totalHours = days.reduce((sum, day) => {
    return (
      sum +
      day.shifts.reduce((daySum, shift) => daySum + shift.durationHours, 0)
    );
  }, 0);

  return {
    totalShifts,
    totalHours: Math.round(totalHours * 100) / 100,
  };
}

export function buildQuickLoadState(state: RawSchedulerState): QuickLoadState {
  const rawWorkers = Array.isArray(state.workers) ? state.workers : [];
  const rawOutlets = Array.isArray(state.outlets) ? state.outlets : [];
  const rawSlots = Array.isArray(state.slots) ? state.slots : [];

  const outlets = normalizeOutlets(rawOutlets);
  const baseWorkers = normalizeWorkers(rawWorkers);
  const outletGroups = buildOutletGroups(outlets);
const outletByAlias = buildOutletAliasMap(outlets);
const shifts = normalizeShifts(rawSlots, outletByAlias);
  const workers = buildWorkersWithShiftFallback({
    workers: baseWorkers,
    shifts,
  });

  return {
    workers,
    outlets,
    outletGroups,
    shifts,
  };
}

export function buildWorkerWeekRows(params: {
  quickLoadState: QuickLoadState;
  startDate: string;
  workerIds?: string[];
  outletIds?: string[];
}): QuickLoadWorkerWeekRow[] {
  const {
    quickLoadState,
    startDate,
    workerIds = ["all"],
    outletIds = ["all"],
  } = params;

  const weekDates = buildWeekDates(startDate);

  return quickLoadState.workers
    .filter((worker) => matchesSelectedIds(workerIds, worker.id))
    .map((worker) => {
      const workerKey = normalizeWorkerKey(worker.id);

      const days = weekDates.map((date) => ({
        date,
shifts: quickLoadState.shifts
.filter((shift) => {
  const visible =
    normalizeWorkerKey(shift.workerId) === workerKey &&
    shift.date === date &&
    isVisibleShift(shift, outletIds);

  return visible;
})
  .sort(compareQuickLoadShifts),
      }));

      const summary = summarizeShifts(days);

      return {
        worker,
        days,
        totalShifts: summary.totalShifts,
        totalHours: summary.totalHours,
      };
    })
    .filter((row) => row.totalShifts > 0);
}

export function buildWorkerMonthRows(params: {
  quickLoadState: QuickLoadState;
  year: number;
  month: number;
  workerIds?: string[];
  outletIds?: string[];
}): QuickLoadWorkerMonthRow[] {
  const {
    quickLoadState,
    year,
    month,
    workerIds = ["all"],
    outletIds = ["all"],
  } = params;

  const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;
  const daysInMonth = new Date(year, month, 0).getDate();

  return quickLoadState.workers
    .filter((worker) => matchesSelectedIds(workerIds, worker.id))
    .map((worker) => {
      const workerKey = normalizeWorkerKey(worker.id);

      const days = Array.from({ length: daysInMonth }, (_, index) => {
        const dayNumber = index + 1;
        const date = `${monthPrefix}-${String(dayNumber).padStart(2, "0")}`;

        return {
          date,
shifts: quickLoadState.shifts
  .filter((shift) => {
            return (
              normalizeWorkerKey(shift.workerId) === workerKey &&
              shift.date === date &&
              isVisibleShift(shift, outletIds)
            );
          })
          .sort(compareQuickLoadShifts),
        };
      });

      const summary = summarizeShifts(days);

      return {
        worker,
        days,
        totalShifts: summary.totalShifts,
        totalHours: summary.totalHours,
      };
    })
    .filter((row) => row.totalShifts > 0);
}