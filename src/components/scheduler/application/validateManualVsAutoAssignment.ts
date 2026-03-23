/* ======================================================================
   src/components/scheduler/application/validateManualVsAutoAssignment.ts

   PURPOSE
   ----------------------------------------------------------------------
   Validate consistency between:
   - auto assignment (assignSchedulerV1)
   - manual selection (WorkerPicker)

   This helper:
   - detects mismatch
   - classifies override level
   - produces UI-ready explanation

   PHASE
   ----------------------------------------------------------------------
   Phase 5 — Decision Explainability + Override Governance

   SAFE DESIGN
   ----------------------------------------------------------------------
   - no engine change
   - no scoring change
   - no side effects
   - additive-only

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-21
   - ADD: recommendedWorkerId in validation result for UI-facing explainability rendering
   - KEEP: existing bestMatchWorkerId for backward compatibility
   - KEEP: no engine change, no scoring change, additive-only output enhancement
   ====================================================================== */

import type {
  JobSlot,
  Outlet,
  SchedulerPolicy,
  Worker,
} from "../types";

import { assignSchedulerV1 } from "../engine/assignSchedulerV1";
import { evaluateManualSlotCandidates } from "./evaluateManualSlotCandidates";

/* ======================================================================
   TYPES
   ====================================================================== */

export type ManualOverrideLevel =
  | "aligned"
  | "low_risk_override"
  | "medium_risk_override"
  | "high_risk_override";

export type ManualVsAutoValidationResult = {
  slotId: string;

  manualWorkerId: string | null;
  autoWorkerId: string | null;

  isMatch: boolean;

  overrideLevel: ManualOverrideLevel;

  reasons: string[];
  summary: string;

  isValidated: boolean;
  bestMatchWorkerId: string | null;
  recommendedWorkerId: string | null;
};

/* ======================================================================
   MAIN
   ====================================================================== */

export function validateManualVsAutoAssignment(args: {
  slot: JobSlot;
  slots: JobSlot[];
  workers: Worker[];
  outlets: Array<{
    id: string;
    name: string;
    zone?: string;
    halal_site?: boolean;
  }>;
  policy: SchedulerPolicy;
  selectedWorkerId: string | null;
  weekLabel?: string;
  weekStart?: string;
}): ManualVsAutoValidationResult {
  const {
    slot,
    slots,
    workers,
    outlets,
    policy,
    selectedWorkerId,
    weekLabel = "validation",
    weekStart = slot.date,
  } = args;

  /* =========================================================
     0. No manual selection → skip validation
     ========================================================= */

  if (!selectedWorkerId) {
    return {
      slotId: slot.id,
      manualWorkerId: null,
      autoWorkerId: null,
      isMatch: false,
      overrideLevel: "aligned",
      reasons: ["Validation skipped because no worker was manually selected"],
      summary: "No manual selection to validate",
      isValidated: false,
      bestMatchWorkerId: null,
      recommendedWorkerId: null,
    };
  }

  /* =========================================================
      1. Manual candidate evaluation (application helper)
     ========================================================= */

  const manualEval = evaluateManualSlotCandidates({
    slot,
    workers,
    outlets,
    policy,
    slots,
    searchText: "",
  });

  const bestMatchWorkerId = manualEval.bestMatch?.w.id ?? null;

  /* =========================================================
     2. Convert outlets → engine shape
     ========================================================= */

  const engineOutlets: Outlet[] = outlets.map((o) => ({
    id: o.id,
    name: o.name,
    zone: o.zone ?? "",
    halal_site: o.halal_site ?? false,
    address: "",
    postal: "",
  }));

  /* =========================================================
     3. Auto assignment (engine truth)
     ========================================================= */

  const autoInputSlots: JobSlot[] = slots.map((s) =>
    s.id === slot.id
      ? {
        ...s,
        status: "UNASSIGNED",
        assigned_worker_id: undefined,
        assigned_worker_label: undefined,
        flags: [],
      }
      : s
  );

  const autoResult = assignSchedulerV1({
    weekLabel,
    weekStart,
    workers,
    slots: autoInputSlots,
    policy,
    outlets: engineOutlets,
  });

  const autoSlot = autoResult.slots.find((s) => s.id === slot.id);
  const autoWorkerId = autoSlot?.assigned_worker_id ?? null;

  /* =========================================================
     4. Comparison
     ========================================================= */

  const manualWorkerId = selectedWorkerId;
  const isMatch = manualWorkerId === autoWorkerId;

  /* =========================================================
   5. Classification
   ========================================================= */

  let overrideLevel: ManualOverrideLevel = "aligned";
  const reasons: string[] = [];

  const isBlocked = manualEval.blocked.some(
    (b) => b.w.id === manualWorkerId
  );

  const isEligible = manualEval.eligible.some(
    (e) => e.w.id === manualWorkerId
  );

  const manualIsBestMatch =
    bestMatchWorkerId != null && manualWorkerId === bestMatchWorkerId;

  const autoExists = autoWorkerId != null;

  if (isMatch) {
    overrideLevel = "aligned";
    reasons.push("Matches system assignment");
  } else if (isBlocked) {
    overrideLevel = "high_risk_override";
    reasons.push("Selected worker violates scheduling rules");
  } else if (!isEligible) {
    overrideLevel = "high_risk_override";
    reasons.push("Worker not eligible for this shift");
  } else if (manualIsBestMatch) {
    overrideLevel = "low_risk_override";
    reasons.push("Selected worker is a valid candidate and matches best-match recommendation");
  } else if (autoExists) {
    overrideLevel = "medium_risk_override";
    reasons.push("Selected worker is valid but differs from system assignment and best-match recommendation");
  } else {
    overrideLevel = "low_risk_override";
    reasons.push("Selected worker is valid but not the current system recommendation");
  }

  /* =========================================================
     6. Context
     ========================================================= */

  if (autoWorkerId && manualWorkerId !== autoWorkerId) {
    reasons.push(`System assigned ${autoWorkerId}`);
  }

  if (bestMatchWorkerId && manualWorkerId !== bestMatchWorkerId) {
    reasons.push(`Best match is ${bestMatchWorkerId}`);
  }

  /* =========================================================
     7. Summary
     ========================================================= */

  let summary = "";

  switch (overrideLevel) {
    case "aligned":
      summary = "Using system recommended worker";
      break;
    case "low_risk_override":
      summary = "Manual override is acceptable and stays close to system recommendation";
      break;
    case "medium_risk_override":
      summary = "Manual override is valid but deviates from system recommendation";
      break;
    case "high_risk_override":
      summary = "High-risk override — may break scheduling constraints";
      break;
  }

  /* =========================================================
     8. Return
     ========================================================= */

  return {
    slotId: slot.id,
    manualWorkerId,
    autoWorkerId,
    isMatch,
    overrideLevel,
    reasons,
    summary,
    isValidated: true,
    bestMatchWorkerId,
    recommendedWorkerId: bestMatchWorkerId,
  };
}