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
  worker_type?: string;
  active?: boolean;
  worker_display_label?: string;
  planning_label?: string;
};

type RawOutlet = {
  id?: string;
  name?: string;
  zone?: string;
};

type RawSlot = {
  id?: string;
  date?: string;
  outlet_id?: string;
  outlet_name?: string;
  shift?: string;
  start?: string;
  end?: string;
  duration_hours?: number;
  status?: string;
  assigned_worker_id?: string;
  assigned_worker_label?: string;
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
  const code = words.slice(0, 3).map((word) => word[0]?.toUpperCase()).join("");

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
function workerNameFromLabel(label: string, workerId: string): string {
  const parts = label.split("—");
  return parts.length >= 2 ? parts[1].trim() : workerId;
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

function dedupeSlots(slots: RawSlot[]): RawSlot[] {
  const byId = new Map<string, RawSlot>();

  for (const slot of slots) {
    const id = text(slot.id);
    if (!id) continue;

    const existing = byId.get(id);
    if (!existing) {
      byId.set(id, slot);
      continue;
    }

    const existingStatus = text(existing.status).toUpperCase();
    const nextStatus = text(slot.status).toUpperCase();

    if (existingStatus !== "ASSIGNED" && nextStatus === "ASSIGNED") {
      byId.set(id, slot);
    }
  }

  return Array.from(byId.values());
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
      const name = text(worker.name) || id;

      return {
        id,
        name,
        label:
          text(worker.planning_label) || text(worker.worker_display_label) || name,
        workerType: text(worker.worker_type),
        active: worker.active !== false,
      };
    })
    .filter((worker) => worker.id);
}

function normalizeShifts(
  rawSlots: RawSlot[],
  outletById: Map<string, QuickLoadOutlet>
): QuickLoadShift[] {
  return dedupeSlots(rawSlots)
    .map((slot) => {
      const id = text(slot.id);
      const date = text(slot.date);
      const outletId = text(slot.outlet_id);
      const outlet = outletById.get(outletId);

      const outletName = text(slot.outlet_name) || outlet?.name || outletId;
      const workerId = text(slot.assigned_worker_id);
      const workerLabel = text(slot.assigned_worker_label);
      const start = text(slot.start);
      const end = text(slot.end);

      return {
        id,
        date,
        outletId,
        outletName,
        outletShortCode:
          outlet?.shortCode || buildOutletShortCode(outletName, outletId),
        workerId,
        workerName: workerNameFromLabel(workerLabel, workerId),
        shift: text(slot.shift),
        start,
        end,
        durationHours: calculateDurationHours(
          start,
          end,
          slot.duration_hours ?? 0
        ),
        status: text(slot.status).toUpperCase(),
        remarks: text(slot.remarks),
        isOff: outletId === "OFF",
        isClosed: workerId === "RESTAURANT_CLOSED",
      };
    })
    .filter((shift) => shift.id && shift.date && shift.outletId);
}

function isVisibleShift(
  shift: QuickLoadShift,
  outletIds: string[]
): boolean {
  if (!matchesSelectedIds(outletIds, shift.outletId)) return false;

  return shift.status === "ASSIGNED" || shift.status === "UNASSIGNED";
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
const workers = normalizeWorkers(rawWorkers);
const outletGroups = buildOutletGroups(outlets);
const outletById = new Map(outlets.map((outlet) => [outlet.id, outlet]));
const shifts = normalizeShifts(rawSlots, outletById);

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
      const days = weekDates.map((date) => ({
        date,
        shifts: quickLoadState.shifts.filter((shift) => {
          return (
            shift.workerId === worker.id &&
            shift.date === date &&
            isVisibleShift(shift, outletIds)
          );
        }),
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
      const days = Array.from({ length: daysInMonth }, (_, index) => {
        const dayNumber = index + 1;
        const date = `${monthPrefix}-${String(dayNumber).padStart(2, "0")}`;

        return {
          date,
          shifts: quickLoadState.shifts.filter((shift) => {
            return (
              shift.workerId === worker.id &&
              shift.date === date &&
              isVisibleShift(shift, outletIds)
            );
          }),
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