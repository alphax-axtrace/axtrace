/* ======================================================================
   src/components/agents/scheduler/engine/assignSchedulerV1.ts
   --------------------------------------------------------------
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - ✅ strict typing (OutletId, DayOfWeek, Shift)
   - ✅ removed all `any`
   - ✅ deterministic assignment scoring
   - ✅ safe parsing for gaps + conflicts

   2026-03-10
   - ✅ UPDATE: relax demo-only assumptions to support real AxTrace scheduler data
   - ✅ UPDATE: worker type checks now support both demo uppercase and real lowercase values
   - ✅ UPDATE: shift handling is no longer restricted to MORNING / NIGHT only
   - ✅ UPDATE: day-of-week sorting now supports numeric demo values and real string values
   - ✅ UPDATE: zone distance scoring now supports free-form real location strings
   - ✅ ADD: prevent same worker from being assigned to overlapping slots in the same time window
   - ✅ KEEP: existing deterministic assignment flow and insights structure

   2026-03-11
   - ✅ FIX: preserve preassigned / manually assigned / published-restored slots during auto assign
   - ✅ FIX: auto assign now fills UNASSIGNED slots only
   - ✅ ADD: locked assigned slots now contribute to overlap checks and assignedHoursByWorker baseline
   - ✅ KEEP: deterministic assignment ordering for open slots
   
   2026-03-12
   - ✅ ADD: daily hours cap enforcement with MAX_HOURS_PER_DAY = 8
   - ✅ FIX: auto assign now blocks workers whose same-day assigned hours would exceed daily limit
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
  if (typeof value === "number") return value;

  const s = String(value).trim().toLowerCase();
  const mapping: Record<string, number> = {
    "0": 0,
    "1": 1,
    "2": 2,
    "3": 3,
    "4": 4,
    "5": 5,
    "6": 6,
    mon: 0,
    monday: 0,
    tue: 1,
    tues: 1,
    tuesday: 1,
    wed: 2,
    wednesday: 2,
    thu: 3,
    thur: 3,
    thurs: 3,
    thursday: 3,
    fri: 4,
    friday: 4,
    sat: 5,
    saturday: 5,
    sun: 6,
    sunday: 6,
  };

  return mapping[s] ?? 99;
}

function isLockedAssignedSlot(slot: JobSlot): boolean {
  return slot.status === "ASSIGNED" && !!slot.assigned_worker_id;
}

function hasOverlappingAssignedSlot(args: {
  slots: JobSlot[];
  candidateWorkerId: string;
  targetSlot: JobSlot;
}): boolean {
  const { slots, candidateWorkerId, targetSlot } = args;

  return slots.some((existing) => {
    if (existing.status !== "ASSIGNED") return false;
    if (existing.assigned_worker_id !== candidateWorkerId) return false;
    if (existing.date !== targetSlot.date) return false;

    return overlaps(existing.start, existing.end, targetSlot.start, targetSlot.end);
  });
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

function calculateAssignedHoursForLockedSlots(slots: JobSlot[]): Record<string, number> {
  const result: Record<string, number> = {};

  for (const slot of slots) {
    if (!isLockedAssignedSlot(slot)) continue;
    if (!slot.assigned_worker_id) continue;

    const hours = durationHours(slot.start, slot.end);
    result[slot.assigned_worker_id] = (result[slot.assigned_worker_id] ?? 0) + hours;
  }

  return result;
}

function getAssignedHoursForWorkerOnDate(args: {
  slots: JobSlot[];
  workerId: string;
  date: string;
  excludeSlotId?: string;
}): number {
  const { slots, workerId, date, excludeSlotId } = args;

  return slots.reduce((sum, existing) => {
    if (existing.status !== "ASSIGNED") return sum;
    if (existing.assigned_worker_id !== workerId) return sum;
    if (existing.date !== date) return sum;
    if (excludeSlotId && existing.id === excludeSlotId) return sum;

    return sum + durationHours(existing.start, existing.end);
  }, 0);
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

function isEligible(args: {
  slot: JobSlot;
  outlet: Outlet;
  worker: Worker;
  policy: SchedulerPolicy;
  assignedHours: number;
  occupancySlots: JobSlot[];
}): { ok: boolean; reasons: string[] } {
  const { slot, outlet, worker, policy, assignedHours, occupancySlots } = args;

  const reasons: string[] = [];

  /* ---------- availability ---------- */

  const wAvail = worker.availability.filter((a) => a.dow === slot.dow);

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
    const assignedHoursForDay = getAssignedHoursForWorkerOnDate({
      slots: occupancySlots,
      workerId: worker.id,
      date: slot.date,
      excludeSlotId: slot.id,
    });

    const shiftHours = durationHours(slot.start, slot.end);

    if (assignedHoursForDay + shiftHours > 8) {
      reasons.push("Daily hours limit reached");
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
}): AssignResult {
  const { weekLabel, outlets, workers, slots, policy } = args;

  const outletMap = new Map<OutletId, Outlet>(
    outlets.map((o) => [o.id, o])
  );

  const assignedHoursByWorker: Record<string, number> = {};
  for (const w of workers) {
    assignedHoursByWorker[w.id] = 0;
  }

  /* ---------- preserve locked assigned slots ---------- */

  const lockedAssignedSlots: JobSlot[] = slots
    .filter((slot) => isLockedAssignedSlot(slot))
    .map((slot) => ({
      ...slot,
      flags: Array.isArray(slot.flags) ? slot.flags : [],
    }))
    .sort(sortSlots);

  const lockedAssignedHours = calculateAssignedHoursForLockedSlots(lockedAssignedSlots);
  for (const [workerId, hours] of Object.entries(lockedAssignedHours)) {
    assignedHoursByWorker[workerId] = (assignedHoursByWorker[workerId] ?? 0) + hours;
  }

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

  /* =========================================================
     SLOT ASSIGNMENT LOOP
     - only UNASSIGNED slots enter loop
     - locked assigned slots remain untouched
  ========================================================= */

  const occupancySlots: JobSlot[] = [...lockedAssignedSlots, ...updatedOpenSlots];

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
        occupancySlots,
      });

      const alreadyBusyInOverlappingSlot = hasOverlappingAssignedSlot({
        slots: occupancySlots,
        candidateWorkerId: w.id,
        targetSlot: slot,
      });

      if (alreadyBusyInOverlappingSlot) {
        elig.ok = false;
        elig.reasons.push("Worker already assigned to overlapping slot");
      }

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

      const score =
        priorityBoost +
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

    assignedHoursByWorker[chosen.id] += shiftHours;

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

  const finalSlots: JobSlot[] = [...lockedAssignedSlots, ...updatedOpenSlots].sort(sortSlots);

  /* =========================================================
     GAP ANALYSIS
  ========================================================= */

  const gapsMap = new Map<string, number>();

  for (const s of finalSlots) {
    if (s.status === "UNASSIGNED") {
      const k = `${s.outlet_id}|${String(s.dow)}|${s.shift}|${s.start}-${s.end}`;
      gapsMap.set(k, (gapsMap.get(k) ?? 0) + 1);
    }
  }

  const gaps = [...gapsMap.entries()].map(([k, missing]) => {
    const [outlet_id, dowStr, shift, time] = k.split("|");

    const outlet = outletMap.get(outlet_id as OutletId);
    const [start, end] = time.split("-");

    return {
      outlet_id: outlet_id as OutletId,
      outlet_name: outlet?.name ?? outlet_id,
      dow: /^\d+$/.test(dowStr) ? (Number(dowStr) as DayOfWeek) : dowStr,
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