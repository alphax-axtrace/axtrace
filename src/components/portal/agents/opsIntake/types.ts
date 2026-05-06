// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/types.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Shared frontend runtime contracts for Ops Intake workspace.
//
// Responsibilities:
// - define extraction draft contract
// - define review / projection / lifecycle states
// - define AI governance runtime types
// - define tenant-safe frontend runtime contract
// - support Inbox → Review → Projection → Action → Replay continuity
// - keep all Ops Intake runtime sections type-safe
//
// Non-responsibilities:
// - no backend schema definition
// - no DynamoDB schema
// - no Twilio schema
// - no Dify schema
// - no persistence model
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - ADD: tenant_id to ExtractionDraft
// - ADD: priority to ExtractionDraft
// - ADD: source_channel runtime type
// - ADD: reviewed_by / reviewed_at governance fields
// - ADD: source metadata fields for replay readiness
// - KEEP: frontend-only runtime contract
// - KEEP: backward-compatible optional fields where possible
// ==============================================================================

export type OpsIntakeDomain =
  | "scheduler"
  | "claims"
  | "payroll"
  | "attendance"
  | "operations";

export type OpsIntakeSourceChannel =
  | "whatsapp"
  | "manual"
  | "upload"
  | "system";

export type OpsIntakeCaptureStatus =
  | "CAPTURED"
  | "EXTRACTED"
  | "FAILED";

export type OpsIntakeReviewStatus =
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "NEEDS_CLARIFICATION";

export type OpsIntakeLifecycleState =
  | "CAPTURED"
  | "EXTRACTED"
  | "REVIEW_REQUIRED"
  | "APPROVED"
  | "COMMITTED"
  | "PROJECTED"
  | "FAILED";

export type OpsIntakeProjectionStatus =
  | "NOT_PROJECTED"
  | "PROJECTED";

export type OpsIntakeProjectionTab =
  | "all"
  | "scheduler"
  | "attendance"
  | "payroll"
  | "claims"
  | "operations";

export type OpsIntakeActionStatus =
  | "NOT_READY"
  | "READY"
  | "SENT"
  | "BLOCKED"
  | "SKIPPED";

export type OpsIntakeConfidenceLevel =
  | "high"
  | "medium"
  | "low";

export type OpsIntakePriority =
  | "critical"
  | "high"
  | "medium"
  | "low";

export interface ExtractionField {
  key: string;
  label: string;
  value: string;
  editable: boolean;
  required: boolean;
  confidence: number;
  confidence_level: OpsIntakeConfidenceLevel;
}

export interface ExtractionDraft {
  id: string;

  tenant_id: string;

  raw_message_id: string;
  thread_id: string;

  source_channel: OpsIntakeSourceChannel;
  source_sender?: string;
  source_timestamp?: string;

  domain: OpsIntakeDomain;
  priority: OpsIntakePriority;

  suggested_intent: string;
  summary: string;

  fields: ExtractionField[];

  confidence: number;
  confidence_level: OpsIntakeConfidenceLevel;

  capture_status: OpsIntakeCaptureStatus;
  review_status: OpsIntakeReviewStatus;
  lifecycle_state: OpsIntakeLifecycleState;

  extracted_at: string;

  projection_status?: OpsIntakeProjectionStatus;
  action_status?: OpsIntakeActionStatus;

  assigned_reviewer?: string;
  reviewed_by?: string;
  reviewed_at?: string;

  escalation_reason?: string;

  replay_available?: boolean;
  audit_reference_id?: string;
}

export interface ProjectionRow {
  id: string;

  tab: OpsIntakeProjectionTab;
  domain: OpsIntakeDomain;

  thread_id: string;
  source_thread_id?: string;
  source_draft_id?: string;
  source_count: number;

  title: string;
  description: string;

  review_status: OpsIntakeReviewStatus;
  projection_status: OpsIntakeProjectionStatus;
  lifecycle_state: OpsIntakeLifecycleState;

  status?: OpsIntakeProjectionStatus;
  status_label: string;

  priority?: OpsIntakePriority;

  owner?: string;
  worker?: string;
  outlet?: string;
  date?: string;
  amount?: string;

  created_at?: string;
  last_updated_at: string;
}

export interface RawMessageSender {
  name: string;
  role: string;
  type: "worker" | "supervisor" | "manager" | "finance" | "system";
}

export interface RawMessageTag {
  label: string;
  tone?: "blue" | "red" | "orange" | "amber" | "green" | "slate";
}

export interface RawMessage {
  id: string;
  thread_id: string;
  domain: OpsIntakeDomain;
  sender: RawMessageSender;
  channel: OpsIntakeSourceChannel;
  source_text: string;
  received_at: string;
  lifecycle_state: OpsIntakeLifecycleState;
  priority: OpsIntakePriority;
  tags: RawMessageTag[];
  status?: OpsIntakeCaptureStatus;
}

export interface OpsAction {
  id: string;
  thread_id: string;
  domain: OpsIntakeDomain;
  label: string;
  title: string;
  description: string;
  status: OpsIntakeActionStatus;
  priority: OpsIntakePriority;
  target_channel: "whatsapp" | "manual" | "internal" | "email";
  owner?: string;
  due_at?: string;
  source_thread_id?: string;
  source_draft_id?: string;
  blocked_reason?: string;
}