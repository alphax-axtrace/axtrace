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
// 2026-05-06
// - REBUILD: centralized Ops Intake runtime types
// - ADD: extraction draft governance contract
// - ADD: review / lifecycle / projection statuses
// - ADD: confidence / priority / action status enums
// - KEEP: frontend-only runtime contract
// ==============================================================================

export type OpsIntakeDomain =
  | "scheduler"
  | "claims"
  | "payroll"
  | "attendance"
  | "operations";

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

  projection_status?: OpsIntakeProjectionStatus;

  action_status?: OpsIntakeActionStatus;

  assigned_reviewer?: string;

  escalation_reason?: string;

  replay_available?: boolean;

  audit_reference_id?: string;
}