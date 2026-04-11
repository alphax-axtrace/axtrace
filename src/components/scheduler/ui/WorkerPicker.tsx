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
   - ✅ KEEP: existing picker layout and eligible/blocked list UX

   2026-03-12
   - ✅ FIX: current assigned worker is excluded from Eligible list
   - ✅ UPDATE: current assigned worker now appears in Blocked list with reason
   - ✅ ADD: daily assigned hours calculation for WorkerPicker eligibility
   - ✅ FIX: workers exceeding 8 daily hours are now blocked in WorkerPicker

   2026-03-17
   - ✅ UPDATE: refresh WorkerPicker visual hierarchy for product-grade mobile/desktop UX
   - ✅ UPDATE: improve header, search bar, action row, and eligible/blocked cards
   - ✅ KEEP: eligibility logic, assign/unassign behavior, and props unchanged

   2026-03-17
   - ✅ UPDATE: simplify mobile picker hierarchy for faster decision flow
   - ✅ UPDATE: stack search and unassign on mobile, keep row layout on sm+
   - ✅ UPDATE: make Blocked list collapsible and secondary to Eligible list
   - ✅ UPDATE: move worker name above ID and reduce nested scroll areas
   - ✅ KEEP: existing eligibility, assignment, and outlet resolution logic unchanged

   2026-03-18
   - ✅ ADD: optional showBulkTip prop to control bulk assignment hint visibility
   - ✅ KEEP: default behavior unchanged (no breaking change)

   2026-03-19
   - ✅ ADD: "Why recommended" explanation tags for eligible workers
   - ✅ ADD: rule-based recommendation reasons using existing worker / slot / outlet data
       • Has required skill
       • Trained for outlet
       • Near outlet (same zone)
       • Low assigned hours
       • Strong discipline score
       • Available for this shift (fallback)
   - ✅ KEEP: existing eligibility / blocked reason logic unchanged
   - ✅ KEEP: no API / prop contract changes (MVP-safe additive enhancement)

   2026-03-19
   - ✅ UPDATE: split Eligible into Best Match + Eligible Workers sections
   - ✅ UPDATE: improve decision-focused visual hierarchy without changing props or rules
   - ✅ KEEP: existing assign/unassign behavior unchanged
   - ✅ UPDATE: enrich worker cards with operational scheduling metadata
   - ✅ ADD: worker search now supports employer / permit type / payment type / zone / remarks
   - ✅ ADD: worker card sub-meta display for ID / employer / permit / payment / zone
   - ✅ ADD: today / weekly assigned hours summary for best match, eligible, and blocked cards
   - ✅ KEEP: existing props, eligibility logic, and assign/unassign behavior unchanged
   - ✅ UPDATE: remove WorkerPicker-owned top title/header for shared drawer-shell usage
   - ✅ UPDATE: WorkerPicker now focuses on content sections while outer SchedulerDrawer owns header UX
   - ✅ KEEP: replace and assign mode content behavior unchanged
   - ✅ PERF: precompute assigned-hours and assigned-slot indexes for WorkerPicker eligibility
   - ✅ PERF: remove repeated per-worker full-slot scans during Best Match evaluation
   - ✅ UX: show loading state while computing Best Match / eligible candidates
   - ✅ KEEP: existing WorkerPicker props and assignment behavior unchanged
   - ✅ UX: hide blocked summary pills while candidate recomputation is in progress
   - ✅ UX: reset blocked panel expansion when slot/search context changes
   - ✅ UX: reset eligible pagination when candidate inputs change to avoid stale list state
   - ✅ UX: make selected shift context more explicit with day/date and slot identity
   - ✅ UX: improve bulk-next visibility when consecutive open shifts share the same outlet/time
   - ✅ UX: show duplicate-slot position context when multiple open shifts share the same outlet/day/time

   2026-03-20
   - ✅ MOVE: manual candidate evaluation orchestration to application helper
   - ✅ UPDATE: WorkerPicker now consumes evaluateManualSlotCandidates result
   - ✅ KEEP: existing UI behavior, props contract, assign/unassign flow unchanged
   - ✅ NO BREAKING CHANGE: orchestration extraction only

   2026-03-21
   - UPDATE: merge assignment explainability into Best Match section for clearer decision-first UX
   - KEEP: Best Match visible even when no recommendation exists
   - IMPROVE: no-recommendation state now explains blocked constraints directly inside Best Match
   - UPDATE: hide Alternative Options only when no eligible workers exist
   - IMPROVE: strengthen Best Match failure-state styling as a system conclusion card
   - ADD: Best Match risk badge using decisionSummary risk level
   - REMOVE: redundant Alternative empty-state message when no additional eligible workers exist

   2026-03-23
   - REPLACE: window.confirm with controlled ConfirmModal
   - ADD: confirmState for high-risk override flow
   - REPLACE: direct assign → modal-controlled assign for high risk
   - ADD: confirm override handler
   - ADD: cancel override handler
   - ADD: ConfirmModal integration
   - UPDATE: show validation.summary for decision-level clarity

   2026-03-25
   - ✅ PERF: defer initial manual candidate evaluation until after drawer mount
   - ✅ PERF: allow WorkerPicker shell to render before heavy evaluation starts
   - ✅ KEEP: existing props, eligibility rules, and assign/unassign behavior unchanged

   2026-03-30
   - ✅ FIX: remove synchronous setState calls inside effects to satisfy React guidance
   - ✅ REPLACE: ready/isComputing effect resets with derived async activation keys
   - ✅ REPLACE: eligible pagination and blocked panel reset effects with key-scoped UI state
   - ✅ REPLACE: slot change pulse effect with key-based remount animation
   - ✅ KEEP: existing UX, loading behavior, candidate evaluation flow, and props unchanged

   2026-04-07
  - ADD: notifyLoading support for current assignment WhatsApp action
  - IMPROVE: show loading state for drawer-level single notify CTA
  - ALIGN: drawer current assignment notify action with board-level single notify behavior
  
  2026-04-08
  - FIX: show bottom respond actions only for pending and no_response assignment states
  - FIX: hide Accept / Reject actions after accepted or rejected responses
  - IMPROVE: keep rejected flow focused on reassignment instead of repeated response actions
  - ALIGN: WorkerPicker response CTA visibility with scheduler dispatch lifecycle
  - ADD: strict assignment locking when dispatch_status = accepted
  - FIX: prevent reassignment via Best Match card when assignment is confirmed
  - FIX: prevent reassignment via Assign Best Match CTA when assignment is confirmed
  - FIX: prevent reassignment via Alternative Options when assignment is confirmed
  - IMPROVE: apply disabled styling (opacity + cursor) to Best Match and Alternative Options in locked state
  - IMPROVE: align visual and interaction behavior across all reassignment entry points
  - ALIGN: UI behavior with coordination system lifecycle (accepted = locked)
  - ADD: collapsible behavior for Alternative Options (default collapsed)
  - ADD: local UI state to control Alternative Options expand/collapse
  - ADD: fixed max height for Alternative Options panel
  - ADD: internal scroll for long candidate lists to prevent layout overflow
  - IMPROVE: stabilize assign drawer layout by preventing content from expanding outer container
  - IMPROVE: enhance usability by reducing visual noise and prioritizing Best Match
  - ALIGN: Alternative Options behavior with enterprise drawer patterns (progressive disclosure)
  - ADD: override mode to unlock assignment when dispatch_status is accepted
  - ADD: Override CTA in Current Assignment panel (accepted state only)
  - ADD: confirmation modal before enabling override
  - UPDATE: assignment lock logic to respect override mode (accepted && !override)
  - UPDATE: reset override mode after reassignment
  - UPDATE: reset override state on slot change to prevent leakage
  - KEEP: existing notify, respond, and assignment flows unchanged
  - KEEP: backend schema and API contracts unchanged (UI-only override)

   2026-04-11
   - ALIGN: consume shared frontend dispatch contract instead of local WorkerPicker dispatch type
   - ALIGN: centralize assignment lock / assign / unassign gating from shared dispatch capability inputs
   - FIX: disable Unassign when current assignment is contract-locked
   - KEEP: existing notify/respond UI behavior and backend contract unchanged
   - ALIGN: remove WorkerPicker-local dispatch view shape and consume shared frontend dispatch contract fields
   - ALIGN: use shared dispatch payload fields (`slot_id`, `display_state`, `blocked_reason`, `allowed_actions`) for current assignment state
   - FIX: centralize assignment lock gating around contract-driven dispatch capability inputs
   - FIX: disable unassign when current assignment is contract-locked
   - KEEP: existing notify / accept / reject behavior unchanged
   - KEEP: existing override UX and assignment flow unchanged
  ====================================================================== */

"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Hourglass, MessageCircle, Send } from "lucide-react";
import type { JobSlot, Worker } from "../types";
import type {
  FrontendDispatchDisplayState,
  FrontendDispatchItem,
} from "../workspace/dispatch/dispatchTypes";
import type {
  ManualOverrideLevel,
  ManualVsAutoValidationResult,
} from "../application/validateManualVsAutoAssignment";

import { durationHours } from "../engine/utils";

import SchedulerSearchBar from "./SchedulerSearchBar";
import ConfirmModal from "./ConfirmModal";

import {
  evaluateManualSlotCandidates,
  type ManualCandidateEvaluationResult,
} from "../application/evaluateManualSlotCandidates";
import { explainAssignmentDecision } from "../application/explainAssignmentDecision";
import { buildCandidateDecisionSnapshot } from "../application/buildCandidateDecisionSnapshot";
import { buildSchedulerDecisionView } from "../application/buildSchedulerDecisionView";
import { validateManualVsAutoAssignment } from "../application/validateManualVsAutoAssignment";

function getString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function buildSlotMeta(slot: JobSlot): string {
  const hours = durationHours(slot.start, slot.end);
  const hoursLabel =
    hours > 0
      ? `${Number.isInteger(hours) ? hours : hours.toFixed(1)}hrs`
      : "";

  return [`${slot.start}-${slot.end}`, hoursLabel]
    .filter(Boolean)
    .join(" • ");
}

function buildSlotContextMeta(slot: JobSlot): string {
  const r = slot as unknown as Record<string, unknown>;

  const dateLabel = getString(r["date"]) ?? "";
  const dayLabel =
    getString(r["dow"]) ??
    getString(r["day"]) ??
    getString(r["weekday"]) ??
    "";

  return [dayLabel, dateLabel].filter(Boolean).join(" • ");
}

function buildSlotDuplicatePositionMeta(args: {
  slot: JobSlot;
  slots: JobSlot[];
}): string {
  const { slot, slots } = args;

  const sameGroup = slots.filter((item) => {
    const itemStart = item.start;
    const itemEnd = item.end;
    const itemDow = item.dow;
    const itemOutletId = item.outlet_id;

    return (
      itemDow === slot.dow &&
      itemOutletId === slot.outlet_id &&
      itemStart === slot.start &&
      itemEnd === slot.end
    );
  });

  if (sameGroup.length <= 1) {
    return "";
  }

  const ordered = [...sameGroup].sort((a, b) => a.id.localeCompare(b.id));
  const currentIndex = ordered.findIndex((item) => item.id === slot.id);

  if (currentIndex === -1) {
    return "";
  }

  return `${currentIndex + 1} of ${ordered.length}`;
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

function getCurrentAssignmentDispatchUi(
  state: FrontendDispatchDisplayState
): {
  containerClassName: string;
  accentClassName: string;
  eyebrowClassName: string;
  badgeClassName: string;
  badgeLabel: string;
  helperText: string;
} {
  switch (state) {
    case "pending":
      return {
        containerClassName:
          "border-amber-200 bg-amber-50/40 dark:border-amber-900/40 dark:bg-amber-950/10",
        accentClassName: "bg-amber-500 dark:bg-amber-400",
        eyebrowClassName: "text-amber-700 dark:text-amber-300",
        badgeClassName:
          "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
        badgeLabel: "Pending",
        helperText: "WhatsApp notification sent. Waiting for worker response.",
      };

    case "accepted":
      return {
        containerClassName:
          "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/10",
        accentClassName: "bg-emerald-500 dark:bg-emerald-400",
        eyebrowClassName: "text-emerald-700 dark:text-emerald-300",
        badgeClassName:
          "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
        badgeLabel: "Confirmed",
        helperText: "Worker confirmed this assignment via WhatsApp.",
      };

    case "rejected":
      return {
        containerClassName:
          "border-red-200 bg-red-50/40 dark:border-red-900/40 dark:bg-red-950/10",
        accentClassName: "bg-red-500 dark:bg-red-400",
        eyebrowClassName: "text-red-700 dark:text-red-300",
        badgeClassName:
          "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
        badgeLabel: "Rejected",
        helperText: "Worker rejected this assignment. Reassignment may be needed.",
      };

    case "already_dispatched":
      return {
        containerClassName:
          "border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/30",
        accentClassName: "bg-slate-400 dark:bg-slate-500",
        eyebrowClassName: "text-slate-700 dark:text-slate-300",
        badgeClassName:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
        badgeLabel: "Dispatched",
        helperText: "Notification has already been dispatched.",
      };

    case "sendable":
      return {
        containerClassName:
          "border-blue-200 bg-blue-50/40 dark:border-blue-900/40 dark:bg-blue-950/10",
        accentClassName: "bg-blue-500 dark:bg-blue-400",
        eyebrowClassName: "text-blue-700 dark:text-blue-300",
        badgeClassName:
          "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
        badgeLabel: "Ready",
        helperText: "Assignment is set and ready for worker notification.",
      };

    case "skipped":
      return {
        containerClassName:
          "border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/30",
        accentClassName: "bg-slate-400 dark:bg-slate-500",
        eyebrowClassName: "text-slate-700 dark:text-slate-300",
        badgeClassName:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
        badgeLabel: "Skipped",
        helperText: "Dispatch was skipped for this assignment.",
      };

    case "ignored":
    case "unknown":
    default:
      return {
        containerClassName:
          "border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/30",
        accentClassName: "bg-slate-400 dark:bg-slate-500",
        eyebrowClassName: "text-slate-700 dark:text-slate-300",
        badgeClassName:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
        badgeLabel: "Unknown",
        helperText: "Dispatch state is unavailable for this assignment.",
      };
  }
}

function buildWorkerAvatarLabel(worker: Worker): string {
  const raw = worker.name?.trim() || worker.id?.trim() || "W";

  return raw.charAt(0).toUpperCase();
}

function getDispatchStatusLine(state: FrontendDispatchDisplayState): {
  icon: React.ReactNode;
  text: string;
  textClassName: string;
} {
  switch (state) {
    case "pending":
      return {
        icon: <Hourglass className="h-3.5 w-3.5" />,
        text: "WhatsApp notification sent. Waiting for worker response.",
        textClassName: "text-amber-700 dark:text-amber-300",
      };

    case "accepted":
      return {
        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
        text: "Worker confirmed this assignment via WhatsApp.",
        textClassName: "text-emerald-700 dark:text-emerald-300",
      };

    case "rejected":
      return {
        icon: <MessageCircle className="h-3.5 w-3.5" />,
        text: "Worker rejected this assignment. Reassignment may be needed.",
        textClassName: "text-red-700 dark:text-red-300",
      };

    case "already_dispatched":
      return {
        icon: <MessageCircle className="h-3.5 w-3.5" />,
        text: "Notification has already been dispatched.",
        textClassName: "text-slate-700 dark:text-slate-300",
      };

    case "sendable":
      return {
        icon: <Send className="h-3.5 w-3.5" />,
        text: "Assignment is set and ready for worker notification.",
        textClassName: "text-emerald-700 dark:text-emerald-300",
      };

    case "skipped":
      return {
        icon: <MessageCircle className="h-3.5 w-3.5" />,
        text: "Dispatch was skipped for this assignment.",
        textClassName: "text-slate-700 dark:text-slate-300",
      };

    case "ignored":
    case "unknown":
    default:
      return {
        icon: <MessageCircle className="h-3.5 w-3.5" />,
        text: "Dispatch state is unavailable for this assignment.",
        textClassName: "text-slate-700 dark:text-slate-300",
      };
  }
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

function buildPillClassName(
  tone: "loading" | "ready" | "review" | "unavailable" | "danger"
): string {
  const base = "rounded-full px-2.5 py-1 text-[11px] font-semibold";

  const toneClass =
    tone === "loading"
      ? "bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300"
      : tone === "ready"
        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
        : tone === "review"
          ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
          : tone === "danger"
            ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300"
            : "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300";

  return `${base} ${toneClass}`;
}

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

export default function WorkerPicker(props: {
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
    validation: ManualVsAutoValidationResult
  ) => void;
  onUnassign: () => void;
  showBulkTip?: boolean;
  currentWorker?: Worker | null;
  mode?: "assign" | "replace";
  dispatch?: Pick<
    FrontendDispatchItem,
    "slot_id" | "display_state" | "blocked_reason" | "allowed_actions"
  > | null;
  notifyLoading?: boolean;
  onNotifyCurrentAssignment?: () => void;
  onRespondWorkerSlots?: (
    slotIds: string[],
    action: "accepted" | "rejected"
  ) => Promise<{ ok: boolean; reason?: string }>;
}) {
  const {
    slot,
    workers,
    outlets,
    policy,
    slots,
    onAssign,
    onUnassign,
    showBulkTip = false,
    currentWorker = null,
    mode = "assign",
    dispatch = null,
    notifyLoading = false,
    onNotifyCurrentAssignment,
    onRespondWorkerSlots,
  } = props;

  const effectivePolicy = useMemo(
    () => ({
      ...policy,
      max_daily_hours: 12,
      enforce_trained_outlet: false,
    }),
    [policy]
  );

  const slotDuplicateMeta = useMemo(() => {
    return buildSlotDuplicatePositionMeta({
      slot,
      slots,
    });
  }, [slot, slots]);

  const [searchText, setSearchText] = useState<string>("");
  const [activatedSlotId, setActivatedSlotId] = useState<string>("");
  const [settledEvaluationKey, setSettledEvaluationKey] = useState<string>("");

  const [eligibleUiState, setEligibleUiState] = useState<{
    key: string;
    count: number;
  }>({
    key: "",
    count: 20,
  });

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

  const ready = activatedSlotId === slot.id;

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

  const evaluationKey = useMemo(() => {
    return [
      slot.id,
      searchText,
      workers.length,
      outlets.length,
      slots.length,
      mode,
      String(effectivePolicy.enforce_banned_outlet),
      String(effectivePolicy.enforce_trained_outlet),
      String(effectivePolicy.enforce_halal_rule),
      String(effectivePolicy.enforce_student_cap),
      String(effectivePolicy.fairness_weight),
      String(effectivePolicy.distance_weight),
      String(effectivePolicy.discipline_weight),
      String(effectivePolicy.min_rest_hours_between_shifts),
      String(effectivePolicy.max_consecutive_days),
      String(effectivePolicy.max_daily_hours ?? ""),
    ].join("::");
  }, [
    slot.id,
    searchText,
    workers.length,
    outlets.length,
    slots.length,
    mode,
    effectivePolicy.enforce_banned_outlet,
    effectivePolicy.enforce_trained_outlet,
    effectivePolicy.enforce_halal_rule,
    effectivePolicy.enforce_student_cap,
    effectivePolicy.fairness_weight,
    effectivePolicy.distance_weight,
    effectivePolicy.discipline_weight,
    effectivePolicy.min_rest_hours_between_shifts,
    effectivePolicy.max_consecutive_days,
    effectivePolicy.max_daily_hours,
  ]);

  const eligiblePaginationKey = useMemo(() => {
    return [
      slot.id,
      searchText,
      workers.length,
      policy.enforce_banned_outlet,
      policy.enforce_trained_outlet,
      policy.enforce_halal_rule,
      policy.enforce_student_cap,
      policy.fairness_weight,
      policy.distance_weight,
      policy.discipline_weight,
      policy.min_rest_hours_between_shifts,
      policy.max_consecutive_days,
      policy.max_daily_hours ?? "",
    ].join("::");
  }, [
    slot.id,
    searchText,
    workers.length,
    policy.enforce_banned_outlet,
    policy.enforce_trained_outlet,
    policy.enforce_halal_rule,
    policy.enforce_student_cap,
    policy.fairness_weight,
    policy.distance_weight,
    policy.discipline_weight,
    policy.min_rest_hours_between_shifts,
    policy.max_consecutive_days,
    policy.max_daily_hours,
  ]);

  const blockedPanelKey = useMemo(() => {
    return `${slot.id}::${searchText}`;
  }, [slot.id, searchText]);

  const visibleEligibleCount =
    eligibleUiState.key === eligiblePaginationKey ? eligibleUiState.count : 20;

  const blockedExpanded =
    blockedUiState.key === blockedPanelKey ? blockedUiState.expanded : false;

  const alternativeExpanded =
    alternativeUiState.key === blockedPanelKey
      ? alternativeUiState.expanded
      : false;

  const isComputing = !ready || settledEvaluationKey !== evaluationKey;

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

  function handleShowMore() {
    const total = bestMatch ? otherEligible.length : eligible.length;

    setEligibleUiState({
      key: eligiblePaginationKey,
      count: Math.min(visibleEligibleCount + 20, total),
    });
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

  function handleOpenOverrideConfirm() {
    setOverrideUiState({
      key: slot.id,
      isOverrideMode,
      confirmOpen: true,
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
    validation: ManualVsAutoValidationResult | undefined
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

  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setActivatedSlotId(slot.id);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [slot.id]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setSettledEvaluationKey(evaluationKey);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [ready, evaluationKey]);

  useEffect(() => {
    console.log("[WorkerPicker] Candidate evaluation", {
      slotId: slot.id,
      mode,
      searchText,
      eligibleCount: eligible.length,
      blockedCount: blocked.length,
      bestMatch: bestMatch?.w.id ?? null,
      blockedSummary,
      sampleBlocked: blocked.slice(0, 5).map((item) => ({
        workerId: item.w.id,
        workerName: item.w.name,
        reasons: item.reasons,
      })),
    });
  }, [slot.id, mode, searchText, eligible, blocked, bestMatch, blockedSummary]);

  if (!outlet) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Please ensure outlet exists in current dataset.
        </div>
      </div>
    );
  }

  const alternativeCount = bestMatch ? otherEligible.length : eligible.length;
  const isNoEligibleState = !isComputing && !bestMatch && eligible.length === 0;
  const currentDispatchState: FrontendDispatchDisplayState =
    dispatch?.display_state ?? "unknown";

  const allowedActions = dispatch?.allowed_actions ?? [];
  const blockedReason = dispatch?.blocked_reason ?? null;

  const currentAssignmentUi =
    getCurrentAssignmentDispatchUi(currentDispatchState);

  const currentAssignmentAvatar = currentWorker
    ? buildWorkerAvatarLabel(currentWorker)
    : "W";

  const currentAssignmentStatusLine =
    getDispatchStatusLine(currentDispatchState);

  const canSendCurrentAssignment =
    allowedActions.includes("send") || allowedActions.includes("notify");

  const canAcceptCurrentAssignment = allowedActions.includes("accept");
  const canRejectCurrentAssignment = allowedActions.includes("reject");

  const canRespondCurrentAssignment =
    canAcceptCurrentAssignment || canRejectCurrentAssignment;

  const canOverrideAcceptedAssignment = currentDispatchState === "accepted";

  const isAssignmentLocked = useMemo(() => {
    if (isOverrideMode) {
      return false;
    }

    const hasAnyDispatchAction =
      allowedActions.includes("notify") ||
      allowedActions.includes("send") ||
      allowedActions.includes("accept") ||
      allowedActions.includes("reject");

    if (!hasAnyDispatchAction) {
      return true;
    }

    if (currentDispatchState === "accepted") {
      return true;
    }

    return false;
  }, [allowedActions, currentDispatchState, isOverrideMode]);

  const canAssign = !isAssignmentLocked;
  const canUnassign = !isAssignmentLocked;

  const hasBottomRespondBar =
    mode === "replace" &&
    !!currentWorker &&
    !!onRespondWorkerSlots &&
    canRespondCurrentAssignment;

  return (
    <div className="relative flex h-[calc(100vh-140px)] min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="shrink-0 space-y-4">
        <section
          key={slot.id}
          className="animate-[pulse_0.7s_ease-out] rounded-2xl border border-blue-100 bg-blue-50/20 p-3 dark:border-blue-900/30 dark:bg-blue-950/5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Selected Shift
              </div>

              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {outlet.name}
              </div>

              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {buildSlotContextMeta(slot)}
              </div>

              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {buildSlotMeta(slot)}
              </div>

              <div className="mt-1 text-[11px] text-slate-300 dark:text-slate-600">
                Slot ID: {slot.id}
              </div>

              {showBulkTip ? (
                <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Tip: Assign a worker, then click{" "}
                  <span className="font-semibold">Next Shift</span> to continue
                  bulk assignment.
                </div>
              ) : null}
            </div>

            <div className="shrink-0 flex flex-col items-center">
              <div
                className={[
                  "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold",
                  mode === "replace"
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                    : "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
                ].join(" ")}
              >
                {mode === "replace" ? "Assigned Shift" : "Open Shift"}
              </div>

              {mode !== "replace" && slotDuplicateMeta ? (
                <div className="mt-1 min-w-[28px] text-center text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {slotDuplicateMeta.replace(" of ", "/")}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {mode === "replace" && currentWorker ? (
          <section
            className={[
              "relative overflow-hidden rounded-2xl border p-3",
              "shadow-[0_6px_18px_rgba(16,185,129,0.10)]",
              currentAssignmentUi.containerClassName,
            ].join(" ")}
          >
            <div
              className={[
                "absolute inset-y-0 left-0 w-1 rounded-l-2xl",
                currentAssignmentUi.accentClassName,
              ].join(" ")}
            />
            <div className="pl-2">
              <div className="flex items-start justify-between gap-3">
                <div
                  className={[
                    "text-[11px] font-semibold uppercase tracking-wide",
                    currentAssignmentUi.eyebrowClassName,
                  ].join(" ")}
                >
                  Current Assignment
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className={[
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                      currentAssignmentUi.badgeClassName,
                    ].join(" ")}
                  >
                    {currentAssignmentUi.badgeLabel}
                  </div>

                  {currentDispatchState === "pending" && (
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                      <Hourglass className="h-4 w-4" />
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-end justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="h-10 w-10 flex items-center justify-center rounded-full bg-blue-100/80 font-semibold text-blue-700 ring-1 ring-blue-200 dark:ring-blue-900/40">
                    {currentAssignmentAvatar}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {currentWorker.name}
                    </div>

                    <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {buildWorkerSubMeta(currentWorker)}
                    </div>

                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {buildWorkerHoursMeta({
                        worker: currentWorker,
                        slot,
                        slotIndex,
                      })}
                    </div>

                    <div
                      className={[
                        "mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium",
                        currentAssignmentStatusLine.textClassName,
                      ].join(" ")}
                    >
                      <span className="inline-flex items-center gap-1">
                        {currentAssignmentStatusLine.icon}
                        <span className="font-semibold">WhatsApp</span>
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        • {currentAssignmentStatusLine.text}
                      </span>
                    </div>

                    {blockedReason ? (
                      <div className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                        {blockedReason}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2 self-end">
                  {canOverrideAcceptedAssignment ? (
                    isOverrideMode ? (
                      <div className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
                        Override Enabled
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenOverrideConfirm}
                        className="inline-flex h-9 items-center justify-center rounded-full border border-amber-200 bg-amber-50 px-3 text-[11px] font-semibold text-amber-700 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-amber-100 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300 dark:hover:bg-amber-950/30"
                      >
                        Override
                      </button>
                    )
                  ) : null}

                  {onNotifyCurrentAssignment ? (
                    <>
                      <button
                        type="button"
                        onClick={onNotifyCurrentAssignment}
                        disabled={notifyLoading || !canSendCurrentAssignment}
                        title={
                          notifyLoading
                            ? "Sending WhatsApp..."
                            : "Send WhatsApp for this worker and assignment"
                        }
                        aria-label={
                          notifyLoading
                            ? "Sending WhatsApp..."
                            : "Send WhatsApp for this worker and assignment"
                        }
                        className={[
                          "inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150",
                          notifyLoading || !canSendCurrentAssignment
                            ? "cursor-not-allowed bg-slate-200 text-slate-400 shadow-none dark:bg-slate-800 dark:text-slate-500"
                            : "bg-emerald-500 text-white shadow-[0_6px_16px_rgba(16,185,129,0.22)] hover:-translate-y-0.5 hover:bg-emerald-600 active:translate-y-0",
                        ].join(" ")}
                      >
                        {notifyLoading ? (
                          <Hourglass className="h-4 w-4" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        {notifyLoading ? "Sending..." : "Send WhatsApp"}
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <SchedulerSearchBar
              value={searchText}
              onChange={setSearchText}
              onReset={() => setSearchText("")}
              placeholder="Search worker ID, name, employer, permit type..."
            />
          </div>

          {mode === "replace" && currentWorker ? (
            <button
              type="button"
              disabled={!canUnassign}
              className={[
                "inline-flex h-10 shrink-0 items-center justify-center rounded-xl border px-4 text-sm font-medium shadow-sm transition-colors",
                !canUnassign
                  ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500"
                  : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300 dark:hover:bg-red-950/30",
              ].join(" ")}
              onClick={() => {
                if (!canUnassign) return;
                onUnassign();
              }}
            >
              Unassign
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="h-full min-h-0 overflow-y-auto pr-1">
          <div
            className={[
              "mt-4 space-y-3",
              hasBottomRespondBar ? "pb-24" : "pb-4",
            ].join(" ")}
          >
            <section
              className={[
                "rounded-2xl border p-3",
                bestMatch
                  ? "border-emerald-200 bg-emerald-50/25 dark:border-emerald-900/40 dark:bg-emerald-950/5"
                  : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40",
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div
                    className={[
                      "text-[11px] font-semibold uppercase tracking-wide",
                      bestMatch
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-slate-500 dark:text-slate-400",
                    ].join(" ")}
                  >
                    Best Match
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!isComputing ? (
                    <div
                      className={[
                        "rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase",
                        decisionSummary.risk === "high"
                          ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                          : decisionSummary.risk === "medium"
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
                      ].join(" ")}
                    >
                      Risk {decisionSummary.risk}
                    </div>
                  ) : null}

                  <div
                    className={buildPillClassName(
                      isComputing
                        ? "loading"
                        : bestMatch
                          ? "ready"
                          : "unavailable"
                    )}
                  >
                    {isComputing ? "Loading" : bestMatch ? "Ready" : "Unavailable"}
                  </div>
                </div>
              </div>

              {isComputing ? (
                <div className="mt-3 rounded-xl border border-dashed border-emerald-200 px-3 py-5 text-sm text-slate-500 dark:border-emerald-900/40 dark:text-slate-400">
                  Finding best match...
                </div>
              ) : bestMatch ? (
                <div
                  role="button"
                  tabIndex={canAssign ? 0 : -1}
                  className={[
                    "mt-3 w-full rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-left transition dark:border-emerald-900/40 dark:bg-slate-950",
                    canAssign
                      ? "cursor-pointer hover:bg-emerald-50/50 active:scale-[0.995] dark:hover:bg-slate-900/40"
                      : "cursor-not-allowed opacity-50",
                  ].join(" ")}
                  onClick={() => {
                    if (!canAssign) return;
                    handleAssign(bestMatch.w.id);
                  }}
                  onKeyDown={(e) => {
                    if (!canAssign) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleAssign(bestMatch.w.id);
                    }
                  }}
                  aria-disabled={!canAssign}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                        {bestMatch.w.name}
                      </div>

                      <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {buildWorkerSubMeta(bestMatch.w)}
                      </div>

                      <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {buildWorkerHoursMeta({
                          worker: bestMatch.w,
                          slot,
                          slotIndex,
                        })}
                      </div>

                      {decisionView.explanation.summaryText ? (
                        <div className="mt-3 text-xs leading-5 text-slate-600 dark:text-slate-300">
                          {decisionView.explanation.summaryText}
                        </div>
                      ) : null}

                      {decisionView.explanation.reasons.length ? (
                        <div className="mt-3">
                          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            Decision factors
                          </div>

                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {decisionView.explanation.reasons
                              .slice(0, 3)
                              .map((reason) => (
                                <span
                                  key={`${bestMatch.w.id}-${reason}`}
                                  className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                                >
                                  {reason}
                                </span>
                              ))}
                          </div>
                        </div>
                      ) : null}

                      {renderGovernancePreview(
                        validateManualVsAutoAssignment({
                          slot,
                          slots,
                          workers,
                          outlets,
                          policy: effectivePolicy,
                          selectedWorkerId: bestMatch.w.id,
                        })
                      )}
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-2">
                      {decisionView.explanation.confidenceLabel !== "none" ? (
                        <div
                          className={[
                            "rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide",
                            decisionView.explanation.confidenceLabel === "high"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : decisionView.explanation.confidenceLabel === "medium"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                                : "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
                          ].join(" ")}
                        >
                          {decisionView.explanation.confidenceLabel} confidence
                        </div>
                      ) : null}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!canAssign) return;
                          handleAssign(bestMatch.w.id);
                        }}
                        className={[
                          "rounded-full px-3 py-1 text-[11px] font-semibold text-white",
                          !canAssign
                            ? "cursor-not-allowed bg-slate-300"
                            : "bg-emerald-600 hover:bg-emerald-700",
                        ].join(" ")}
                      >
                        Assign Best Match
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/40 px-3 py-4 dark:border-amber-900/40 dark:bg-amber-950/10">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {decisionSummary.title}
                  </div>

                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {decisionSummary.description}
                  </div>

                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {decisionSummary.sub}
                  </div>

                  {blockedSummary.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {blockedSummary.slice(0, 2).map((item) => (
                        <span
                          key={item.label}
                          className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                        >
                          {item.label} ({item.count})
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </section>

            {!isNoEligibleState ? (
              <section className="flex min-h-0 flex-col rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleToggleAlternative}
                  className="flex w-full items-start justify-between gap-3 text-left"
                  aria-expanded={alternativeExpanded}
                >
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Alternative Options
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {isComputing
                        ? "Loading..."
                        : bestMatch
                          ? otherEligible.length
                          : eligible.length}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div
                      className={buildPillClassName(
                        isComputing
                          ? "loading"
                          : alternativeCount > 0
                            ? "ready"
                            : "unavailable"
                      )}
                    >
                      {isComputing ? "Loading" : alternativeCount > 0 ? "Ready" : "Unavailable"}
                    </div>

                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {alternativeExpanded ? "Hide" : "Show"}
                    </span>
                  </div>
                </button>

                {alternativeExpanded ? (
                  <div className="mt-3 min-h-0">
                    <div className="max-h-[290px] min-h-0 overflow-y-auto pr-1">
                      <div className="space-y-2">
                        {isComputing ? (
                          <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            Loading eligible workers...
                          </div>
                        ) : (
                          <>
                            {!bestMatch && eligible.length > 0
                              ? eligible
                                  .slice(0, visibleEligibleCount)
                                  .map(({ w, recommendedReasons }) => (
                                    <button
                                      key={w.id}
                                      type="button"
                                      className={[
                                        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition dark:border-slate-800 dark:bg-slate-950",
                                        canAssign
                                          ? "hover:bg-slate-50 active:scale-[0.995] dark:hover:bg-slate-900/40"
                                          : "cursor-not-allowed opacity-50",
                                      ].join(" ")}
                                      onClick={() => {
                                        if (!canAssign) return;
                                        handleAssign(w.id);
                                      }}
                                    >
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                            {w.name}
                                          </div>

                                          <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                            {buildWorkerSubMeta(w)}
                                          </div>

                                          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                            {buildWorkerHoursMeta({
                                              worker: w,
                                              slot,
                                              slotIndex,
                                            })}
                                          </div>

                                          {recommendedReasons.length > 0 ? (
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                              {recommendedReasons
                                                .slice(0, 2)
                                                .map((reason) => (
                                                  <span
                                                    key={`${w.id}-${reason}`}
                                                    className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                                                  >
                                                    {reason}
                                                  </span>
                                                ))}
                                            </div>
                                          ) : null}

                                          {renderGovernancePreview(
                                            validateManualVsAutoAssignment({
                                              slot,
                                              slots,
                                              workers,
                                              outlets,
                                              policy: effectivePolicy,
                                              selectedWorkerId: w.id,
                                            })
                                          )}
                                        </div>

                                        <div
                                          className={[
                                            "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                            !canAssign
                                              ? "bg-slate-200 text-slate-400"
                                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
                                          ].join(" ")}
                                        >
                                          Assign
                                        </div>
                                      </div>
                                    </button>
                                  ))
                              : otherEligible
                                  .slice(0, visibleEligibleCount)
                                  .map(({ w, recommendedReasons }) => (
                                    <button
                                      key={w.id}
                                      type="button"
                                      className={[
                                        "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition dark:border-slate-800 dark:bg-slate-950",
                                        canAssign
                                          ? "hover:bg-slate-50 active:scale-[0.995] dark:hover:bg-slate-900/40"
                                          : "cursor-not-allowed opacity-50",
                                      ].join(" ")}
                                      onClick={() => {
                                        if (!canAssign) return;
                                        handleAssign(w.id);
                                      }}
                                    >
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                            {w.name}
                                          </div>

                                          <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                            {buildWorkerSubMeta(w)}
                                          </div>

                                          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                            {buildWorkerHoursMeta({
                                              worker: w,
                                              slot,
                                              slotIndex,
                                            })}
                                          </div>

                                          {recommendedReasons.length > 0 ? (
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                              {recommendedReasons
                                                .slice(0, 2)
                                                .map((reason) => (
                                                  <span
                                                    key={`${w.id}-${reason}`}
                                                    className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                                                  >
                                                    {reason}
                                                  </span>
                                                ))}
                                            </div>
                                          ) : null}

                                          {renderGovernancePreview(
                                            validateManualVsAutoAssignment({
                                              slot,
                                              slots,
                                              workers,
                                              outlets,
                                              policy: effectivePolicy,
                                              selectedWorkerId: w.id,
                                            })
                                          )}
                                        </div>

                                        <div
                                          className={[
                                            "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                            !canAssign
                                              ? "bg-slate-200 text-slate-400"
                                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
                                          ].join(" ")}
                                        >
                                          Assign
                                        </div>
                                      </div>
                                    </button>
                                  ))}

                            {((!bestMatch && eligible.length > visibleEligibleCount) ||
                              (bestMatch && otherEligible.length > visibleEligibleCount)) ? (
                              <button
                                type="button"
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900/40"
                                onClick={handleShowMore}
                              >
                                Show more (
                                {(bestMatch ? otherEligible.length : eligible.length) -
                                  visibleEligibleCount}{" "}
                                remaining)
                              </button>
                            ) : null}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}
              </section>
            ) : null}

            <section className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
              <button
                type="button"
                onClick={handleToggleBlocked}
                className="flex w-full items-start justify-between gap-3 text-left"
                aria-expanded={blockedExpanded}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Blocked Candidates
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {isComputing ? "Loading..." : blocked.length}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <div className={buildPillClassName(isComputing ? "loading" : "review")}>
                    {isComputing ? "Loading" : "Review"}
                  </div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {blockedExpanded ? "Hide" : "Show"}
                  </span>
                </div>
              </button>

              {!isComputing && blockedSummary.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {blockedSummary.map((item) => (
                    <span
                      key={item.label}
                      className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                    >
                      {item.label} ({item.count})
                    </span>
                  ))}
                </div>
              ) : null}

              {!isComputing && blocked.length > 0 ? (
                <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  These workers were excluded by scheduling rules.
                </div>
              ) : null}

              {blockedExpanded ? (
                <div className="mt-3 space-y-2">
                  {isComputing ? (
                    <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      Loading blocked candidates...
                    </div>
                  ) : (
                    <>
                      {blocked.map(({ w, reasons }) => (
                        <div
                          key={w.id}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {w.name}
                          </div>

                          <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {buildWorkerSubMeta(w)}
                          </div>

                          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {buildWorkerHoursMeta({
                              worker: w,
                              slot,
                              slotIndex,
                            })}
                          </div>

                          <div className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300">
                            {reasons.join(" • ")}
                          </div>
                        </div>
                      ))}

                      {!blocked.length ? (
                        <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                          No blocked workers.
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              ) : null}
            </section>
          </div>
        </div>
      </div>

      {hasBottomRespondBar ? (
        <div className="absolute bottom-0 left-0 right-0 border-t border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={!canAcceptCurrentAssignment}
              onClick={async () => {
                console.log("[WorkerPicker RESPOND CLICK]", {
                  slotId: slot.id,
                  action: "accepted",
                  hasHandler: !!onRespondWorkerSlots,
                });

                if (!onRespondWorkerSlots || !canAcceptCurrentAssignment) return;

                const result = await onRespondWorkerSlots([slot.id], "accepted");

                console.log("[WorkerPicker RESPOND RESULT]", result);
              }}
              className={[
                "inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white shadow-sm transition-all duration-150",
                !canAcceptCurrentAssignment
                  ? "cursor-not-allowed bg-slate-300"
                  : "bg-emerald-600 hover:-translate-y-0.5 hover:bg-emerald-700 active:translate-y-0",
              ].join(" ")}
            >
              <CheckCircle2 className="h-4 w-4" />
              Accept
            </button>

            <button
              type="button"
              disabled={!canRejectCurrentAssignment}
              onClick={async () => {
                console.log("[WorkerPicker RESPOND CLICK]", {
                  slotId: slot.id,
                  action: "rejected",
                  hasHandler: !!onRespondWorkerSlots,
                });

                if (!onRespondWorkerSlots || !canRejectCurrentAssignment) return;

                const result = await onRespondWorkerSlots([slot.id], "rejected");

                console.log("[WorkerPicker RESPOND RESULT]", result);
              }}
              className={[
                "inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white shadow-sm transition-all duration-150",
                !canRejectCurrentAssignment
                  ? "cursor-not-allowed bg-slate-300"
                  : "bg-red-600 hover:-translate-y-0.5 hover:bg-red-700 active:translate-y-0",
              ].join(" ")}
            >
              <span className="text-base leading-none">×</span>
              Reject
            </button>
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={overrideConfirmOpen}
        title="Override confirmed assignment?"
        description={
          <div className="text-sm text-slate-700 dark:text-slate-200">
            This worker has already confirmed via WhatsApp. Continue to unlock
            reassignment for this slot.
          </div>
        }
        confirmText="Enable Override"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmForceOverride}
        onCancel={handleCancelForceOverride}
      />

      <ConfirmModal
        open={confirmState.open}
        title="High-risk override detected"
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
        confirmText="Proceed"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmOverride}
        onCancel={handleCancelOverride}
      />
    </div>
  );
}