/* ======================================================================
   src/components/scheduler/engine/assignSchedulerV1.ts

   /* ----------------------------------------------------------------------
   LAYER ROLE
   ----------------------------------------------------------------------
   Core deterministic scheduling engine for auto assignment.

   Responsibilities:
   - evaluate hard eligibility constraints
   - apply deterministic scoring for eligible workers
   - assign workers to open slots
   - produce schedule insights from engine output

   Source of truth:
   - auto-assignment eligibility rules live here
   - scoring logic lives here
   - UI must not redefine these rules

   PHASE NOTE
   - this file is the current engine authority for scheduler assignment
   - manual-assignment candidate evaluation is not yet unified with this file
   - future phases should extract shared rule evaluation for both auto and manual flows

   --------------------------------------------------------------
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - strict typing (OutletId, DayOfWeek, Shift)
   - removed all `any`
   - deterministic assignment scoring
   - safe parsing for gaps + conflicts

   2026-03-10
   - UPDATE: relax demo-only assumptions to support real AxTrace scheduler data
   - UPDATE: worker type checks now support both demo uppercase and real lowercase values
   - UPDATE: shift handling is no longer restricted to MORNING / NIGHT only
   - UPDATE: day-of-week sorting now supports numeric demo values and real string values
   - UPDATE: zone distance scoring now supports free-form real location strings
   - ADD: prevent same worker from being assigned to overlapping slots in the same time window
   - KEEP: existing deterministic assignment flow and insights structure

   2026-03-11
   - FIX: preserve preassigned / manually assigned / published-restored slots during auto assign
   - FIX: auto assign now fills UNASSIGNED slots only
   - ADD: locked assigned slots now contribute to overlap checks and assignedHoursByWorker baseline
   - KEEP: deterministic assignment ordering for open slots

   2026-03-12
   - ADD: daily hours cap enforcement with MAX_HOURS_PER_DAY = 8
   - FIX: auto assign now blocks workers whose same-day assigned hours would exceed daily limit

   2026-03-14
   - FIX: aligned with strict numeric DayOfWeek domain type (0..6)
   - FIX: removed legacy string weekday parsing from sort and gap mapping
   - FIX: ensured gap dow always returns valid DayOfWeek
   - KEEP: deterministic assignment, overlap checks, and insights output unchanged

   2026-03-16
   - PERF: replaced repeated slot scans for daily-hours and overlap checks with worker/date indexes
   - ADD: assignedHoursByWorkerByDate index for fast daily cap lookup
   - ADD: assignedIntervalsByWorkerByDate index for fast worker/date overlap checks
   - ADD: availabilityByWorkerAndDow index for faster slot eligibility checks
   - FIX: locked assigned slots now seed runtime indexes before auto assign
   - FIX: successful auto assignments now update runtime indexes incrementally
   - KEEP: deterministic assignment outcome and existing business rules unchanged

  2026-03-18
   - UPDATE: replace hardcoded daily hours cap (8h) with configurable maxDailyHours
   - ADD: support runtime constraints via SchedulerRuntimeConstraints (maxDailyHours)
   - ADD: feature flag NEXT_PUBLIC_ENABLE_EXTENDED_DAILY_HOURS to toggle 8h / 12h mode
   - UPDATE: isEligible now enforces daily cap using dynamic maxDailyHours instead of fixed value
   - KEEP: existing assignment logic, scoring, and API contract unchanged (backward compatible)
   - SAFE: default behavior remains 8h when flag is disabled or constraint not provided
   - ADD: continuity scoring bonus to prefer workers who worked on the previous day
   - ADD: same-outlet continuity bonus to reduce unnecessary outlet switching across consecutive days
   - KEEP: existing eligibility checks, slot ordering, and deterministic assignment flow unchanged
   - SAFE: continuity preference affects scoring only and does not override hard constraints
   - ADD: same-day assignment bonus to prefer assigning multiple slots on the same day to the same worker
   - UPDATE: scoring model now includes continuity + same-day bundling preference
   - KEEP: eligibility, overlap checks, and deterministic assignment unchanged
   - SAFE: preferences affect scoring only, do not override constraints
   ====================================================================== */

import type {
  DayOfWeek,
  JobSlot,
  Outlet,
  SchedulerInsights,
  SchedulerPolicy,
  Worker,
  OutletId,
} from "../types";

import { durationHours, overlaps } from "./utils";

/* =========================================================
   TYPES
========================================================= */

type AssignResult = {
  slots: JobSlot[];
  insights: SchedulerInsights;
  assignedHoursByWorker: Record<string, number>;
};

type SchedulerRuntimeConstraints = {
  maxDailyHours?: number;
};

type WorkerLastAssignmentMap = Record<
  string,
  | {
    date: string;
    outlet_id: OutletId;
  }
  | undefined
>;

/* =========================================================
   PERFORMANCE INDEXES

   These runtime indexes avoid repeated scanning of slots
   and worker availability during auto assignment.

   - assignedHoursByWorkerByDate → fast daily hours lookup
   - assignedIntervalsByWorkerByDate → fast overlap check
   - availabilityByWorkerAndDow → fast availability lookup
========================================================= */

type AssignedInterval = {
  start: string;
  end: string;
  slotId: string;
};

type WorkerDateHoursMap = Record<string, Record<string, number>>;

type WorkerDateIntervalsMap = Record<
  string,
  Record<string, AssignedInterval[]>
>;

type AvailabilityWindow = {
  start: string;
  end: string;
};

type WorkerAvailabilityByDowMap = Record<
  string,
  Partial<Record<DayOfWeek, AvailabilityWindow[]>>
>;

/* =========================================================
   SAFE HELPERS
========================================================= */

function isFullTime(type: string): boolean {
  const v = type.trim().toLowerCase();
  return v === "full_time";
}

function isPartTime(type: string): boolean {
  const v = type.trim().toLowerCase();
  return v === "part_time";
}

function dayOfWeekSortValue(value: DayOfWeek): number {
  return value;
}

function isLockedAssignedSlot(slot: JobSlot): boolean {
  return slot.status === "ASSIGNED" && !!slot.assigned_worker_id;
}

function sortSlots(a: JobSlot, b: JobSlot): number {
  const aDate = String(a.date ?? "");
  const bDate = String(b.date ?? "");

  if (aDate !== bDate) {
    return aDate.localeCompare(bDate);
  }

  if (a.outlet_id !== b.outlet_id) {
    return a.outlet_id.localeCompare(b.outlet_id);
  }

  const aDow = dayOfWeekSortValue(a.dow);
  const bDow = dayOfWeekSortValue(b.dow);
  if (aDow !== bDow) return aDow - bDow;

  if (a.shift !== b.shift) return a.shift.localeCompare(b.shift);

  if (a.start !== b.start) return a.start.localeCompare(b.start);

  return a.id.localeCompare(b.id);
}

function createEmptyWorkerDateHoursMap(
  workers: Worker[]
): WorkerDateHoursMap {
  const result: WorkerDateHoursMap = {};

  for (const worker of workers) {
    result[worker.id] = {};
  }

  return result;
}

function createEmptyWorkerDateIntervalsMap(
  workers: Worker[]
): WorkerDateIntervalsMap {
  const result: WorkerDateIntervalsMap = {};

  for (const worker of workers) {
    result[worker.id] = {};
  }

  return result;
}

/* Availability index: workerId + dow → availability windows */
function buildWorkerAvailabilityByDow(
  workers: Worker[]
): WorkerAvailabilityByDowMap {
  const result: WorkerAvailabilityByDowMap = {};

  for (const worker of workers) {
    const byDow: Partial<Record<DayOfWeek, AvailabilityWindow[]>> = {};

    for (const availability of worker.availability) {
      if (!byDow[availability.dow]) {
        byDow[availability.dow] = [];
      }

      byDow[availability.dow]!.push({
        start: availability.start,
        end: availability.end,
      });
    }

    result[worker.id] = byDow;
  }

  return result;
}

function addAssignedHoursForWorkerDate(args: {
  assignedHoursByWorkerByDate: WorkerDateHoursMap;
  workerId: string;
  date: string;
  hours: number;
}): void {
  const { assignedHoursByWorkerByDate, workerId, date, hours } = args;

  if (!assignedHoursByWorkerByDate[workerId]) {
    assignedHoursByWorkerByDate[workerId] = {};
  }

  assignedHoursByWorkerByDate[workerId][date] =
    (assignedHoursByWorkerByDate[workerId][date] ?? 0) + hours;
}

function addAssignedIntervalForWorkerDate(args: {
  assignedIntervalsByWorkerByDate: WorkerDateIntervalsMap;
  workerId: string;
  date: string;
  interval: AssignedInterval;
}): void {
  const {
    assignedIntervalsByWorkerByDate,
    workerId,
    date,
    interval,
  } = args;

  if (!assignedIntervalsByWorkerByDate[workerId]) {
    assignedIntervalsByWorkerByDate[workerId] = {};
  }

  if (!assignedIntervalsByWorkerByDate[workerId][date]) {
    assignedIntervalsByWorkerByDate[workerId][date] = [];
  }

  assignedIntervalsByWorkerByDate[workerId][date].push(interval);
}

/*
  Seed runtime indexes using locked assignments so that
  overlap and daily-hour checks include existing slots.
*/
function seedLockedAssignmentIndexes(args: {
  slots: JobSlot[];
  assignedHoursByWorker: Record<string, number>;
  assignedHoursByWorkerByDate: WorkerDateHoursMap;
  assignedIntervalsByWorkerByDate: WorkerDateIntervalsMap;
}): void {
  const {
    slots,
    assignedHoursByWorker,
    assignedHoursByWorkerByDate,
    assignedIntervalsByWorkerByDate,
  } = args;

  for (const slot of slots) {
    if (!isLockedAssignedSlot(slot)) continue;
    if (!slot.assigned_worker_id) continue;

    const workerId = slot.assigned_worker_id;
    const hours = durationHours(slot.start, slot.end);

    assignedHoursByWorker[workerId] =
      (assignedHoursByWorker[workerId] ?? 0) + hours;

    addAssignedHoursForWorkerDate({
      assignedHoursByWorkerByDate,
      workerId,
      date: slot.date,
      hours,
    });

    addAssignedIntervalForWorkerDate({
      assignedIntervalsByWorkerByDate,
      workerId,
      date: slot.date,
      interval: {
        start: slot.start,
        end: slot.end,
        slotId: slot.id,
      },
    });
  }
}

/* O(1) lookup for worker's assigned hours on a date */
function getAssignedHoursForWorkerOnDateFromIndex(args: {
  assignedHoursByWorkerByDate: WorkerDateHoursMap;
  workerId: string;
  date: string;
}): number {
  const { assignedHoursByWorkerByDate, workerId, date } = args;

  return assignedHoursByWorkerByDate[workerId]?.[date] ?? 0;
}

/* Fast overlap detection using interval index */
function hasOverlappingAssignedIntervalFromIndex(args: {
  assignedIntervalsByWorkerByDate: WorkerDateIntervalsMap;
  candidateWorkerId: string;
  targetSlot: JobSlot;
}): boolean {
  const {
    assignedIntervalsByWorkerByDate,
    candidateWorkerId,
    targetSlot,
  } = args;

  const existingIntervals =
    assignedIntervalsByWorkerByDate[candidateWorkerId]?.[targetSlot.date] ?? [];

  return existingIntervals.some((existing) =>
    overlaps(existing.start, existing.end, targetSlot.start, targetSlot.end)
  );
}

function getPreviousDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function buildWorkerLastAssignmentMap(
  slots: JobSlot[]
): WorkerLastAssignmentMap {
  const result: WorkerLastAssignmentMap = {};

  const assigned = slots
    .filter((slot) => isLockedAssignedSlot(slot))
    .sort(sortSlots);

  for (const slot of assigned) {
    if (!slot.assigned_worker_id) continue;

    result[slot.assigned_worker_id] = {
      date: slot.date,
      outlet_id: slot.outlet_id,
    };
  }

  return result;
}

/* =========================================================
   DISTANCE HEURISTIC
========================================================= */

function zoneDistanceScore(a: Outlet["zone"], b: Outlet["zone"]): number {
  const left = String(a ?? "").trim().toLowerCase();
  const right = String(b ?? "").trim().toLowerCase();

  if (!left || !right) return 0.6;
  if (left === right) return 1;

  const pairs = new Set(["c-e", "e-c", "c-w", "w-c"]);
  if (pairs.has(`${left}-${right}`)) return 0.7;

  return 0.4;
}

/* =========================================================
   ELIGIBILITY CHECK
========================================================= */

/* ----------------------------------------------------------------------
   SOURCE OF TRUTH NOTE
   ----------------------------------------------------------------------
   Auto-scheduling eligibility rules are defined here.
   Any UI-side candidate filtering that mirrors these rules is temporary
   MVP duplication and must not become a separate long-term rule source.
   ---------------------------------------------------------------------- */
function isEligible(args: {
  slot: JobSlot;
  outlet: Outlet;
  worker: Worker;
  policy: SchedulerPolicy;
  assignedHours: number;
  assignedHoursByWorkerByDate: WorkerDateHoursMap;
  availabilityByWorkerAndDow: WorkerAvailabilityByDowMap;
  maxDailyHours: number;
}): { ok: boolean; reasons: string[] } {
  const {
    slot,
    outlet,
    worker,
    policy,
    assignedHours,
    assignedHoursByWorkerByDate,
    availabilityByWorkerAndDow,
    maxDailyHours,
  } = args;

  const reasons: string[] = [];

  /* availability lookup via index */
  const wAvail = availabilityByWorkerAndDow[worker.id]?.[slot.dow] ?? [];

  const canWorkThisShift =
    wAvail.length === 0
      ? true
      : wAvail.some((a) => overlaps(a.start, a.end, slot.start, slot.end));

  if (!canWorkThisShift) reasons.push("Unavailable");

  /* ---------- FT off day ---------- */

  if (isFullTime(worker.type) && worker.ft_off_days?.includes(slot.dow)) {
    reasons.push("Full-time off day");
  }

  /* ---------- banned outlet ---------- */

  if (
    policy.enforce_banned_outlet &&
    worker.banned_outlets.includes(slot.outlet_id)
  ) {
    reasons.push("Banned outlet");
  }

  /* ---------- trained outlet ---------- */

  if (
    policy.enforce_trained_outlet &&
    !worker.trained_outlets.includes(slot.outlet_id)
  ) {
    reasons.push("Not trained for outlet");
  }

  /* ---------- halal rule ---------- */

  if (
    policy.enforce_halal_rule &&
    outlet.halal_site &&
    worker.halal_only !== true
  ) {
    reasons.push("Halal-sensitive outlet requires halal-approved staff");
  }

  /* ---------- daily cap ---------- */

  {
    const assignedHoursForDay = getAssignedHoursForWorkerOnDateFromIndex({
      assignedHoursByWorkerByDate,
      workerId: worker.id,
      date: slot.date,
    });

    const shiftHours = durationHours(slot.start, slot.end);

    if (assignedHoursForDay + shiftHours > maxDailyHours) {
      reasons.push(
        `Daily hours limit reached (${maxDailyHours}h cap)`
      );
    }
  }

  /* ---------- student cap ---------- */

  if (policy.enforce_student_cap && worker.visa_type === "StudentPass") {
    const shiftHours = durationHours(slot.start, slot.end);

    if (assignedHours + shiftHours > worker.max_weekly_hours) {
      reasons.push("Student weekly hour cap exceeded");
    }
  }

  /* ---------- global weekly cap ---------- */

  {
    const shiftHours = durationHours(slot.start, slot.end);

    if (assignedHours + shiftHours > worker.max_weekly_hours) {
      reasons.push("Max weekly hours exceeded");
    }
  }

  return { ok: reasons.length === 0, reasons };
}

/* =========================================================
   MAIN SCHEDULER
========================================================= */

export function assignSchedulerV1(args: {
  weekLabel: string;
  weekStart: string;
  outlets: Outlet[];
  workers: Worker[];
  slots: JobSlot[];
  policy: SchedulerPolicy;
  constraints?: SchedulerRuntimeConstraints;
}): AssignResult {
  const { weekLabel, outlets, workers, slots, policy, constraints } = args;

  const outletMap = new Map<OutletId, Outlet>(outlets.map((o) => [o.id, o]));

  const assignedHoursByWorker: Record<string, number> = {};
  for (const w of workers) {
    assignedHoursByWorker[w.id] = 0;
  }

  const assignedHoursByWorkerByDate =
    createEmptyWorkerDateHoursMap(workers);

  const assignedIntervalsByWorkerByDate =
    createEmptyWorkerDateIntervalsMap(workers);

  const availabilityByWorkerAndDow =
    buildWorkerAvailabilityByDow(workers);

  /* ----------------------------------------------------------------------
 MVP NOTE
 ----------------------------------------------------------------------
 Runtime constraint fallback currently reads env flag inside engine for
 MVP simplicity. Future phases should prefer fully injected constraints.
 ---------------------------------------------------------------------- */
  const ENABLE_EXTENDED_DAILY_HOURS =
    process.env.NEXT_PUBLIC_ENABLE_EXTENDED_DAILY_HOURS === "true";

  const maxDailyHours =
    constraints?.maxDailyHours ??
    (ENABLE_EXTENDED_DAILY_HOURS ? 12 : 8);

  /* ---------- preserve locked assigned slots ---------- */

  const lockedAssignedSlots: JobSlot[] = slots
    .filter((slot) => isLockedAssignedSlot(slot))
    .map((slot) => ({
      ...slot,
      flags: Array.isArray(slot.flags) ? slot.flags : [],
    }))
    .sort(sortSlots);

  seedLockedAssignmentIndexes({
    slots: lockedAssignedSlots,
    assignedHoursByWorker,
    assignedHoursByWorkerByDate,
    assignedIntervalsByWorkerByDate,
  });

  const workerLastAssignmentMap =
    buildWorkerLastAssignmentMap(lockedAssignedSlots);
  /* ---------- open slot ordering ---------- */

  const openSlots = slots
    .filter((slot) => !isLockedAssignedSlot(slot))
    .map((slot) => ({
      ...slot,
      status: "UNASSIGNED" as const,
      assigned_worker_id: undefined,
      assigned_worker_label: undefined,
      flags: [],
    }))
    .sort(sortSlots);

  const updatedOpenSlots: JobSlot[] = openSlots.map((s) => ({
    ...s,
    flags: [],
  }));

  const ptWorkers = workers.filter((w) => isPartTime(w.type));

  const submissionsReceived = ptWorkers.filter(
    (w) => w.availability.length > 0
  ).length;

  /*
    Main auto-assignment loop.

    Uses runtime indexes for:
    - availability
    - daily hours
    - overlap checks
  */
  for (const slot of updatedOpenSlots) {
    const outlet = outletMap.get(slot.outlet_id);
    if (!outlet) continue;

    const candidates = workers.map((w) => {
      const assignedHours = assignedHoursByWorker[w.id] ?? 0;

      const elig = isEligible({
        slot,
        outlet,
        worker: w,
        policy,
        assignedHours,
        assignedHoursByWorkerByDate,
        availabilityByWorkerAndDow,
        maxDailyHours,
      });

      const alreadyBusyInOverlappingSlot =
        hasOverlappingAssignedIntervalFromIndex({
          assignedIntervalsByWorkerByDate,
          candidateWorkerId: w.id,
          targetSlot: slot,
        });

      if (alreadyBusyInOverlappingSlot) {
        elig.ok = false;
        elig.reasons.push("Worker already assigned to overlapping slot");
      }

      /* ---------- scoring ---------- */

      /* ---------- scoring ---------- */

      const fairness =
        1 - Math.min(1, assignedHours / Math.max(1, w.max_weekly_hours));

      const distance = zoneDistanceScore(w.home_zone, outlet.zone);

      const discipline = Math.max(0, Math.min(1, w.discipline_score));

      /* ---------- priority boost ---------- */

      let priorityBoost = 0;

      if (isFullTime(w.type) && w.primary_outlet_id === slot.outlet_id) {
        priorityBoost = 0.25;
      } else if (isFullTime(w.type) && w.floating) {
        priorityBoost = 0.18;
      } else if (isPartTime(w.type)) {
        priorityBoost = 0.05;
      }

      /* ---------- continuity boost ---------- */

      let continuityBoost = 0;

      const lastAssignment = workerLastAssignmentMap[w.id];
      const previousDate = getPreviousDate(slot.date);

      if (lastAssignment?.date === previousDate) {
        continuityBoost += 0.12;

        if (lastAssignment.outlet_id === slot.outlet_id) {
          continuityBoost += 0.18;
        }
      }

      /* ---------- same-day boost ---------- */

      let sameDayBoost = 0;

      const assignedHoursToday =
        assignedHoursByWorkerByDate[w.id]?.[slot.date] ?? 0;

      if (assignedHoursToday > 0) {
        sameDayBoost += 0.15;
      }

      const score =
        priorityBoost +
        continuityBoost +
        sameDayBoost +
        policy.fairness_weight * fairness +
        policy.distance_weight * distance +
        policy.discipline_weight * discipline;

      return { w, elig, score, assignedHours };
    });

    const eligible = candidates
      .filter((c) => c.elig.ok)
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.assignedHours - b.assignedHours ||
          a.w.id.localeCompare(b.w.id)
      );

    if (!eligible.length) {
      slot.status = "UNASSIGNED";

      slot.flags?.push({
        level: "warn",
        reason: "No eligible worker found (constraints too strict)",
      });

      continue;
    }

    const chosen = eligible[0].w;
    const shiftHours = durationHours(slot.start, slot.end);

    slot.assigned_worker_id = chosen.id;
    slot.assigned_worker_label = chosen.name
      ? `${chosen.id} — ${chosen.name}`
      : chosen.id;
    slot.status = "ASSIGNED";

    /*
      Update runtime indexes after assignment so
      later slots see the latest schedule state.
    */
    assignedHoursByWorker[chosen.id] += shiftHours;

    addAssignedHoursForWorkerDate({
      assignedHoursByWorkerByDate,
      workerId: chosen.id,
      date: slot.date,
      hours: shiftHours,
    });

    addAssignedIntervalForWorkerDate({
      assignedIntervalsByWorkerByDate,
      workerId: chosen.id,
      date: slot.date,
      interval: {
        start: slot.start,
        end: slot.end,
        slotId: slot.id,
      },
    });

    workerLastAssignmentMap[chosen.id] = {
      date: slot.date,
      outlet_id: slot.outlet_id,
    };

    if (chosen.visa_type === "StudentPass") {
      slot.flags?.push({
        level: "warn",
        reason: "Student: ensure weekly hour cap compliance",
      });
    }
  }

  /* =========================================================
     MERGED FINAL SLOTS
  ========================================================= */

  const finalSlots: JobSlot[] = [...lockedAssignedSlots, ...updatedOpenSlots].sort(
    sortSlots
  );

  /* =========================================================
     GAP ANALYSIS
  ========================================================= */

  const gapsMap = new Map<string, number>();

  for (const s of finalSlots) {
    if (s.status === "UNASSIGNED") {
      const k = `${s.outlet_id}|${s.dow}|${s.shift}|${s.start}-${s.end}`;
      gapsMap.set(k, (gapsMap.get(k) ?? 0) + 1);
    }
  }

  const gaps = [...gapsMap.entries()].map(([k, missing]) => {
    const [outlet_id, dowStr, shift, time] = k.split("|");

    const outlet = outletMap.get(outlet_id as OutletId);
    const [start, end] = time.split("-");

    const dowNum = Number(dowStr);
    const safeDow: DayOfWeek =
      dowNum >= 0 && dowNum <= 6 ? (dowNum as DayOfWeek) : 0;

    return {
      outlet_id: outlet_id as OutletId,
      outlet_name: outlet?.name ?? outlet_id,
      dow: safeDow,
      shift,
      start,
      end,
      missing,
    };
  });

  /* =========================================================
     FAIRNESS STATS
  ========================================================= */

  const ptHours = ptWorkers.map((w) => ({
    worker_id: w.id,
    hours: assignedHoursByWorker[w.id] ?? 0,
  }));

  const avg =
    ptHours.length > 0
      ? ptHours.reduce((a, b) => a + b.hours, 0) / ptHours.length
      : 0;

  const top = [...ptHours].sort((a, b) => b.hours - a.hours).slice(0, 5);
  const bottom = [...ptHours].sort((a, b) => a.hours - b.hours).slice(0, 5);

  /* =========================================================
     CONFLICT HEADLINES
  ========================================================= */

  const conflicts: Array<{ code: string; text: string }> = [];

  const sampleStudent = ptWorkers.find(
    (w) => w.visa_type === "StudentPass"
  );

  if (sampleStudent) {
    conflicts.push({
      code: "STUDENT_CAP",
      text: `${sampleStudent.id} – Student visa limit may restrict more shifts`,
    });
  }

  const sampleBanned = workers.find((w) => w.banned_outlets.length > 0);

  if (sampleBanned) {
    conflicts.push({
      code: "BANNED_OUTLET",
      text: `${sampleBanned.id} – Banned from at least one outlet`,
    });
  }

  const totalGaps = gaps.reduce((a, b) => a + b.missing, 0);

  if (totalGaps > 0) {
    conflicts.push({
      code: "UNDERSTAFFED",
      text: `Unassigned slots remain: ${totalGaps}`,
    });
  }

  /* =========================================================
     CONFIDENCE SCORE
  ========================================================= */

  const confidence = Math.max(
    0.55,
    Math.min(0.92, 1 - totalGaps / Math.max(1, finalSlots.length))
  );

  /* =========================================================
     INSIGHTS
  ========================================================= */
  /* ----------------------------------------------------------------------
     PHASE NOTE
     ----------------------------------------------------------------------
     Insights are currently produced in-engine for MVP delivery speed.
     This is acceptable for now, but insight presentation/content may be
     separated later once service/application boundaries mature.
     ---------------------------------------------------------------------- */
  const insights: SchedulerInsights = {
    week_label: weekLabel,

    ft_count: workers.filter((w) => isFullTime(w.type)).length,
    pt_count: ptWorkers.length,

    submissions: {
      received: submissionsReceived,
      total: ptWorkers.length,
    },

    rules_label: "Strict",
    confidence,

    gaps,
    conflicts,

    fairness: {
      avg_pt_hours: Number(avg.toFixed(1)),
      top,
      bottom,
    },

    recommendations: [
      {
        text: "Try Relax Rule: allow untrained with warning",
        impact: "May reduce gaps but increases risk",
      },
      {
        text: "Use floating full-time workers for high-priority uncovered shifts",
        impact: "Reduces understaffing risk",
      },
      {
        text: "Increase fairness weight to distribute part-time hours",
        impact: "Balances part-time workload",
      },
    ],
  };

  return {
    slots: finalSlots,
    insights,
    assignedHoursByWorker,
  };
}