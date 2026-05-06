// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/selectors.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Selector, label, and runtime derivation helpers for Ops Intake workspace.
//
// Responsibilities:
// - centralize domain labels
// - centralize review / lifecycle helper labels
// - derive AI Review queue rows from ExtractionDraft[]
// - derive inspector extraction rows from selected ExtractionDraft
// - normalize confidence display across 0-1 and 0-100 formats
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
// 2026-05-07
// - ADD: runtime derivation helpers for Review Queue
// - ADD: runtime derivation helpers for Review Inspector
// - ADD: confidence normalization helper
// - ADD: worker / outlet / shift field extraction helpers
// - FIX: derive priority directly from ExtractionDraft.priority
// - ADD: source / rules / history draft summaries
// - KEEP: existing label helpers
// - KEEP: additive-only frontend helper contract
// ==============================================================================

import type {
  ExtractionDraft,
  ExtractionField,
  OpsIntakeDomain,
  OpsIntakeLifecycleState,
  OpsIntakePriority,
  OpsIntakeReviewStatus,
} from "./types";

export type OpsReviewQueueRow = {
  id: string;
  priority: OpsIntakePriority;
  title: string;
  subtitle: string;
  intent: string;
  worker: string;
  outlet: string;
  confidence: number;
  status: string;
  age: string;
};

export type OpsReviewInspectorRow = {
  field: string;
  value: string;
  confidence: number;
  badge?: boolean;
  editable?: boolean;
  required?: boolean;
};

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
      return "Pending";
    case "APPROVED":
      return "Approved";
    case "REJECTED":
      return "Rejected";
    case "NEEDS_CLARIFICATION":
      return "Clarify";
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

export function getConfidencePercent(confidence: number): number {
  if (!Number.isFinite(confidence)) return 0;

  if (confidence <= 1) {
    return Math.round(confidence * 100);
  }

  return Math.round(confidence);
}

export function getConfidenceLevelFromPercent(
  confidencePercent: number,
): "high" | "medium" | "low" {
  if (confidencePercent >= 90) return "high";
  if (confidencePercent >= 70) return "medium";
  return "low";
}

export function getDraftField(
  draft: ExtractionDraft | undefined,
  keys: string[],
): ExtractionField | undefined {
  if (!draft) return undefined;

  const normalizedKeys = keys.map((key) => key.toLowerCase());

  return draft.fields.find((field) =>
    normalizedKeys.includes(field.key.toLowerCase()),
  );
}

export function getDraftFieldValue(
  draft: ExtractionDraft | undefined,
  keys: string[],
  fallback = "—",
): string {
  return getDraftField(draft, keys)?.value || fallback;
}

export function getDraftWorkerLabel(draft: ExtractionDraft): string {
  return getDraftFieldValue(
    draft,
    ["worker_name", "worker", "employee_name", "employee"],
    "Unassigned",
  );
}

export function getDraftOutletLabel(draft: ExtractionDraft): string {
  return getDraftFieldValue(
    draft,
    ["outlet", "location", "restaurant", "site"],
    "Unknown Outlet",
  );
}

export function getDraftShiftLabel(draft: ExtractionDraft): string {
  return getDraftFieldValue(
    draft,
    ["shift", "affected_shift", "date", "schedule_date"],
    "Shift not specified",
  );
}

export function getDraftImpactLabel(draft: ExtractionDraft): string {
  return getDraftFieldValue(
    draft,
    ["impact", "risk", "operational_risk"],
    draft.summary,
  );
}

export function getDraftPriority(draft: ExtractionDraft): OpsIntakePriority {
  return draft.priority;
}

export function getDraftTitle(draft: ExtractionDraft): string {
  const worker = getDraftWorkerLabel(draft);

  if (worker !== "Unassigned") {
    return `${draft.suggested_intent} — ${worker}`;
  }

  return draft.suggested_intent;
}

export function getDraftAgeLabel(
  draft: ExtractionDraft,
  now = new Date(),
): string {
  const extractedAt = new Date(draft.extracted_at);

  if (Number.isNaN(extractedAt.getTime())) return "—";

  const diffMs = Math.max(0, now.getTime() - extractedAt.getTime());
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return "Now";
  if (diffMinutes < 60) return `${diffMinutes}m`;

  const diffHours = Math.floor(diffMinutes / 60);

  if (diffHours < 24) return `${diffHours}h`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d`;
}

export function buildReviewQueueRowsFromDrafts(
  drafts: ExtractionDraft[],
): OpsReviewQueueRow[] {
  return drafts.map((draft) => ({
    id: draft.id,
    priority: getDraftPriority(draft),
    title: getDraftTitle(draft),
    subtitle: draft.summary,
    intent: draft.suggested_intent,
    worker: getDraftWorkerLabel(draft),
    outlet: getDraftOutletLabel(draft),
    confidence: getConfidencePercent(draft.confidence),
    status: getOpsIntakeReviewStatusLabel(draft.review_status),
    age: getDraftAgeLabel(draft),
  }));
}

export function buildInspectorRowsFromDraft(
  draft: ExtractionDraft | undefined,
): OpsReviewInspectorRow[] {
  if (!draft) return [];

  const baseRows: OpsReviewInspectorRow[] = [
    {
      field: "Intent",
      value: draft.suggested_intent,
      confidence: getConfidencePercent(draft.confidence),
    },
    {
      field: "Domain",
      value: getOpsIntakeDomainLabel(draft.domain),
      confidence: getConfidencePercent(draft.confidence),
    },
    {
      field: "Priority",
      value: draft.priority,
      confidence: getConfidencePercent(draft.confidence),
      badge: draft.priority === "critical" || draft.priority === "high",
    },
    {
      field: "Source",
      value: draft.source_channel,
      confidence: getConfidencePercent(draft.confidence),
    },
  ];

  const fieldRows: OpsReviewInspectorRow[] = draft.fields.map((field) => ({
    field: field.label,
    value: field.value,
    confidence: getConfidencePercent(field.confidence),
    badge:
      field.key.toLowerCase().includes("risk") ||
      field.label.toLowerCase().includes("risk"),
    editable: field.editable,
    required: field.required,
  }));

  return [...baseRows, ...fieldRows];
}

export function getDraftSourceSummary(
  draft: ExtractionDraft | undefined,
): string {
  if (!draft) return "No source selected.";

  const sender = draft.source_sender ?? "Unknown sender";
  const timestamp = draft.source_timestamp ?? draft.extracted_at;

  return `${draft.source_channel.toUpperCase()} source from ${sender} at ${timestamp}. Raw message ${draft.raw_message_id} belongs to thread ${draft.thread_id}.`;
}

export function getDraftRulesSummary(
  draft: ExtractionDraft | undefined,
): string {
  if (!draft) return "No rules available.";

  if (draft.review_status === "NEEDS_CLARIFICATION") {
    return "Draft requires clarification before approval or projection.";
  }

  if (draft.confidence_level === "low") {
    return "Low confidence draft. Human review is required before projection.";
  }

  if (draft.priority === "critical") {
    return "Critical operational priority. Human review is required before projection and action execution.";
  }

  return "AI cannot auto-commit. Human review is required before projection.";
}

export function getDraftHistorySummary(
  draft: ExtractionDraft | undefined,
): string {
  if (!draft) return "No history available.";

  const reviewer = draft.reviewed_by
    ? `Reviewed by ${draft.reviewed_by}`
    : draft.assigned_reviewer
      ? `Assigned to ${draft.assigned_reviewer}`
      : "Reviewer not assigned";

  const reviewedAt = draft.reviewed_at
    ? ` · reviewed at ${draft.reviewed_at}`
    : "";

  return `${getOpsIntakeLifecycleLabel(
    draft.lifecycle_state,
  )} · extracted at ${draft.extracted_at} · ${reviewer}${reviewedAt}`;
}