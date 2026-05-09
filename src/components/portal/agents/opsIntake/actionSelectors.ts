// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/actionSelectors.ts
//
// PURPOSE
// ------------------------------------------------------------------------------
// Centralized Action Runtime derivation layer for Ops Intake workspace.
//
// Responsibilities:
// - derive OpsAction[] from ExtractionDraft[]
// - derive operational coordination actions
// - centralize action runtime semantics
// - derive readiness / blocked states
// - derive ownership and escalation visibility
// - support Projection → Action runtime continuity
//
// Non-responsibilities:
// - no backend integration
// - no Twilio execution
// - no Dify execution
// - no persistence
// - no UI rendering
// - no workflow execution
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - ADD: buildOpsActionsFromDrafts()
// - ADD: domain-specific action derivation helpers
// - ADD: centralized blocked-reason logic
// - ADD: target-channel derivation
// - ADD: ownership derivation
// - KEEP: additive-only runtime architecture
// ==============================================================================

import type {
  ExtractionDraft,
  OpsAction,
  OpsActionQueueItem,
  OpsActionThreadContext,
  OpsActionTimelineEntry,
  OpsActionWorkspaceModel,
  OpsIntakeActionStatus,
  OpsIntakePriority,
  OpsRelatedDocument,
  OpsSuggestedAction,
} from "./types";

import {
  getDraftOutletLabel,
  getDraftShiftLabel,
  getDraftWorkerLabel,
} from "./selectors";

type ThreadLike = {
  id: string;
  title: string;
  alertText: string;
  expectedReply: string;
  messages: Array<{
    id: string;
    sender: string;
    time: string;
    text: string;
    side: "left" | "right";
  }>;
};

function getActionStatus(draft: ExtractionDraft): OpsIntakeActionStatus {
  if (draft.review_status === "NEEDS_CLARIFICATION") return "BLOCKED";
  return draft.action_status ?? "READY";
}

function getBlockedReason(draft: ExtractionDraft): string | undefined {
  if (draft.review_status === "NEEDS_CLARIFICATION") {
    return "Human clarification required before operational coordination.";
  }

  if (draft.confidence_level === "low") {
    return "Low confidence extraction requires reviewer confirmation.";
  }

  return undefined;
}

function buildAttendanceActions(draft: ExtractionDraft): OpsAction[] {
  const worker = getDraftWorkerLabel(draft);
  const outlet = getDraftOutletLabel(draft);
  const shift = getDraftShiftLabel(draft);

  return [
    {
      id: `action-followup-${draft.id}`,
      thread_id: draft.thread_id,
      domain: "attendance",
      label: "Follow-up Worker",
      title: `Follow-up ${worker}`,
      description: `${worker} has attendance impact affecting ${outlet} · ${shift}.`,
      status: getActionStatus(draft),
      priority: draft.priority,
      target_channel: "whatsapp",
      owner: draft.assigned_reviewer,
      due_at: draft.extracted_at,
      source_thread_id: draft.thread_id,
      source_draft_id: draft.id,
      blocked_reason: getBlockedReason(draft),
    },
    {
      id: `action-supervisor-${draft.id}`,
      thread_id: draft.thread_id,
      domain: "attendance",
      label: "Supervisor Escalation",
      title: "Escalate attendance issue",
      description: `Supervisor coordination required for ${worker}.`,
      status: getActionStatus(draft),
      priority: draft.priority === "critical" ? "critical" : "high",
      target_channel: "internal",
      owner: draft.assigned_reviewer,
      source_thread_id: draft.thread_id,
      source_draft_id: draft.id,
      blocked_reason: getBlockedReason(draft),
    },
  ];
}

function buildSchedulerActions(draft: ExtractionDraft): OpsAction[] {
  const outlet = getDraftOutletLabel(draft);
  const shift = getDraftShiftLabel(draft);

  return [
    {
      id: `action-replacement-${draft.id}`,
      thread_id: draft.thread_id,
      domain: "scheduler",
      label: "Find Replacement",
      title: "Replacement coordination",
      description: `Replacement coverage required for ${outlet} · ${shift}.`,
      status: getActionStatus(draft),
      priority: draft.priority,
      target_channel: "whatsapp",
      owner: draft.assigned_reviewer,
      source_thread_id: draft.thread_id,
      source_draft_id: draft.id,
      blocked_reason: getBlockedReason(draft),
    },
  ];
}

function buildPayrollActions(draft: ExtractionDraft): OpsAction[] {
  return [
    {
      id: `action-payroll-${draft.id}`,
      thread_id: draft.thread_id,
      domain: "payroll",
      label: "Payroll Verification",
      title: "Verify OT discrepancy",
      description: "Validate OT hours against Sling and operational records.",
      status: getActionStatus(draft),
      priority: draft.priority,
      target_channel: "internal",
      owner: draft.assigned_reviewer,
      source_thread_id: draft.thread_id,
      source_draft_id: draft.id,
      blocked_reason: getBlockedReason(draft),
    },
  ];
}

function buildClaimsActions(draft: ExtractionDraft): OpsAction[] {
  const worker = getDraftWorkerLabel(draft);

  return [
    {
      id: `action-claims-${draft.id}`,
      thread_id: draft.thread_id,
      domain: "claims",
      label: "Claims Verification",
      title: "Validate reimbursement claim",
      description: `Finance review required for ${worker}'s reimbursement claim.`,
      status: getActionStatus(draft),
      priority: draft.priority,
      target_channel: "internal",
      owner: draft.assigned_reviewer,
      source_thread_id: draft.thread_id,
      source_draft_id: draft.id,
      blocked_reason: getBlockedReason(draft),
    },
  ];
}

export function buildOpsActionsFromDrafts(drafts: ExtractionDraft[]): OpsAction[] {
  return drafts.flatMap((draft) => {
    switch (draft.domain) {
      case "attendance":
        return buildAttendanceActions(draft);
      case "scheduler":
        return buildSchedulerActions(draft);
      case "payroll":
        return buildPayrollActions(draft);
      case "claims":
        return buildClaimsActions(draft);
      default:
        return [];
    }
  });
}

function priorityWeight(priority: OpsIntakePriority): number {
  return {
    critical: 4,
    high: 3,
    medium: 2,
    low: 1,
  }[priority];
}

function getDraftByAction(
  action: OpsAction | undefined,
  drafts: ExtractionDraft[],
): ExtractionDraft | undefined {
  if (!action?.source_draft_id) return undefined;
  return drafts.find((draft) => draft.id === action.source_draft_id);
}

function buildQueue(actions: OpsAction[], selectedActionId?: string): OpsActionQueueItem[] {
  return [...actions]
    .sort((a, b) => priorityWeight(b.priority) - priorityWeight(a.priority))
    .map((action, index) => ({
      id: `queue-${action.id}`,
      action_id: action.id,
      title: action.label,
      subtitle: action.description,
      domain: action.domain,
      priority: action.priority,
      status: action.status,
      owner: action.owner,
      due_label: index === 0 ? "Overdue" : index < 3 ? "Due today" : "Upcoming",
      age_label: index === 0 ? "26h" : index < 3 ? "Today" : "Later",
      selected: selectedActionId ? action.id === selectedActionId : index === 0,
      source_thread_id: action.thread_id,
      source_draft_id: action.source_draft_id,
    }));
}

function buildThreadContext(
  selectedAction: OpsAction | undefined,
  threads: ThreadLike[],
): OpsActionThreadContext | undefined {
  if (!selectedAction) return undefined;

  const thread = threads.find((item) => item.id === selectedAction.thread_id);
  const lastMessage = thread?.messages.at(-1);

  return {
    thread_id: selectedAction.thread_id,
    title: thread?.title ?? selectedAction.title,
    summary: selectedAction.description,
    last_message: lastMessage?.text ?? selectedAction.description,
    expected_reply: thread?.expectedReply ?? "Expected reply pending",
    alert_text: thread?.alertText ?? "Operational follow-up required",
  };
}

function buildSuggestedAction(
  selectedAction: OpsAction | undefined,
  draft: ExtractionDraft | undefined,
): OpsSuggestedAction | undefined {
  if (!selectedAction) return undefined;

  const worker = draft ? getDraftWorkerLabel(draft) : "worker";
  const outlet = draft ? getDraftOutletLabel(draft) : "the outlet";

  return {
    id: `suggested-${selectedAction.id}`,
    title: "Send follow-up message",
    description: "AI suggests sending a polite follow-up before escalation.",
    recommended_message: `Hi ${worker}, checking if you can confirm your status for ${outlet}. Please reply when possible so Ops can arrange coverage.`,
    target_channel: selectedAction.target_channel,
    confidence_percent: draft ? Math.round(draft.confidence * 100) : 92,
  };
}

function buildTimeline(
  selectedAction: OpsAction | undefined,
  draft: ExtractionDraft | undefined,
): OpsActionTimelineEntry[] {
  if (!selectedAction) return [];

  return [
    {
      id: "timeline-last-message",
      label: "Last message received",
      description: draft?.summary ?? selectedAction.description,
      timestamp_label: "26h ago",
      actor: draft?.source_sender ?? "Worker",
      tone: "red",
    },
    {
      id: "timeline-ai-created",
      label: "Created by AI",
      description: "Action generated from reviewed operational extraction.",
      timestamp_label: "Today",
      actor: "AI Runtime",
      tone: "blue",
    },
    {
      id: "timeline-review",
      label: "Human review required",
      description: selectedAction.blocked_reason ?? "Ready for operational coordination review.",
      timestamp_label: "Now",
      actor: selectedAction.owner ?? "Ops",
      tone: selectedAction.status === "BLOCKED" ? "orange" : "green",
    },
  ];
}

function buildRelatedDocuments(
  selectedAction: OpsAction | undefined,
  draft: ExtractionDraft | undefined,
): OpsRelatedDocument[] {
  if (!selectedAction) return [];

  return [
    {
      id: `doc-audit-${selectedAction.id}`,
      title: draft?.audit_reference_id ?? "Audit reference",
      subtitle: "Runtime replay reference",
      type: "record",
    },
    {
      id: `doc-thread-${selectedAction.id}`,
      title: selectedAction.thread_id,
      subtitle: "WhatsApp thread context",
      type: "message",
    },
  ];
}

export function buildOpsActionWorkspace(params: {
  drafts: ExtractionDraft[];
  threads: ThreadLike[];
  selectedActionId?: string;
}): OpsActionWorkspaceModel {
  const actions = buildOpsActionsFromDrafts(params.drafts);
  const selectedAction =
    actions.find((action) => action.id === params.selectedActionId) ?? actions[0];

  const selectedDraft = getDraftByAction(selectedAction, params.drafts);

  return {
    queue: buildQueue(actions, selectedAction?.id),
    selected_action: selectedAction,
    thread_context: buildThreadContext(selectedAction, params.threads),
    suggested_action: buildSuggestedAction(selectedAction, selectedDraft),
    timeline: buildTimeline(selectedAction, selectedDraft),
    related_documents: buildRelatedDocuments(selectedAction, selectedDraft),
    notes_enabled: false,
  };
}