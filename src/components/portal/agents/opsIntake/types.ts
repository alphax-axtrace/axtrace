// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/types.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Type contract for the Ops Intake workspace.
//
// Responsibilities:
// - model raw operational messages captured from WhatsApp/manual channels
// - model AI extraction drafts separately from human review decisions
// - model projection rows for Scheduler, Claims, Payroll, and Attendance tabs
// - model audit replay traces from raw message → AI → rules → review → projection
// - keep MVP 1 UI contract backend-free and demo-data friendly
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
// - ADD: Ops Intake MVP 1 UI contract types
// - ADD: raw message, extraction, review, projection, audit, and thread models
// - ADD: lifecycle statuses for capture, review, projection, and actions
// - KEEP: additive-only; does not touch scheduler_v2 or scheduler logic
// ==============================================================================

export type OpsIntakeDomain =
  | "scheduler"
  | "claims"
  | "payroll"
  | "attendance"
  | "operations";

export type OpsIntakeChannel =
  | "whatsapp"
  | "manual"
  | "system"
  | "import";

export type OpsIntakePriority = "low" | "medium" | "high" | "critical";

export type OpsIntakeCaptureStatus =
  | "CAPTURED"
  | "EXTRACTED"
  | "FAILED";

export type OpsIntakeReviewStatus =
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "NEEDS_CLARIFICATION";

export type OpsIntakeProjectionStatus =
  | "NOT_PROJECTED"
  | "PROJECTED"
  | "COMMITTED"
  | "FAILED";

export type OpsIntakeLifecycleState =
  | "CAPTURED"
  | "EXTRACTED"
  | "REVIEW_REQUIRED"
  | "APPROVED"
  | "COMMITTED"
  | "PROJECTED"
  | "FAILED";

export type OpsIntakeActionStatus =
  | "NOT_READY"
  | "READY"
  | "SENT"
  | "BLOCKED"
  | "SKIPPED";

export type OpsIntakeConfidenceLevel =
  | "low"
  | "medium"
  | "high";

export type OpsIntakeProjectionTab =
  | "scheduler"
  | "claims"
  | "payroll"
  | "attendance";

export type OpsIntakeActorType =
  | "worker"
  | "supervisor"
  | "ops"
  | "owner"
  | "system"
  | "ai";

export interface OpsIntakeActor {
  id: string;
  name: string;
  type: OpsIntakeActorType;
  phone?: string;
  role?: string;
}

export interface RawMessage {
  id: string;
  thread_id: string;
  channel: OpsIntakeChannel;
  domain: OpsIntakeDomain;
  sender: OpsIntakeActor;
  received_at: string;
  source_text: string;
  normalized_text?: string;
  language?: "en" | "zh-CN" | "ms-MY" | "mixed";
  priority: OpsIntakePriority;
  capture_status: OpsIntakeCaptureStatus;
  lifecycle_state: OpsIntakeLifecycleState;
  tags: string[];
}

export interface ExtractionField {
  key: string;
  label: string;
  value: string;
  original_value?: string;
  confidence: number;
  confidence_level: OpsIntakeConfidenceLevel;
  editable: boolean;
  required: boolean;
}

export interface ExtractionDraft {
  id: string;
  raw_message_id: string;
  thread_id: string;
  domain: OpsIntakeDomain;
  suggested_intent: string;
  summary: string;
  fields: ExtractionField[];
  confidence: number;
  confidence_level: OpsIntakeConfidenceLevel;
  capture_status: OpsIntakeCaptureStatus;
  review_status: OpsIntakeReviewStatus;
  lifecycle_state: OpsIntakeLifecycleState;
  extracted_at: string;
  reviewed_by?: OpsIntakeActor;
  reviewed_at?: string;
  reviewer_note?: string;
}

export interface ReviewDecision {
  id: string;
  extraction_id: string;
  decision: "approve" | "reject" | "clarify";
  decided_by: OpsIntakeActor;
  decided_at: string;
  note?: string;
}

export interface ProjectionRow {
  id: string;
  thread_id: string;
  raw_message_ids: string[];
  extraction_ids: string[];
  tab: OpsIntakeProjectionTab;
  domain: OpsIntakeDomain;
  title: string;
  description: string;
  owner?: string;
  outlet?: string;
  worker?: string;
  date?: string;
  amount?: string;
  status_label: string;
  lifecycle_state: OpsIntakeLifecycleState;
  review_status: OpsIntakeReviewStatus;
  projection_status: OpsIntakeProjectionStatus;
  source_count: number;
  last_updated_at: string;
}

export interface AuditTraceStep {
  id: string;
  label: string;
  description: string;
  status: "done" | "current" | "blocked" | "pending" | "failed";
  timestamp?: string;
  actor?: OpsIntakeActor;
}

export interface AuditTrace {
  id: string;
  thread_id: string;
  raw_message_id: string;
  extraction_id?: string;
  projection_id?: string;
  title: string;
  steps: AuditTraceStep[];
}

export interface OperationalThread {
  id: string;
  title: string;
  domain: OpsIntakeDomain;
  priority: OpsIntakePriority;
  participants: OpsIntakeActor[];
  raw_messages: RawMessage[];
  extraction_drafts: ExtractionDraft[];
  projection_rows: ProjectionRow[];
  audit_traces: AuditTrace[];
  lifecycle_state: OpsIntakeLifecycleState;
  created_at: string;
  updated_at: string;
}

export interface OpsAction {
  id: string;
  thread_id: string;
  label: string;
  description: string;
  domain: OpsIntakeDomain;
  status: OpsIntakeActionStatus;
  blocked_reason?: string;
  target_channel?: OpsIntakeChannel;
}