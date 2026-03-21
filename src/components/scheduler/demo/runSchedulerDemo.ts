/* ======================================================================
   src/components/scheduler/demo/runSchedulerDemo.ts
   - Deterministic local demo runner for Scheduler Agent
   - Exposes SchedulerDemoOutputJson for Workspace renderer imports
   - No any

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-19
   - ADD: support dynamic scheduleDate for demo week (this week / next week)
   - KEEP: existing demo scheduler logic unchanged
   ====================================================================== */

import { hydrateSchedulerWeek } from "./hydrdateSchedulerWeek";
import { contract_requirements } from "./schedulerDemoData";
import { generateJobSlots } from "../engine/generateJobSlots";
import { assignSchedulerV1 } from "../engine/assignSchedulerV1";

import type { SchedulerPolicy, SchedulerState } from "../types";

export type SchedulerDemoOutputJson = {
  kind: "scheduler_demo_v1";
  state: SchedulerState;
  policy: SchedulerPolicy;
  insights: SchedulerState["insights"] | null;
  meta: {
    weekLabel: string;
    confidencePct: number;
    unassignedSlots: number;
  };
};

export type SchedulerDemoRunResult = {
  answer: string;
  outputs: {
    output_json: SchedulerDemoOutputJson;
    text?: string;
  };
  raw: {
    mode: "demo";
    weekLabel: string;
    query: string;
  };
};

function clampPct(n: number): number {
  const x = Math.round(n);
  if (x < 0) return 0;
  if (x > 100) return 100;
  return x;
}

/* ----------------------------------------------------------------------
   LAYER ROLE
   ----------------------------------------------------------------------
   Application-layer demo runner for scheduler MVP.

   Responsibilities:
   - prepare demo scheduling inputs
   - orchestrate data hydration, slot generation, and engine execution
   - shape output for workspace consumption

   Non-responsibilities:
   - does not own scheduling rules
   - does not render UI
   - does not access frontend storage directly

   PHASE NOTE
   - kept as demo-mode orchestration entry during Phase 1
   - may evolve into a formal application use-case runner in later phases
   - no breaking contract changes allowed in MVP mode
   ---------------------------------------------------------------------- */
export function runSchedulerDemo(
  message: string,
  scheduleDate?: string
): SchedulerDemoRunResult {
  const query = String(message ?? "").trim();

  /*---------------------------------------------------------------------- */


  // 🔥 核心修改
  const hydrated = hydrateSchedulerWeek(scheduleDate);

  const slots = generateJobSlots({
    weekStart: hydrated.week.week_start,
    outlets: hydrated.outlets,
    requirements: contract_requirements,
  });

  const res = assignSchedulerV1({
    weekLabel: hydrated.week.label,
    weekStart: hydrated.week.week_start,
    outlets: hydrated.outlets,
    workers: hydrated.workers,
    slots,
    policy: hydrated.policy,
  });

  const unassignedSlots = res.slots.reduce(
    (acc, s) => acc + (s.status === "UNASSIGNED" ? 1 : 0),
    0
  );
  /* ----------------------------------------------------------------------
     MVP NOTE
     ----------------------------------------------------------------------
     Demo confidence is currently heuristic display metadata only.
     It is NOT a canonical scoring engine output and must not be treated
     as a scheduling decision source of truth.
     ---------------------------------------------------------------------- */
  const confidencePct = clampPct(
    unassignedSlots === 0 ? 92 : Math.max(35, 85 - unassignedSlots)
  );
  /*---------------------------------------------------------------------- */

  const outputJson: SchedulerDemoOutputJson = {
    kind: "scheduler_demo_v1",
    state: {
      ...hydrated,
      slots: res.slots,
      insights: res.insights,
      assignedHoursByWorker: res.assignedHoursByWorker,
    },
    policy: hydrated.policy,
    insights: res.insights,
    meta: {
      weekLabel: hydrated.week.label,
      confidencePct,
      unassignedSlots,
    },
  };

/* ----------------------------------------------------------------------
   MVP NOTE
   ----------------------------------------------------------------------
   Response text is lightweight demo-oriented output shaping.
   This is presentation support, not scheduling orchestration logic.
   ---------------------------------------------------------------------- */
  const answer =
    query.toLowerCase().includes("why") ||
      query.toLowerCase().includes("unassigned")
      ? `Scheduler demo ready. ${unassignedSlots} slots are unassigned. Open Board to inspect and assign.`
      : `Scheduler demo ready for ${hydrated.week.label}. Open Board / Gaps / Insights / Config.`;

  return {
    answer,
    outputs: {
      output_json: outputJson,
      text: answer,
    },
    raw: {
      mode: "demo",
      weekLabel: hydrated.week.label,
      query,
    },
  };
}
/*---------------------------------------------------------------------- */