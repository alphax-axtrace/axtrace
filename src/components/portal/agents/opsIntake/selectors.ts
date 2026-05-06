// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/selectors.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Selector and label helpers for Ops Intake workspace.
//
// Responsibilities:
// - centralize domain labels
// - centralize review / lifecycle helper labels
// - keep UI components free from repeated mapping logic
// - support frontend-only runtime contract
//
// Non-responsibilities:
// - no backend integration
// - no Dify execution
// - no Twilio execution
// - no persistence
// - no scheduler mutation
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - ADD: Ops Intake domain label helper
// - ADD: review status label helper
// - ADD: lifecycle label helper
// - KEEP: additive-only frontend helper contract
// ==============================================================================

import type {
  OpsIntakeDomain,
  OpsIntakeLifecycleState,
  OpsIntakeReviewStatus,
} from "./types";

export function getOpsIntakeDomainLabel(domain: OpsIntakeDomain): string {
  switch (domain) {
    case "scheduler":
      return "Scheduler";

    case "claims":
      return "Claims";

    case "payroll":
      return "Payroll";

    case "attendance":
      return "Attendance";

    case "operations":
      return "Operations";

    default:
      return "Operations";
  }
}

export function getOpsIntakeReviewStatusLabel(
  status: OpsIntakeReviewStatus,
): string {
  switch (status) {
    case "PENDING_REVIEW":
      return "Pending Review";

    case "APPROVED":
      return "Approved";

    case "REJECTED":
      return "Rejected";

    case "NEEDS_CLARIFICATION":
      return "Needs Clarification";

    default:
      return "Review";
  }
}

export function getOpsIntakeLifecycleLabel(
  state: OpsIntakeLifecycleState,
): string {
  switch (state) {
    case "CAPTURED":
      return "Captured";

    case "EXTRACTED":
      return "Extracted";

    case "REVIEW_REQUIRED":
      return "Review Required";

    case "APPROVED":
      return "Approved";

    case "COMMITTED":
      return "Committed";

    case "PROJECTED":
      return "Projected";

    case "FAILED":
      return "Failed";

    default:
      return "Lifecycle";
  }
}