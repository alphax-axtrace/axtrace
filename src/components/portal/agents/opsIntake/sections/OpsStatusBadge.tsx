// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsStatusBadge.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Shared status badge component for Ops Intake workspace.
//
// Responsibilities:
// - render lifecycle, capture, review, projection, priority, confidence,
//   action, and audit states consistently
// - keep visual status mapping centralized for all Ops Intake sections
// - support AI Review runtime visual consistency
//
// Non-responsibilities:
// - no backend integration
// - no Dify execution
// - no Twilio execution
// - no scheduler business logic
// - no persistence logic
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - ADD: reusable Ops Intake status badge
// - ADD: visual support for lifecycle, capture, review, projection, priority,
//        confidence, action, and audit states
// - UPDATE: align badge labels with AI Review runtime
// - KEEP: frontend-only runtime contract
// ==============================================================================

import type {
  OpsIntakeActionStatus,
  OpsIntakeCaptureStatus,
  OpsIntakeConfidenceLevel,
  OpsIntakeLifecycleState,
  OpsIntakePriority,
  OpsIntakeProjectionStatus,
  OpsIntakeReviewStatus,
} from "../types";

type OpsStatusBadgeTone =
  | "neutral"
  | "blue"
  | "amber"
  | "green"
  | "red"
  | "slate";

type OpsAuditStepStatus = "done" | "current" | "blocked" | "pending" | "failed";

export type OpsStatusBadgeKind =
  | "lifecycle"
  | "capture"
  | "review"
  | "projection"
  | "priority"
  | "confidence"
  | "action"
  | "audit";

export type OpsStatusBadgeValue =
  | OpsIntakeLifecycleState
  | OpsIntakeCaptureStatus
  | OpsIntakeReviewStatus
  | OpsIntakeProjectionStatus
  | OpsIntakePriority
  | OpsIntakeConfidenceLevel
  | OpsIntakeActionStatus
  | OpsAuditStepStatus;

interface OpsStatusBadgeProps {
  kind: OpsStatusBadgeKind;
  value: OpsStatusBadgeValue;
  label?: string;
  compact?: boolean;
}

function getBadgeTone(
  kind: OpsStatusBadgeKind,
  value: OpsStatusBadgeValue,
): OpsStatusBadgeTone {
  if (kind === "priority") {
    switch (value) {
      case "critical":
        return "red";
      case "high":
        return "amber";
      case "medium":
        return "blue";
      case "low":
        return "slate";
      default:
        return "neutral";
    }
  }

  if (kind === "confidence") {
    switch (value) {
      case "high":
        return "green";
      case "medium":
        return "amber";
      case "low":
        return "red";
      default:
        return "neutral";
    }
  }

  switch (value) {
    case "CAPTURED":
    case "NOT_PROJECTED":
    case "NOT_READY":
    case "pending":
      return "neutral";

    case "EXTRACTED":
    case "REVIEW_REQUIRED":
    case "PENDING_REVIEW":
    case "READY":
    case "current":
      return "blue";

    case "NEEDS_CLARIFICATION":
    case "BLOCKED":
    case "blocked":
      return "amber";

    case "APPROVED":
    case "COMMITTED":
    case "PROJECTED":
    case "SENT":
    case "done":
      return "green";

    case "REJECTED":
    case "FAILED":
    case "SKIPPED":
    case "failed":
      return "red";

    default:
      return "neutral";
  }
}

function getDefaultLabel(value: OpsStatusBadgeValue): string {
  switch (value) {
    case "PENDING_REVIEW":
      return "Pending";
    case "NEEDS_CLARIFICATION":
      return "Clarify";
    case "APPROVED":
      return "Approved";
    case "REJECTED":
      return "Rejected";

    case "CAPTURED":
      return "Captured";
    case "EXTRACTED":
      return "Extracted";
    case "FAILED":
      return "Failed";

    case "REVIEW_REQUIRED":
      return "Review Required";
    case "COMMITTED":
      return "Committed";
    case "PROJECTED":
      return "Projected";

    case "NOT_PROJECTED":
      return "Not Projected";

    case "NOT_READY":
      return "Not Ready";
    case "READY":
      return "Ready";
    case "SENT":
      return "Sent";
    case "BLOCKED":
      return "Blocked";
    case "SKIPPED":
      return "Skipped";

    case "critical":
      return "Critical";
    case "high":
      return "High";
    case "medium":
      return "Medium";
    case "low":
      return "Low";

    case "done":
      return "Done";
    case "current":
      return "Current";
    case "blocked":
      return "Blocked";
    case "pending":
      return "Pending";
    case "failed":
      return "Failed";

    default:
      return String(value);
  }
}

function getToneClass(tone: OpsStatusBadgeTone): string {
  switch (tone) {
    case "blue":
      return "border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb]";

    case "amber":
      return "border-[#fed7aa] bg-[#fff7ed] text-[#f97316]";

    case "green":
      return "border-[#bbf7d0] bg-[#f0fdf4] text-[#16a34a]";

    case "red":
      return "border-[#fecaca] bg-[#fff7f7] text-[#ef4444]";

    case "slate":
      return "border-[#e2e8f0] bg-[#f8fafc] text-[#64748b]";

    case "neutral":
    default:
      return "border-[#e2e8f0] bg-white text-[#475569]";
  }
}

export function OpsStatusBadge({
  kind,
  value,
  label,
  compact,
}: OpsStatusBadgeProps) {
  const tone = getBadgeTone(kind, value);
  const displayLabel = label ?? getDefaultLabel(value);

  return (
    <span
      className={[
        "inline-flex shrink-0 items-center rounded-full border font-semibold",
        getToneClass(tone),
        compact
          ? "px-2 py-0.5 text-[10px]"
          : "px-2.5 py-1 text-[11px]",
      ].join(" ")}
    >
      {displayLabel}
    </span>
  );
}