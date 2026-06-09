// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/demo/opsIntakeDemoData.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Centralized demo runtime data for Ops Intake workspace.
//
// Responsibilities:
// - provide WhatsApp inbox demo threads
// - provide ExtractionDraft[] as runtime source of truth
// - provide tenant-aware Projection demo display data
// - support Inbox → Review → Inspector → Projection runtime continuity
// - keep legacy AI Review rows temporarily for staged migration safety
//
// Non-responsibilities:
// - no backend integration
// - no Twilio execution
// - no Dify execution
// - no persistence
// - no selector derivation logic
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - ADD: tenant-safe ExtractionDraft demo data
// - ADD: source_channel / source_sender / source_timestamp demo fields
// - ADD: priority / projection_status / action_status demo fields
// - ADD: reviewer / audit / replay demo fields
// - ADD: ProjectionScreenshotModel demo data
// - ADD: tenant-aware projection demo data for infinix / alphaxtec / demo
// - ADD: getOpsProjectionDemoDataByTenant()
// - ADD: projectionDemoData to OpsIntakeDemoRuntime
// - FIX: move projection display data out of selectors.ts
// - KEEP: legacy rows temporarily for staged regression safety
// ==============================================================================

import type { ExtractionDraft } from "../types";

export type OpsThreadStatus =
  | "critical"
  | "pending"
  | "reviewed"
  | "escalated";

export type OpsRiskLevel = "High" | "Medium" | "Low";

export type OpsChatMessage = {
  id: string;
  sender: string;
  time: string;
  text: string;
  side: "left" | "right";
  compact?: boolean;
};

export type OpsInboxThread = {
  id: string;
  title: string;
  subtitle: string;
  outlet: string;
  time: string;
  status: OpsThreadStatus;
  statusLabel: string;
  tags: string[];
  intent: string;
  worker: string;
  shift: string;
  impact: string;
  confidence: number;
  riskLevel: OpsRiskLevel;
  alertText: string;
  expectedReply: string;
  messages: OpsChatMessage[];
};

export type OpsInboxFilter = {
  label: string;
  value: string;
  active: boolean;
};

export type ProjectionScreenshotSeverity =
  | "critical"
  | "high"
  | "medium"
  | "low";

export type ProjectionScreenshotDomain = {
  id: "scheduler" | "claims" | "payroll" | "attendance";
  label: string;
  subtitle: string;
  count: number;
  severity: ProjectionScreenshotSeverity;
};

export type ProjectionScreenshotFlowNode = {
  id: string;
  label: string;
  title: string;
  lines: string[];
  severity: ProjectionScreenshotSeverity;
};

export type ProjectionScreenshotAffectedWorker = {
  id: string;
  name: string;
  role: string;
  status: string;
  age: string;
};

export type ProjectionScreenshotSchedulerDetail = {
  title: string;
  outlet: string;
  shift: string;
  position: string;
  required: number;
  confirmed: number;
  unfilled: number;
};

export type ProjectionScreenshotCoverageSuggestion = {
  id: string;
  name: string;
  status: string;
  badge: string;
  match: number;
};

export type ProjectionScreenshotConfidence = {
  percent: number;
  sources: string[];
  calculatedLabel: string;
};

export type ProjectionScreenshotModel = {
  domains: ProjectionScreenshotDomain[];
  flowNodes: ProjectionScreenshotFlowNode[];
  impactSummary: string;
  affectedWorkers: ProjectionScreenshotAffectedWorker[];
  schedulerDetail: ProjectionScreenshotSchedulerDetail;
  coverageSuggestion: ProjectionScreenshotCoverageSuggestion;
  confidence: ProjectionScreenshotConfidence;
};

export const opsInboxFilters: OpsInboxFilter[] = [
  { label: "All", value: "28", active: true },
  { label: "Unread", value: "4", active: false },
  { label: "Critical", value: "1", active: false },
  { label: "No Reply", value: "6", active: false },
];

export const opsInboxThreads: OpsInboxThread[] = [
  {
    id: "TH-2024-0513-0001",
    title: "Alex Tan — No Response",
    subtitle: "Tonight shift",
    outlet: "Sukiya NEX",
    time: "10:32 AM",
    status: "critical",
    statusLabel: "Critical",
    tags: ["Sukiya NEX", "No Reply > 24h"],
    intent: "No Response / Absence",
    worker: "Alex Tan",
    shift: "Tonight Shift (May 13)",
    impact: "1 unfilled shift",
    confidence: 96,
    riskLevel: "High",
    alertText: "No response from Alex Tan for 26h",
    expectedReply: "Expected reply: Yesterday 10:00 PM",
    messages: [
      {
        id: "msg-001",
        sender: "Alex Tan",
        time: "Yesterday 8:12 PM",
        text: "Hi Kasen, I’m unable to work tonight due to sudden family matter.",
        side: "left",
      },
      {
        id: "msg-002",
        sender: "Alex Tan",
        time: "Yesterday 8:13 PM",
        text: "Sorry for the late notice.",
        side: "left",
        compact: true,
      },
      {
        id: "msg-003",
        sender: "Kasen (You)",
        time: "Yesterday 8:15 PM",
        text: "Ok noted Alex, will try to arrange replacement. Please keep me updated.",
        side: "right",
      },
    ],
  },
  {
    id: "TH-2024-0513-0002",
    title: "Replacement Request — Sukiya NEX",
    subtitle: "Need replacement for tonight shift",
    outlet: "Sukiya NEX",
    time: "10:28 AM",
    status: "pending",
    statusLabel: "Pending",
    tags: ["Sukiya NEX", "Replacement"],
    intent: "Replacement Request",
    worker: "Unassigned",
    shift: "Tonight Shift (May 13)",
    impact: "Replacement required",
    confidence: 88,
    riskLevel: "Medium",
    alertText: "Replacement still pending",
    expectedReply: "Expected owner update: Today 11:00 AM",
    messages: [
      {
        id: "msg-004",
        sender: "Eugene",
        time: "Today 10:28 AM",
        text: "Can help check who can cover Sukiya NEX tonight?",
        side: "left",
      },
      {
        id: "msg-005",
        sender: "Kasen (You)",
        time: "Today 10:29 AM",
        text: "Checking with available workers now.",
        side: "right",
      },
    ],
  },
  {
    id: "TH-2024-0513-0003",
    title: "MC Submission — Jason Lim",
    subtitle: "Medical certificate attached",
    outlet: "Ramen Champion",
    time: "10:15 AM",
    status: "reviewed",
    statusLabel: "Reviewed",
    tags: ["Ramen Champion", "MC"],
    intent: "MC Submission",
    worker: "Jason Lim",
    shift: "Morning Shift",
    impact: "Attendance update",
    confidence: 91,
    riskLevel: "Medium",
    alertText: "MC reviewed, attendance update required",
    expectedReply: "Expected action: Update record",
    messages: [
      {
        id: "msg-006",
        sender: "Jason Lim",
        time: "Today 10:12 AM",
        text: "Boss, I am sick today. I will send MC.",
        side: "left",
      },
      {
        id: "msg-007",
        sender: "Jason Lim",
        time: "Today 10:15 AM",
        text: "MC attached.",
        side: "left",
        compact: true,
      },
      {
        id: "msg-008",
        sender: "Kasen (You)",
        time: "Today 10:16 AM",
        text: "Received. Please rest well.",
        side: "right",
      },
    ],
  },
  {
    id: "TH-2024-0513-0004",
    title: "OT Claim Dispute — May Week 2",
    subtitle: "Overtime claim clarification",
    outlet: "Korean BBQ",
    time: "9:48 AM",
    status: "escalated",
    statusLabel: "Escalated",
    tags: ["Korean BBQ", "OT Claim"],
    intent: "OT Claim Dispute",
    worker: "Multiple workers",
    shift: "May Week 2",
    impact: "Payroll review",
    confidence: 82,
    riskLevel: "High",
    alertText: "OT claim needs supervisor verification",
    expectedReply: "Expected review: Today 3:00 PM",
    messages: [
      {
        id: "msg-009",
        sender: "Bea",
        time: "Today 9:48 AM",
        text: "Need to clarify OT claim for May Week 2. Hours do not match.",
        side: "left",
      },
      {
        id: "msg-010",
        sender: "Eugene",
        time: "Today 9:51 AM",
        text: "Escalate this and verify against Sling before payroll.",
        side: "left",
      },
      {
        id: "msg-011",
        sender: "Kasen (You)",
        time: "Today 9:55 AM",
        text: "Noted, I will check the outlet record.",
        side: "right",
      },
    ],
  },
  {
    id: "TH-2024-0513-0005",
    title: "Cindy Lee — Receipt",
    subtitle: "Dinner reimbursement",
    outlet: "Ramen Champion",
    time: "9:30 AM",
    status: "pending",
    statusLabel: "Pending",
    tags: ["Ramen Champion", "Receipt"],
    intent: "Receipt / Claims Intake",
    worker: "Cindy Lee",
    shift: "N/A",
    impact: "Claims review",
    confidence: 89,
    riskLevel: "Low",
    alertText: "Receipt pending finance review",
    expectedReply: "Expected action: Validate receipt",
    messages: [
      {
        id: "msg-012",
        sender: "Cindy Lee",
        time: "Today 9:30 AM",
        text: "Hi, submitting dinner reimbursement receipt.",
        side: "left",
      },
      {
        id: "msg-013",
        sender: "Kasen (You)",
        time: "Today 9:32 AM",
        text: "Received. Finance will review.",
        side: "right",
      },
    ],
  },
];

export const extractionDrafts: ExtractionDraft[] = [
  {
    id: "draft-001",
    tenant_id: "infinix",
    raw_message_id: "msg-001",
    thread_id: "TH-2024-0513-0001",
    source_channel: "whatsapp",
    source_sender: "Alex Tan",
    source_timestamp: "2026-05-06T10:32:00+08:00",
    domain: "attendance",
    priority: "critical",
    suggested_intent: "No Response / Absence",
    summary:
      "Worker unable to attend tonight shift. No confirmation after escalation.",
    fields: [
      {
        key: "worker_name",
        label: "Worker",
        value: "Alex Tan",
        editable: true,
        required: true,
        confidence: 0.99,
        confidence_level: "high",
      },
      {
        key: "outlet",
        label: "Outlet",
        value: "Sukiya NEX",
        editable: true,
        required: true,
        confidence: 0.94,
        confidence_level: "high",
      },
      {
        key: "shift",
        label: "Affected Shift",
        value: "Tonight Shift (May 13)",
        editable: true,
        required: true,
        confidence: 0.91,
        confidence_level: "high",
      },
      {
        key: "risk",
        label: "Operational Risk",
        value: "Unfilled shift risk",
        editable: true,
        required: false,
        confidence: 0.87,
        confidence_level: "medium",
      },
    ],
    confidence: 0.96,
    confidence_level: "high",
    capture_status: "EXTRACTED",
    review_status: "PENDING_REVIEW",
    lifecycle_state: "REVIEW_REQUIRED",
    extracted_at: "2026-05-06T10:32:00+08:00",
    projection_status: "NOT_PROJECTED",
    action_status: "READY",
    assigned_reviewer: "Kasen",
    escalation_reason: "No response > 24h with unfilled shift risk",
    replay_available: true,
    audit_reference_id: "AUD-OPS-2026-0506-0001",
  },
  {
    id: "draft-002",
    tenant_id: "infinix",
    raw_message_id: "msg-004",
    thread_id: "TH-2024-0513-0002",
    source_channel: "whatsapp",
    source_sender: "Eugene",
    source_timestamp: "2026-05-06T10:28:00+08:00",
    domain: "scheduler",
    priority: "high",
    suggested_intent: "Replacement Request",
    summary:
      "Supervisor requested replacement coverage for Sukiya NEX tonight shift.",
    fields: [
      {
        key: "outlet",
        label: "Outlet",
        value: "Sukiya NEX",
        editable: true,
        required: true,
        confidence: 0.92,
        confidence_level: "high",
      },
      {
        key: "shift",
        label: "Affected Shift",
        value: "Tonight Shift (May 13)",
        editable: true,
        required: true,
        confidence: 0.9,
        confidence_level: "high",
      },
      {
        key: "risk",
        label: "Operational Risk",
        value: "Replacement required",
        editable: true,
        required: false,
        confidence: 0.86,
        confidence_level: "medium",
      },
    ],
    confidence: 0.89,
    confidence_level: "high",
    capture_status: "EXTRACTED",
    review_status: "NEEDS_CLARIFICATION",
    lifecycle_state: "REVIEW_REQUIRED",
    extracted_at: "2026-05-06T10:28:00+08:00",
    projection_status: "NOT_PROJECTED",
    action_status: "NOT_READY",
    assigned_reviewer: "Kasen",
    replay_available: true,
    audit_reference_id: "AUD-OPS-2026-0506-0002",
  },
  {
    id: "draft-003",
    tenant_id: "infinix",
    raw_message_id: "msg-006",
    thread_id: "TH-2024-0513-0003",
    source_channel: "whatsapp",
    source_sender: "Jason Lim",
    source_timestamp: "2026-05-06T10:15:00+08:00",
    domain: "attendance",
    priority: "medium",
    suggested_intent: "MC Submission",
    summary:
      "Worker reported sickness and submitted MC. Attendance update is required.",
    fields: [
      {
        key: "worker_name",
        label: "Worker",
        value: "Jason Lim",
        editable: true,
        required: true,
        confidence: 0.95,
        confidence_level: "high",
      },
      {
        key: "outlet",
        label: "Outlet",
        value: "Ramen Champion",
        editable: true,
        required: true,
        confidence: 0.87,
        confidence_level: "medium",
      },
      {
        key: "risk",
        label: "Operational Risk",
        value: "Attendance update required",
        editable: true,
        required: false,
        confidence: 0.88,
        confidence_level: "medium",
      },
    ],
    confidence: 0.91,
    confidence_level: "high",
    capture_status: "EXTRACTED",
    review_status: "PENDING_REVIEW",
    lifecycle_state: "REVIEW_REQUIRED",
    extracted_at: "2026-05-06T10:15:00+08:00",
    projection_status: "NOT_PROJECTED",
    action_status: "READY",
    assigned_reviewer: "Kasen",
    replay_available: true,
    audit_reference_id: "AUD-OPS-2026-0506-0003",
  },
  {
    id: "draft-004",
    tenant_id: "infinix",
    raw_message_id: "msg-009",
    thread_id: "TH-2024-0513-0004",
    source_channel: "whatsapp",
    source_sender: "Bea",
    source_timestamp: "2026-05-06T09:48:00+08:00",
    domain: "payroll",
    priority: "medium",
    suggested_intent: "OT Claim Dispute",
    summary:
      "Payroll discrepancy identified between reported OT and Sling records.",
    fields: [
      {
        key: "worker_name",
        label: "Worker",
        value: "Multiple workers",
        editable: true,
        required: false,
        confidence: 0.76,
        confidence_level: "medium",
      },
      {
        key: "outlet",
        label: "Outlet",
        value: "Korean BBQ",
        editable: true,
        required: true,
        confidence: 0.83,
        confidence_level: "medium",
      },
      {
        key: "risk",
        label: "Operational Risk",
        value: "Payroll review required",
        editable: true,
        required: false,
        confidence: 0.82,
        confidence_level: "medium",
      },
    ],
    confidence: 0.82,
    confidence_level: "medium",
    capture_status: "EXTRACTED",
    review_status: "PENDING_REVIEW",
    lifecycle_state: "REVIEW_REQUIRED",
    extracted_at: "2026-05-06T09:48:00+08:00",
    projection_status: "NOT_PROJECTED",
    action_status: "READY",
    assigned_reviewer: "Bea",
    escalation_reason: "OT hours mismatch before payroll",
    replay_available: true,
    audit_reference_id: "AUD-OPS-2026-0506-0004",
  },
  {
    id: "draft-005",
    tenant_id: "infinix",
    raw_message_id: "msg-012",
    thread_id: "TH-2024-0513-0005",
    source_channel: "whatsapp",
    source_sender: "Cindy Lee",
    source_timestamp: "2026-05-06T09:30:00+08:00",
    domain: "claims",
    priority: "low",
    suggested_intent: "Receipt / Claims Intake",
    summary:
      "Worker submitted dinner reimbursement receipt. Finance review is required.",
    fields: [
      {
        key: "worker_name",
        label: "Worker",
        value: "Cindy Lee",
        editable: true,
        required: true,
        confidence: 0.94,
        confidence_level: "high",
      },
      {
        key: "outlet",
        label: "Outlet",
        value: "Ramen Champion",
        editable: true,
        required: false,
        confidence: 0.84,
        confidence_level: "medium",
      },
      {
        key: "risk",
        label: "Operational Risk",
        value: "Claims review required",
        editable: true,
        required: false,
        confidence: 0.89,
        confidence_level: "high",
      },
    ],
    confidence: 0.89,
    confidence_level: "high",
    capture_status: "EXTRACTED",
    review_status: "PENDING_REVIEW",
    lifecycle_state: "REVIEW_REQUIRED",
    extracted_at: "2026-05-06T09:30:00+08:00",
    projection_status: "NOT_PROJECTED",
    action_status: "READY",
    assigned_reviewer: "Finance",
    replay_available: true,
    audit_reference_id: "AUD-OPS-2026-0506-0005",
  },
];

export const infinixProjectionDemoData: ProjectionScreenshotModel = {
  domains: [
    {
      id: "scheduler",
      label: "Scheduler",
      subtitle: "Affected shifts",
      count: 23,
      severity: "high",
    },
    {
      id: "claims",
      label: "Claims",
      subtitle: "In progress",
      count: 12,
      severity: "medium",
    },
    {
      id: "payroll",
      label: "Payroll",
      subtitle: "To process",
      count: 5,
      severity: "medium",
    },
    {
      id: "attendance",
      label: "Attendance",
      subtitle: "Anomalies",
      count: 2,
      severity: "low",
    },
  ],
  flowNodes: [
    {
      id: "root",
      label: "Root Incident",
      title: "No Response / Absence",
      lines: ["Alex Tan", "Tonight Shift"],
      severity: "critical",
    },
    {
      id: "scheduler",
      label: "Scheduler",
      title: "1 unfilled shift",
      lines: ["Tonight 9PM – 6AM", "Sukiya NEX"],
      severity: "high",
    },
    {
      id: "payroll",
      label: "Payroll",
      title: "OT cost increase",
      lines: ["Est. +SGD 120", "Overtime coverage"],
      severity: "medium",
    },
    {
      id: "claims",
      label: "Claims",
      title: "Potential claim",
      lines: ["Meal allowance", "Est. +SGD 18"],
      severity: "medium",
    },
    {
      id: "attendance",
      label: "Attendance",
      title: "Late report risk",
      lines: ["Attendance review", "Potential lateness"],
      severity: "low",
    },
  ],
  impactSummary:
    "1 unfilled shift may trigger overtime coverage, payroll adjustment, potential claim review, and attendance impact.",
  affectedWorkers: [
    {
      id: "affected-alex-tan",
      name: "Alex Tan",
      role: "Service Crew",
      status: "No Response",
      age: "26h no reply",
    },
  ],
  schedulerDetail: {
    title: "Tonight Shift",
    outlet: "Sukiya NEX",
    shift: "9:00 PM – 6:00 AM",
    position: "Service Crew",
    required: 2,
    confirmed: 1,
    unfilled: 1,
  },
  coverageSuggestion: {
    id: "coverage-david-ng",
    name: "David Ng",
    status: "Available",
    badge: "OT eligible",
    match: 92,
  },
  confidence: {
    percent: 96,
    sources: ["Scheduler", "Attendance", "Worker Profile"],
    calculatedLabel: "Calculated 2 min ago",
  },
};

function cloneProjectionData(
  data: ProjectionScreenshotModel,
): ProjectionScreenshotModel {
  return {
    domains: data.domains.map((domain) => ({ ...domain })),
    flowNodes: data.flowNodes.map((node) => ({
      ...node,
      lines: [...node.lines],
    })),
    impactSummary: data.impactSummary,
    affectedWorkers: data.affectedWorkers.map((worker) => ({ ...worker })),
    schedulerDetail: { ...data.schedulerDetail },
    coverageSuggestion: { ...data.coverageSuggestion },
    confidence: {
      ...data.confidence,
      sources: [...data.confidence.sources],
    },
  };
}

function buildProjectionDemoData(
  tenantId: "infinix" | "alphaxtec" | "demo",
): ProjectionScreenshotModel {
  if (tenantId === "alphaxtec") {
    const data = cloneProjectionData(infinixProjectionDemoData);

    return {
      ...data,
      flowNodes: data.flowNodes.map((node) => ({
        ...node,
        lines: node.lines.map((line) =>
          line
            .replaceAll("Alex Tan", "Marcus Lee")
            .replaceAll("Sukiya NEX", "AlphaX HQ"),
        ),
      })),
      affectedWorkers: [
        {
          id: "affected-marcus-lee",
          name: "Marcus Lee",
          role: "Service Crew",
          status: "No Response",
          age: "26h no reply",
        },
      ],
      schedulerDetail: {
        ...data.schedulerDetail,
        outlet: "AlphaX HQ",
      },
      coverageSuggestion: {
        id: "coverage-alphax-relief",
        name: "AlphaX Relief A",
        status: "Available",
        badge: "OT eligible",
        match: 92,
      },
    };
  }

  if (tenantId === "demo") {
    const data = cloneProjectionData(infinixProjectionDemoData);

    return {
      ...data,
      flowNodes: data.flowNodes.map((node) => ({
        ...node,
        lines: node.lines.map((line) =>
          line
            .replaceAll("Alex Tan", "Demo Worker A")
            .replaceAll("Sukiya NEX", "Demo Outlet"),
        ),
      })),
      affectedWorkers: [
        {
          id: "affected-demo-worker-a",
          name: "Demo Worker A",
          role: "Service Crew",
          status: "No Response",
          age: "26h no reply",
        },
      ],
      schedulerDetail: {
        ...data.schedulerDetail,
        outlet: "Demo Outlet",
      },
      coverageSuggestion: {
        id: "coverage-demo-worker-d",
        name: "Demo Worker D",
        status: "Available",
        badge: "OT eligible",
        match: 92,
      },
    };
  }

  return cloneProjectionData(infinixProjectionDemoData);
}

export function getOpsProjectionDemoDataByTenant(
  tenantId?: string | null,
): ProjectionScreenshotModel {
  const normalizedTenant = tenantId?.trim().toLowerCase();

  if (normalizedTenant === "alphaxtec") {
    return buildProjectionDemoData("alphaxtec");
  }

  if (normalizedTenant === "demo") {
    return buildProjectionDemoData("demo");
  }

  return buildProjectionDemoData("infinix");
}

export type AiReviewQueueStatTone =
  | "blue"
  | "red"
  | "amber"
  | "green"
  | "slate";

export type AiReviewQueueStat = {
  key: string;
  label: string;
  value: string;
  tone: AiReviewQueueStatTone;
  active?: boolean;
  reviewed?: boolean;
};

export const aiReviewQueueStats: AiReviewQueueStat[] = [
  {
    key: "all",   // ❗ REQUIRED (this is what you're missing)
    label: "All",
    value: "28",
    tone: "blue",
    active: true,
  },
  {
    key: "critical",
    label: "Critical",
    value: "1",
    tone: "red",
  },
  {
    key: "high",
    label: "High",
    value: "5",
    tone: "amber",
  },
  {
    key: "medium",
    label: "Medium",
    value: "12",
    tone: "amber",
  },
  {
    key: "low",
    label: "Low",
    value: "10",
    tone: "green",
  },
  {
    key: "reviewed",
    label: "Reviewed",
    value: "56",
    tone: "slate",
    reviewed: true,
  },
];
export type AiReviewTableRow = {
  id: string;
  priority: "critical" | "high" | "medium" | "low";
  title: string;
  subtitle: string;
  intent: string;
  worker: string;
  outlet: string;
  confidence: number;
  status: string;
  age: string;
};

export const aiReviewTableRows: AiReviewTableRow[] = [
  {
    id: "draft-001",
    priority: "critical",
    title: "No Response — Alex Tan",
    subtitle: "Tonight shift",
    intent: "No Response",
    worker: "Alex Tan",
    outlet: "Sukiya NEX",
    confidence: 96,
    status: "Pending",
    age: "4m",
  },
  {
    id: "draft-002",
    priority: "high",
    title: "Replacement Request",
    subtitle: "Need replacement",
    intent: "Replacement Request",
    worker: "Cindy Lee",
    outlet: "Sukiya NEX",
    confidence: 92,
    status: "Pending",
    age: "15m",
  },
];

export type AiReviewInspectorRow = {
  field: string;
  value: string;
  confidence: number;
  badge?: boolean;
};

export const aiReviewInspectorRows: AiReviewInspectorRow[] = [
  { field: "Intent", value: "No Response / Absence", confidence: 96 },
  { field: "Worker", value: "Alex Tan", confidence: 98 },
  { field: "Outlet", value: "Sukiya NEX", confidence: 97 },
  { field: "Shift", value: "Tonight Shift (May 13)", confidence: 95 },
  { field: "Impact", value: "1 unfilled shift", confidence: 92 },
  { field: "Risk Level", value: "High", confidence: 91, badge: true },
  { field: "Language", value: "English", confidence: 99 },
];

export type OpsIntakeDemoRuntime = {
  opsInboxThreads: OpsInboxThread[];
  extractionDrafts: ExtractionDraft[];
  aiReviewQueueStats: AiReviewQueueStat[];
  aiReviewTableRows: AiReviewTableRow[];
  aiReviewInspectorRows: AiReviewInspectorRow[];
  projectionDemoData: ProjectionScreenshotModel;
};

function buildTenantDrafts(
  tenantId: string,
  reviewer: string,
  auditPrefix: string,
): ExtractionDraft[] {
  return extractionDrafts.map((draft) => ({
    ...draft,
    tenant_id: tenantId,
    assigned_reviewer: reviewer,
    audit_reference_id: draft.audit_reference_id?.replace(
      "AUD-OPS",
      auditPrefix,
    ),
    fields: draft.fields.map((field) => {
      if (tenantId === "demo") {
        return {
          ...field,
          value: field.value
            .replaceAll("Alex Tan", "Demo Worker A")
            .replaceAll("Jason Lim", "Demo Worker B")
            .replaceAll("Cindy Lee", "Demo Worker C")
            .replaceAll("Sukiya NEX", "Demo Outlet")
            .replaceAll("Ramen Champion", "Demo Outlet")
            .replaceAll("Korean BBQ", "Demo Outlet"),
        };
      }

      if (tenantId === "alphaxtec") {
        return {
          ...field,
          value: field.value
            .replaceAll("Alex Tan", "Marcus Lee")
            .replaceAll("Jason Lim", "Daniel Wong")
            .replaceAll("Cindy Lee", "Amanda Goh")
            .replaceAll("Sukiya NEX", "AlphaX HQ")
            .replaceAll("Ramen Champion", "AlphaX HQ")
            .replaceAll("Korean BBQ", "AlphaX HQ"),
        };
      }

      return field;
    }),
    source_sender:
      tenantId === "demo"
        ? draft.source_sender
            ?.replaceAll("Alex Tan", "Demo Worker A")
            .replaceAll("Jason Lim", "Demo Worker B")
            .replaceAll("Cindy Lee", "Demo Worker C")
            .replaceAll("Eugene", "Demo Manager")
            .replaceAll("Bea", "Demo Admin")
        : tenantId === "alphaxtec"
          ? draft.source_sender
              ?.replaceAll("Alex Tan", "Marcus Lee")
              .replaceAll("Jason Lim", "Daniel Wong")
              .replaceAll("Cindy Lee", "Amanda Goh")
              .replaceAll("Eugene", "AlphaX Manager")
              .replaceAll("Bea", "AlphaX Admin")
          : draft.source_sender,
  }));
}

function buildAlphaxtecThreads(): OpsInboxThread[] {
  return opsInboxThreads.map((thread) => ({
    ...thread,
    outlet: "AlphaX HQ",
    title: thread.title
      .replace("Alex Tan", "Marcus Lee")
      .replace("Jason Lim", "Daniel Wong")
      .replace("Cindy Lee", "Amanda Goh")
      .replace("Sukiya NEX", "AlphaX HQ")
      .replace("Ramen Champion", "AlphaX HQ")
      .replace("Korean BBQ", "AlphaX HQ"),
    subtitle: `${thread.subtitle} · AlphaX`,
    worker: thread.worker
      .replaceAll("Alex Tan", "Marcus Lee")
      .replaceAll("Jason Lim", "Daniel Wong")
      .replaceAll("Cindy Lee", "Amanda Goh"),
    alertText: thread.alertText
      .replaceAll("Alex Tan", "Marcus Lee")
      .replaceAll("Jason Lim", "Daniel Wong")
      .replaceAll("Cindy Lee", "Amanda Goh"),
    tags: thread.tags.map((tag) =>
      ["Sukiya NEX", "Ramen Champion", "Korean BBQ"].includes(tag)
        ? "AlphaX HQ"
        : tag,
    ),
    messages: thread.messages.map((message) => ({
      ...message,
      sender: message.sender
        .replace("Alex Tan", "Marcus Lee")
        .replace("Jason Lim", "Daniel Wong")
        .replace("Cindy Lee", "Amanda Goh")
        .replace("Kasen (You)", "AlphaX Ops (You)")
        .replace("Eugene", "AlphaX Manager")
        .replace("Bea", "AlphaX Admin"),
      text: message.text
        .replaceAll("Kasen", "AlphaX Ops")
        .replaceAll("Eugene", "AlphaX Manager")
        .replaceAll("Bea", "AlphaX Admin")
        .replaceAll("Alex Tan", "Marcus Lee")
        .replaceAll("Alex", "Marcus")
        .replaceAll("Jason Lim", "Daniel Wong")
        .replaceAll("Jason", "Daniel")
        .replaceAll("Cindy Lee", "Amanda Goh")
        .replaceAll("Cindy", "Amanda"),
    })),
  }));
}

function buildDemoThreads(): OpsInboxThread[] {
  return opsInboxThreads.map((thread) => ({
    ...thread,
    outlet: "Demo Outlet",
    title: `[DEMO] ${thread.title}`
      .replaceAll("Alex Tan", "Demo Worker A")
      .replaceAll("Jason Lim", "Demo Worker B")
      .replaceAll("Cindy Lee", "Demo Worker C")
      .replaceAll("Sukiya NEX", "Demo Outlet")
      .replaceAll("Ramen Champion", "Demo Outlet")
      .replaceAll("Korean BBQ", "Demo Outlet"),
    subtitle: `${thread.subtitle} · Demo`,
    worker: thread.worker
      .replaceAll("Alex Tan", "Demo Worker A")
      .replaceAll("Jason Lim", "Demo Worker B")
      .replaceAll("Cindy Lee", "Demo Worker C"),
    alertText: thread.alertText
      .replaceAll("Alex Tan", "Demo Worker A")
      .replaceAll("Jason Lim", "Demo Worker B")
      .replaceAll("Cindy Lee", "Demo Worker C"),
    tags: thread.tags.map((tag) =>
      ["Sukiya NEX", "Ramen Champion", "Korean BBQ"].includes(tag)
        ? "Demo Outlet"
        : tag,
    ),
    messages: thread.messages.map((message) => ({
      ...message,
      sender: message.sender
        .replace("Alex Tan", "Demo Worker A")
        .replace("Jason Lim", "Demo Worker B")
        .replace("Cindy Lee", "Demo Worker C")
        .replace("Kasen (You)", "Demo Ops (You)")
        .replace("Eugene", "Demo Manager")
        .replace("Bea", "Demo Admin"),
      text: message.text
        .replaceAll("Kasen", "Demo Ops")
        .replaceAll("Eugene", "Demo Manager")
        .replaceAll("Bea", "Demo Admin")
        .replaceAll("Alex Tan", "Demo Worker A")
        .replaceAll("Alex", "Demo Worker A")
        .replaceAll("Jason Lim", "Demo Worker B")
        .replaceAll("Jason", "Demo Worker B")
        .replaceAll("Cindy Lee", "Demo Worker C")
        .replaceAll("Cindy", "Demo Worker C"),
    })),
  }));
}

export function getOpsIntakeDemoDataByTenant(
  tenantId?: string | null,
): OpsIntakeDemoRuntime {
  const normalizedTenant = tenantId?.trim().toLowerCase();

  if (normalizedTenant === "infinix") {
    return {
      opsInboxThreads,
      extractionDrafts,
      aiReviewQueueStats,
      aiReviewTableRows,
      aiReviewInspectorRows,
      projectionDemoData: getOpsProjectionDemoDataByTenant("infinix"),
    };
  }

  if (normalizedTenant === "alphaxtec") {
    return {
      opsInboxThreads: buildAlphaxtecThreads(),
      extractionDrafts: buildTenantDrafts(
        "alphaxtec",
        "AlphaX Ops",
        "AUD-ALPHAX",
      ),
      aiReviewQueueStats,
      aiReviewTableRows,
      aiReviewInspectorRows,
      projectionDemoData: getOpsProjectionDemoDataByTenant("alphaxtec"),
    };
  }

  return {
    opsInboxThreads: buildDemoThreads(),
    extractionDrafts: buildTenantDrafts("demo", "Demo Reviewer", "AUD-DEMO"),
    aiReviewQueueStats,
    aiReviewTableRows,
    aiReviewInspectorRows,
    projectionDemoData: getOpsProjectionDemoDataByTenant("demo"),
  };
}