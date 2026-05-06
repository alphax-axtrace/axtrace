// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/demo/opsIntakeDemoData.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Demo data contract for the Ops Intake workspace.
//
// Responsibilities:
// - provide backend-free mock operational data for MVP 1
// - support WhatsApp Inbox, AI Review Table, Projection Tabs, Action Center,
//   and Audit Replay Panel
// - cover scheduler, claims, payroll, attendance, and operations examples
// - demonstrate confidence levels, lifecycle states, review states, and
//   projection states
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
// - ADD: Ops Intake MVP 1 demo actors
// - ADD: demo raw operational messages
// - ADD: demo AI extraction drafts
// - ADD: demo projection rows for scheduler, claims, payroll, and attendance
// - ADD: demo audit traces for raw → AI → rules → review → projection
// - ADD: demo action center items
// - KEEP: additive-only; does not touch scheduler_v2 or scheduler logic
// ==============================================================================

import type {
  AuditTrace,
  ExtractionDraft,
  OpsAction,
  OpsIntakeActor,
  OperationalThread,
  ProjectionRow,
  RawMessage,
} from "../types";

export const opsIntakeDemoActors: Record<string, OpsIntakeActor> = {
  eugene: {
    id: "actor_eugene",
    name: "Eugene",
    type: "owner",
    role: "Owner",
  },
  bea: {
    id: "actor_bea",
    name: "Bea",
    type: "ops",
    role: "Operations",
  },
  kasen: {
    id: "actor_kasen",
    name: "Kasen",
    type: "supervisor",
    role: "Supervisor",
  },
  heng: {
    id: "actor_heng",
    name: "Heng",
    type: "supervisor",
    role: "Supervisor",
  },
  savindu: {
    id: "actor_savindu",
    name: "Savindu",
    type: "worker",
    role: "Part-time Worker",
  },
  ai: {
    id: "actor_ai",
    name: "Ops Intake AI",
    type: "ai",
    role: "Extraction Assistant",
  },
  system: {
    id: "actor_system",
    name: "AxTrace System",
    type: "system",
    role: "System",
  },
};

export const opsIntakeDemoRawMessages: RawMessage[] = [
  {
    id: "raw_sched_001",
    thread_id: "thread_sched_001",
    channel: "whatsapp",
    domain: "scheduler",
    sender: opsIntakeDemoActors.kasen,
    received_at: "2026-05-06T09:15:00+08:00",
    source_text:
      "Savindu can work Friday night at Saboten Millenia. He said OK for 6pm to 10pm.",
    normalized_text:
      "Savindu is available for Friday night at Saboten Millenia from 18:00 to 22:00.",
    language: "en",
    priority: "high",
    capture_status: "EXTRACTED",
    lifecycle_state: "REVIEW_REQUIRED",
    tags: ["availability", "part-time", "schedule"],
  },
  {
    id: "raw_claim_001",
    thread_id: "thread_claim_001",
    channel: "whatsapp",
    domain: "claims",
    sender: opsIntakeDemoActors.heng,
    received_at: "2026-05-06T10:05:00+08:00",
    source_text:
      "Worker sent taxi receipt $18.50 for late night closing yesterday. Need check claim.",
    normalized_text:
      "Taxi claim submitted for $18.50 for late night closing on previous day.",
    language: "en",
    priority: "medium",
    capture_status: "EXTRACTED",
    lifecycle_state: "REVIEW_REQUIRED",
    tags: ["claim", "taxi", "receipt"],
  },
  {
    id: "raw_payroll_001",
    thread_id: "thread_payroll_001",
    channel: "whatsapp",
    domain: "payroll",
    sender: opsIntakeDemoActors.bea,
    received_at: "2026-05-06T11:20:00+08:00",
    source_text:
      "Training day for new PT should be paid at $5/hr instead of normal $10/hr.",
    normalized_text:
      "Training day pay rate should be 5 SGD per hour instead of 10 SGD per hour.",
    language: "en",
    priority: "high",
    capture_status: "EXTRACTED",
    lifecycle_state: "REVIEW_REQUIRED",
    tags: ["payroll", "training", "rate"],
  },
  {
    id: "raw_attendance_001",
    thread_id: "thread_attendance_001",
    channel: "whatsapp",
    domain: "attendance",
    sender: opsIntakeDemoActors.kasen,
    received_at: "2026-05-06T12:10:00+08:00",
    source_text:
      "One worker no response for tonight shift. Need mark as no response first, don't auto replace yet.",
    normalized_text:
      "Worker has not responded for tonight shift. Mark as no response. No auto replacement.",
    language: "en",
    priority: "critical",
    capture_status: "EXTRACTED",
    lifecycle_state: "REVIEW_REQUIRED",
    tags: ["attendance", "no-response", "shift"],
  },
  {
    id: "raw_ops_001",
    thread_id: "thread_ops_001",
    channel: "whatsapp",
    domain: "operations",
    sender: opsIntakeDemoActors.eugene,
    received_at: "2026-05-06T13:00:00+08:00",
    source_text:
      "For pilot, keep part-time scheduling only. No payroll automation yet.",
    normalized_text:
      "Pilot scope confirmed: part-time scheduling only. Payroll automation excluded.",
    language: "en",
    priority: "high",
    capture_status: "CAPTURED",
    lifecycle_state: "CAPTURED",
    tags: ["pilot", "scope", "decision"],
  },
];

export const opsIntakeDemoExtractionDrafts: ExtractionDraft[] = [
  {
    id: "extract_sched_001",
    raw_message_id: "raw_sched_001",
    thread_id: "thread_sched_001",
    domain: "scheduler",
    suggested_intent: "worker_availability_update",
    summary:
      "Savindu is available for Friday night shift at Saboten Millenia from 18:00 to 22:00.",
    fields: [
      {
        key: "worker",
        label: "Worker",
        value: "Savindu",
        confidence: 0.96,
        confidence_level: "high",
        editable: true,
        required: true,
      },
      {
        key: "outlet",
        label: "Outlet",
        value: "Saboten Millenia",
        confidence: 0.93,
        confidence_level: "high",
        editable: true,
        required: true,
      },
      {
        key: "shift_time",
        label: "Shift Time",
        value: "18:00-22:00",
        confidence: 0.9,
        confidence_level: "high",
        editable: true,
        required: true,
      },
      {
        key: "availability_status",
        label: "Availability",
        value: "available",
        confidence: 0.97,
        confidence_level: "high",
        editable: true,
        required: true,
      },
    ],
    confidence: 0.94,
    confidence_level: "high",
    capture_status: "EXTRACTED",
    review_status: "PENDING_REVIEW",
    lifecycle_state: "REVIEW_REQUIRED",
    extracted_at: "2026-05-06T09:16:00+08:00",
  },
  {
    id: "extract_claim_001",
    raw_message_id: "raw_claim_001",
    thread_id: "thread_claim_001",
    domain: "claims",
    suggested_intent: "transport_claim_review",
    summary:
      "Taxi claim submitted for late night closing. Amount detected as $18.50.",
    fields: [
      {
        key: "claim_type",
        label: "Claim Type",
        value: "Taxi",
        confidence: 0.91,
        confidence_level: "high",
        editable: true,
        required: true,
      },
      {
        key: "amount",
        label: "Amount",
        value: "18.50",
        confidence: 0.88,
        confidence_level: "medium",
        editable: true,
        required: true,
      },
      {
        key: "reason",
        label: "Reason",
        value: "Late night closing",
        confidence: 0.82,
        confidence_level: "medium",
        editable: true,
        required: true,
      },
    ],
    confidence: 0.87,
    confidence_level: "medium",
    capture_status: "EXTRACTED",
    review_status: "PENDING_REVIEW",
    lifecycle_state: "REVIEW_REQUIRED",
    extracted_at: "2026-05-06T10:06:00+08:00",
  },
  {
    id: "extract_payroll_001",
    raw_message_id: "raw_payroll_001",
    thread_id: "thread_payroll_001",
    domain: "payroll",
    suggested_intent: "training_rate_rule",
    summary:
      "Training day rate should be $5/hr instead of normal $10/hr. Requires payroll rule review.",
    fields: [
      {
        key: "pay_category",
        label: "Pay Category",
        value: "Training Day",
        confidence: 0.92,
        confidence_level: "high",
        editable: true,
        required: true,
      },
      {
        key: "training_rate",
        label: "Training Rate",
        value: "5",
        confidence: 0.9,
        confidence_level: "high",
        editable: true,
        required: true,
      },
      {
        key: "normal_rate",
        label: "Normal Rate",
        value: "10",
        confidence: 0.89,
        confidence_level: "medium",
        editable: true,
        required: true,
      },
    ],
    confidence: 0.9,
    confidence_level: "high",
    capture_status: "EXTRACTED",
    review_status: "PENDING_REVIEW",
    lifecycle_state: "REVIEW_REQUIRED",
    extracted_at: "2026-05-06T11:21:00+08:00",
  },
  {
    id: "extract_attendance_001",
    raw_message_id: "raw_attendance_001",
    thread_id: "thread_attendance_001",
    domain: "attendance",
    suggested_intent: "no_response_tracking",
    summary:
      "A worker has not responded for tonight shift. Mark as no response without auto replacement.",
    fields: [
      {
        key: "attendance_status",
        label: "Attendance Status",
        value: "No Response",
        confidence: 0.86,
        confidence_level: "medium",
        editable: true,
        required: true,
      },
      {
        key: "auto_replace",
        label: "Auto Replace",
        value: "No",
        confidence: 0.95,
        confidence_level: "high",
        editable: true,
        required: true,
      },
      {
        key: "shift_scope",
        label: "Shift Scope",
        value: "Tonight shift",
        confidence: 0.72,
        confidence_level: "medium",
        editable: true,
        required: true,
      },
    ],
    confidence: 0.84,
    confidence_level: "medium",
    capture_status: "EXTRACTED",
    review_status: "PENDING_REVIEW",
    lifecycle_state: "REVIEW_REQUIRED",
    extracted_at: "2026-05-06T12:11:00+08:00",
  },
];

export const opsIntakeDemoProjectionRows: ProjectionRow[] = [
  {
    id: "projection_sched_001",
    thread_id: "thread_sched_001",
    raw_message_ids: ["raw_sched_001"],
    extraction_ids: ["extract_sched_001"],
    tab: "scheduler",
    domain: "scheduler",
    title: "Savindu available for Friday night",
    description:
      "Potential assignment update for Saboten Millenia, 18:00-22:00.",
    owner: "Kasen",
    outlet: "Saboten Millenia",
    worker: "Savindu",
    date: "2026-05-08",
    status_label: "Pending Review",
    lifecycle_state: "REVIEW_REQUIRED",
    review_status: "PENDING_REVIEW",
    projection_status: "NOT_PROJECTED",
    source_count: 1,
    last_updated_at: "2026-05-06T09:16:00+08:00",
  },
  {
    id: "projection_claim_001",
    thread_id: "thread_claim_001",
    raw_message_ids: ["raw_claim_001"],
    extraction_ids: ["extract_claim_001"],
    tab: "claims",
    domain: "claims",
    title: "Taxi claim requires review",
    description: "Taxi claim for late night closing.",
    owner: "Heng",
    amount: "18.50",
    status_label: "Pending Review",
    lifecycle_state: "REVIEW_REQUIRED",
    review_status: "PENDING_REVIEW",
    projection_status: "NOT_PROJECTED",
    source_count: 1,
    last_updated_at: "2026-05-06T10:06:00+08:00",
  },
  {
    id: "projection_payroll_001",
    thread_id: "thread_payroll_001",
    raw_message_ids: ["raw_payroll_001"],
    extraction_ids: ["extract_payroll_001"],
    tab: "payroll",
    domain: "payroll",
    title: "Training rate rule detected",
    description: "Training day rate detected as $5/hr.",
    owner: "Bea",
    amount: "5/hr",
    status_label: "Rule Review Needed",
    lifecycle_state: "REVIEW_REQUIRED",
    review_status: "PENDING_REVIEW",
    projection_status: "NOT_PROJECTED",
    source_count: 1,
    last_updated_at: "2026-05-06T11:21:00+08:00",
  },
  {
    id: "projection_attendance_001",
    thread_id: "thread_attendance_001",
    raw_message_ids: ["raw_attendance_001"],
    extraction_ids: ["extract_attendance_001"],
    tab: "attendance",
    domain: "attendance",
    title: "No response case",
    description: "Worker no response for tonight shift. Auto replacement disabled.",
    owner: "Kasen",
    date: "2026-05-06",
    status_label: "No Response",
    lifecycle_state: "REVIEW_REQUIRED",
    review_status: "PENDING_REVIEW",
    projection_status: "NOT_PROJECTED",
    source_count: 1,
    last_updated_at: "2026-05-06T12:11:00+08:00",
  },
];

export const opsIntakeDemoAuditTraces: AuditTrace[] = [
  {
    id: "audit_sched_001",
    thread_id: "thread_sched_001",
    raw_message_id: "raw_sched_001",
    extraction_id: "extract_sched_001",
    projection_id: "projection_sched_001",
    title: "Scheduler intake trace",
    steps: [
      {
        id: "audit_sched_raw",
        label: "Raw Message",
        description: "WhatsApp message captured from supervisor.",
        status: "done",
        timestamp: "2026-05-06T09:15:00+08:00",
        actor: opsIntakeDemoActors.kasen,
      },
      {
        id: "audit_sched_ai",
        label: "AI Extraction",
        description: "Worker, outlet, shift time, and availability extracted.",
        status: "done",
        timestamp: "2026-05-06T09:16:00+08:00",
        actor: opsIntakeDemoActors.ai,
      },
      {
        id: "audit_sched_rules",
        label: "Rules Validation",
        description: "Waiting for future scheduler rule validation.",
        status: "pending",
        actor: opsIntakeDemoActors.system,
      },
      {
        id: "audit_sched_review",
        label: "Human Review",
        description: "Pending approval by operations user.",
        status: "current",
      },
      {
        id: "audit_sched_projection",
        label: "Projection",
        description: "Not projected into scheduler until approved.",
        status: "pending",
      },
    ],
  },
  {
    id: "audit_claim_001",
    thread_id: "thread_claim_001",
    raw_message_id: "raw_claim_001",
    extraction_id: "extract_claim_001",
    projection_id: "projection_claim_001",
    title: "Claims intake trace",
    steps: [
      {
        id: "audit_claim_raw",
        label: "Raw Message",
        description: "Taxi claim message captured from WhatsApp.",
        status: "done",
        timestamp: "2026-05-06T10:05:00+08:00",
        actor: opsIntakeDemoActors.heng,
      },
      {
        id: "audit_claim_ai",
        label: "AI Extraction",
        description: "Claim type, amount, and reason extracted.",
        status: "done",
        timestamp: "2026-05-06T10:06:00+08:00",
        actor: opsIntakeDemoActors.ai,
      },
      {
        id: "audit_claim_rules",
        label: "Rules Validation",
        description: "Receipt and claim policy validation not connected yet.",
        status: "pending",
        actor: opsIntakeDemoActors.system,
      },
      {
        id: "audit_claim_review",
        label: "Human Review",
        description: "Pending claim review.",
        status: "current",
      },
      {
        id: "audit_claim_projection",
        label: "Projection",
        description: "Not projected into claims module until approved.",
        status: "pending",
      },
    ],
  },
  {
    id: "audit_payroll_001",
    thread_id: "thread_payroll_001",
    raw_message_id: "raw_payroll_001",
    extraction_id: "extract_payroll_001",
    projection_id: "projection_payroll_001",
    title: "Payroll intake trace",
    steps: [
      {
        id: "audit_payroll_raw",
        label: "Raw Message",
        description: "Payroll rule note captured from WhatsApp.",
        status: "done",
        timestamp: "2026-05-06T11:20:00+08:00",
        actor: opsIntakeDemoActors.bea,
      },
      {
        id: "audit_payroll_ai",
        label: "AI Extraction",
        description: "Training rate and normal rate extracted.",
        status: "done",
        timestamp: "2026-05-06T11:21:00+08:00",
        actor: opsIntakeDemoActors.ai,
      },
      {
        id: "audit_payroll_rules",
        label: "Rules Validation",
        description: "Employment and permit rules are not connected in MVP 1.",
        status: "pending",
        actor: opsIntakeDemoActors.system,
      },
      {
        id: "audit_payroll_review",
        label: "Human Review",
        description: "Pending payroll rule confirmation.",
        status: "current",
      },
      {
        id: "audit_payroll_projection",
        label: "Projection",
        description: "Not committed into payroll rules.",
        status: "pending",
      },
    ],
  },
  {
    id: "audit_attendance_001",
    thread_id: "thread_attendance_001",
    raw_message_id: "raw_attendance_001",
    extraction_id: "extract_attendance_001",
    projection_id: "projection_attendance_001",
    title: "Attendance intake trace",
    steps: [
      {
        id: "audit_attendance_raw",
        label: "Raw Message",
        description: "No response case captured from WhatsApp.",
        status: "done",
        timestamp: "2026-05-06T12:10:00+08:00",
        actor: opsIntakeDemoActors.kasen,
      },
      {
        id: "audit_attendance_ai",
        label: "AI Extraction",
        description: "No response status extracted.",
        status: "done",
        timestamp: "2026-05-06T12:11:00+08:00",
        actor: opsIntakeDemoActors.ai,
      },
      {
        id: "audit_attendance_rules",
        label: "Rules Validation",
        description: "Auto replacement is blocked by pilot rule.",
        status: "blocked",
        actor: opsIntakeDemoActors.system,
      },
      {
        id: "audit_attendance_review",
        label: "Human Review",
        description: "Pending operations confirmation.",
        status: "current",
      },
      {
        id: "audit_attendance_projection",
        label: "Projection",
        description: "Not projected into attendance module until approved.",
        status: "pending",
      },
    ],
  },
];

export const opsIntakeDemoActions: OpsAction[] = [
  {
    id: "action_sched_001",
    thread_id: "thread_sched_001",
    label: "Prepare scheduler update",
    description: "Review and prepare this availability update for scheduler.",
    domain: "scheduler",
    status: "NOT_READY",
    blocked_reason: "Human review required before projection.",
    target_channel: "system",
  },
  {
    id: "action_claim_001",
    thread_id: "thread_claim_001",
    label: "Request receipt confirmation",
    description: "Future WhatsApp follow-up to confirm taxi receipt details.",
    domain: "claims",
    status: "BLOCKED",
    blocked_reason: "Outbound WhatsApp is intentionally disabled in MVP 1.",
    target_channel: "whatsapp",
  },
  {
    id: "action_payroll_001",
    thread_id: "thread_payroll_001",
    label: "Prepare payroll rule review",
    description: "Flag training day rate for manual payroll policy review.",
    domain: "payroll",
    status: "READY",
    target_channel: "manual",
  },
  {
    id: "action_attendance_001",
    thread_id: "thread_attendance_001",
    label: "Mark no response",
    description: "Prepare no-response status without auto replacement.",
    domain: "attendance",
    status: "NOT_READY",
    blocked_reason: "Human review required.",
    target_channel: "system",
  },
];

export const opsIntakeDemoThreads: OperationalThread[] = [
  {
    id: "thread_sched_001",
    title: "Savindu Friday night availability",
    domain: "scheduler",
    priority: "high",
    participants: [
      opsIntakeDemoActors.kasen,
      opsIntakeDemoActors.savindu,
      opsIntakeDemoActors.bea,
    ],
    raw_messages: opsIntakeDemoRawMessages.filter(
      (message) => message.thread_id === "thread_sched_001",
    ),
    extraction_drafts: opsIntakeDemoExtractionDrafts.filter(
      (draft) => draft.thread_id === "thread_sched_001",
    ),
    projection_rows: opsIntakeDemoProjectionRows.filter(
      (row) => row.thread_id === "thread_sched_001",
    ),
    audit_traces: opsIntakeDemoAuditTraces.filter(
      (trace) => trace.thread_id === "thread_sched_001",
    ),
    lifecycle_state: "REVIEW_REQUIRED",
    created_at: "2026-05-06T09:15:00+08:00",
    updated_at: "2026-05-06T09:16:00+08:00",
  },
  {
    id: "thread_claim_001",
    title: "Taxi receipt claim",
    domain: "claims",
    priority: "medium",
    participants: [opsIntakeDemoActors.heng, opsIntakeDemoActors.bea],
    raw_messages: opsIntakeDemoRawMessages.filter(
      (message) => message.thread_id === "thread_claim_001",
    ),
    extraction_drafts: opsIntakeDemoExtractionDrafts.filter(
      (draft) => draft.thread_id === "thread_claim_001",
    ),
    projection_rows: opsIntakeDemoProjectionRows.filter(
      (row) => row.thread_id === "thread_claim_001",
    ),
    audit_traces: opsIntakeDemoAuditTraces.filter(
      (trace) => trace.thread_id === "thread_claim_001",
    ),
    lifecycle_state: "REVIEW_REQUIRED",
    created_at: "2026-05-06T10:05:00+08:00",
    updated_at: "2026-05-06T10:06:00+08:00",
  },
  {
    id: "thread_payroll_001",
    title: "Training day payroll rule",
    domain: "payroll",
    priority: "high",
    participants: [opsIntakeDemoActors.bea, opsIntakeDemoActors.eugene],
    raw_messages: opsIntakeDemoRawMessages.filter(
      (message) => message.thread_id === "thread_payroll_001",
    ),
    extraction_drafts: opsIntakeDemoExtractionDrafts.filter(
      (draft) => draft.thread_id === "thread_payroll_001",
    ),
    projection_rows: opsIntakeDemoProjectionRows.filter(
      (row) => row.thread_id === "thread_payroll_001",
    ),
    audit_traces: opsIntakeDemoAuditTraces.filter(
      (trace) => trace.thread_id === "thread_payroll_001",
    ),
    lifecycle_state: "REVIEW_REQUIRED",
    created_at: "2026-05-06T11:20:00+08:00",
    updated_at: "2026-05-06T11:21:00+08:00",
  },
  {
    id: "thread_attendance_001",
    title: "No response case",
    domain: "attendance",
    priority: "critical",
    participants: [opsIntakeDemoActors.kasen, opsIntakeDemoActors.bea],
    raw_messages: opsIntakeDemoRawMessages.filter(
      (message) => message.thread_id === "thread_attendance_001",
    ),
    extraction_drafts: opsIntakeDemoExtractionDrafts.filter(
      (draft) => draft.thread_id === "thread_attendance_001",
    ),
    projection_rows: opsIntakeDemoProjectionRows.filter(
      (row) => row.thread_id === "thread_attendance_001",
    ),
    audit_traces: opsIntakeDemoAuditTraces.filter(
      (trace) => trace.thread_id === "thread_attendance_001",
    ),
    lifecycle_state: "REVIEW_REQUIRED",
    created_at: "2026-05-06T12:10:00+08:00",
    updated_at: "2026-05-06T12:11:00+08:00",
  },
];

export const opsIntakeDemoData = {
  actors: opsIntakeDemoActors,
  rawMessages: opsIntakeDemoRawMessages,
  extractionDrafts: opsIntakeDemoExtractionDrafts,
  projectionRows: opsIntakeDemoProjectionRows,
  auditTraces: opsIntakeDemoAuditTraces,
  actions: opsIntakeDemoActions,
  threads: opsIntakeDemoThreads,
};