/* ======================================================================
   src/components/scheduler/application/buildSchedulerDecisionView.ts

   PURPOSE
   ----------------------------------------------------------------------
   Build a unified decision view model for scheduler candidate decisions.

   This file consolidates:
   - best match explanation
   - candidate decision snapshot
   - manual vs auto consistency result

   into one stable application/domain-facing output for UI consumption.

   PHASE
   ----------------------------------------------------------------------
   Phase 3 — Domain Extraction

   SAFE DESIGN
   ----------------------------------------------------------------------
   - additive only
   - no engine rewrite
   - no scoring change
   - no service-layer behavior
   ====================================================================== */

import type { Worker } from "../types";
import type { AssignmentExplanation } from "./explainAssignmentDecision";
import type { CandidateDecisionSnapshot } from "./buildCandidateDecisionSnapshot";
import type { ManualVsAutoValidationResult } from "./validateManualVsAutoAssignment";

export type SchedulerDecisionView = {
  chosenWorker: {
    id: string;
    name: string;
  } | null;
  explanation: {
    confidenceLabel: "high" | "medium" | "low" | "none";
    summaryText: string;
    reasons: string[];
  };
  snapshot: {
    eligibleCount: number;
    blockedCount: number;
    riskLabel: "low" | "medium" | "high";
    summaryText: string;
    topBlockedReasons: Array<{
      label: string;
      count: number;
    }>;
  };
  consistency: {
    manualWorkerId: string | null;
    autoWorkerId: string | null;
    isMatch: boolean | null;
  };
};

export function buildSchedulerDecisionView(args: {
  bestMatchWorker?: Worker | null;
  explanation?: AssignmentExplanation | null;
  snapshot: CandidateDecisionSnapshot;
  consistency?: ManualVsAutoValidationResult | null;
}): SchedulerDecisionView {
  const {
    bestMatchWorker = null,
    explanation = null,
    snapshot,
    consistency = null,
  } = args;

  return {
    chosenWorker: bestMatchWorker
      ? {
          id: bestMatchWorker.id,
          name: bestMatchWorker.name,
        }
      : null,

    explanation: {
      confidenceLabel:
        explanation?.confidenceLabel ??
        snapshot.confidenceLabel,
      summaryText:
        explanation?.summaryText ??
        "No decision explanation available.",
      reasons: explanation?.reasons ?? [],
    },

    snapshot: {
      eligibleCount: snapshot.eligibleCount,
      blockedCount: snapshot.blockedCount,
      riskLabel: snapshot.riskLabel,
      summaryText: snapshot.summaryText,
      topBlockedReasons: snapshot.topBlockedReasons,
    },

    consistency: {
      manualWorkerId: consistency?.manualWorkerId ?? null,
      autoWorkerId: consistency?.autoWorkerId ?? null,
      isMatch: consistency?.isMatch ?? null,
    },
  };
}