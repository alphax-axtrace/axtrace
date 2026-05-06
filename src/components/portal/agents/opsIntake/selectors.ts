// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/selectors.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Selector helpers for the Ops Intake workspace.
//
// Responsibilities:
// - derive inbox, review, projection, audit, and action-center views from demo data
// - keep UI rendering logic out of React components
// - support MVP 1 backend-free UI contract
// - provide stable helpers for Projection Tabs and selected operational thread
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
// - ADD: Ops Intake MVP 1 selector helpers
// - ADD: projection tab filtering
// - ADD: thread-level lookup helpers
// - ADD: lifecycle/status summary helpers
// - KEEP: additive-only; does not touch scheduler_v2 or scheduler logic
// ==============================================================================

import type {
  AuditTrace,
  ExtractionDraft,
  OpsAction,
  OpsIntakeDomain,
  OpsIntakeLifecycleState,
  OpsIntakeProjectionTab,
  OperationalThread,
  ProjectionRow,
  RawMessage,
} from "./types";

export interface OpsIntakeDataSet {
  rawMessages: RawMessage[];
  extractionDrafts: ExtractionDraft[];
  projectionRows: ProjectionRow[];
  auditTraces: AuditTrace[];
  actions: OpsAction[];
  threads: OperationalThread[];
}

export interface OpsIntakeSummary {
  totalThreads: number;
  totalMessages: number;
  reviewRequired: number;
  projected: number;
  failed: number;
  critical: number;
}

export function getOpsIntakeThreads(
  data: OpsIntakeDataSet,
): OperationalThread[] {
  return [...data.threads].sort((left, right) =>
    right.updated_at.localeCompare(left.updated_at),
  );
}

export function getOpsIntakeInboxMessages(
  data: OpsIntakeDataSet,
): RawMessage[] {
  return [...data.rawMessages].sort((left, right) =>
    right.received_at.localeCompare(left.received_at),
  );
}

export function getOpsIntakeReviewDrafts(
  data: OpsIntakeDataSet,
): ExtractionDraft[] {
  return data.extractionDrafts.filter(
    (draft) => draft.review_status === "PENDING_REVIEW",
  );
}

export function getOpsIntakeProjectionRowsByTab(
  data: OpsIntakeDataSet,
  tab: OpsIntakeProjectionTab,
): ProjectionRow[] {
  return data.projectionRows.filter((row) => row.tab === tab);
}

export function getOpsIntakeAuditTraceForThread(
  data: OpsIntakeDataSet,
  threadId: string,
): AuditTrace | undefined {
  return data.auditTraces.find((trace) => trace.thread_id === threadId);
}

export function getOpsIntakeActionsForThread(
  data: OpsIntakeDataSet,
  threadId: string,
): OpsAction[] {
  return data.actions.filter((action) => action.thread_id === threadId);
}

export function getOpsIntakeThreadById(
  data: OpsIntakeDataSet,
  threadId: string,
): OperationalThread | undefined {
  return data.threads.find((thread) => thread.id === threadId);
}

export function getOpsIntakeMessagesForThread(
  data: OpsIntakeDataSet,
  threadId: string,
): RawMessage[] {
  return data.rawMessages.filter((message) => message.thread_id === threadId);
}

export function getOpsIntakeDraftsForThread(
  data: OpsIntakeDataSet,
  threadId: string,
): ExtractionDraft[] {
  return data.extractionDrafts.filter(
    (draft) => draft.thread_id === threadId,
  );
}

export function getOpsIntakeProjectionRowsForThread(
  data: OpsIntakeDataSet,
  threadId: string,
): ProjectionRow[] {
  return data.projectionRows.filter((row) => row.thread_id === threadId);
}

export function getOpsIntakeThreadsByDomain(
  data: OpsIntakeDataSet,
  domain: OpsIntakeDomain,
): OperationalThread[] {
  return data.threads.filter((thread) => thread.domain === domain);
}

export function getOpsIntakeSummary(data: OpsIntakeDataSet): OpsIntakeSummary {
  return {
    totalThreads: data.threads.length,
    totalMessages: data.rawMessages.length,
    reviewRequired: data.threads.filter(
      (thread) => thread.lifecycle_state === "REVIEW_REQUIRED",
    ).length,
    projected: data.projectionRows.filter(
      (row) => row.lifecycle_state === "PROJECTED",
    ).length,
    failed: data.threads.filter((thread) => thread.lifecycle_state === "FAILED")
      .length,
    critical: data.threads.filter((thread) => thread.priority === "critical")
      .length,
  };
}

export function getOpsIntakeLifecycleLabel(
  lifecycleState: OpsIntakeLifecycleState,
): string {
  switch (lifecycleState) {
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
      return "Unknown";
  }
}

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

export function getDefaultOpsIntakeThreadId(
  data: OpsIntakeDataSet,
): string | undefined {
  return getOpsIntakeThreads(data)[0]?.id;
}