/* ======================================================================
   src/components/scheduler/ui/WorkerPicker.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler worker selection UI for manual assign / replace actions.

   This component is responsible for:
   - rendering selected shift context
   - rendering current assignment context
   - rendering best match / eligible / blocked candidate sections
   - handling search, pagination, and blocked panel UI state
   - emitting assign / unassign actions

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - ✅ Removed ALL `any`
   - ✅ Strict DayOfWeek typing for FT off-days check
   - ✅ Safe outlet lookup (no non-null assertion)
   - ✅ Deterministic eligible/blocked lists

   2026-03-10
   - ✅ UPDATE: align WorkerPicker eligibility rules with assignSchedulerV1
   - ✅ UPDATE: support both demo uppercase and real lowercase worker types
   - ✅ UPDATE: availability logic now matches scheduler engine behavior
   - ✅ UPDATE: trained outlet rule only blocks when policy enforces it
   - ✅ ADD: overlapping-slot conflict prevention in manual worker assignment
   - ✅ KEEP: existing picker layout and eligibility logic unchanged

   2026-03-17 to 2026-04-11
   - KEEP: existing UX, modal, explainability, override, and contract alignment behavior

   2026-04-12
   - FIX: trust backend dispatch contract for current assignment actionability
   - FIX: remove legacy `send` action dependency for notify CTA
   - FIX: only show bottom accept/reject bar when assignment is truly pending
   - FIX: keep accepted locked unless override is enabled

   2026-04-13
   - HARDEN: remove rejected-state dependency from picker UI
   - HARDEN: current assignment presentation now follows strict dispatch state model
   - ALIGN: accepted remains lockable with explicit override only
   - ALIGN: pending-only response bar remains contract-driven

   2026-04-13 — Phase 1 state-model lock
   - REMOVE: legacy skipped / ignored current-assignment visual states
   - ENFORCE: picker current-assignment UI only renders sendable / pending / accepted / unknown
   - KEEP: notify / accept / reject action guards contract-driven via allowed_actions

   2026-05-23
   - FIX: align Shift Action Drawer status projection with board dispatch semantics
   - FIX: correct state priority so dispatch.display_state remains primary source of truth
   - FIX: remove slot-first fallback (slotWorkerOutcomeState ?? adapterDisplayState) to prevent UI overriding backend truth
   - FIX: add sendable fallback when allowed_actions includes notify
   - FIX: restrict Waiting state to pending/retrying only (remove manual_review/rejected)
   - FIX: stop treating manual_review as Waiting; classify as supervisor follow-up state
   - FIX: stop treating rejected as Waiting; classify as terminal outcome
   - FIX: introduce deriveShiftActionUiState() to unify state resolution
   - FIX: introduce resolveTimelineState() to prevent inconsistent step states
   - FIX: mark expired unfinished timeline steps as error
   - FIX: ensure accepted + expired → completed (done)
   - FIX: ensure non-accepted + expired → error (❌)
   - FIX: ensure Assigned step remains checked when current worker exists
   - FIX: prevent unknown/manual-review/rejected/blocked states from falling back to Waiting
   - KEEP: existing props contract, onAssign contract, notify/respond guards unchanged
   - KEEP: Replace Worker UI structure and selection flow unchanged
   - FIX: treat OFF/STANDBY shifts as display-only (no accept/reject/resend/replace actions)
   - FIX: render display-only shifts with Planned → Assigned timeline only
   - FIX: add currentWorker guard for supervisor accept/reject override
   - CLEANUP: remove unused imports, variables, and dead helper code
   - FIX: keep display-only OFF/STANDBY assignments worker-aware by resolving worker from currentWorker, assigned_worker_id, or slot worker metadata
   - RESULT: Drawer state, actions, and timeline fully aligned with backend dispatch truth

   2026-05-23 — Sceduler domain migration marker
   - ADD: import getShiftActionViewModel from scheduler/domain/shiftAction
   - ADD: shiftActionVm as the single permission/display aggregation object
   - CHANGE: canSend/canAccept/canReject/canAssign now read from shiftActionVm
   - KEEP: existing status resolver, timeline resolver, worker fallback, assign/replace/search logic unchanged
   - RESULT: visible WorkerPicker behavior unchanged, but new logic has a domain entry point
   - CHANGE: replace hardcoded disableSelectAsReplacement flag with domain-level shiftActionFeatureFlags
   - ADD: import shiftActionFeatureFlags from shiftAction domain
   - KEEP: existing handleAssign logic, validation flow, and onAssign contract unchanged
   - KEEP: UI structure and worker selection flow unchanged
   - RESULT: Select as Replacement and Alternative Select buttons are disabled via config while preserving full logic for future re-enable
   - FIX: route display-only drawer rendering through shiftActionVm.displayOnly
   - FIX: ensure Discipline Issue follows the same display-only drawer behavior as OFF/STANDBY
   - KEEP: legacy currentDispatchState helpers for non-display dispatch UI to avoid type churn
   - RESULT: Discipline Issue no longer shows Ready to notify / Accept / Reject / Replace UI
    - CHANGE: hide banner section when shiftActionVm.displayOnly is true
    - CHANGE: gate banner rendering with effectiveDisplayOnly to prevent display-only shifts from showing any banner UI
    - KEEP: existing bannerUi generation logic unchanged for non-display-only shifts
    - KEEP: existing dispatch state handling and UI helpers (getShiftActionBannerUi, getCurrentAssignmentDispatchUi) unchanged
    - RESULT: OFF, STANDBY, and Discipline Issue shifts no longer render banner and now fully match display-only drawer behavior

  2026-05-26
   - CHANGE: replaced remaining hardcoded Shift Action labels/helper text with existing scheduler.shiftAction.* translation keys
   - CHANGE: passed t into getCurrentAssignmentDispatchUi() to fix Cannot find name 't'
   - CHANGE: normalized attempt fallback to use existing scheduler.shiftAction.noAttempt
   - KEEP: existing drawer state logic, dispatch rules, timeline behavior, and action guards unchanged
   - RESULT: WorkerPicker i18n usage is now aligned with existing scheduler.ts dictionary
   ====================================================================== */

"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Hourglass,
  Info,
  MapPin,
  MessageCircle,
  Send,
  Trash2,
  UserRound,
  XCircle,
} from "lucide-react";
import type { JobSlot, Worker } from "../types";
import type { FrontendDispatchItem } from "../workspace/dispatch/dispatchTypes";
import type {
  ManualOverrideLevel,
  ManualVsAutoValidationResult,
} from "../application/validateManualVsAutoAssignment";

import { durationHours } from "../engine/utils";

import SchedulerSearchBar from "./SchedulerSearchBar";
import ConfirmModal from "./ConfirmModal";

// NEW: ControlTower-style domain entry point for Shift Action decisions.
import { getShiftActionViewModel } from "../domain/shiftAction";

import {
  evaluateManualSlotCandidates,
  type ManualCandidateEvaluationResult,
} from "../application/evaluateManualSlotCandidates";
import { explainAssignmentDecision } from "../application/explainAssignmentDecision";
import { buildCandidateDecisionSnapshot } from "../application/buildCandidateDecisionSnapshot";
import { buildSchedulerDecisionView } from "../application/buildSchedulerDecisionView";
import { validateManualVsAutoAssignment } from "../application/validateManualVsAutoAssignment";
import { shiftActionFeatureFlags } from "../domain/shiftAction";

function getString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function buildSlotMeta(slot: JobSlot): string {
  const hours = durationHours(slot.start, slot.end);
  const hoursLabel =
    hours > 0 ? `${Number.isInteger(hours) ? hours : hours.toFixed(1)}hrs` : "";

  return [`${slot.start}-${slot.end}`, hoursLabel].filter(Boolean).join(" • ");
}

function buildSlotContextMeta(slot: JobSlot): string {
  const r = slot as unknown as Record<string, unknown>;

  const dateLabel = getString(r["date"]) ?? "";
  const dayLabel =
    getString(r["dow"]) ?? getString(r["day"]) ?? getString(r["weekday"]) ?? "";

  return [dayLabel, dateLabel].filter(Boolean).join(" • ");
}

function getWorkerMeta(worker: Worker): {
  employer: string;
  permitType: string;
  paymentType: string;
  zone: string;
  remarks: string;
} {
  const w = worker as Worker & {
    employer?: string;
    permit_type?: string;
    payment_type?: string;
    preferred_zone?: string;
    remarks?: string;
  };

  return {
    employer: w.employer ?? "",
    permitType: w.permit_type ?? "",
    paymentType: w.payment_type ?? "",
    zone: worker.home_zone ?? w.preferred_zone ?? "",
    remarks: w.remarks ?? "",
  };
}

function buildWorkerSubMeta(worker: Worker): string {
  const meta = getWorkerMeta(worker);

  return [
    worker.id,
    meta.employer,
    meta.permitType,
    meta.paymentType,
    meta.zone,
  ]
    .filter(Boolean)
    .join(" • ");
}

function buildWorkerHoursMeta(args: {
  worker: Worker;
  slot: JobSlot;
  slotIndex: {
    assignedHoursByWorkerDate: Map<string, number>;
    assignedHoursByWorkerWeek: Map<string, number>;
  };
}): string {
  const { worker, slot, slotIndex } = args;

  const todayKey = `${worker.id}__${slot.date}`;

  const todayHours =
    (slotIndex.assignedHoursByWorkerDate.get(todayKey) ?? 0) -
    (slot.assigned_worker_id === worker.id && slot.status === "ASSIGNED"
      ? durationHours(slot.start, slot.end)
      : 0);

  const weekHours =
    (slotIndex.assignedHoursByWorkerWeek.get(worker.id) ?? 0) -
    (slot.assigned_worker_id === worker.id && slot.status === "ASSIGNED"
      ? durationHours(slot.start, slot.end)
      : 0);

  const weeklyCap =
    typeof worker.max_weekly_hours === "number" &&
      Number.isFinite(worker.max_weekly_hours)
      ? `${worker.max_weekly_hours}h`
      : "—";

  return `Today ${todayHours}h • Week ${weekHours}h / ${weeklyCap}`;
}

type ShiftActionUiState =
  | "sendable"
  | "pending"
  | "retrying"
  | "accepted"
  | "manual_review"
  | "blocked"
  | "already_notified"
  | "unknown"
  | "rejected"
  | "display_only";

type WorkerPickerDispatch = Pick<
  FrontendDispatchItem,
  | "slot_id"
  | "display_state"
  | "blocked_reason"
  | "allowed_actions"
  | "attempt_count"
  | "latest_attempt_no"
>;

function normalizeStatusText(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function normalizeAdapterDisplayState(
  value: unknown,
): Exclude<ShiftActionUiState, "rejected" | "display_only"> {
  switch (normalizeStatusText(value)) {
    case "sendable":
      return "sendable";
    case "pending":
      return "pending";
    case "retrying":
      return "retrying";
    case "accepted":
      return "accepted";
    case "manual_review":
    case "needs_review":
      return "manual_review";
    case "blocked":
      return "blocked";
    case "already_notified":
    case "already_dispatched":
    case "already_sent":
      return "already_notified";
    case "unknown":
    default:
      return "unknown";
  }
}

function getSlotWorkerOutcomeState(slot: JobSlot): "rejected" | null {
  const slotRecord = slot as unknown as Record<string, unknown>;

  const possibleOutcomeValues = [
    slotRecord["runtime_state"],
    slotRecord["status"],
    slotRecord["assignment_status"],
    slotRecord["response_status"],
    slotRecord["worker_response"],
  ].map(normalizeStatusText);

  return possibleOutcomeValues.includes("rejected") ? "rejected" : null;
}

function isDisplayOnlyShift(args: {
  slot: JobSlot;
  outlet?: { id: string; name: string } | null;
}): boolean {
  const { slot, outlet } = args;
  const slotRecord = slot as unknown as Record<string, unknown>;

  const valuesToCheck = [
    outlet?.id,
    outlet?.name,
    slot.outlet_id,
    slotRecord["outlet"],
    slotRecord["outlet_name"],
    slotRecord["role"],
    slotRecord["shift_type"],
    slotRecord["runtime_state"],
    slotRecord["status"],
  ].map(normalizeStatusText);

  return valuesToCheck.some(
    (value) =>
      value === "off" ||
      value === "off day" ||
      value === "off_day" ||
      value.includes("#off#") ||
      value.endsWith("#off") ||
      value.includes("__off__") ||
      value === "standby" ||
      value.includes("standby"),
  );
}

type TimelineStepState = "done" | "current" | "idle" | "error";

type ShiftActionTimelineState = {
  planned: TimelineStepState;
  assigned: TimelineStepState;
  whatsappSent: TimelineStepState;
  waiting: TimelineStepState;
  accepted: TimelineStepState;
  completed: TimelineStepState;
};

function deriveShiftActionUiState(args: {
  slot: JobSlot;
  dispatch: WorkerPickerDispatch | null;
  outlet?: { id: string; name: string } | null;
}): ShiftActionUiState {
  const { slot, dispatch, outlet } = args;

  if (isDisplayOnlyShift({ slot, outlet })) {
    return "display_only";
  }

  const adapterDisplayState = normalizeAdapterDisplayState(
    dispatch?.display_state ?? "unknown",
  );

  // Backend adapter display_state is the primary display truth.
  // Only fallback when the adapter cannot provide a usable state.
  if (adapterDisplayState !== "unknown") {
    return adapterDisplayState;
  }

  // Capability fallback: if backend says notify is allowed, the assignment is sendable.
  if ((dispatch?.allowed_actions ?? []).includes("notify")) {
    return "sendable";
  }

  // Legacy/runtime fallback only. Do not let slot fields override valid backend display_state.
  const slotWorkerOutcomeState = getSlotWorkerOutcomeState(slot);
  if (slotWorkerOutcomeState) {
    return slotWorkerOutcomeState;
  }

  return "unknown";
}

function resolveTimelineState(args: {
  currentDispatchState: ShiftActionUiState;
  isShiftExpired: boolean;
  hasCurrentWorker: boolean;
  latestAttemptNo: number;
  isDisplayOnly: boolean;
}): ShiftActionTimelineState {
  const {
    currentDispatchState,
    isShiftExpired,
    hasCurrentWorker,
    latestAttemptNo,
    isDisplayOnly,
  } = args;

  if (isDisplayOnly) {
    return {
      planned: "done",
      assigned: "done",
      whatsappSent: "idle",
      waiting: "idle",
      accepted: "idle",
      completed: "idle",
    };
  }

  const isWaitingForResponse =
    currentDispatchState === "pending" || currentDispatchState === "retrying";

  const hasWorkerResponse =
    currentDispatchState === "accepted" ||
    currentDispatchState === "manual_review" ||
    currentDispatchState === "rejected";

  const hasWhatsAppSent =
    latestAttemptNo > 0 ||
    isWaitingForResponse ||
    hasWorkerResponse ||
    currentDispatchState === "already_notified";

  return {
    planned: "done",
    assigned: hasCurrentWorker ? "done" : isShiftExpired ? "error" : "idle",
    whatsappSent: hasWhatsAppSent ? "done" : isShiftExpired ? "error" : "idle",
    waiting: isWaitingForResponse
      ? isShiftExpired
        ? "error"
        : "current"
      : hasWorkerResponse
        ? "done"
        : isShiftExpired
          ? "error"
          : "idle",
    accepted:
      currentDispatchState === "accepted"
        ? "done"
        : isShiftExpired
          ? "error"
          : "idle",
    completed:
      currentDispatchState === "accepted" && isShiftExpired
        ? "done"
        : isShiftExpired
          ? "error"
          : "idle",
  };
}

function getCurrentAssignmentDispatchUi(
  t: TranslateFn,
  state: ShiftActionUiState,
): {
  containerClassName: string;
  accentClassName: string;
  eyebrowClassName: string;
  badgeClassName: string;
  badgeLabel: string;
  helperText: string;
} {
  switch (state) {
    case "display_only":
      return {
        containerClassName:
          "border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/30",
        accentClassName: "bg-slate-400 dark:bg-slate-500",
        eyebrowClassName: "text-slate-700 dark:text-slate-300",
        badgeClassName:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
        badgeLabel: t("scheduler.shiftAction.displayOnlyBadge"),
        helperText: t("scheduler.shiftAction.displayOnlyShiftHelp"),
      };

    case "pending":
      return {
        containerClassName:
          "border-amber-200 bg-amber-50/40 dark:border-amber-900/40 dark:bg-amber-950/10",
        accentClassName: "bg-amber-500 dark:bg-amber-400",
        eyebrowClassName: "text-amber-700 dark:text-amber-300",
        badgeClassName:
          "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
        badgeLabel: t("scheduler.shiftAction.pending"),
        helperText: t("scheduler.shiftAction.waitingForWorkerResponseHelp"),
      };

    case "accepted":
      return {
        containerClassName:
          "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/10",
        accentClassName: "bg-emerald-500 dark:bg-emerald-400",
        eyebrowClassName: "text-emerald-700 dark:text-emerald-300",
        badgeClassName:
          "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
        badgeLabel: t("scheduler.shiftAction.confirmed"),
        helperText: t("scheduler.shiftAction.workerConfirmedHelp"),
      };

    case "sendable":
      return {
        containerClassName:
          "border-blue-200 bg-blue-50/40 dark:border-blue-900/40 dark:bg-blue-950/10",
        accentClassName: "bg-blue-500 dark:bg-blue-400",
        eyebrowClassName: "text-blue-700 dark:text-blue-300",
        badgeClassName:
          "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
        badgeLabel: t("scheduler.shiftAction.ready"),
        helperText: t("scheduler.shiftAction.readyToNotifyHelp"),
      };

    case "retrying":
      return {
        containerClassName:
          "border-orange-200 bg-orange-50/40 dark:border-orange-900/40 dark:bg-orange-950/10",
        accentClassName: "bg-orange-500 dark:bg-orange-400",
        eyebrowClassName: "text-orange-700 dark:text-orange-300",
        badgeClassName:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
        badgeLabel: t("scheduler.shiftAction.retrying"),
        helperText: t("scheduler.shiftAction.retryingWorkerResponseHelp"),
      };

    case "manual_review":
      return {
        containerClassName:
          "border-orange-200 bg-orange-50/40 dark:border-orange-900/40 dark:bg-orange-950/10",
        accentClassName: "bg-orange-500 dark:bg-orange-400",
        eyebrowClassName: "text-orange-700 dark:text-orange-300",
        badgeClassName:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
        badgeLabel: t("scheduler.shiftAction.needsReview"),
        helperText: t("scheduler.shiftAction.needsSupervisorFollowUpHelp"),
      };

    case "rejected":
      return {
        containerClassName:
          "border-red-200 bg-red-50/40 dark:border-red-900/40 dark:bg-red-950/10",
        accentClassName: "bg-red-500 dark:bg-red-400",
        eyebrowClassName: "text-red-700 dark:text-red-300",
        badgeClassName:
          "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
        badgeLabel: t("scheduler.shiftAction.rejected"),
        helperText: t("scheduler.shiftAction.workerRejectedHelp"),
      };

    case "already_notified":
      return {
        containerClassName:
          "border-orange-200 bg-orange-50/40 dark:border-orange-900/40 dark:bg-orange-950/10",
        accentClassName: "bg-orange-500 dark:bg-orange-400",
        eyebrowClassName: "text-orange-700 dark:text-orange-300",
        badgeClassName:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
        badgeLabel: t("scheduler.shiftAction.alreadyNotifiedBadge"),
        helperText: t("scheduler.shiftAction.alreadyNotifiedHelp"),
      };

    case "blocked":
      return {
        containerClassName:
          "border-orange-200 bg-orange-50/40 dark:border-orange-900/40 dark:bg-orange-950/10",
        accentClassName: "bg-orange-500 dark:bg-orange-400",
        eyebrowClassName: "text-orange-700 dark:text-orange-300",
        badgeClassName:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
        badgeLabel: t("scheduler.shiftAction.blocked"),
        helperText: t("scheduler.shiftAction.actionUnavailableHelp"),
      };

    case "unknown":
    default:
      return {
        containerClassName:
          "border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/30",
        accentClassName: "bg-slate-400 dark:bg-slate-500",
        eyebrowClassName: "text-slate-700 dark:text-slate-300",
        badgeClassName:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
        badgeLabel: t("scheduler.shiftAction.unknown"),
        helperText: t("scheduler.shiftAction.dispatchUnavailableHelp"),
      };
  }
}

function getShiftActionBannerUi(state: ShiftActionUiState): {
  containerClassName: string;
  iconClassName: string;
  titleClassName: string;
  icon: React.ReactNode;
} {
  switch (state) {
    case "display_only":
      return {
        containerClassName:
          "border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/30",
        iconClassName:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
        titleClassName: "text-slate-800 dark:text-slate-200",
        icon: <Clock3 className="h-6 w-6" />,
      };

    case "sendable":
      return {
        containerClassName:
          "border-blue-200 bg-blue-50/50 dark:border-blue-900/40 dark:bg-blue-950/10",
        iconClassName:
          "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
        titleClassName: "text-blue-800 dark:text-blue-200",
        icon: <Send className="h-6 w-6" />,
      };

    case "pending":
      return {
        containerClassName:
          "border-amber-200 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/10",
        iconClassName:
          "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
        titleClassName: "text-amber-800 dark:text-amber-200",
        icon: <Hourglass className="h-6 w-6" />,
      };

    case "retrying":
      return {
        containerClassName:
          "border-orange-200 bg-orange-50/50 dark:border-orange-900/40 dark:bg-orange-950/10",
        iconClassName:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
        titleClassName: "text-orange-800 dark:text-orange-200",
        icon: <Hourglass className="h-6 w-6" />,
      };

    case "accepted":
      return {
        containerClassName:
          "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/10",
        iconClassName:
          "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
        titleClassName: "text-emerald-800 dark:text-emerald-200",
        icon: <CheckCircle2 className="h-6 w-6" />,
      };

    case "manual_review":
      return {
        containerClassName:
          "border-orange-200 bg-orange-50/50 dark:border-orange-900/40 dark:bg-orange-950/10",
        iconClassName:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
        titleClassName: "text-orange-800 dark:text-orange-200",
        icon: <Info className="h-6 w-6" />,
      };

    case "rejected":
      return {
        containerClassName:
          "border-red-200 bg-red-50/50 dark:border-red-900/40 dark:bg-red-950/10",
        iconClassName:
          "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
        titleClassName: "text-red-800 dark:text-red-200",
        icon: <XCircle className="h-6 w-6" />,
      };

    case "already_notified":
    case "blocked":
      return {
        containerClassName:
          "border-orange-200 bg-orange-50/50 dark:border-orange-900/40 dark:bg-orange-950/10",
        iconClassName:
          "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
        titleClassName: "text-orange-800 dark:text-orange-200",
        icon: <Info className="h-6 w-6" />,
      };

    case "unknown":
    default:
      return {
        containerClassName:
          "border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/30",
        iconClassName:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
        titleClassName: "text-slate-800 dark:text-slate-200",
        icon: <MessageCircle className="h-6 w-6" />,
      };
  }
}

function buildWorkerAvatarLabel(worker: Worker): string {
  const raw = worker.name?.trim() || worker.id?.trim() || "W";
  return raw.charAt(0).toUpperCase();
}

function resolveWorkerDisplayName(args: {
  currentWorker: Worker | null;
  workers: Worker[];
  slot: JobSlot;
}): string {
  const { currentWorker, workers, slot } = args;

  if (currentWorker?.name?.trim()) {
    return currentWorker.name.trim();
  }

  const slotRecord = slot as unknown as Record<string, unknown>;

  const assignedWorkerId =
    getString(slotRecord["assigned_worker_id"]) ||
    getString(slotRecord["worker_id"]) ||
    getString(slotRecord["workerId"]) ||
    getString(slotRecord["worker"]);

  if (assignedWorkerId) {
    const matchedWorker = workers.find(
      (worker) => worker.id === assignedWorkerId,
    );

    if (matchedWorker?.name?.trim()) {
      return matchedWorker.name.trim();
    }
  }

  const fallbackName =
    getString(slotRecord["worker_name"]) ||
    getString(slotRecord["assigned_worker_name"]) ||
    getString(slotRecord["current_worker_name"]) ||
    getString(slotRecord["employee_name"]) ||
    assignedWorkerId;

  return fallbackName?.trim() || "—";
}

function buildResolvedWorkerAvatarLabel(args: {
  currentWorker: Worker | null;
  workerName: string;
}): string {
  const { currentWorker, workerName } = args;

  if (currentWorker) {
    return buildWorkerAvatarLabel(currentWorker);
  }

  const raw = workerName.trim();
  return raw && raw !== "—" ? raw.charAt(0).toUpperCase() : "W";
}

function getOverrideBadgeLabel(level: ManualOverrideLevel): string {
  switch (level) {
    case "aligned":
      return "Aligned";
    case "low_risk_override":
      return "Low Risk Override";
    case "medium_risk_override":
      return "Medium Risk Override";
    case "high_risk_override":
      return "High Risk Override";
  }
}

function getOverrideBadgeClassName(level: ManualOverrideLevel): string {
  switch (level) {
    case "aligned":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
    case "low_risk_override":
      return "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300";
    case "medium_risk_override":
      return "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";
    case "high_risk_override":
      return "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300";
  }
}

type TranslateFn = (
  key: string,
  values?: Record<string, string | number>,
) => string;

const EMPTY_EVALUATION: ManualCandidateEvaluationResult = {
  outlet: null,
  slotIndex: {
    assignedHoursByWorkerDate: new Map<string, number>(),
    assignedHoursByWorkerWeek: new Map<string, number>(),
    assignedSlotsByWorkerDate: new Map<string, JobSlot[]>(),
  },
  eligible: [],
  blocked: [],
  bestMatch: null,
  otherEligible: [],
  blockedSummary: [],
  computedRows: [],
};
function InfoTooltip({ children }: { children: React.ReactNode }) {
  return (
    <span className="group relative inline-flex items-center">
      <span className="ml-1 cursor-help text-slate-400">ⓘ</span>
      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden max-w-[220px] -translate-x-1/2 rounded-md bg-slate-900 px-3 py-1.5 text-xs text-white shadow-lg group-hover:block">
        {children}
        <span className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 rotate-45 bg-slate-900" />
      </span>
    </span>
  );
}
export default function WorkerPicker(props: {
  t?: TranslateFn;
  slot: JobSlot;
  workers: Worker[];
  outlets: Array<{
    id: string;
    name: string;
    zone?: string;
    halal_site?: boolean;
  }>;
  policy: {
    enforce_banned_outlet: boolean;
    enforce_trained_outlet: boolean;
    enforce_halal_rule: boolean;
    enforce_student_cap: boolean;
    fairness_weight: number;
    distance_weight: number;
    discipline_weight: number;
    min_rest_hours_between_shifts: number;
    max_consecutive_days: number;
    max_daily_hours?: number;
  };
  slots: JobSlot[];
  onAssign: (
    workerId: string,
    validation: ManualVsAutoValidationResult,
  ) => void;
  onUnassign: () => void;
  showBulkTip?: boolean;
  currentWorker?: Worker | null;
  mode?: "assign" | "replace";
  dispatch?: WorkerPickerDispatch | null;
  notifyLoading?: boolean;
  onNotifyCurrentAssignment?: () => void;
  onRespondWorkerSlots?: (
    slotIds: string[],
    action: "accepted" | "rejected",
  ) => Promise<{ ok: boolean; reason?: string }>;
}) {
  const {
    t: translate,
    slot,
    workers,
    outlets,
    policy,
    slots,
    onAssign,
    currentWorker = null,
    mode = "assign",
    dispatch = null,
    notifyLoading = false,
    onNotifyCurrentAssignment,
    onRespondWorkerSlots,
  } = props;

  const t: TranslateFn = (key, values) => {
    const rendered = translate ? translate(key, values) : key;

    if (!values) return rendered;

    return Object.entries(values).reduce((current, [name, value]) => {
      return current
        .replaceAll(`{${name}}`, String(value))
        .replaceAll(`{{${name}}}`, String(value));
    }, rendered);
  };

  const effectivePolicy = useMemo(
    () => ({
      ...policy,
      max_daily_hours: 12,
      enforce_trained_outlet: false,
    }),
    [policy],
  );

  const [searchText, setSearchText] = useState<string>("");
  const [replaceExpanded, setReplaceExpanded] = useState<boolean>(false);

  const [blockedUiState, setBlockedUiState] = useState<{
    key: string;
    expanded: boolean;
  }>({
    key: "",
    expanded: false,
  });

  const [alternativeUiState, setAlternativeUiState] = useState<{
    key: string;
    expanded: boolean;
  }>({
    key: "",
    expanded: false,
  });

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    payload?: {
      worker: Worker;
      validation: ManualVsAutoValidationResult;
    };
  }>({ open: false });

  const [overrideUiState, setOverrideUiState] = useState<{
    key: string;
    isOverrideMode: boolean;
    confirmOpen: boolean;
  }>({
    key: "",
    isOverrideMode: false,
    confirmOpen: false,
  });

  const isOverrideMode =
    overrideUiState.key === slot.id ? overrideUiState.isOverrideMode : false;

  const overrideConfirmOpen =
    overrideUiState.key === slot.id ? overrideUiState.confirmOpen : false;

  const ready = true;

  const evaluation = useMemo(() => {
    if (!ready) {
      return EMPTY_EVALUATION;
    }

    return evaluateManualSlotCandidates({
      slot,
      workers,
      outlets,
      policy: effectivePolicy,
      slots,
      searchText,
    });
  }, [ready, slot, workers, outlets, effectivePolicy, slots, searchText]);

  const blockedPanelKey = useMemo(() => {
    return `${slot.id}::${searchText}`;
  }, [slot.id, searchText]);

  const blockedExpanded =
    blockedUiState.key === blockedPanelKey ? blockedUiState.expanded : false;

  const alternativeExpanded =
    alternativeUiState.key === blockedPanelKey
      ? alternativeUiState.expanded
      : false;

  const {
    outlet,
    slotIndex,
    eligible,
    blocked,
    bestMatch,
    otherEligible,
    blockedSummary,
  } = evaluation;

  function handleAssign(workerId: string) {
    const validation = validateManualVsAutoAssignment({
      slot,
      slots,
      workers,
      outlets,
      policy: effectivePolicy,
      selectedWorkerId: workerId,
    });

    if (validation.overrideLevel === "high_risk_override") {
      const worker = workers.find((w) => w.id === workerId);

      if (!worker) return;

      setConfirmState({
        open: true,
        payload: {
          worker,
          validation,
        },
      });

      return;
    }

    setOverrideUiState({
      key: slot.id,
      isOverrideMode: false,
      confirmOpen: false,
    });

    onAssign(workerId, validation);
  }

  function handleConfirmOverride() {
    if (!confirmState.payload) return;

    const { worker, validation } = confirmState.payload;

    setOverrideUiState({
      key: slot.id,
      isOverrideMode: false,
      confirmOpen: false,
    });

    onAssign(worker.id, validation);
    setConfirmState({ open: false });
  }

  function handleCancelOverride() {
    setConfirmState({ open: false });
  }

  function handleToggleBlocked() {
    setBlockedUiState({
      key: blockedPanelKey,
      expanded: !blockedExpanded,
    });
  }

  function handleToggleAlternative() {
    setAlternativeUiState({
      key: blockedPanelKey,
      expanded: !alternativeExpanded,
    });
  }

  function handleConfirmForceOverride() {
    setOverrideUiState({
      key: slot.id,
      isOverrideMode: true,
      confirmOpen: false,
    });
  }

  function handleCancelForceOverride() {
    setOverrideUiState({
      key: slot.id,
      isOverrideMode,
      confirmOpen: false,
    });
  }

  function renderGovernancePreview(
    validation: ManualVsAutoValidationResult | undefined,
  ) {
    if (!validation || !validation.isValidated) {
      return null;
    }

    if (validation.overrideLevel === "aligned") {
      return (
        <div className="mt-2">
          <div className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            {getOverrideBadgeLabel(validation.overrideLevel)}
          </div>

          <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
            {validation.summary}
          </div>
        </div>
      );
    }

    return (
      <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-900/30">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={[
              "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold",
              getOverrideBadgeClassName(validation.overrideLevel),
            ].join(" ")}
          >
            {getOverrideBadgeLabel(validation.overrideLevel)}
          </span>

          {validation.bestMatchWorkerId ? (
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-900 dark:text-slate-300">
              Best match: {validation.bestMatchWorkerId}
            </span>
          ) : null}
        </div>

        <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
          {validation.summary}
        </div>
      </div>
    );
  }

  const bestMatchExplanation = useMemo(() => {
    if (!bestMatch || !outlet) {
      return null;
    }

    return explainAssignmentDecision({
      slot,
      chosenWorker: bestMatch.w,
      workers,
      slots,
      outlet: {
        id: outlet.id,
        name: outlet.name,
        zone: outlet.zone ?? "",
        halal_site: outlet.halal_site ?? false,
        address: "",
        postal: "",
      },
      policy: {
        enforce_banned_outlet: policy.enforce_banned_outlet,
        enforce_trained_outlet: policy.enforce_trained_outlet,
        enforce_halal_rule: policy.enforce_halal_rule,
        enforce_student_cap: policy.enforce_student_cap,
        fairness_weight: policy.fairness_weight,
        distance_weight: policy.distance_weight,
        discipline_weight: policy.discipline_weight,
        min_rest_hours_between_shifts: policy.min_rest_hours_between_shifts,
        max_consecutive_days: policy.max_consecutive_days,
      },
      maxDailyHours: policy.max_daily_hours,
    });
  }, [bestMatch, outlet, slot, workers, slots, policy]);

  const decisionSnapshot = useMemo(() => {
    return buildCandidateDecisionSnapshot({
      evaluation,
      bestMatchConfidenceLabel: bestMatchExplanation?.confidenceLabel ?? null,
    });
  }, [evaluation, bestMatchExplanation]);

  const decisionView = useMemo(() => {
    return buildSchedulerDecisionView({
      bestMatchWorker: bestMatch?.w ?? null,
      explanation: bestMatchExplanation,
      snapshot: decisionSnapshot,
      consistency: null,
    });
  }, [bestMatch, bestMatchExplanation, decisionSnapshot]);

  const decisionSummary = useMemo(() => {
    const hasBestMatch = !!bestMatch;
    const hasEligibleOptions =
      (bestMatch ? otherEligible.length : eligible.length) > 0;

    if (hasBestMatch) {
      return {
        title: "Recommendation available",
        description: "System found a suitable worker for this shift.",
        sub: "You can assign the recommended worker or review other available options.",
        risk: decisionView.snapshot.riskLabel,
      };
    }

    if (!hasEligibleOptions) {
      return {
        title: "No safe candidate available",
        description:
          "All currently available workers are blocked by scheduling constraints.",
        sub: "Review blocked candidates below or adjust staffing inputs before assigning.",
        risk: "high" as const,
      };
    }

    return {
      title: "Limited options available",
      description:
        "No optimal match was found, but some eligible workers are still available.",
      sub: "Manual assignment may be required.",
      risk: decisionView.snapshot.riskLabel,
    };
  }, [
    bestMatch,
    eligible.length,
    otherEligible.length,
    decisionView.snapshot.riskLabel,
  ]);

  // useEffect(() => {
  //   // console.log("[WorkerPicker] Candidate evaluation", {
  //   //   slotId: slot.id,
  //   //   mode,
  //   //   searchText,
  //   //   eligibleCount: eligible.length,
  //   //   blockedCount: blocked.length,
  //   //   bestMatch: bestMatch?.w.id ?? null,
  //   //   blockedSummary,
  //   //   sampleBlocked: blocked.slice(0, 5).map((item) => ({
  //   //     workerId: item.w.id,
  //   //     workerName: item.w.name,
  //   //     reasons: item.reasons,
  //   //   })),
  //   // });
  // }, [slot.id, mode, searchText, eligible, blocked, bestMatch, blockedSummary]);

  if (!outlet) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Please ensure outlet exists in current dataset.
        </div>
      </div>
    );
  }

  const displayOnlyShift = isDisplayOnlyShift({ slot, outlet });
  const currentDispatchState: ShiftActionUiState = deriveShiftActionUiState({
    slot,
    dispatch,
    outlet,
  });

  const allowedActions = dispatch?.allowed_actions ?? [];
  const blockedReason = dispatch?.blocked_reason ?? null;

  const currentWorkerName = resolveWorkerDisplayName({
    currentWorker,
    workers,
    slot,
  });

  // NEW: Shift Action domain view model.
  // KEEP: existing local resolvers above still provide the source values, so current behavior is preserved.
  // CHANGE: permission/display aggregation now has a ControlTower-style domain entry point.
  const shiftActionVm = getShiftActionViewModel({
    slot,
    outlet,
    displayOnlyShift,
    currentDispatchState,
    allowedActions,
    currentWorker,
    currentWorkerName,
    isOverrideMode,
  });

  // CHANGED: display-only UI must follow domain result.
  // Reason: OFF / STANDBY / Discipline Issue should share the same display-only drawer behavior.
  const effectiveDisplayOnly = shiftActionVm.displayOnly;

  const currentAssignmentUi = effectiveDisplayOnly
    ? getCurrentAssignmentDispatchUi(t, "display_only")
    : getCurrentAssignmentDispatchUi(t, currentDispatchState);

  const shiftEndDateTime = new Date(
    `${slot.date}T${slot.end?.slice(0, 5) ?? "00:00"}:00`,
  );

  const isShiftExpired =
    Number.isFinite(shiftEndDateTime.getTime()) &&
    new Date() > shiftEndDateTime;

  const isShiftCompleted =
    currentDispatchState === "accepted" && isShiftExpired;

  const isShiftExpiredWithoutConfirmation =
    currentDispatchState !== "accepted" && isShiftExpired;

  const bannerUi = effectiveDisplayOnly
    ? getShiftActionBannerUi("display_only")
    : getShiftActionBannerUi(currentDispatchState);
  const disableSelectAsReplacement =
    shiftActionFeatureFlags.disableSelectAsReplacement;

  const hasResolvedWorker = shiftActionVm.hasResolvedWorker;

  const currentAssignmentAvatar = buildResolvedWorkerAvatarLabel({
    currentWorker,
    workerName: currentWorkerName,
  });

  const canSendCurrentAssignment = shiftActionVm.canSendCurrentAssignment;

  const canSupervisorResolve = shiftActionVm.canSupervisorResolve;

  const canAcceptCurrentAssignment = shiftActionVm.canAcceptCurrentAssignment;

  const canRejectCurrentAssignment = shiftActionVm.canRejectCurrentAssignment;

  const isAssignmentLocked = shiftActionVm.isAssignmentLocked;

  const canAssign = shiftActionVm.canAssign;

  const latestAttemptNo =
    dispatch?.latest_attempt_no ?? dispatch?.attempt_count ?? 0;

  const maxAttemptCount = dispatch?.attempt_count ?? 0;

  const attemptLabel =
    latestAttemptNo > 0 && maxAttemptCount > 0
      ? t("scheduler.shiftAction.attemptOf", {
        current: latestAttemptNo,
        total: maxAttemptCount,
      })
      : t("scheduler.admin.na");

  const selectedShiftDate =
    buildSlotContextMeta(slot) || t("scheduler.admin.na");

  const selectedShiftTime =
    buildSlotMeta(slot) || t("scheduler.admin.na");
  const statusLabel =
    effectiveDisplayOnly
      ? t("scheduler.shiftAction.displayOnlyBadge")
      : currentDispatchState === "accepted"
        ? t("scheduler.shiftAction.confirmed")
        : currentDispatchState === "sendable"
          ? t("scheduler.shiftAction.ready")
          : currentDispatchState === "retrying"
            ? t("scheduler.shiftAction.retrying")
            : currentDispatchState === "pending"
              ? t("scheduler.shiftAction.pending")
              : currentDispatchState === "manual_review"
                ? t("scheduler.shiftAction.needsReview")
                : currentDispatchState === "rejected"
                  ? t("scheduler.shiftAction.rejected")
                  : currentDispatchState === "already_notified"
                    ? t("scheduler.shiftAction.alreadyNotifiedBadge")
                    : currentDispatchState === "blocked"
                      ? t("scheduler.shiftAction.blocked")
                      : t("scheduler.shiftAction.unknown");
  const currentAttemptValue =
    latestAttemptNo > 0 && maxAttemptCount > 0
      ? t("scheduler.shiftAction.attemptOf", {
        current: latestAttemptNo,
        total: maxAttemptCount,
      })
      : t("scheduler.admin.na");

  const visibleAlternativeRows = (bestMatch ? otherEligible : eligible).slice(
    0,
    4,
  );

  const timelineState = resolveTimelineState({
    currentDispatchState,
    isShiftExpired,
    hasCurrentWorker: hasResolvedWorker,
    latestAttemptNo,
    isDisplayOnly: effectiveDisplayOnly,
  });

  const isWaiting =
    currentDispatchState === "pending" || currentDispatchState === "retrying";

  function renderTimelineStep(args: {
    label: React.ReactNode;
    sub: string;
    state: TimelineStepState;
  }) {
    const { label, sub, state } = args;

    return (
      <div className="relative z-10 min-w-0 text-center">
        <div className="flex items-center justify-center">
          <div
            className={[
              "flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-bold",
              state === "done"
                ? "border-emerald-600 bg-emerald-600 text-white"
                : state === "error"
                  ? "border-red-600 bg-red-600 text-white"
                  : state === "current"
                    ? "border-blue-600 bg-white text-blue-600 dark:bg-slate-950"
                    : "border-slate-300 bg-slate-200 text-slate-400 dark:border-slate-700 dark:bg-slate-800",
            ].join(" ")}
          >
            {state === "done" ? "✓" : state === "error" ? "×" : ""}
          </div>
        </div>
        <div className="mt-2 text-[11px] font-bold text-slate-900 dark:text-slate-100">
          {label}
        </div>
        <div className="mt-1 whitespace-pre-line text-[10px] leading-4 text-slate-500 dark:text-slate-400">
          {sub}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-[calc(100vh-140px)] min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        <div className="space-y-4 pb-4">
          {!effectiveDisplayOnly ? (
            <section
              className={[
                "rounded-2xl border p-4",
                bannerUi.containerClassName,
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                  <div
                    className={[
                      "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
                      bannerUi.iconClassName,
                    ].join(" ")}
                  >
                    {bannerUi.icon}
                  </div>

                  <div className="min-w-0">
                    <div
                      className={[
                        "text-base font-bold",
                        bannerUi.titleClassName,
                      ].join(" ")}
                    >
                      {effectiveDisplayOnly
                        ? t("scheduler.shiftAction.displayOnlyShift")
                        : currentDispatchState === "accepted"
                          ? t("scheduler.shiftAction.workerConfirmed")
                          : currentDispatchState === "sendable"
                            ? t("scheduler.shiftAction.readyToNotify")
                            : currentDispatchState === "retrying"
                              ? t("scheduler.shiftAction.retryingWorkerResponse")
                              : currentDispatchState === "pending"
                                ? t(
                                  "scheduler.shiftAction.waitingForWorkerResponse",
                                )
                                : currentDispatchState === "manual_review"
                                  ? t(
                                    "scheduler.shiftAction.needsSupervisorFollowUp",
                                  )
                                  : currentDispatchState === "rejected"
                                    ? t("scheduler.shiftAction.workerRejected")
                                    : currentDispatchState === "already_notified"
                                      ? t("scheduler.shiftAction.alreadyNotified")
                                      : currentDispatchState === "blocked"
                                        ? t(
                                          "scheduler.shiftAction.actionUnavailable",
                                        )
                                        : t(
                                          "scheduler.shiftAction.dispatchUnavailable",
                                        )}
                    </div>

                    <div className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                      {effectiveDisplayOnly
                        ? t("scheduler.shiftAction.displayOnlyShiftHelp")
                        : currentDispatchState === "accepted"
                          ? t("scheduler.shiftAction.workerConfirmedHelp")
                          : currentDispatchState === "sendable"
                            ? t("scheduler.shiftAction.readyToNotifyHelp")
                            : currentDispatchState === "retrying"
                              ? t(
                                "scheduler.shiftAction.retryingWorkerResponseHelp",
                              )
                              : currentDispatchState === "pending"
                                ? t(
                                  "scheduler.shiftAction.waitingForWorkerResponseHelp",
                                )
                                : currentDispatchState === "manual_review"
                                  ? t(
                                    "scheduler.shiftAction.needsSupervisorFollowUpHelp",
                                  )
                                  : currentDispatchState === "rejected"
                                    ? t(
                                      "scheduler.shiftAction.workerRejectedHelp",
                                    )
                                    : currentDispatchState === "already_notified"
                                      ? t(
                                        "scheduler.shiftAction.alreadyNotifiedHelp",
                                      )
                                      : currentDispatchState === "blocked"
                                        ? blockedReason ||
                                        t(
                                          "scheduler.shiftAction.actionUnavailableHelp",
                                        )
                                        : t(
                                          "scheduler.shiftAction.dispatchUnavailableHelp",
                                        )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t("scheduler.shiftAction.attempt")}
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                    {currentAttemptValue}
                  </div>
                </div>

                <div
                  className={[
                    "shrink-0 rounded-full px-4 py-2 text-sm font-bold",
                    currentAssignmentUi.badgeClassName,
                  ].join(" ")}
                >
                  {statusLabel}
                </div>
              </div>
            </section>
          ) : null}
          {!effectiveDisplayOnly ? (
            <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <button
                type="button"
                disabled={!canAcceptCurrentAssignment || !onRespondWorkerSlots}
                onClick={async () => {
                  if (!onRespondWorkerSlots || !canAcceptCurrentAssignment)
                    return;
                  await onRespondWorkerSlots([slot.id], "accepted");
                }}
                className={[
                  "group flex min-h-[76px] items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-150",
                  canAcceptCurrentAssignment && onRespondWorkerSlots
                    ? "border-emerald-300 bg-emerald-600 text-white shadow-sm hover:-translate-y-0.5 hover:bg-emerald-700"
                    : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
                    canAcceptCurrentAssignment && onRespondWorkerSlots
                      ? "bg-white text-emerald-600"
                      : "bg-slate-200 text-slate-400 dark:bg-slate-800",
                  ].join(" ")}
                >
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">
                    {t("scheduler.shiftAction.acceptShift")}
                  </span>
                  <span className="mt-1 block text-xs opacity-90">
                    {t("scheduler.shiftAction.acceptShiftHelp")}
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={!canRejectCurrentAssignment || !onRespondWorkerSlots}
                onClick={async () => {
                  if (!onRespondWorkerSlots || !canRejectCurrentAssignment)
                    return;
                  await onRespondWorkerSlots([slot.id], "rejected");
                }}
                className={[
                  "group flex min-h-[76px] items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-150",
                  canRejectCurrentAssignment && onRespondWorkerSlots
                    ? "border-red-300 bg-white text-red-600 hover:-translate-y-0.5 hover:bg-red-50 dark:border-red-900/40 dark:bg-slate-950 dark:text-red-300 dark:hover:bg-red-950/20"
                    : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2",
                    canRejectCurrentAssignment && onRespondWorkerSlots
                      ? "border-red-500 text-red-600 dark:border-red-400 dark:text-red-300"
                      : "border-slate-300 text-slate-400 dark:border-slate-700",
                  ].join(" ")}
                >
                  <XCircle className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">
                    {t("scheduler.shiftAction.rejectShift")}
                  </span>
                  <span className="mt-1 block text-xs text-slate-600 dark:text-slate-400">
                    {t("scheduler.shiftAction.rejectShiftHelp")}
                  </span>
                </span>
                <Info className="h-4 w-4 shrink-0 opacity-70" />
              </button>

              <button
                type="button"
                disabled={
                  notifyLoading ||
                  !canSendCurrentAssignment ||
                  !onNotifyCurrentAssignment
                }
                onClick={() => {
                  if (
                    notifyLoading ||
                    !canSendCurrentAssignment ||
                    !onNotifyCurrentAssignment
                  )
                    return;
                  onNotifyCurrentAssignment();
                }}
                className={[
                  "group flex min-h-[76px] items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-150",
                  notifyLoading ||
                    !canSendCurrentAssignment ||
                    !onNotifyCurrentAssignment
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500"
                    : "border-blue-300 bg-white text-blue-700 hover:-translate-y-0.5 hover:bg-blue-50 dark:border-blue-900/40 dark:bg-slate-950 dark:text-blue-300 dark:hover:bg-blue-950/20",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
                    notifyLoading ||
                      !canSendCurrentAssignment ||
                      !onNotifyCurrentAssignment
                      ? "bg-slate-200 text-slate-400 dark:bg-slate-800"
                      : "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
                  ].join(" ")}
                >
                  {notifyLoading ? (
                    <Hourglass className="h-6 w-6" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">
                    {notifyLoading
                      ? t("scheduler.shiftAction.sendingMessage")
                      : t("scheduler.shiftAction.resendMessage")}
                  </span>
                  <span className="mt-1 block text-xs text-slate-600 dark:text-slate-400">
                    {attemptLabel}
                  </span>
                </span>
              </button>
            </section>
          ) : null}

          {!effectiveDisplayOnly ? (
            <section className="overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm dark:border-blue-900/40 dark:bg-slate-950">
              <div className="flex w-full items-center justify-between gap-4 p-4 text-left">
                <button
                  type="button"
                  onClick={() => setReplaceExpanded((value) => !value)}
                  className="flex min-w-0 flex-1 items-center gap-4 text-left"
                  aria-expanded={replaceExpanded}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                    <UserRound className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-blue-700 dark:text-blue-300">
                      {t("scheduler.shiftAction.replaceWorker")}
                      {replaceExpanded ? (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                          {t("scheduler.shiftAction.expanded")}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {replaceExpanded
                        ? t("scheduler.shiftAction.replaceWorkerExpandedHelp")
                        : t("scheduler.shiftAction.replaceWorkerHelp")}
                    </div>
                  </div>
                </button>

                {replaceExpanded ? (
                  <button
                    type="button"
                    onClick={() => setReplaceExpanded(false)}
                    className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                  >
                    {t("scheduler.shiftAction.cancelReplace")}
                  </button>
                ) : null}

                <div className="shrink-0">
                  {replaceExpanded ? (
                    <ChevronUp className="h-5 w-5 text-blue-700 dark:text-blue-300" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-blue-700 dark:text-blue-300" />
                  )}
                </div>
              </div>

              {replaceExpanded ? (
                <div className="border-t border-blue-100 bg-blue-50/10 p-4 dark:border-blue-900/30 dark:bg-blue-950/5">
                  {currentWorker ? (
                    <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                      <div className="mb-3 text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {t("scheduler.shiftAction.replacingCurrentWorker")}
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-500 text-lg font-bold text-white">
                            {currentAssignmentAvatar}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="font-bold text-slate-900 dark:text-slate-100">
                                {currentWorker.name}
                              </div>
                              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                                {t("scheduler.shiftAction.currentWorker")}
                              </span>
                            </div>
                            <div className="mt-1 truncate text-xs text-slate-600 dark:text-slate-400">
                              {buildWorkerSubMeta(currentWorker)}
                            </div>
                            <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                              {buildWorkerHoursMeta({
                                worker: currentWorker,
                                slot,
                                slotIndex,
                              })}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div
                            className={[
                              "rounded-full px-3 py-1 text-xs font-semibold",
                              currentAssignmentUi.badgeClassName,
                            ].join(" ")}
                          >
                            {currentAssignmentUi.badgeLabel}
                          </div>
                          <div className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                            {attemptLabel}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <div className="mb-4">
                    <SchedulerSearchBar
                      value={searchText}
                      onChange={setSearchText}
                      onReset={() => setSearchText("")}
                      placeholder={t(
                        "scheduler.shiftAction.searchWorkerPlaceholder",
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/25 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/5">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          ⭐ {t("scheduler.shiftAction.bestMatch")} (
                          {t("scheduler.shiftAction.recommended")})
                        </div>
                      </div>

                      {bestMatch ? (
                        <div className="rounded-2xl border border-emerald-200 bg-white p-4 dark:border-emerald-900/40 dark:bg-slate-950">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 gap-3">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                                {buildWorkerAvatarLabel(bestMatch.w)}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-slate-100">
                                  {bestMatch.w.name}
                                </div>
                                <div className="mt-1 truncate text-xs text-slate-600 dark:text-slate-400">
                                  {buildWorkerSubMeta(bestMatch.w)}
                                </div>
                                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                                  {buildWorkerHoursMeta({
                                    worker: bestMatch.w,
                                    slot,
                                    slotIndex,
                                  })}
                                </div>
                              </div>
                            </div>
                            <div className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                              {t("scheduler.shiftAction.available")}
                            </div>
                          </div>

                          <div className="mt-4 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                            {(decisionView.explanation.reasons.length
                              ? decisionView.explanation.reasons.slice(0, 2)
                              : [
                                t(
                                  "scheduler.shiftAction.closestMatchToRoleSkills",
                                ),
                                t(
                                  "scheduler.shiftAction.availableForEntireShift",
                                ),
                              ]
                            ).map((reason) => (
                              <div
                                key={reason}
                                className="flex items-center gap-2"
                              >
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                <span>{reason}</span>
                              </div>
                            ))}
                          </div>

                          {renderGovernancePreview(
                            validateManualVsAutoAssignment({
                              slot,
                              slots,
                              workers,
                              outlets,
                              policy: effectivePolicy,
                              selectedWorkerId: bestMatch.w.id,
                            }),
                          )}

                          <button
                            type="button"
                            disabled={disableSelectAsReplacement || !canAssign}
                            onClick={() => {
                              if (disableSelectAsReplacement) return;
                              if (!canAssign) return;
                              handleAssign(bestMatch.w.id);
                            }}
                            className={[
                              "mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white transition-all duration-150",
                              disableSelectAsReplacement || !canAssign
                                ? "cursor-not-allowed bg-slate-300"
                                : "bg-emerald-600 hover:bg-emerald-700",
                            ].join(" ")}
                          >
                            <UserRound className="h-4 w-4" />
                            {t("scheduler.shiftAction.selectAsReplacement")}
                          </button>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-emerald-200 bg-white/70 px-3 py-6 text-sm text-slate-500 dark:border-emerald-900/40 dark:bg-slate-950/40 dark:text-slate-400">
                          {decisionSummary.description}
                        </div>
                      )}
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                      <div className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">
                        {t("scheduler.shiftAction.alternativeWorkers", {
                          count: bestMatch
                            ? otherEligible.length
                            : eligible.length,
                        })}
                      </div>

                      <div className="space-y-2">
                        {visibleAlternativeRows.map(
                          ({ w, recommendedReasons }) => (
                            <button
                              key={w.id}
                              type="button"
                              disabled={disableSelectAsReplacement || !canAssign}
                              onClick={() => {
                                if (disableSelectAsReplacement) return;
                                if (!canAssign) return;
                                handleAssign(w.id);
                              }}
                              className={[
                                "flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition dark:border-slate-800 dark:bg-slate-950",
                                disableSelectAsReplacement || !canAssign
                                  ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                                  : undefined
                              ].join(" ")}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                                  {buildWorkerAvatarLabel(w)}
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {w.name}
                                  </div>
                                  <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                                    {buildWorkerHoursMeta({
                                      worker: w,
                                      slot,
                                      slotIndex,
                                    })}
                                  </div>
                                  {recommendedReasons.length > 0 ? (
                                    <div className="mt-1 truncate text-[10px] text-emerald-700 dark:text-emerald-300">
                                      {recommendedReasons
                                        .slice(0, 1)
                                        .join(" • ")}
                                    </div>
                                  ) : null}
                                </div>
                              </div>
                              <span className="shrink-0 rounded-lg border border-blue-200 px-2 py-1 text-[11px] font-semibold text-blue-700 dark:border-blue-900/40 dark:text-blue-300">
                                {t("scheduler.shiftAction.select")}
                              </span>
                            </button>
                          ),
                        )}

                        {!visibleAlternativeRows.length ? (
                          <div className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            {decisionSummary.sub}
                          </div>
                        ) : null}
                      </div>

                      {(bestMatch ? otherEligible.length : eligible.length) >
                        visibleAlternativeRows.length ? (
                        <button
                          type="button"
                          className="mt-3 w-full text-center text-xs font-bold text-blue-700 dark:text-blue-300"
                          onClick={handleToggleAlternative}
                        >
                          {t("scheduler.shiftAction.viewAllAlternatives", {
                            count: bestMatch
                              ? otherEligible.length
                              : eligible.length,
                          })}
                        </button>
                      ) : null}
                    </section>

                    <section className="rounded-2xl border border-red-100 bg-red-50/30 p-4 dark:border-red-900/40 dark:bg-red-950/10">
                      <div className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">
                        {t("scheduler.shiftAction.blockedWorkers", {
                          count: blocked.length,
                        })}
                      </div>

                      <div className="space-y-2">
                        {blocked.slice(0, 4).map(({ w, reasons }) => (
                          <div
                            key={w.id}
                            className="rounded-xl border border-red-200 bg-white px-3 py-2.5 dark:border-red-900/40 dark:bg-slate-950"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-700 dark:bg-red-950/40 dark:text-red-300">
                                  {buildWorkerAvatarLabel(w)}
                                </div>

                                <div className="min-w-0">
                                  <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {w.name}
                                  </div>
                                  <div className="mt-0.5 truncate text-[11px] font-medium text-red-600 dark:text-red-300">
                                    {reasons.slice(0, 1).join(" • ")}
                                  </div>
                                </div>
                              </div>

                              <span className="text-red-500">🔒</span>
                            </div>
                          </div>
                        ))}

                        {!blocked.length ? (
                          <div className="rounded-xl border border-dashed border-red-200 px-3 py-6 text-sm text-slate-500 dark:border-red-900/40 dark:text-slate-400">
                            {t("scheduler.shiftAction.noBlockedWorkers")}
                          </div>
                        ) : null}
                      </div>

                      {blocked.length > 4 ? (
                        <button
                          type="button"
                          className="mt-3 w-full text-center text-xs font-bold text-blue-700 dark:text-blue-300"
                          onClick={handleToggleBlocked}
                        >
                          {t("scheduler.shiftAction.viewAllBlocked", {
                            count: blocked.length,
                          })}
                        </button>
                      ) : null}
                    </section>
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}

          <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t("scheduler.shiftAction.shiftTimeline")}
            </div>
            {effectiveDisplayOnly ? (
              <div className="relative mt-5 grid grid-cols-2 gap-2">
                <div className="absolute left-[25%] right-[25%] top-[14px] h-px bg-slate-200 dark:bg-slate-800" />
                {renderTimelineStep({
                  label: t("scheduler.shiftAction.planned"),
                  sub: selectedShiftDate,
                  state: "done",
                })}
                {renderTimelineStep({
                  label: t("scheduler.shiftAction.assigned"),
                  sub: currentWorkerName,
                  state: "done",
                })}
              </div>
            ) : (
              <div className="relative mt-5 grid grid-cols-6 gap-2">
                <div className="absolute left-[8%] right-[8%] top-[14px] h-px bg-slate-200 dark:bg-slate-800" />
                {renderTimelineStep({
                  label: t("scheduler.shiftAction.planned"),
                  sub: selectedShiftDate,
                  state: timelineState.planned,
                })}
                {renderTimelineStep({
                  label: t("scheduler.shiftAction.assigned"),
                  sub: hasResolvedWorker ? currentWorkerName : t("scheduler.admin.na"),
                  state: timelineState.assigned,
                })}
                {renderTimelineStep({
                  label: t("scheduler.shiftAction.whatsappSent"),
                  sub: latestAttemptNo > 0 ? attemptLabel : t("scheduler.admin.na"),
                  state: timelineState.whatsappSent,
                })}
                {renderTimelineStep({
                  label: t("scheduler.shiftAction.waitingForResponse"),
                  sub:
                    isWaiting && !isShiftExpired
                      ? t("scheduler.shiftAction.now")
                      : timelineState.waiting === "error"
                        ? t("scheduler.shiftAction.notCompleted")
                        : t("scheduler.admin.na"),
                  state: timelineState.waiting,
                })}
                {renderTimelineStep({
                  label: t("scheduler.shiftAction.accepted"),
                  sub:
                    currentDispatchState === "accepted"
                      ? isShiftCompleted
                        ? "—"
                        : t("scheduler.shiftAction.now")
                      : timelineState.accepted === "error"
                        ? t("scheduler.shiftAction.notCompleted")
                        : "—",
                  state: timelineState.accepted,
                })}
                {renderTimelineStep({
                  label: (
                    <span className="inline-flex items-center gap-1">
                      {t("scheduler.shiftAction.completed")}
                      <InfoTooltip>
                        {t("scheduler.shiftAction.completedAutoRemark")}
                      </InfoTooltip>
                    </span>
                  ),
                  sub: isShiftCompleted
                    ? t("scheduler.shiftAction.now")
                    : isShiftExpiredWithoutConfirmation
                      ? t("scheduler.shiftAction.notCompleted")
                      : "—",
                  state: timelineState.completed,
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-500 text-lg font-bold text-white">
                  {currentAssignmentAvatar}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {currentWorkerName}
                    </div>
                    {currentWorker ? (
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                        {t("scheduler.shiftAction.currentWorker")}
                      </span>
                    ) : null}
                  </div>
                  {currentWorker ? (
                    <>
                      <div className="mt-1 truncate text-xs text-slate-600 dark:text-slate-400">
                        {buildWorkerSubMeta(currentWorker)}
                      </div>
                      <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {buildWorkerHoursMeta({
                          worker: currentWorker,
                          slot,
                          slotIndex,
                        })}
                      </div>
                    </>
                  ) : null}
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div
                  className={[
                    "rounded-full px-3 py-1 text-xs font-semibold",
                    currentAssignmentUi.badgeClassName,
                  ].join(" ")}
                >
                  {statusLabel}
                </div>
                <div className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                  {attemptLabel}
                </div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t("scheduler.shiftAction.shiftContext")}
              </div>
              <div className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {t("scheduler.shiftAction.outlet")}
                  </span>
                  <span className="text-right">{outlet.name}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-500">
                    <UserRound className="h-3.5 w-3.5" />
                    {t("scheduler.shiftAction.role")}
                  </span>
                  <span className="text-right">
                    {getString(
                      (slot as unknown as Record<string, unknown>)["role"],
                    ) || t("scheduler.admin.na")}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-semibold text-slate-500">
                    <Clock3 className="h-3.5 w-3.5" />
                    {t("scheduler.shiftAction.time")}
                  </span>
                  <span className="text-right">{selectedShiftTime}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-slate-500">
                    {t("scheduler.shiftAction.slotId")}
                  </span>
                  <span className="truncate text-right">{slot.id}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t("scheduler.shiftAction.actionsInfo")}
              </div>
              <div className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex justify-between gap-3">
                  <span className="font-semibold text-slate-500">
                    {t("scheduler.shiftAction.maxAttempts")}
                  </span>
                  <span>{maxAttemptCount || t("scheduler.admin.na")}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="font-semibold text-slate-500">
                    {t("scheduler.shiftAction.currentAttempt")}
                  </span>
                  <span>{currentAttemptValue}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="font-semibold text-slate-500">
                    {t("scheduler.shiftAction.dispatchState")}
                  </span>
                  <span
                    className={[
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      currentAssignmentUi.badgeClassName,
                    ].join(" ")}
                  >
                    {statusLabel}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {effectiveDisplayOnly ? (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Info className="h-3.5 w-3.5" />
                      {t("scheduler.shiftAction.displayOnly")}
                    </span>
                  ) : null}
                  {canAcceptCurrentAssignment ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t("scheduler.shiftAction.acceptShift")}
                    </span>
                  ) : null}
                  {canRejectCurrentAssignment ? (
                    <span className="inline-flex items-center gap-1 text-red-600">
                      <XCircle className="h-3.5 w-3.5" />
                      {t("scheduler.shiftAction.rejectShift")}
                    </span>
                  ) : null}
                  {canSendCurrentAssignment ? (
                    <span className="inline-flex items-center gap-1 text-blue-700">
                      <Send className="h-3.5 w-3.5" />
                      {t("scheduler.shiftAction.resendMessage")}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t("scheduler.shiftAction.auditTrail")}
                </div>
                <button
                  type="button"
                  className="text-xs font-bold text-blue-700 dark:text-blue-300"
                >
                  {t("scheduler.shiftAction.viewAll")}
                </button>
              </div>
              <div className="mt-3 space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex gap-2">
                  <span className="mt-1 h-2 w-2 rounded-full bg-emerald-600" />
                  <div>
                    <div className="font-semibold">
                      {t("scheduler.shiftAction.whatsappSentAttempt", {
                        attempt: latestAttemptNo || 0,
                      })}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {t("scheduler.shiftAction.bySystem")}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="mt-1 h-2 w-2 rounded-full bg-emerald-600" />
                  <div>
                    <div className="font-semibold">
                      {t("scheduler.shiftAction.assignedToWorker", {
                        worker: currentWorkerName || t("scheduler.admin.na"),
                      })}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {t("scheduler.shiftAction.bySupervisor")}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="mt-1 h-2 w-2 rounded-full bg-emerald-600" />
                  <div>
                    <div className="font-semibold">
                      {t("scheduler.shiftAction.manualSlotCreated")}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {t("scheduler.shiftAction.bySupervisor")}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-red-200 bg-red-50/40 p-4 text-center dark:border-red-900/40 dark:bg-red-950/10">
            <div className="flex items-center justify-center gap-2 text-sm font-bold text-red-700 dark:text-red-300">
              <Trash2 className="h-4 w-4" />
              {t("scheduler.shiftAction.removeShift")}
            </div>
            <div className="mt-1 text-xs text-red-700/80 dark:text-red-300/80">
              {t("scheduler.shiftAction.removeShiftHelp")}
            </div>
          </section>

          <section className="rounded-2xl border border-blue-200 bg-blue-50/40 p-3 text-xs text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/10 dark:text-blue-300">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <div>{t("scheduler.shiftAction.tip")}</div>
            </div>
          </section>
        </div>
      </div>

      <ConfirmModal
        open={overrideConfirmOpen}
        title={t("scheduler.shiftAction.overrideConfirmedTitle")}
        description={
          <div className="text-sm text-slate-700 dark:text-slate-200">
            {t("scheduler.shiftAction.overrideConfirmedDescription")}
          </div>
        }
        confirmText={t("scheduler.shiftAction.enableOverride")}
        cancelText={t("scheduler.shiftAction.cancel")}
        variant="danger"
        onConfirm={handleConfirmForceOverride}
        onCancel={handleCancelForceOverride}
      />

      <ConfirmModal
        open={confirmState.open}
        title={t("scheduler.shiftAction.highRiskOverrideTitle")}
        description={
          confirmState.payload ? (
            <div>
              <div className="mb-2 text-sm text-slate-700 dark:text-slate-200">
                {confirmState.payload.validation.summary}
              </div>

              {confirmState.payload.validation.reasons?.length ? (
                <ul className="ml-4 list-disc text-xs text-slate-600 dark:text-slate-300">
                  {confirmState.payload.validation.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null
        }
        confirmText={t("scheduler.shiftAction.proceed")}
        cancelText={t("scheduler.shiftAction.cancel")}
        variant="danger"
        onConfirm={handleConfirmOverride}
        onCancel={handleCancelOverride}
      />
    </div>
  );
}
