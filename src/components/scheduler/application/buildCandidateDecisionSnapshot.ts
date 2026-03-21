/* ======================================================================
   src/components/scheduler/application/buildCandidateDecisionSnapshot.ts

   PURPOSE
   ----------------------------------------------------------------------
   Build a lightweight decision snapshot for WorkerPicker and other
   scheduler decision surfaces.

   This helper does NOT change engine behavior.
   It summarizes already-computed candidate evaluation output into a
   compact, reusable risk/confidence snapshot.

   PHASE
   ----------------------------------------------------------------------
   Phase 3 — Validation & Decision Confidence

   SAFE DESIGN
   ----------------------------------------------------------------------
   - additive helper only
   - no engine rewrite
   - no scoring change
   - no candidate re-ranking
   ====================================================================== */

import type {
  ManualCandidateEvaluationResult,
} from "./evaluateManualSlotCandidates";

export type CandidateDecisionSnapshot = {
  bestMatchWorkerId: string | null;
  confidenceLabel: "high" | "medium" | "low" | "none";
  eligibleCount: number;
  blockedCount: number;
  onlyOneEligibleWorker: boolean;
  noEligibleWorker: boolean;
  topBlockedReasons: Array<{
    label: string;
    count: number;
  }>;
  riskLabel: "low" | "medium" | "high";
  summaryText: string;
};

export function buildCandidateDecisionSnapshot(args: {
  evaluation: ManualCandidateEvaluationResult;
  bestMatchConfidenceLabel?: "high" | "medium" | "low" | null;
}): CandidateDecisionSnapshot {
  const { evaluation, bestMatchConfidenceLabel = null } = args;

  const {
    bestMatch,
    eligible,
    blocked,
    blockedSummary,
  } = evaluation;

  const eligibleCount = eligible.length;
  const blockedCount = blocked.length;
  const onlyOneEligibleWorker = eligibleCount === 1;
  const noEligibleWorker = eligibleCount === 0;

  const confidenceLabel: "high" | "medium" | "low" | "none" =
    noEligibleWorker
      ? "none"
      : bestMatchConfidenceLabel ?? "low";

  let riskLabel: "low" | "medium" | "high" = "low";

  if (noEligibleWorker) {
    riskLabel = "high";
  } else if (onlyOneEligibleWorker || confidenceLabel === "low") {
    riskLabel = "medium";
  }

  let summaryText = "Decision snapshot ready.";

  if (noEligibleWorker) {
    summaryText = "No eligible worker found for this shift.";
  } else if (onlyOneEligibleWorker && bestMatch) {
    summaryText = `${bestMatch.w.name} is the only eligible worker for this shift.`;
  } else if (bestMatch) {
    summaryText = `${bestMatch.w.name} is the current best match out of ${eligibleCount} eligible workers.`;
  }

  return {
    bestMatchWorkerId: bestMatch?.w.id ?? null,
    confidenceLabel,
    eligibleCount,
    blockedCount,
    onlyOneEligibleWorker,
    noEligibleWorker,
    topBlockedReasons: blockedSummary.slice(0, 3),
    riskLabel,
    summaryText,
  };
}