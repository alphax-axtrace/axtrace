/* ======================================================================
   src/components/scheduler/demo/buildSchedulerDemoResults.ts

   PURPOSE
   ----------------------------------------------------------------------
   Build demo scheduler results from schedulerMasterDemoData.

   KEY BEHAVIOR
   ----------------------------------------------------------------------
   - uses schedulerMasterDemoData as the single source of truth
   - preserves switchable candidates for WorkerPicker
   - avoids assigning the same worker into overlapping demo shifts
   - avoids exhausting daily hours during initial demo assignment
   - creates both assigned and unassigned rows

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - deterministic
   - no engine dependency
   - additive-only
   - UI-friendly demo behavior
   - candidate-preserving initial assignment

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ✅ FIX: TS type issues
   - ✅ ADD: candidate preservation logic
   - ✅ ADD: daily hours tracking
   - ✅ ADD: overlap avoidance for initial demo assignment
   ====================================================================== */

import {
  schedulerMasterDemoData,
  SchedulerWorker,
} from "./schedulerMasterDemoData";

export type SchedulerResultsRow = {
  tenant_id: string;
  restaurant_id: string;
  restaurant_name: string;
  date: string;
  shift: string;
  worker_id: string;
  worker_name: string;
  worker_phone: string;
  status: string;
};

type TimeRange = {
  startMinutes: number;
  endMinutes: number;
};

const DEMO_MAX_DAILY_HOURS = 8;
const DEMO_MAX_INITIAL_ASSIGNED_PER_REQUIREMENT = 1;

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function normalizeShift(v: string): string {
  const text = asString(v);
  return text;
}

function isWithin(date: string, start: string, end: string) {
  return date >= start && date <= end;
}

function toMinutes(hhmm: string): number {
  const [hh, mm] = hhmm.split(":").map(Number);
  const hours = Number.isFinite(hh) ? hh : 0;
  const mins = Number.isFinite(mm) ? mm : 0;
  return hours * 60 + mins;
}

function parseShiftRange(shift: string): TimeRange | null {
  const text = normalizeShift(shift);
  const parts = text.split("-").map((x) => x.trim());

  if (parts.length !== 2) {
    return null;
  }

  const start = toMinutes(parts[0]);
  const end = toMinutes(parts[1]);

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return null;
  }

  return {
    startMinutes: start,
    endMinutes: end,
  };
}

function getShiftHours(shift: string): number {
  const range = parseShiftRange(shift);
  if (!range) return 0;
  return (range.endMinutes - range.startMinutes) / 60;
}

function overlaps(a: TimeRange, b: TimeRange): boolean {
  return a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes;
}

function buildWorkerDateKey(workerId: string, date: string): string {
  return `${workerId}__${date}`;
}

function sortWorkers(
  workers: SchedulerWorker[],
  restaurantId: string,
  requiredSkill: string,
  workerDateHoursMap: Map<string, number>
) {
  return [...workers].sort((a, b) => {
    const aLoc = a.preferred_locations.includes(restaurantId) ? 1 : 0;
    const bLoc = b.preferred_locations.includes(restaurantId) ? 1 : 0;
    if (aLoc !== bLoc) return bLoc - aLoc;

    const aSkill = a.skills.includes(requiredSkill) ? 1 : 0;
    const bSkill = b.skills.includes(requiredSkill) ? 1 : 0;
    if (aSkill !== bSkill) return bSkill - aSkill;

    const aFT = a.worker_type === "full_time" ? 1 : 0;
    const bFT = b.worker_type === "full_time" ? 1 : 0;
    if (aFT !== bFT) return bFT - aFT;

    // Prefer workers with fewer already-assigned hours on the same day.
    // This helps preserve candidate availability for later requirements.
    const aAnyDateHours = Array.from(workerDateHoursMap.entries())
      .filter(([key]) => key.startsWith(`${a.worker_id}__`))
      .reduce((sum, [, hours]) => sum + hours, 0);

    const bAnyDateHours = Array.from(workerDateHoursMap.entries())
      .filter(([key]) => key.startsWith(`${b.worker_id}__`))
      .reduce((sum, [, hours]) => sum + hours, 0);

    if (aAnyDateHours !== bAnyDateHours) {
      return aAnyDateHours - bAnyDateHours;
    }

    return a.name.localeCompare(b.name);
  });
}

function canAssignWorkerToRequirement(args: {
  worker: SchedulerWorker;
  date: string;
  shift: string;
  workerDateHoursMap: Map<string, number>;
  workerDateRangesMap: Map<string, TimeRange[]>;
}): boolean {
  const { worker, date, shift, workerDateHoursMap, workerDateRangesMap } = args;

  const range = parseShiftRange(shift);
  if (!range) {
    return false;
  }

  const workerDateKey = buildWorkerDateKey(worker.worker_id, date);
  const currentHours = workerDateHoursMap.get(workerDateKey) ?? 0;
  const nextHours = currentHours + getShiftHours(shift);

  if (nextHours > DEMO_MAX_DAILY_HOURS) {
    return false;
  }

  const existingRanges = workerDateRangesMap.get(workerDateKey) ?? [];
  for (const existing of existingRanges) {
    if (overlaps(existing, range)) {
      return false;
    }
  }

  return true;
}

function assignWorkerToRequirement(args: {
  worker: SchedulerWorker;
  date: string;
  shift: string;
  workerDateHoursMap: Map<string, number>;
  workerDateRangesMap: Map<string, TimeRange[]>;
}): void {
  const { worker, date, shift, workerDateHoursMap, workerDateRangesMap } = args;

  const range = parseShiftRange(shift);
  if (!range) {
    return;
  }

  const workerDateKey = buildWorkerDateKey(worker.worker_id, date);
  const currentHours = workerDateHoursMap.get(workerDateKey) ?? 0;
  const nextHours = currentHours + getShiftHours(shift);

  workerDateHoursMap.set(workerDateKey, nextHours);

  const existingRanges = workerDateRangesMap.get(workerDateKey) ?? [];
  existingRanges.push(range);
  workerDateRangesMap.set(workerDateKey, existingRanges);
}

export function buildSchedulerDemoResults(args: {
  tenantId: string;
  startDate: string;
  endDate: string;
}): SchedulerResultsRow[] {
  const { tenantId, startDate, endDate } = args;

  const { restaurants, workers, shift_requirements } = schedulerMasterDemoData;

  const rows: SchedulerResultsRow[] = [];

  // Tracks demo assignments so we don't over-assign the same workers.
  const workerDateHoursMap = new Map<string, number>();
  const workerDateRangesMap = new Map<string, TimeRange[]>();

  const sortedRequirements = [...shift_requirements].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;

    const restaurantCompare = a.restaurant_id.localeCompare(b.restaurant_id);
    if (restaurantCompare !== 0) return restaurantCompare;

    return a.shift.localeCompare(b.shift);
  });

  for (const req of sortedRequirements) {
    if (!isWithin(req.date, startDate, endDate)) continue;

    const restaurant = restaurants.find(
      (r) => r.restaurant_id === req.restaurant_id
    );

    const shift = normalizeShift(req.shift);
    const requiredSkill = asString(req.required_skill);
    const requiredWorkers = Number(req.required_workers) || 0;

    const matchingWorkers = workers.filter((w) => {
      const locationMatch =
        w.preferred_locations.length === 0 ||
        w.preferred_locations.includes(req.restaurant_id);

      const skillMatch =
        !requiredSkill ||
        w.skills.length === 0 ||
        w.skills.includes(requiredSkill);

      return w.active && locationMatch && skillMatch;
    });

    const ranked = sortWorkers(
      matchingWorkers,
      req.restaurant_id,
      requiredSkill,
      workerDateHoursMap
    );

    const assignedPool: SchedulerWorker[] = [];

    for (const worker of ranked) {
      if (
        assignedPool.length >=
        Math.min(DEMO_MAX_INITIAL_ASSIGNED_PER_REQUIREMENT, requiredWorkers)
      ) {
        break;
      }

      const safeToAssign = canAssignWorkerToRequirement({
        worker,
        date: req.date,
        shift,
        workerDateHoursMap,
        workerDateRangesMap,
      });

      if (!safeToAssign) {
        continue;
      }

      assignedPool.push(worker);

      assignWorkerToRequirement({
        worker,
        date: req.date,
        shift,
        workerDateHoursMap,
        workerDateRangesMap,
      });
    }

    for (let i = 0; i < requiredWorkers; i++) {
      const worker = assignedPool[i];

      rows.push({
        tenant_id: tenantId,
        restaurant_id: req.restaurant_id,
        restaurant_name: restaurant?.name || req.restaurant_id,
        date: req.date,
        shift,
        worker_id: worker ? worker.worker_id : "",
        worker_name: worker ? worker.name : "",
        worker_phone: worker ? worker.phone : "",
        status: worker ? "assigned" : "unassigned",
      });
    }
  }

  rows.sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;

    const restaurantCompare = a.restaurant_name.localeCompare(b.restaurant_name);
    if (restaurantCompare !== 0) return restaurantCompare;

    const shiftCompare = a.shift.localeCompare(b.shift);
    if (shiftCompare !== 0) return shiftCompare;

    const statusCompare = a.status.localeCompare(b.status);
    if (statusCompare !== 0) return statusCompare;

    return a.worker_name.localeCompare(b.worker_name);
  });

  return rows;
}