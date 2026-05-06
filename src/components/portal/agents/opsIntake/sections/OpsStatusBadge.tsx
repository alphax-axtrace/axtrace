// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsStatusBadge.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Shared status badge component for the Ops Intake workspace.
//
// Responsibilities:
// - render lifecycle, capture, review, projection, priority, confidence,
//   action, and audit states consistently
// - keep visual status mapping centralized for all Ops Intake sections
// - support MVP 1 demo-only UI contract
//
// Non-responsibilities:
// - no backend integration
// - no Dify integration
// - no Twilio integration
// - no scheduler business logic
// - no persistence logic
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - ADD: reusable Ops Intake status badge under sections/ to match
//        workforceInsight-style agent structure
// - ADD: visual support for lifecycle, capture, review, projection, priority,
//        confidence, action, and audit states
// - KEEP: additive-only; does not touch scheduler_v2 or scheduler logic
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
        return "neutral";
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
    case "PROJECTED":
    case "COMMITTED":
    case "SENT":
    case "done":
      return "green";

    case "REJECTED":
    case "FAILED":
    case "failed":
      return "red";

    case "SKIPPED":
      return "slate";

    default:
      return "neutral";
  }
}

function getBadgeLabel(value: OpsStatusBadgeValue): string {
  switch (value) {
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

    case "PENDING_REVIEW":
      return "Pending Review";
    case "REJECTED":
      return "Rejected";
    case "NEEDS_CLARIFICATION":
      return "Needs Clarification";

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

function getToneClassName(tone: OpsStatusBadgeTone): string {
  switch (tone) {
    case "blue":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "amber":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "green":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "red":
      return "border-red-200 bg-red-50 text-red-700";
    case "slate":
      return "border-slate-200 bg-slate-50 text-slate-600";
    case "neutral":
    default:
      return "border-zinc-200 bg-zinc-50 text-zinc-600";
  }
}

export function OpsStatusBadge({
  kind,
  value,
  label,
  compact = false,
}: OpsStatusBadgeProps) {
  const tone = getBadgeTone(kind, value);
  const text = label ?? getBadgeLabel(value);

  return (
    <span
      className={[
        "inline-flex w-fit items-center rounded-full border font-medium",
        getToneClassName(tone),
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
      ].join(" ")}
    >
      {text}
    </span>
  );
}