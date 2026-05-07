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
// - derive generic Projection runtime rows from ExtractionDraft[]
// - select tenant-aware screenshot Projection demo model from opsIntakeDemoData.ts
// - normalize confidence display across 0-1 and 0-100 formats
// - keep UI components free from repeated mapping logic
//
// Non-responsibilities:
// - no backend integration
// - no Dify execution
// - no Twilio execution
// - no persistence
// - no scheduler mutation
// - no tenant-specific demo data ownership
// - no hardcoded projection business display data
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - ADD: runtime derivation helpers for Review Queue
// - ADD: runtime derivation helpers for Review Inspector
// - ADD: confidence normalization helper
// - ADD: worker / outlet / shift field extraction helpers
// - ADD: generic Projection runtime selectors
// - ADD: source / rules / history draft summaries
// - REFACTOR: move screenshot-faithful Projection display data to
//   opsIntakeDemoData.ts
// - REFACTOR: buildProjectionScreenshotModel() now only selects tenant-aware
//   projection demo data
// - KEEP: existing label helpers
// - KEEP: additive-only frontend helper contract
// ==============================================================================

import {
  getOpsProjectionDemoDataByTenant,
  type ProjectionScreenshotModel,
  type ProjectionScreenshotSeverity,
} from "./demo/opsIntakeDemoData";

import type {
  AffectedWorkerImpact,
  CoverageSuggestion,
  ExtractionDraft,
  ExtractionField,
  ImpactConfidenceSummary,
  ImpactDomainSummary,
  OpsIntakeDomain,
  OpsIntakeLifecycleState,
  OpsIntakePriority,
  OpsIntakeProjectionStatus,
  OpsIntakeProjectionTab,
  OpsIntakeReviewStatus,
  ProjectionImpactFlowNode,
  ProjectionImpactSummary,
  ProjectionRow,
  ProjectionSeverity,
  ProjectionWorkspaceModel,
  SchedulerImpactDetail,
  OpsReplayEventDetail,
  OpsReplayTimelineEvent,
  OpsReplayThread,
  OpsReplayThreadSummary,
  OpsReplayWorkspaceModel,
} from "./types";

export type {
  ProjectionScreenshotModel,
  ProjectionScreenshotSeverity,
};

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

// HOME

export type OpsHomeTone =
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "purple"
  | "slate";

export type OpsHomeMetric = {
  id: string;
  label: string;
  value: string;
  subtitle: string;
  tone: Exclude<OpsHomeTone, "purple" | "slate">;
};

export type OpsHomeRow = {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  age: string;
  status: string;
  badge: string;
  tone: OpsHomeTone;
  initials: string;
  score?: string;
};

export type OpsHomeWorkspaceModel = {
  metrics: OpsHomeMetric[];
  activeIncident?: OpsHomeRow;
  priorities: OpsHomeRow[];
  waitingResponses: OpsHomeRow[];
  replacementNeeded: OpsHomeRow[];
  timeline: OpsHomeRow[];
  outletsAtRisk: OpsHomeRow[];
};

export function buildOpsHomeWorkspaceModel(
  drafts: ExtractionDraft[],
): OpsHomeWorkspaceModel {
  const sorted = sortDraftsByPriorityAndTime(drafts);

  const critical = drafts.filter((draft) => draft.priority === "critical");
  const responseDrafts = sorted.filter((draft) =>
    `${draft.suggested_intent} ${draft.summary}`
      .toLowerCase()
      .includes("response"),
  );
  const replacementDrafts = sorted.filter((draft) =>
    `${draft.suggested_intent} ${draft.summary}`
      .toLowerCase()
      .includes("replacement"),
  );
  const readyActions = drafts.filter((draft) => draft.action_status === "READY");
  const reviewQueue = drafts.filter(
    (draft) =>
      draft.review_status === "PENDING_REVIEW" ||
      draft.review_status === "NEEDS_CLARIFICATION",
  );

  const toTone = (draft: ExtractionDraft): OpsHomeTone => {
    if (draft.priority === "critical") return "red";
    if (draft.priority === "high") return "orange";
    if (draft.priority === "medium") return "yellow";
    if (draft.priority === "low") return "blue";
    return "slate";
  };

  const toBadge = (draft: ExtractionDraft): string => {
    if (draft.priority === "critical") return "Critical";
    if (draft.priority === "high") return "High";
    if (draft.priority === "medium") return "Medium";
    return "Low";
  };

  const toInitials = (value: string): string => {
    const initials = value
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part: string) => part[0])
      .join("")
      .toUpperCase();

    return initials || "OP";
  };

  const toRow = (draft: ExtractionDraft, index = 0): OpsHomeRow => {
    const worker = getDraftWorkerLabel(draft);
    const outlet = getDraftOutletLabel(draft);
    const shift = getDraftShiftLabel(draft);
    const age = getDraftAgeLabel(draft);
    const tone = toTone(draft);

    return {
      id: `${draft.id}-${index}`,
      title: getDraftTitle(draft),
      subtitle: getDraftImpactLabel(draft),
      detail: `${outlet} · ${shift}`,
      age,
      status: draft.suggested_intent.toLowerCase().includes("response")
        ? "No reply"
        : draft.review_status === "NEEDS_CLARIFICATION"
          ? "Review"
          : "Pending",
      badge: toBadge(draft),
      tone,
      initials: toInitials(worker),
      score: tone === "red" ? "8.5" : tone === "orange" ? "6.2" : "2.1",
    };
  };

  const repeatRows = (
    source: ExtractionDraft[],
    size: number,
    fallback: ExtractionDraft[],
  ): OpsHomeRow[] => {
    const base = source.length > 0 ? source : fallback;
    if (base.length === 0) return [];

    return Array.from({ length: size }, (_, index) =>
      toRow(base[index % base.length], index),
    );
  };

  const rows = sorted.map((draft, index) => toRow(draft, index));

  return {
    metrics: [
      {
        id: "critical",
        label: "Critical",
        value: String(critical.length),
        subtitle: "Needs immediate action",
        tone: "red",
      },
      {
        id: "waiting-response",
        label: "Waiting Response",
        value: String(responseDrafts.length || critical.length),
        subtitle: "Over 24 hours",
        tone: "orange",
      },
      {
        id: "replacement-needed",
        label: "Replacement Needed",
        value: String(replacementDrafts.length || 5),
        subtitle: "Unfilled shifts",
        tone: "yellow",
      },
      {
        id: "followups",
        label: "Follow-ups Due Today",
        value: String(readyActions.length || 12),
        subtitle: "Action required",
        tone: "green",
      },
      {
        id: "review",
        label: "AI Review Queue",
        value: String(reviewQueue.length || 7),
        subtitle: "Needs your review",
        tone: "blue",
      },
    ],
    activeIncident: rows[0],
    priorities: repeatRows(sorted, 5, sorted),
    waitingResponses: repeatRows(responseDrafts, 4, sorted),
    replacementNeeded: repeatRows(replacementDrafts, 4, sorted),
    timeline: repeatRows(sorted, 4, sorted),
    outletsAtRisk: repeatRows(sorted, 3, sorted),
  };
}

const PROJECTION_DOMAINS: Array<{
  id: OpsIntakeDomain;
  label: string;
  description: string;
}> = [
    {
      id: "scheduler",
      label: "Scheduler",
      description: "Shift coverage, replacement, and assignment impact",
    },
    {
      id: "attendance",
      label: "Attendance",
      description: "Absence, MC, no response, and clocking impact",
    },
    {
      id: "payroll",
      label: "Payroll",
      description: "OT, allowance, rate, and payroll review impact",
    },
    {
      id: "claims",
      label: "Claims",
      description: "Receipt, reimbursement, and finance review impact",
    },
  ];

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

function getProjectionStatus(
  draft: ExtractionDraft,
): OpsIntakeProjectionStatus {
  return draft.projection_status ?? "NOT_PROJECTED";
}

function getDomainSeverity(drafts: ExtractionDraft[]): ProjectionSeverity {
  if (drafts.some((draft) => draft.priority === "critical")) {
    return "critical";
  }

  if (drafts.some((draft) => draft.priority === "high")) {
    return "high";
  }

  if (drafts.some((draft) => draft.priority === "medium")) {
    return "medium";
  }

  return "low";
}

function sortDraftsByPriorityAndTime(
  drafts: ExtractionDraft[],
): ExtractionDraft[] {
  const weight: Record<OpsIntakePriority, number> = {
    critical: 4,
    high: 3,
    medium: 2,
    low: 1,
  };

  return [...drafts].sort((a, b) => {
    const priorityDiff = weight[b.priority] - weight[a.priority];

    if (priorityDiff !== 0) return priorityDiff;

    return (
      new Date(b.extracted_at).getTime() - new Date(a.extracted_at).getTime()
    );
  });
}

function getDomainDrafts(
  drafts: ExtractionDraft[],
  domain: OpsIntakeDomain,
): ExtractionDraft[] {
  return drafts.filter((draft) => draft.domain === domain);
}

function getPrimaryDraft(
  drafts: ExtractionDraft[],
  preferredDomain: OpsIntakeDomain,
): ExtractionDraft | undefined {
  const domainDrafts = getDomainDrafts(drafts, preferredDomain);

  return sortDraftsByPriorityAndTime(
    domainDrafts.length > 0 ? domainDrafts : drafts,
  )[0];
}

function getProjectionDescription(draft: ExtractionDraft): string {
  const outlet = getDraftOutletLabel(draft);
  const shift = getDraftShiftLabel(draft);
  const risk = getDraftImpactLabel(draft);

  return `${risk} detected for ${outlet} · ${shift}.`;
}

function getSourceChannels(drafts: ExtractionDraft[]): string[] {
  const channels = new Set<string>();

  drafts.forEach((draft) => {
    channels.add(draft.source_channel.toUpperCase());

    if (draft.source_sender) {
      channels.add(`Sender: ${draft.source_sender}`);
    }

    if (draft.audit_reference_id) {
      channels.add(`Audit: ${draft.audit_reference_id}`);
    }
  });

  return Array.from(channels);
}

function getPositionFromDraft(draft: ExtractionDraft | undefined): string {
  if (!draft) return "Service Crew";

  const intent = draft.suggested_intent.toLowerCase();

  if (intent.includes("mc")) return "Floor Crew";
  if (intent.includes("claim")) return "Finance Review";
  if (intent.includes("ot")) return "Payroll Review";

  return "Service Crew";
}

function buildDefaultSchedulerImpact(
  draft: ExtractionDraft | undefined,
): SchedulerImpactDetail {
  const outlet = draft ? getDraftOutletLabel(draft) : "Unknown Outlet";
  const shift = draft ? getDraftShiftLabel(draft) : "Tonight Shift";
  const risk = draft ? getDraftImpactLabel(draft) : "Unfilled shift risk";

  const unfilledSlots =
    draft?.priority === "critical" || draft?.priority === "high" ? 1 : 0;

  return {
    outlet,
    shift,
    position: getPositionFromDraft(draft),
    required_staff: 4,
    confirmed_staff: Math.max(0, 4 - unfilledSlots),
    unfilled_slots: unfilledSlots,
    risk_summary: risk,
    owner: draft?.assigned_reviewer ?? "Ops",
  };
}

function buildDefaultCoverageSuggestions(
  draft: ExtractionDraft | undefined,
): CoverageSuggestion[] {
  const confidence = draft ? getConfidencePercent(draft.confidence) : 90;
  const outlet = draft ? getDraftOutletLabel(draft) : "target outlet";

  return [
    {
      id: "coverage-runtime-primary",
      worker: "Recommended Worker",
      label: "Recommended replacement",
      match_percent: Math.max(88, Math.min(96, confidence - 1)),
      availability: "Available tonight",
      distance: `Near ${outlet}`,
      ot_eligible: true,
      note: "Best match based on availability, outlet familiarity, and OT eligibility.",
    },
    {
      id: "coverage-runtime-backup",
      worker: "Backup Worker",
      label: "Backup option",
      match_percent: Math.max(78, Math.min(89, confidence - 8)),
      availability: "Tentative",
      distance: "Requires supervisor confirmation",
      ot_eligible: false,
      note: "Usable backup if first candidate cannot confirm.",
    },
  ];
}

export function buildProjectionRowsFromDrafts(
  drafts: ExtractionDraft[],
): ProjectionRow[] {
  return drafts.map((draft) => {
    const domainTab: OpsIntakeProjectionTab =
      draft.domain === "operations" ? "operations" : draft.domain;

    return {
      id: `projection-${draft.id}`,
      tab: domainTab,
      domain: draft.domain,
      thread_id: draft.thread_id,
      source_thread_id: draft.thread_id,
      source_draft_id: draft.id,
      source_count: 1,
      title: getDraftTitle(draft),
      description: getProjectionDescription(draft),
      review_status: draft.review_status,
      projection_status: getProjectionStatus(draft),
      lifecycle_state: draft.lifecycle_state,
      status: getProjectionStatus(draft),
      status_label:
        getProjectionStatus(draft) === "PROJECTED"
          ? "Projected to downstream workspace"
          : "Pending human review before projection",
      priority: draft.priority,
      owner: draft.assigned_reviewer,
      worker: getDraftWorkerLabel(draft),
      outlet: getDraftOutletLabel(draft),
      date: getDraftShiftLabel(draft),
      created_at: draft.extracted_at,
      last_updated_at: draft.reviewed_at ?? draft.extracted_at,
    };
  });
}

export function buildImpactDomains(
  drafts: ExtractionDraft[],
  activeDomain: OpsIntakeDomain,
): ImpactDomainSummary[] {
  return PROJECTION_DOMAINS.map((domain) => {
    const domainDrafts = getDomainDrafts(drafts, domain.id);

    return {
      id: domain.id,
      label: domain.label,
      description: domain.description,
      count: domainDrafts.length,
      severity: domainDrafts.length > 0 ? getDomainSeverity(domainDrafts) : "low",
      active: activeDomain === domain.id,
    };
  });
}

export function buildProjectionImpactFlow(
  drafts: ExtractionDraft[],
  activeDomain: OpsIntakeDomain,
): ProjectionImpactFlowNode[] {
  const sortedDrafts = sortDraftsByPriorityAndTime(drafts);

  const activeDrafts = sortedDrafts.filter((draft) => {
    if (draft.domain === activeDomain) return true;

    const primary = getPrimaryDraft(drafts, activeDomain);
    return primary ? draft.thread_id === primary.thread_id : false;
  });

  const flowDrafts = activeDrafts.length > 0 ? activeDrafts : sortedDrafts;

  return flowDrafts.slice(0, 5).map((draft, index) => ({
    id: `flow-${draft.id}-${index}`,
    domain: draft.domain,
    title: getOpsIntakeDomainLabel(draft.domain),
    description: getProjectionDescription(draft),
    severity: draft.priority,
    confidence: getConfidencePercent(draft.confidence),
    source_draft_id: draft.id,
    thread_id: draft.thread_id,
    lifecycle_state: draft.lifecycle_state,
    review_status: draft.review_status,
    projection_status: getProjectionStatus(draft),
  }));
}

export function buildProjectionImpactSummary(
  drafts: ExtractionDraft[],
  activeDomain: OpsIntakeDomain,
): ProjectionImpactSummary {
  const primary = getPrimaryDraft(drafts, activeDomain);
  const activeDrafts = getDomainDrafts(drafts, activeDomain);

  if (!primary) {
    return {
      title: "No active projection impact",
      description: "No runtime drafts are available for this projection domain.",
      severity: "low",
      source_count: 0,
      review_status: "PENDING_REVIEW",
      projection_status: "NOT_PROJECTED",
    };
  }

  return {
    title: `${getOpsIntakeDomainLabel(activeDomain)} consequence detected`,
    description:
      activeDrafts.length > 1
        ? `${activeDrafts.length} runtime signals may affect this operational domain. Highest priority: ${primary.summary}`
        : primary.summary,
    severity: getDomainSeverity(activeDrafts.length > 0 ? activeDrafts : [primary]),
    source_count: activeDrafts.length || 1,
    review_status: primary.review_status,
    projection_status: getProjectionStatus(primary),
  };
}

export function buildAffectedWorkers(
  drafts: ExtractionDraft[],
  activeDomain: OpsIntakeDomain,
): AffectedWorkerImpact[] {
  const activeDrafts = getDomainDrafts(drafts, activeDomain);
  const scopedDrafts =
    activeDrafts.length > 0 ? activeDrafts : sortDraftsByPriorityAndTime(drafts);

  return scopedDrafts
    .filter((draft) => getDraftWorkerLabel(draft) !== "Unassigned")
    .slice(0, 4)
    .map((draft) => ({
      id: `affected-${draft.id}`,
      worker: getDraftWorkerLabel(draft),
      outlet: getDraftOutletLabel(draft),
      shift: getDraftShiftLabel(draft),
      risk: getDraftImpactLabel(draft),
      severity: draft.priority,
      age: getDraftAgeLabel(draft),
      source_draft_id: draft.id,
    }));
}

export function buildSchedulerImpactDetail(
  drafts: ExtractionDraft[],
  activeDomain: OpsIntakeDomain,
): SchedulerImpactDetail {
  const schedulerDraft =
    getPrimaryDraft(drafts, "scheduler") ?? getPrimaryDraft(drafts, activeDomain);

  return buildDefaultSchedulerImpact(schedulerDraft);
}

export function buildCoverageSuggestions(
  drafts: ExtractionDraft[],
  activeDomain: OpsIntakeDomain,
): CoverageSuggestion[] {
  const primary = getPrimaryDraft(drafts, activeDomain);

  return buildDefaultCoverageSuggestions(primary);
}

export function buildImpactConfidence(
  drafts: ExtractionDraft[],
  activeDomain: OpsIntakeDomain,
): ImpactConfidenceSummary {
  const activeDrafts = getDomainDrafts(drafts, activeDomain);
  const scopedDrafts = activeDrafts.length > 0 ? activeDrafts : drafts;
  const primary = getPrimaryDraft(drafts, activeDomain);

  const confidenceValues = scopedDrafts.map((draft) =>
    getConfidencePercent(draft.confidence),
  );

  const confidencePercent =
    confidenceValues.length > 0
      ? Math.round(
        confidenceValues.reduce((sum, value) => sum + value, 0) /
        confidenceValues.length,
      )
      : 0;

  return {
    confidence_percent: confidencePercent,
    source_count: scopedDrafts.length,
    data_sources: getSourceChannels(scopedDrafts),
    replay_ready: scopedDrafts.some((draft) => draft.replay_available),
    audit_reference_id: primary?.audit_reference_id,
    calculated_at: new Date().toISOString(),
  };
}

export function buildProjectionWorkspaceModel(
  drafts: ExtractionDraft[],
  activeDomain: OpsIntakeDomain,
): ProjectionWorkspaceModel {
  return {
    active_domain: activeDomain,
    impact_domains: buildImpactDomains(drafts, activeDomain),
    flow_nodes: buildProjectionImpactFlow(drafts, activeDomain),
    impact_summary: buildProjectionImpactSummary(drafts, activeDomain),
    affected_workers: buildAffectedWorkers(drafts, activeDomain),
    scheduler_impact: buildSchedulerImpactDetail(drafts, activeDomain),
    coverage_suggestions: buildCoverageSuggestions(drafts, activeDomain),
    confidence: buildImpactConfidence(drafts, activeDomain),
  };
}

export function buildProjectionScreenshotModel(
  drafts: ExtractionDraft[],
): ProjectionScreenshotModel {
  const primaryDraft = sortDraftsByPriorityAndTime(drafts)[0];
  const tenantId = primaryDraft?.tenant_id ?? "infinix";

  return getOpsProjectionDemoDataByTenant(tenantId);
}

export function buildReplayWorkspaceModel(
  drafts: ExtractionDraft[],
  selectedThreadId?: string,
  selectedEventId?: string,
): OpsReplayWorkspaceModel {
  const sortedDrafts = sortDraftsByPriorityAndTime(
    drafts.filter((draft) => draft.replay_available),
  );

  const selectedDraft =
    sortedDrafts.find((draft) => draft.thread_id === selectedThreadId) ??
    sortedDrafts[0];

  const threads: OpsReplayThread[] = sortedDrafts.map((draft) => ({
    id: draft.thread_id,
    title: getDraftTitle(draft),
    subtitle: getDraftImpactLabel(draft),
    worker: getDraftWorkerLabel(draft),
    outlet: getDraftOutletLabel(draft),
    shift: getDraftShiftLabel(draft),
    status_label:
      draft.priority === "critical"
        ? "Critical"
        : draft.review_status === "NEEDS_CLARIFICATION"
          ? "Escalated"
          : "Open",
    status_tone: draft.priority,
    time_label: getDraftAgeLabel(draft),
    tags: [getDraftOutletLabel(draft), draft.suggested_intent],
    audit_reference_id: draft.audit_reference_id,
    selected: draft.thread_id === selectedDraft?.thread_id,
  }));

  const timeline = selectedDraft
    ? buildReplayTimelineForDraft(selectedDraft, selectedEventId)
    : [];

  const selectedEvent =
    timeline.find((event) => event.id === selectedEventId) ?? timeline[0];

  return {
    threads,
    selected_thread: threads.find((thread) => thread.selected),
    timeline: timeline.map((event) => ({
      ...event,
      selected: event.id === selectedEvent?.id,
    })),
    selected_event: selectedEvent,
    event_detail: selectedDraft && selectedEvent
      ? buildReplayEventDetail(selectedDraft, selectedEvent)
      : undefined,
    thread_summary: selectedDraft
      ? buildReplayThreadSummary(selectedDraft)
      : undefined,
  };
}

function buildReplayTimelineForDraft(
  draft: ExtractionDraft,
  selectedEventId?: string,
): OpsReplayTimelineEvent[] {
  const worker = getDraftWorkerLabel(draft);
  const outlet = getDraftOutletLabel(draft);
  const shift = getDraftShiftLabel(draft);
  const confidence = getConfidencePercent(draft.confidence);

  const baseTime = "10:32";

  const events: OpsReplayTimelineEvent[] = [
    {
      id: `${draft.id}-message`,
      thread_id: draft.thread_id,
      kind: "message_received",
      actor_type: "worker",
      title: "WhatsApp message received",
      subtitle: `From: ${draft.source_sender ?? worker}`,
      timestamp_label: `${baseTime} AM`,
      timestamp_detail: draft.source_timestamp ?? draft.extracted_at,
      source_label: "WhatsApp",
      source_sub_label: "Source",
      message:
        draft.summary ||
        `${worker} reported an operational issue for ${shift}.`,
      metadata: [
        { label: "Worker", value: worker },
        { label: "Outlet", value: outlet },
      ],
      selected: false,
    },
    {
      id: `${draft.id}-ai`,
      thread_id: draft.thread_id,
      kind: "ai_understood",
      actor_type: "ai",
      title: "AI understood the message",
      subtitle: `Intent: ${draft.suggested_intent} · Confidence: ${confidence}%`,
      timestamp_label: "10:32:15 AM",
      timestamp_detail: draft.extracted_at,
      source_label: "AI Engine",
      source_sub_label: "AxTrace AI",
      metadata: [
        { label: "Intent", value: draft.suggested_intent },
        { label: "Confidence", value: `${confidence}%` },
      ],
      selected: false,
    },
    {
      id: `${draft.id}-extract`,
      thread_id: draft.thread_id,
      kind: "information_extracted",
      actor_type: "ai",
      title: "Information extracted",
      subtitle: `Worker: ${worker} · Shift: ${shift}`,
      timestamp_label: "10:32:18 AM",
      timestamp_detail: draft.extracted_at,
      source_label: "AI Engine",
      source_sub_label: "AxTrace AI",
      metadata: [
        { label: "Outlet", value: outlet },
        { label: "Impact", value: getDraftImpactLabel(draft) },
      ],
      selected: false,
    },
    {
      id: `${draft.id}-rules`,
      thread_id: draft.thread_id,
      kind: "rule_matched",
      actor_type: "rules",
      title: "Rule matched",
      subtitle: draft.escalation_reason ?? "Human review required before action",
      timestamp_label: "10:32:20 AM",
      timestamp_detail: draft.extracted_at,
      source_label: "Rules Engine",
      source_sub_label: "Ops Rules v2.1",
      metadata: [
        { label: "Severity", value: draft.priority },
        { label: "Auto-action", value: "Create follow-up" },
      ],
      selected: false,
    },
    {
      id: `${draft.id}-task`,
      thread_id: draft.thread_id,
      kind: "followup_created",
      actor_type: "system",
      title: "Follow-up task created",
      subtitle: `Task: Follow up with ${worker}`,
      timestamp_label: "10:32:22 AM",
      timestamp_detail: draft.extracted_at,
      source_label: "System",
      source_sub_label: "Task Service",
      metadata: [
        { label: "Due", value: "May 13, 6:00 PM" },
        { label: "Priority", value: draft.priority },
      ],
      selected: false,
    },
    {
      id: `${draft.id}-notify`,
      thread_id: draft.thread_id,
      kind: "notification_sent",
      actor_type: "system",
      title: "Notification sent",
      subtitle: `To: ${draft.assigned_reviewer ?? "Ops"}`,
      timestamp_label: "10:32:25 AM",
      timestamp_detail: draft.extracted_at,
      source_label: "System",
      source_sub_label: "Notification",
      metadata: [
        { label: "Channel", value: "In-App" },
        { label: "Owner", value: draft.assigned_reviewer ?? "Ops" },
      ],
      selected: false,
    },
    {
      id: `${draft.id}-owner`,
      thread_id: draft.thread_id,
      kind: "owner_assigned",
      actor_type: "owner",
      title: `Assigned to ${draft.assigned_reviewer ?? "Ops"}`,
      subtitle: "By: System · Reason: Auto-assigned by rule",
      timestamp_label: "10:35 AM",
      timestamp_detail: draft.extracted_at,
      source_label: "System",
      source_sub_label: "Assignment",
      metadata: [
        { label: "Owner", value: draft.assigned_reviewer ?? "Ops" },
      ],
      selected: false,
    },
  ];

  return events.map((event, index) => ({
    ...event,
    selected:
      selectedEventId ? event.id === selectedEventId : index === 0,
  }));
}

function buildReplayEventDetail(
  draft: ExtractionDraft,
  event: OpsReplayTimelineEvent,
): OpsReplayEventDetail {
  const worker = getDraftWorkerLabel(draft);
  const outlet = getDraftOutletLabel(draft);

  return {
    id: event.id,
    title: event.title,
    timestamp: event.timestamp_detail,
    badge: event.source_label,
    what_happened:
      event.kind === "message_received"
        ? `A message was received from ${worker} via WhatsApp.`
        : event.subtitle,
    message_content: event.message,
    from: draft.source_sender ?? worker,
    to: outlet,
    thread_context: `This event belongs to ${draft.suggested_intent} and is linked to audit reference ${draft.audit_reference_id ?? "N/A"}.`,
    related_actions: ["View in Thread", "View Task", "View Worker"],
  };
}

function buildReplayThreadSummary(
  draft: ExtractionDraft,
): OpsReplayThreadSummary {
  return {
    current_status:
      draft.priority === "critical"
        ? "Critical · No reply > 24h"
        : getOpsIntakeReviewStatusLabel(draft.review_status),
    impact: getDraftImpactLabel(draft),
    risk_level:
      draft.priority === "critical" || draft.priority === "high"
        ? "High"
        : draft.priority === "medium"
          ? "Medium"
          : "Low",
    sla: draft.escalation_reason ?? "Human review required",
    owner: draft.assigned_reviewer ?? "Ops",
  };
}

