/* ======================================================================
   src/components/agents/scheduler/engine/assignSchedulerV1.ts
   --------------------------------------------------------------
   CHANGELOG (2026-03-05 +08:00)

   - strict typing (OutletId, DayOfWeek, Shift)
   - removed all `any`
   - deterministic assignment scoring
   - safe parsing for gaps + conflicts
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

type ShiftType = "MORNING" | "NIGHT";

/* =========================================================
   DISTANCE HEURISTIC
========================================================= */

function zoneDistanceScore(a: Outlet["zone"], b: Outlet["zone"]): number {
  if (a === b) return 1;

  const pairs = new Set(["C-E", "E-C", "C-W", "W-C"]);

  if (pairs.has(`${a}-${b}`)) return 0.7;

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
}): { ok: boolean; reasons: string[] } {
  const { slot, outlet, worker, policy, assignedHours } = args;

  const reasons: string[] = [];

  /* ---------- availability ---------- */

  const wAvail = worker.availability.filter((a) => a.dow === slot.dow);

  const canWorkThisShift = wAvail.some((a) =>
    overlaps(a.start, a.end, slot.start, slot.end)
  );

  if (!canWorkThisShift) reasons.push("Unavailable");

  /* ---------- FT off day ---------- */

  if (worker.type === "FULL_TIME" && worker.ft_off_days?.includes(slot.dow)) {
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

  for (const w of workers) assignedHoursByWorker[w.id] = 0;

  /* ---------- slot ordering ---------- */

  const orderedSlots = [...slots].sort((a, b) => {
    if (a.outlet_id !== b.outlet_id)
      return a.outlet_id.localeCompare(b.outlet_id);

    if (a.dow !== b.dow) return a.dow - b.dow;

    if (a.shift !== b.shift) return a.shift.localeCompare(b.shift);

    return a.start.localeCompare(b.start);
  });

  const updated: JobSlot[] = orderedSlots.map((s) => ({
    ...s,
    flags: [],
  }));

  const ptWorkers = workers.filter((w) => w.type === "PART_TIME");

  const submissionsReceived = ptWorkers.filter(
    (w) => w.availability.length > 0
  ).length;

  /* =========================================================
     SLOT ASSIGNMENT LOOP
  ========================================================= */

  for (const slot of updated) {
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
      });

      /* ---------- scoring ---------- */

      const fairness =
        1 - Math.min(1, assignedHours / Math.max(1, w.max_weekly_hours));

      const distance = zoneDistanceScore(w.home_zone, outlet.zone);

      const discipline = Math.max(0, Math.min(1, w.discipline_score));

      /* ---------- priority boost ---------- */

      let priorityBoost = 0;

      if (w.type === "FULL_TIME" && w.primary_outlet_id === slot.outlet_id)
        priorityBoost = 0.25;
      else if (w.type === "FULL_TIME" && w.floating) priorityBoost = 0.18;
      else if (w.type === "PART_TIME") priorityBoost = 0.05;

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
    slot.assigned_worker_label = chosen.id;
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
     GAP ANALYSIS
  ========================================================= */

  const gapsMap = new Map<string, number>();

  for (const s of updated) {
    if (s.status === "UNASSIGNED") {
      const k = `${s.outlet_id}|${s.dow}|${s.shift}|${s.start}-${s.end}`;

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
      dow: Number(dowStr) as DayOfWeek,
      shift: shift as ShiftType,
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

  if (sampleStudent)
    conflicts.push({
      code: "STUDENT_CAP",
      text: `${sampleStudent.id} – Student visa limit may restrict more shifts`,
    });

  const sampleBanned = workers.find((w) => w.banned_outlets.length > 0);

  if (sampleBanned)
    conflicts.push({
      code: "BANNED_OUTLET",
      text: `${sampleBanned.id} – Banned from at least one outlet`,
    });

  const totalGaps = gaps.reduce((a, b) => a + b.missing, 0);

  if (totalGaps > 0)
    conflicts.push({
      code: "UNDERSTAFFED",
      text: `Unassigned slots remain: ${totalGaps}`,
    });

  /* =========================================================
     CONFIDENCE SCORE
  ========================================================= */

  const confidence = Math.max(
    0.55,
    Math.min(0.92, 1 - totalGaps / Math.max(1, updated.length))
  );

  /* =========================================================
     INSIGHTS
  ========================================================= */

  const insights: SchedulerInsights = {
    week_label: weekLabel,

    ft_count: workers.filter((w) => w.type === "FULL_TIME").length,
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
        text: "Use Floating FT supervisor for weekend NIGHTs",
        impact: "Reduces understaffing risk",
      },
      {
        text: "Increase fairness weight to distribute PT hours",
        impact: "Balances PT workload",
      },
    ],
  };

  return {
    slots: updated,
    insights,
    assignedHoursByWorker,
  };
}