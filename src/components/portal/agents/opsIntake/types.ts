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
// - define Projection Intelligence runtime contracts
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
// - ADD: Projection Intelligence runtime contracts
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

export interface OpsActionQueueItem {
  id: string;
  action_id: string;
  title: string;
  subtitle: string;
  domain: OpsIntakeDomain;
  priority: OpsIntakePriority;
  status: OpsIntakeActionStatus;
  owner?: string;
  due_label: string;
  age_label: string;
  selected: boolean;
  source_thread_id: string;
  source_draft_id?: string;
}

export interface OpsActionTimelineEntry {
  id: string;
  label: string;
  description: string;
  timestamp_label: string;
  actor: string;
  tone: "red" | "orange" | "blue" | "green" | "slate";
}

export interface OpsSuggestedAction {
  id: string;
  title: string;
  description: string;
  recommended_message: string;
  target_channel: "whatsapp" | "manual" | "internal" | "email";
  confidence_percent: number;
}

export interface OpsRelatedDocument {
  id: string;
  title: string;
  subtitle: string;
  type: "pdf" | "image" | "message" | "record";
}

export interface OpsActionThreadContext {
  thread_id: string;
  title: string;
  summary: string;
  last_message: string;
  expected_reply: string;
  alert_text: string;
}

export interface OpsActionWorkspaceModel {
  queue: OpsActionQueueItem[];
  selected_action?: OpsAction;
  thread_context?: OpsActionThreadContext;
  suggested_action?: OpsSuggestedAction;
  timeline: OpsActionTimelineEntry[];
  related_documents: OpsRelatedDocument[];
  notes_enabled: boolean;
}

// ------------------------------------------------------------------------------
// PROJECTION INTELLIGENCE RUNTIME CONTRACTS
// ------------------------------------------------------------------------------

export type ProjectionSeverity = OpsIntakePriority;

export interface ImpactDomainSummary {
  id: OpsIntakeDomain;
  label: string;
  description: string;
  count: number;
  severity: ProjectionSeverity;
  active: boolean;
}

export interface ProjectionImpactFlowNode {
  id: string;
  domain: OpsIntakeDomain;
  title: string;
  description: string;
  severity: ProjectionSeverity;
  confidence: number;
  source_draft_id: string;
  thread_id: string;
  lifecycle_state: OpsIntakeLifecycleState;
  review_status: OpsIntakeReviewStatus;
  projection_status: OpsIntakeProjectionStatus;
}

export interface ProjectionImpactSummary {
  title: string;
  description: string;
  severity: ProjectionSeverity;
  source_count: number;
  review_status: OpsIntakeReviewStatus;
  projection_status: OpsIntakeProjectionStatus;
}

export interface AffectedWorkerImpact {
  id: string;
  worker: string;
  outlet: string;
  shift: string;
  risk: string;
  severity: ProjectionSeverity;
  age: string;
  source_draft_id: string;
}

export interface SchedulerImpactDetail {
  outlet: string;
  shift: string;
  position: string;
  required_staff: number;
  confirmed_staff: number;
  unfilled_slots: number;
  risk_summary: string;
  owner: string;
}

export interface CoverageSuggestion {
  id: string;
  worker: string;
  label: string;
  match_percent: number;
  availability: string;
  distance: string;
  ot_eligible: boolean;
  note: string;
}

export interface ImpactConfidenceSummary {
  confidence_percent: number;
  source_count: number;
  data_sources: string[];
  replay_ready: boolean;
  audit_reference_id?: string;
  calculated_at: string;
}

export interface ProjectionWorkspaceModel {
  active_domain: OpsIntakeDomain;
  impact_domains: ImpactDomainSummary[];
  flow_nodes: ProjectionImpactFlowNode[];
  impact_summary: ProjectionImpactSummary;
  affected_workers: AffectedWorkerImpact[];
  scheduler_impact: SchedulerImpactDetail;
  coverage_suggestions: CoverageSuggestion[];
  confidence: ImpactConfidenceSummary;
}

// ------------------------------------------------------------------------------
// AUDIT & REPLAY RUNTIME CONTRACTS
// ------------------------------------------------------------------------------

export type OpsReplayEventKind =
  | "message_received"
  | "ai_understood"
  | "information_extracted"
  | "rule_matched"
  | "followup_created"
  | "notification_sent"
  | "owner_assigned"
  | "task_opened"
  | "followup_sent";

export type OpsReplayActorType =
  | "worker"
  | "ai"
  | "rules"
  | "system"
  | "owner"
  | "user";

export interface OpsReplayThread {
  id: string;
  title: string;
  subtitle: string;
  worker: string;
  outlet: string;
  shift: string;
  status_label: string;
  status_tone: OpsIntakePriority;
  time_label: string;
  tags: string[];
  audit_reference_id?: string;
  selected: boolean;
}

export interface OpsReplayTimelineEvent {
  id: string;
  thread_id: string;
  kind: OpsReplayEventKind;
  actor_type: OpsReplayActorType;
  title: string;
  subtitle: string;
  timestamp_label: string;
  timestamp_detail: string;
  source_label: string;
  source_sub_label?: string;
  message?: string;
  metadata: Array<{ label: string; value: string }>;
  selected: boolean;
}

export interface OpsReplayEventDetail {
  id: string;
  title: string;
  timestamp: string;
  badge: string;
  what_happened: string;
  message_content?: string;
  from?: string;
  to?: string;
  thread_context: string;
  related_actions: string[];
}

export interface OpsReplayThreadSummary {
  current_status: string;
  impact: string;
  risk_level: string;
  sla: string;
  owner: string;
}

export interface OpsReplayWorkspaceModel {
  threads: OpsReplayThread[];
  selected_thread?: OpsReplayThread;
  timeline: OpsReplayTimelineEvent[];
  selected_event?: OpsReplayTimelineEvent;
  event_detail?: OpsReplayEventDetail;
  thread_summary?: OpsReplayThreadSummary;
}