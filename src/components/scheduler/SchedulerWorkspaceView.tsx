"use client";

/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/SchedulerWorkspaceView.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Main workspace container for Scheduler.
   Handles state orchestration, workflow wiring, and layout composition.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 1 (Workspace Refactor: Utils Extraction)
   - MOVE: helper functions → workspace/utils (formatters, selectors, builders, tones)
   - KEEP: no change to scheduler logic, workflow, API, or UI behavior
   - IMPROVE: smaller file, better maintainability, reduced merge conflicts

   2026-03-30 — Phase 5 (Workspace Refactor: Workflow Extraction)
   - MOVE: async workflow actions → workspace/hooks/useSchedulerWorkflow
   - REMOVE: inline auto assign / publish / notify workflow functions from main file
   - KEEP: no change to scheduler behavior, payloads, or UI flow
   - IMPROVE: cleaner workspace container and lower merge conflict risk

   2026-03-31 — Workspace UI Unification
   - ADD: shared workspace hero shell for demo, alphaxtec, and app multi-tenant
   - ADD: tenant-aware workspace UI variant resolver
   - KEEP: demo story switcher restricted to demo mode only
   - IMPROVE: consistent new UI across tenants without duplicating workspace logic

   2026-03-31 — Badge Cleanup
   - FIX: prevent demo-only hero badge leakage into non-demo tenants
   - FIX: use tenant-aware primary hero badge for shared shell
   - REMOVE: duplicate tenant badge pill from shared hero shell
   - KEEP: existing scheduler workflow and presentation logic unchanged

   2026-04-07 — Mobile Week Bar UX Refinement (WOW polish)

  - REMOVE: duplicate week/date display inside mobile hero card
  - REMOVE: floating week row outside layout (causing visual inconsistency)
  - REMOVE: large date button inside Config tab (duplicate UX entry point)

  - ADD: single compact mobile week bar inside sticky header (above tabs)
    - 1-line layout: "start → end" + optional week label
    - always visible during scroll (sticky behavior)
    - acts as primary entry point for week picker

  - UPDATE: align week selection UX with navigation layer (tabs)
  - IMPROVE: reduce visual noise and duplication across mobile views
  - IMPROVE: create cleaner, more product-grade mobile experience

  - KEEP: existing logic, state, and picker behavior unchanged
  
   2026-04-07
   - ADD: centralize single-slot WhatsApp notify handling in workspace container
   - ADD: workspace-owned per-slot notify loading state for board and drawer
   - ALIGN: board and drawer single notify actions now use the same /api/scheduler/notify contract
   - IMPROVE: unify single-slot notify toast, audit, and DB-state update behavior
   - FIX: keep JobSlot.status as assignment state while using dispatch_status for WhatsApp pending state
   - FIX: avoid invalid pending assignment status in single-slot notify UI update
   - FIX: stop using /api/scheduler/run for dispatch status refresh
   - CHANGE: switch dispatch refresh to GET /api/scheduler/results
   - REMOVE: interval, focus, and visibility-based dispatch polling
   - ADD: event-driven dispatch refresh after init, notify, publish, and rerun
   - IMPROVE: patch slot-level dispatch fields without rebuilding workspace state
   - ADD: workspace-owned weekly worker notify handler using existing /api/scheduler/notify batch candidate payload
   - KEEP: single-slot notify flow unchanged for board card and drawer actions
   - IMPROVE: batch-mark selected worker assignments as pending before dispatch refresh
  
   2026-04-08
    - REPLACE: handleRespondWorkerSlots placeholder with real backend integration
    - ADD: call /api/scheduler/dispatch/respond using source_pk / source_sk contract
    - ADD: support accepted / rejected worker response actions
    - ADD: trigger refreshDispatchStatuses after response update
    - KEEP: no local state mutation; UI fully driven by backend (/results)
    - ALIGN: response flow with existing notify → pending → respond lifecycle
    - IMPROVE: enable end-to-end response loop (notify → respond → UI update)

    2026-04-09
    - FIX: align SchedulerWorkspaceView weekly notify handler signature with SchedulerWeeklyBoard options contract
    - CHANGE: accept phoneOverride via options object instead of raw string
    - FIX: normalize and inject manual phone override into notification candidates
    - KEEP: existing batch notify behavior unchanged when no override is provided
    
    2026-04-09 — Phase 1 (Dispatch Layer Extraction)
    - ADD: introduce workspace/dispatch layer (dispatchClient, dispatchTypes, dispatchMappers)
    - CHANGE: move notify logic out of SchedulerWorkspaceView into dispatchClient
    - CHANGE: move respond logic out of SchedulerWorkspaceView into dispatchClient (legacy contract preserved)
    - ADD: SlotLite adapter for mapping JobSlot → dispatch payload
    - CHANGE: replace inline fetch calls with notifyAndNormalize / respondLegacyAndNormalize
    - FIX: ensure notify API payload uses existing contract (notificationCandidates + week_label)
    - FIX: ensure respond flow uses existing legacy contract (source_pk / source_sk / dispatch_status)
    - KEEP: no changes to backend API, payload structure, or routing
    - KEEP: no UI/UX changes (board, drawer, modal behavior unchanged)
    - IMPROVE: reduce workspace complexity and centralize dispatch logic

    2026-04-09 — Phase 2 (Workspace Dispatch Boundary Hardening)
   - REMOVE: local JobSlot -> SlotLite mapping from SchedulerWorkspaceView
   - REMOVE: legacy respond payload construction (source_pk/source_sk/dispatch_status) from UI layer
   - REMOVE: unused buildSingleNotificationCandidate legacy helper
   - ADD: frontend-only DispatchIntent creation for single-slot and worker-batch notify orchestration
   - CHANGE: delegate slot normalization to dispatchMappers (buildDispatchSlotLiteList)
   - CHANGE: delegate notify candidate construction to intent-based mapper entry
   - CHANGE: delegate legacy respond request construction to dispatchMappers (buildLegacyRespondRequests)
   - KEEP: existing notify/respond API contracts unchanged
   - KEEP: existing modal interactions, audit behavior, toast behavior, and board UX unchanged
   - IMPROVE: make SchedulerWorkspaceView orchestration-only for dispatch flows

   2026-04-09 — Phase 3 (Production Hardening)
   - REMOVE: legacy notificationCandidates local state and reset flow
   - ADD: handler-level dispatch guards for invalid / duplicate / already-finalized states
   - ADD: request de-duplication for batch notify and respond flows
   - CHANGE: remove optimistic dispatch_status mutation after notify; rely on /results refresh
   - CHANGE: harden notify/respond user feedback for partial failures and skipped items
   - ADD: structured workspace-side audit/logging context for dispatch operations
   - KEEP: existing backend contracts and UI layout unchanged
   - FIX: add synchronous in-flight ref guard for single-slot notify flow
   - FIX: prevent duplicate WhatsApp notify requests during rapid repeated clicks
   - KEEP: existing dispatchClient contract, notify payload, toast flow, and refresh behavior unchanged
   
   2026-04-10 — Phase 4 (Contract-Driven Dispatch Primary)
  - REMOVE: workspace-owned dispatch business guard inference
  - CHANGE: consume backend-driven slot dispatch actionability via dispatch client helpers
  - KEEP: workspace as orchestration-only dispatch entry

     2026-04-10 — Phase 4 cleanup (Workspace dispatch contract alignment)
   - FIX: align getSlotDispatchView() with current buildSlotDispatchView frontend contract input
   - FIX: remove obsolete week_label from notifyAndNormalize request payload

    2026-04-11
   - root cause: manual phone input from confirm modal was not propagated to dispatch candidates
   - impact: backend received empty phone → MISSING_PHONE → notify skipped
   - fix: inject normalized phoneOverride into candidates in handleNotifyMultipleSlots
   - scope: workspace layer only (no backend or contract changes)
   - result: manual phone input now correctly used for WhatsApp notify
   - REFACTOR: remove dependency on dispatchMappers.buildSlotDispatchView
      - eliminate duplicate dispatch state derivation in workspace layer
      - prevent inconsistent display_state across UI surfaces
    - ALIGN: use dispatchClient as single source of truth for dispatch state
      - derive display_state via normalizeItemDisplayState
      - derive allowed actions via buildAllowedActions
      - derive blocked_reason via buildBlockedReason
    - RESULT:
      - unify behavior across board / drawer / worker batch notify
      - fix inconsistent button states (e.g. disabled send, flickering states)
      - ensure UI strictly reflects backend dispatch_status and worker_response
    - ALIGN: stop returning legacy `can_notify` / `can_accept` / `can_reject` flags from workspace dispatch view helper
    - ALIGN: return contract-native dispatch view shape using `slot_id`, `display_state`, `blocked_reason`, and `allowed_actions`
    - FIX: update single notify guard to use `allowed_actions.includes("notify")`
    - FIX: update batch notify guard to use `allowed_actions.includes("notify")`
    - FIX: update respond guard to use `allowed_actions.includes("accept")` / `allowed_actions.includes("reject")`
    - ALIGN: derive drawer action booleans from `allowed_actions` instead of legacy flags
    - KEEP: workspace remains orchestration-only; backend contract unchanged
    - FIX: sync assignment state from /results into local slot state
    - ADD: update status → UNASSIGNED when results.status=unassigned/open
    - ADD: clear assigned_worker_id and assigned_worker_label when unassigned
    - KEEP: dispatch fields patching logic
    - REMOVE: local buildAssignedSlots(null) on reject
    - CHANGE: rely on /results as single source of truth for assignment state
    - ADD: audit log for rejected slots instead of mutating state locally
    - REMOVE: legacy can_notify / can_accept / can_reject flags
    - MIGRATE: UI action control to allowed_actions
    - ALIGN: WorkerPicker / Board / Workspace to contract-driven state
    - FIX: pickerDispatch payload typing (slot_id, blocked_reason normalization)
    - FIX: defer rejected-slot reassignment drawer reopen to next tick after dispatch refresh
    - FIX: stabilize reject flow timing to reduce drawer stacking / overlapping behavior
    - KEEP: existing reject → reopen reassignment UX and backend-driven refresh flow unchanged

    2026-04-13
    - HARDEN: derive dispatch view strictly from assignment.status + dispatch_status
    - FIX: remove worker_response dependency from workspace-side dispatch state mapping
    - FIX: align buildBlockedReason call with hardened dispatch client contract
    - FIX: defer rejected-slot reassignment reopen to next tick to reduce drawer overlap risk

    2026-04-12
    - ADD: short-window dispatch auto-refresh after notify / respond success
    - ADD: stop auto-refresh automatically after timeout or when no pending slots remain
    - ADD: one-time refresh on window focus to recover long-delayed worker replies
    - ADD: initial pending-window bootstrap for existing pending slots already present in workspace
    - KEEP: backend as source of truth via /api/scheduler/results
    - KEEP: no contract, API, or architecture changes


    2026-04-13
    - HARDEN: derive workspace dispatch state from assignment.status + dispatch_status only
    - FIX: remove worker_response dependency from workspace dispatch view helper
    - FIX: align blocked_reason builder with hardened dispatch client contract
    - FIX: defer rejected-slot reopen to next tick to reduce drawer overlap risk

    2026-04-13 — Phase 1 lifecycle reset lock
    - ADD: reset_dispatch_slot_ids support on manual publish after assignment ownership changes
    - ADD: local lifecycle reset helper to clear stale dispatch residue before authoritative refresh
    - FIX: normalize refreshed open slots to OPEN + not_sent instead of UNASSIGNED
    - FIX: pending-window detection now depends on current assignment state + dispatch_status only
    - ADD: immediate local pending / accepted / rejected outcome patching to reduce UI flicker before /results refresh

    2026-04-15 — Phase 2 Copilot UI binding
    - ADD: workspace-level scheduler copilot intent bridge via window event
    - ADD: bind INTENT:SHOW_UNASSIGNED to open-shift focus and right-rail opening
    - ADD: bind INTENT:EXPLAIN_UNASSIGNED to board focus + drawer targeting
    - ADD: bind INTENT:SUMMARIZE_OFF_DAYS to insights tab navigation
    - KEEP: no backend, board core logic, or assignment mutation contract changes
    - ADD: consume pending scheduler copilot intent on workspace mount
    - ADD: auto-run workspace copilot intent after operational mode opens
    - KEEP: existing event-driven copilot intent listener unchanged
    - KEEP: no backend or board core logic changes

    2026-04-17 — Phase 2 preview truth consumption
    - CHANGE: prefer backend preview_items and skipped_items as modal preview truth inputs
    - KEEP: legacy items[] fallback only when preview-specific arrays are unavailable
    - FIX: avoid relying on dropped preview fields from upstream client mapping
    - KEEP: existing missing_phone recovery flow and modal layout unchanged

    2026-04-18
   ----------------------------------------------------------------------
   - KEEP: workspace remains orchestration-only for confirm/notify flow
   - KEEP: backend preview_items / skipped_items remain the source of modal preview truth
   - KEEP: refreshDispatchStatuses continues to patch slot state from /api/scheduler/results as backend source of truth
   - FIX: preserve source_pk / source_sk during dispatch status refresh for downstream notify/respond actions
   - KEEP: no UI layout change
   - KEEP: no dispatch contract change
   - KEEP: no local preview truth inference added in workspace layer
   - FIX: Prevent Confirm & Notify from overwriting backend assignments (including COPY_WEEK slots)
    
   2026-04-23 — Phase 1 VALIDATION FIX
    - VERIFY: no usage of raw_dispatch_status
    - VERIFY: all dispatch decisions use:
      → display_state
      → allowed_actions
      → blocked_reason
    - KEEP: workspace orchestration only
    - ALIGN: backend remains single source of truth

   2026-04-27 — Simplify hidden slot filtering logic
    - REFACTOR: simplify isHidden logic to use slot.id only
    - REMOVE: hiddenBySlotId and reappearedIds handling
    - CHANGE: mergedSlots now filters directly from combined state + injectedSlots
    - IMPACT: potential behavior change for slot restore / reappeared scenarios
    - NOTE: current flow unaffected (no restore/delete usage)

    2026-04-30
    - FIX: prune stale slots from local state when /results no longer returns them
    - ADD: backend-truth sync after results refresh by removing slots missing from resultRowMap
    - KEEP: /results as the only UI truth source
    - KEEP: frontend state patching behavior for existing active slots unchanged
    - RESULT: deleted slots no longer reappear after refresh

   2026-05-08
    - ADD: backend-driven single worker preview handler via previewDispatchAssignments
    - ADD: worker_ids scoped single worker send via sendDispatchAssignments
    - FIX: prevent optimistic pending projection unless sent > 0
    - KEEP: Workspace as backend orchestration layer only
    - KEEP: single notify modal state outside Workspace
    - KEEP: batch notify flow unchanged
    - RESULT: single worker notify can preview/send through backend runtime truth without owning modal UI state
    - FIX: remove source_pk/source_sk dependency from single worker preview flow
    - ALIGN: single worker preview now resolves directly from worker_id weekly dispatch contract
    - KEEP: legacy respond flow still uses source identity contract
    - KEEP: batch notify flow unchanged
    - FIX: allow single worker weekly preview when assignment is not currently notify-actionable
    - CHANGE: separate preview visibility guard from send mutation guard
    - KEEP: single worker send still protected by backend-driven allowed_actions.includes("notify")
    - KEEP: backend previewDispatchAssignments as preview source of truth
    - KEEP: source_pk / source_sk requirement only for send/respond mutation flows
    - KEEP: batch notify and legacy respond flows unchanged
    - RESULT: already-sent / pending / accepted worker schedules can open preview without triggering preview_failed

    2026-05-09
    - ADD: worker_weekly branch in handleNotifyMultipleSlots for single-worker weekly WhatsApp dispatch
    - ADD: handleNotifyWorkerWeeklySchedule using sendDispatchAssignments with worker_ids weekly contract
    - FIX: bypass generic allowed_actions.notify filtering for worker weekly schedule sends
    - FIX: preserve OFF / pending / accepted rows in worker weekly dispatch scope
    - FIX: align temporary phone override key with backend resolver by using worker_id:<workerId>
    - KEEP: generic batch notify, single-slot notify, respond flow, and /results refresh behavior unchanged
    - RESULT: single-worker Send WhatsApp now dispatches through backend weekly runtime truth and supports temporary phone override correctly
   ====================================================================== */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ArrowDownCircle,
  RefreshCw,
  Sparkles,
  Send,
} from "lucide-react";

import { useSchedulerWorkflow } from "./workspace/hooks/useSchedulerWorkflow";
import { useSchedulerDemoPresentation } from "./workspace/hooks/useSchedulerDemoPresentation";
import { resolveWorkspaceUiVariant } from "./workspace/utils/resolveWorkspaceUiVariants";

import SchedulerAssignDrawer from "./workspace/sections/SchedulerAssignDrawer";
import SchedulerNotifyConfirmModal from "./workspace/sections/SchedulerNotifyConfirmModal";

import {
  buildDispatchSlotLiteList,
  buildLegacyRespondRequests,
  buildNotifyCandidatesFromIntent,
} from "./workspace/dispatch/dispatchMappers";

import {
  buildAllowedActions,
  buildBlockedReason,
  normalizeItemDisplayState,
  notifyAndNormalize,
  previewDispatchAssignments,
  sendDispatchAssignments,
  respondLegacyAndNormalize,
} from "./workspace/dispatch/dispatchClient";

import type {
  DispatchIntent,
  FrontendDispatchItem,
  FrontendDispatchPreview,
  FrontendDispatchDisplayState,
} from "./workspace/dispatch/dispatchTypes";

import {
  formatAuditTime,
  formatDayLabel,
  formatSlotTimeLabel,
  getString,
} from "./workspace/utils/workspaceFormatters";

import {
  buildAssignedSlots,
  buildAuditId,
  buildInitialWorkspaceState,
  buildOpenShiftAggregateKey,
  buildSafePolicy,
  firstUnassignedSlotId,
  nextUnassignedSlotId,
  nextUnassignedSlotIdFromSlots,
  resolveInitialDateRange,
  resolveTenantIdFromUrl,
} from "./workspace/utils/workspaceBuilders";

import {
  countAssignedSlots,
  countUnassignedSlots,
  getConfidencePctSafe,
  getCoveragePct,
  getOutletLabel,
  getOutletZoneBySlot,
  getSlotDayKey,
  getSlotDurationHours,
  getWeekLabelSafe,
  getWorkerType,
  getWorkerZones,
  isSlotUnassigned,
} from "./workspace/utils/workspaceSelectors";

import {
  getMetricTone,
  getToneBadgeClass,
  getToneProgressFillClass,
  getToneSoftPanelClass,
  getWorkflowStepMeta,
  riskValueClass,
} from "./workspace/utils/workspaceTones";

import {
  SchedulerMiniDetailSheet,
  type SchedulerMiniDetailData,
} from "./ui/SchedulerMiniDetailSheet";

import type { SchedulerPolicy, SchedulerState, JobSlot } from "./types";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";
import type { ManualVsAutoValidationResult } from "./application/validateManualVsAutoAssignment";
import { resolveSchedulerDemoStory } from "./demo/resolveSchedulerDemoStory";
import SchedulerDemoStorySwitcher from "./demo/SchedulerDemoStorySwitcher";
import ScheduleBoardMobile from "./ui/SchedulerBoardMobile";
import SchedulerWeeklyBoard from "./ui/SchedulerWeeklyBoard";
import { QuickLoadRoot } from "./quickload/QuickLoadRoot";
import SchedulerInspectorPanel, {
  type SchedulerAuditItem,
} from "./ui/SchedulerInspectorPanel";
import SchedulerConfigPanel from "./ui/SchedulerConfigPanel";
import {
  SchedulerToastProvider,
  useSchedulerToast,
} from "./ui/SchedulerToastProvider";
import SchedulerOpenShiftsContent, {
  type OpenShiftGroup,
  type AggregatedOpenShiftCard,
} from "./ui/SchedulerOpenShiftsContent";
import { getOpenShiftPriority } from "./ui/openShiftPriority";
import { SchedulerMiniWeekPickerSheet } from "./ui/SchedulerMiniWeekPickerSheet";

type Tab = "board" | "gaps" | "insights" | "config";
type FilterStatus = "all" | "assigned" | "open";
type WorkflowStep = "generate" | "fix" | "publish" | "confirm";
type SchedulerCopilotIntent =
  | "INTENT:SHOW_UNASSIGNED"
  | "INTENT:EXPLAIN_UNASSIGNED"
  | "INTENT:SUMMARIZE_OFF_DAYS";

type SchedulerCopilotIntentDetail = {
  intent: SchedulerCopilotIntent;
};

const SCHEDULER_PENDING_INTENT_KEY = "ax:scheduler-copilot-pending-intent";

const workspaceIconButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30";
const workspacePrimaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[0.98]";
const workspaceSecondaryButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900/30 active:scale-[0.98]";
const workspaceSuccessButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700 active:scale-[0.98]";
const workspaceDisabledButtonClass =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 px-3 text-sm font-semibold text-slate-400 dark:text-slate-500 cursor-not-allowed";

const workspaceRailShellClass =
  "min-h-0 h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden transition-all duration-200 ease-out";

const workspaceRailBodyClass =
  "h-full min-h-0 overflow-y-auto overflow-x-hidden";

function isWorkspaceOffSlot(slotItem: JobSlot): boolean {
  const record = slotItem as unknown as Record<string, unknown>;

  const status = (getString(record["status"]) || "").trim().toUpperCase();
  const shift = (getString(record["shift"]) || "").trim().toUpperCase();
  const outletId = (getString(record["outlet_id"]) || "").trim().toUpperCase();
  const outletName = (getString(record["outlet_name"]) || "")
    .trim()
    .toUpperCase();
  const remarks = (getString(record["remarks"]) || "").trim().toUpperCase();

  return (
    status === "OFF" ||
    shift === "OFF" ||
    outletId === "OFF" ||
    outletName === "OFF" ||
    remarks.includes("OFF")
  );
}
const lastWorkspaceOffSlotMap = new Map<string, JobSlot>();

function getWorkspaceQuickLoadSlotKey(slotItem: JobSlot): string {
  const record = slotItem as unknown as Record<string, unknown>;

  const workerId =
    getString(record["assigned_worker_id"]) ||
    getString(record["worker_id"]) ||
    getString(record["assigned_worker_label"]) ||
    "UNKNOWN_WORKER";

  const date = getString(record["date"]) || "";
  const outlet =
    getString(record["outlet_id"]) ||
    getString(record["outlet_name"]) ||
    getString(record["status"]) ||
    "UNKNOWN_OUTLET";

  const shift =
    getString(record["shift"]) ||
    getString(record["status"]) ||
    "UNKNOWN_SHIFT";

  return `${workerId}__${date}__${outlet}__${shift}`;
}

function buildQuickLoadSchedulerStateWithOffFallback(
  state: SchedulerState
): SchedulerState {
  const slotMap = new Map<string, JobSlot>();

  for (const slotItem of state.slots) {
    const key = getWorkspaceQuickLoadSlotKey(slotItem);
    slotMap.set(key, slotItem);

    if (isWorkspaceOffSlot(slotItem)) {
      lastWorkspaceOffSlotMap.set(key, slotItem);
    }
  }

  for (const [key, offSlot] of lastWorkspaceOffSlotMap.entries()) {
    if (!slotMap.has(key)) {
      slotMap.set(key, offSlot);
    }
  }

  return {
    ...state,
    slots: Array.from(slotMap.values()),
  };
}
function normalizeAssignmentStatusForDispatch(status: unknown): "ASSIGNED" | "OPEN" | "UNKNOWN" {
  const normalized = getString(status)?.trim().toUpperCase() || "";

  if (normalized === "ASSIGNED") {
    return "ASSIGNED";
  }

  if (normalized === "OPEN" || normalized === "UNASSIGNED") {
    return "OPEN";
  }

  return "UNKNOWN";
}

function resetDispatchLifecycleFields(slotItem: JobSlot): JobSlot {
  const normalizedStatus = normalizeAssignmentStatusForDispatch(slotItem.status);
  const shouldRemainAssigned = normalizedStatus === "ASSIGNED";

  return {
    ...slotItem,
    status: shouldRemainAssigned ? "ASSIGNED" : "OPEN",
    dispatch_status: "not_sent",
    worker_response: undefined,
    response_status: undefined,
    whatsapp_status: undefined,
    dispatch_responded_at: undefined,
    notify_sent_at: undefined,
    updated_at: undefined,
  } as JobSlot;
}

function resetDispatchLifecycleForSlotIds(
  slots: JobSlot[],
  slotIds: string[]
): JobSlot[] {
  const resetSet = new Set(slotIds.map((id) => id.trim()).filter(Boolean));

  if (!resetSet.size) {
    return slots;
  }

  return slots.map((slotItem) => {
    if (!resetSet.has(slotItem.id)) {
      return slotItem;
    }

    return resetDispatchLifecycleFields(slotItem);
  });
}

function applyDispatchItemsToSlots(
  slots: JobSlot[],
  items: FrontendDispatchItem[],
  defaultDispatchStatus?: "pending" | "accepted"
): JobSlot[] {
  if (!items.length && !defaultDispatchStatus) {
    return slots;
  }

  const itemMap = new Map<string, FrontendDispatchItem>();
  for (const item of items) {
    if (item.slot_id.trim()) {
      itemMap.set(item.slot_id.trim(), item);
    }
  }

  return slots.map((slotItem) => {
    const item = itemMap.get(slotItem.id);
    if (!item && !defaultDispatchStatus) {
      return slotItem;
    }

    if (item) {
      const rawDispatchStatus = item.raw_dispatch_status.trim().toLowerCase();
      const nextDispatchStatus =
        rawDispatchStatus === "accepted"
          ? "accepted"
          : rawDispatchStatus === "pending"
            ? "pending"
            : defaultDispatchStatus || "not_sent";

      return {
        ...slotItem,
        dispatch_status: nextDispatchStatus,
        worker_response:
          nextDispatchStatus === "accepted" ? "accepted" : undefined,
        response_status:
          nextDispatchStatus === "accepted" ? "accepted" : undefined,
      } as JobSlot;
    }

    return {
      ...slotItem,
      dispatch_status: defaultDispatchStatus,
      worker_response:
        defaultDispatchStatus === "accepted" ? "accepted" : undefined,
      response_status:
        defaultDispatchStatus === "accepted" ? "accepted" : undefined,
    } as JobSlot;
  });
}

function applyRejectedOutcomeToSlots(
  slots: JobSlot[],
  slotIds: string[]
): JobSlot[] {
  const rejectedSet = new Set(slotIds.map((id) => id.trim()).filter(Boolean));

  if (!rejectedSet.size) {
    return slots;
  }

  return slots.map((slotItem) => {
    if (!rejectedSet.has(slotItem.id)) {
      return slotItem;
    }

    return {
      ...slotItem,
      status: "OPEN",
      assigned_worker_id: undefined,
      assigned_worker_label: undefined,
      dispatch_status: "not_sent",
      worker_response: undefined,
      response_status: undefined,
      whatsapp_status: undefined,
      dispatch_responded_at: undefined,
      notify_sent_at: undefined,
      updated_at: undefined,
    } as JobSlot;
  });
}

function SchedulerWorkspaceViewContent(props: {
  outputJson: SchedulerDemoOutputJson;
  tenantId?: string;
  onRerun?: () => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
}) {
  const {
    outputJson,
    tenantId: tenantIdProp,
    onRerun,
    startDate: startDateProp,
    endDate: endDateProp,
    onDateRangeChange,
  } = props;

  const { t } = useI18n();
  const toast = useSchedulerToast();
  const searchParams = useSearchParams();
  const ENABLE_PRE_PUBLISH_BLOCK =
    process.env.NEXT_PUBLIC_ENABLE_PRE_PUBLISH_BLOCK === "true";

  const [tab, setTab] = useState<Tab>("gaps");
  const [viewMode, setViewMode] = useState<"board" | "quickload">("board");
  const [quickLoadLoading, setQuickLoadLoading] = useState(false);
  const [state, setState] = useState<SchedulerState>(() =>
    buildInitialWorkspaceState(outputJson)
  );
  const [scheduleStartDate, setScheduleStartDate] = useState<string>(() => {
    return resolveInitialDateRange({
      outputJson,
      startDate: startDateProp,
      endDate: endDateProp,
    }).start;
  });
  const [scheduleEndDate, setScheduleEndDate] = useState<string>(() => {
    return resolveInitialDateRange({
      outputJson,
      startDate: startDateProp,
      endDate: endDateProp,
    }).end;
  });

  const [policy, setPolicy] = useState<SchedulerPolicy>(() =>
    buildSafePolicy(outputJson.policy)
  );
  const [lastAutoSummary, setLastAutoSummary] = useState<string>("");
  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);
  const [focusedSlotId, setFocusedSlotId] = useState<string | null>(null);
  const [highlightedDayKey, setHighlightedDayKey] = useState<string | null>(
    null
  );
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(true);
  const [rightCollapsed, setRightCollapsed] = useState<boolean>(true);
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [autoAssignLoading, setAutoAssignLoading] = useState<boolean>(false);
  const [publishLoading, setPublishLoading] = useState<boolean>(false);
  const [rerunLoading, setRerunLoading] = useState<boolean>(false);
  const [publishMessage, setPublishMessage] = useState<string>("");
  const [publishError, setPublishError] = useState<string>("");
  const [sendLoading, setSendLoading] = useState<boolean>(false);
  const [sendMessage, setSendMessage] = useState<string>("");
  const [sendError, setSendError] = useState<string>("");
  const [notifyingSlotIds, setNotifyingSlotIds] = useState<string[]>([]);
  const [showConfirmStage, setShowConfirmStage] = useState(false);
  const [showNotifyConfirmModal, setShowNotifyConfirmModal] =
    useState<boolean>(false);
  const [auditItems, setAuditItems] = useState<SchedulerAuditItem[]>([]);
  const [boardWorkerSearch, setBoardWorkerSearch] = useState<string>("");
  const [selectedWorkerType, setSelectedWorkerType] = useState<string>("all");
  const [selectedZone, setSelectedZone] = useState<string>("all");
  const [selectedOutlet, setSelectedOutlet] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<FilterStatus>("all");
  const [workflowStep, setWorkflowStep] =
    useState<WorkflowStep>("generate");
  const [workflowDirty, setWorkflowDirty] = useState<boolean>(false);
  const [notifyPreviewLoading, setNotifyPreviewLoading] = useState(false);
  const [notifyPreviewResult, setNotifyPreviewResult] =
    useState<FrontendDispatchPreview | null>(null);

  const [miniDetailOpen, setMiniDetailOpen] = useState(false);
  const [miniDetail, setMiniDetail] =
    useState<SchedulerMiniDetailData | null>(null);
  const [miniWeekPickerOpen, setMiniWeekPickerOpen] = useState(false);

  const dispatchRefreshInFlightRef = useRef(false);
  const notifyBatchInFlightRef = useRef<Set<string>>(new Set());
  const respondBatchInFlightRef = useRef<Set<string>>(new Set());
  const singleNotifyInFlightRef = useRef<Set<string>>(new Set());
  const suppressNextOpenShiftFocusRef = useRef(false);
  const dispatchAutoRefreshTimerRef = useRef<number | null>(null);
  const dispatchAutoRefreshDeadlineRef = useRef<number>(0);
  const dispatchAutoRefreshStateRef = useRef<SchedulerState | null>(null);
  const manualPublishInFlightRef = useRef(false);
  const manualPublishQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    setState(buildInitialWorkspaceState(outputJson));
    setPolicy(buildSafePolicy(outputJson.policy));
    setLastAutoSummary("");
    setPublishMessage("");
    setPublishError("");
    setSendMessage("");
    setSendError("");
    setShowConfirmStage(false);
    setShowNotifyConfirmModal(false);
    setNotifyingSlotIds([]);
    setNotifyPreviewResult(null);
    setNotifyPreviewLoading(false);
    setPickerSlotId(null);
    setFocusedSlotId(null);
    setHighlightedDayKey(null);
    setAuditItems([]);
    setWorkflowStep("generate");
    setWorkflowDirty(false);
    setBoardWorkerSearch("");
    setAutoAssignLoading(false);
    notifyBatchInFlightRef.current.clear();
    respondBatchInFlightRef.current.clear();
    singleNotifyInFlightRef.current.clear();

    const nextRange = resolveInitialDateRange({
      outputJson,
      startDate: startDateProp,
      endDate: endDateProp,
    });

    setScheduleStartDate(nextRange.start);
    setScheduleEndDate(nextRange.end);
  }, [outputJson, startDateProp, endDateProp]);

  useEffect(() => {
    dispatchAutoRefreshStateRef.current = state;
  }, [state]);

  useEffect(() => {
    function handleOpenMiniWeekPicker() {
      setMiniWeekPickerOpen(true);
    }

    window.addEventListener(
      "ax:scheduler-mini-open-week-picker",
      handleOpenMiniWeekPicker as EventListener
    );

    return () => {
      window.removeEventListener(
        "ax:scheduler-mini-open-week-picker",
        handleOpenMiniWeekPicker as EventListener
      );
    };
  }, []);

  const tenantId = useMemo(() => {
    return (
      tenantIdProp?.trim().toLowerCase() || resolveTenantIdFromUrl() || ""
    ).trim();
  }, [tenantIdProp]);

  const demoStoryResolution = useMemo(() => {
    return resolveSchedulerDemoStory(searchParams);
  }, [searchParams]);

  const demoStoryFromQuery = demoStoryResolution.story;
  const demoStorySource = demoStoryResolution.source;

  const isDemoMode = useMemo(() => {
    if (tenantId === "demo") {
      return true;
    }

    if (typeof window === "undefined") {
      return false;
    }

    const host = window.location.hostname.toLowerCase();
    return host === "demo.axtrace.ai" || host === "staging-demo.axtrace.ai";
  }, [tenantId]);

  const workspaceUiVariant = useMemo(() => {
    return resolveWorkspaceUiVariant({
      tenantId,
      isDemoMode,
    });
  }, [tenantId, isDemoMode]);

  const tenantLocked = Boolean(tenantId);

  const headerActionsTarget =
    typeof document !== "undefined"
      ? document.getElementById("scheduler-workspace-header-actions")
      : null;

  const slot = useMemo(() => {
    if (!pickerSlotId) return null;
    return state.slots.find((s) => s.id === pickerSlotId) ?? null;
  }, [pickerSlotId, state.slots]);

  const openSlots = useMemo(() => {
    return state.slots.filter((s) => isSlotUnassigned(s));
  }, [state.slots]);

  const urgentOpenShiftCount = useMemo(() => {
    return openSlots.filter((slotItem) => {
      const priority = getOpenShiftPriority({
        dayKey: getSlotDayKey(slotItem),
        assignedCount: 0,
        openCount: 1,
      });

      return priority === "urgent";
    }).length;
  }, [openSlots]);

  const MOBILE_OPEN_SHIFT_LIMIT = 300;

  const limitedMobileOpenSlots = useMemo(() => {
    return openSlots.slice(0, MOBILE_OPEN_SHIFT_LIMIT);
  }, [openSlots]);

  const mobileOpenShiftGroups = useMemo<OpenShiftGroup[]>(() => {
    if (tab !== "gaps") return [];

    const groupsMap = new Map<
      string,
      Map<
        string,
        {
          dayKey: string;
          dayLabel: string;
          outletLabel: string;
          shiftLabel: string;
          timeLabel: string;
          slots: JobSlot[];
        }
      >
    >();

    for (const openSlot of limitedMobileOpenSlots) {
      const record = openSlot as unknown as Record<string, unknown>;
      const dayKey = String(record["dow"] ?? openSlot.dow ?? "");
      const dayLabel = formatDayLabel(
        record["dow"] ?? record["day"] ?? record["weekday"] ?? openSlot.dow
      );
      const aggregateKey = buildOpenShiftAggregateKey(openSlot);

      const dayMap =
        groupsMap.get(dayKey) ??
        new Map<
          string,
          {
            dayKey: string;
            dayLabel: string;
            outletLabel: string;
            shiftLabel: string;
            timeLabel: string;
            slots: JobSlot[];
          }
        >();

      const existing = dayMap.get(aggregateKey) ?? {
        dayKey,
        dayLabel: dayLabel || dayKey,
        outletLabel: getOutletLabel(openSlot),
        shiftLabel: getString(record["shift"]) ?? t("scheduler.boardUI.shift"),
        timeLabel: formatSlotTimeLabel(openSlot),
        slots: [] as JobSlot[],
      };

      existing.slots.push(openSlot);
      dayMap.set(aggregateKey, existing);
      groupsMap.set(dayKey, dayMap);
    }

    const dayEntries = Array.from(groupsMap.entries()).sort(
      (a, b) => Number(a[0]) - Number(b[0])
    );

    return dayEntries.map(([dayKey, itemMap]) => {
      const groupedItems = Array.from(itemMap.values());

      const items: AggregatedOpenShiftCard[] = groupedItems.map((value) => ({
        aggregateKey: buildOpenShiftAggregateKey(value.slots[0]),
        dayKey: value.dayKey,
        dayLabel: value.dayLabel,
        outletLabel: value.outletLabel,
        shiftLabel: value.shiftLabel,
        timeLabel: value.timeLabel,
        requiredCount: value.slots.length,
        assignedCount: 0,
        openCount: value.slots.length,
        representativeOpenSlot: value.slots[0],
        priority: getOpenShiftPriority({
          dayKey: value.dayKey,
          assignedCount: 0,
          openCount: value.slots.length,
        }),
      }));

      items.sort((a, b) => {
        const timeCompare = a.timeLabel.localeCompare(b.timeLabel);
        if (timeCompare !== 0) return timeCompare;
        return a.outletLabel.localeCompare(b.outletLabel);
      });

      return {
        dayKey,
        dayLabel: items[0]?.dayLabel || dayKey,
        items,
      };
    });
  }, [limitedMobileOpenSlots, tab, t]);

  const workerTypeOptions = useMemo(() => {
    const values = Array.from(
      new Set(
        state.workers
          .map((worker) => getWorkerType(worker))
          .filter((value) => value.trim().length > 0)
      )
    );
    values.sort((a, b) => a.localeCompare(b));
    return values;
  }, [state.workers]);

  const zoneOptions = useMemo(() => {
    const zoneSet = new Set<string>();

    for (const worker of state.workers) {
      for (const zone of getWorkerZones(worker)) {
        if (zone.trim()) zoneSet.add(zone);
      }
    }

    for (const slotItem of state.slots) {
      const zone = getOutletZoneBySlot(slotItem, state.outlets);
      if (zone.trim()) zoneSet.add(zone);
    }

    return Array.from(zoneSet).sort((a, b) => a.localeCompare(b));
  }, [state.outlets, state.slots, state.workers]);

  const outletOptions = useMemo(() => {
    const values = Array.from(
      new Set(
        state.slots
          .map((slotItem) => getOutletLabel(slotItem))
          .filter((value) => value.trim().length > 0)
      )
    );
    values.sort((a, b) => a.localeCompare(b));
    return values;
  }, [state.slots]);

  const appendAuditItem = useCallback(
    (item: { title: string; detail?: string }) => {
      const now = new Date();

      setAuditItems((prev) => [
        {
          id: buildAuditId("audit"),
          timeLabel: formatAuditTime(now),
          title: item.title,
          detail: item.detail,
        },
        ...prev,
      ]);
    },
    []
  );

  const markScheduleChanged = useCallback(
    (reason?: string) => {
      setWorkflowStep("fix");
      setWorkflowDirty(true);
      setShowNotifyConfirmModal(false);
      setNotifyPreviewResult(null);
      setNotifyPreviewLoading(false);

      if (reason) {
        appendAuditItem({
          title: t("scheduler.audit.scheduleUpdated"),
          detail: reason,
        });
      }
    },
    [appendAuditItem, t]
  );


  const buildWorkerDisplayLabel = useCallback(
    (workerId: string, workers: SchedulerState["workers"]): string => {
      const worker = workers.find((w) => w.id === workerId);
      if (!worker) return workerId;

      const record = worker as unknown as Record<string, unknown>;

      const preferredDisplayLabel =
        getString(record["workerDisplayLabel"]) ??
        getString(record["worker_display_label"]) ??
        getString(record["planning_label"]);

      if (preferredDisplayLabel && preferredDisplayLabel.trim()) {
        return preferredDisplayLabel.trim();
      }

      return worker.name?.trim() ? `${worker.id} — ${worker.name}` : worker.id;
    },
    []
  );


  function handleOpenMiniDetail(detail: SchedulerMiniDetailData) {
    setMiniDetail(detail);
    setMiniDetailOpen(true);
  }

  function handleCloseMiniDetail() {
    setMiniDetailOpen(false);
  }

  function handleDateRangeChange(start: string, end: string) {
    setScheduleStartDate(start);
    setScheduleEndDate(end);
    onDateRangeChange?.(start, end);
  }

  const weekLabel = getWeekLabelSafe(outputJson, state);

  const refreshDispatchStatuses = useCallback(
    async (
      reason: "init" | "notify" | "publish" | "rerun" | "manual" = "manual"
    ) => {
      if (dispatchRefreshInFlightRef.current) return;
      if (manualPublishInFlightRef.current) return;
      if (!tenantId || !scheduleStartDate || !scheduleEndDate) return;

      try {
        dispatchRefreshInFlightRef.current = true;

        const params = new URLSearchParams({
          tenant_id: tenantId,
          start_date: scheduleStartDate,
          end_date: scheduleEndDate,
        });

        const response = await fetch(
          `/api/scheduler/results?${params.toString()}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const json = (await response.json().catch(() => null)) as
          | {
            ok?: boolean;
            reason?: string;
            rows?: Array<Record<string, unknown>>;
            items?: Array<Record<string, unknown>>;
            results?: Array<Record<string, unknown>>;
            data?: unknown;
          }
          | null;

        if (!response.ok || !json?.ok) {
          return;
        }

        const rows = extractResultsRows(json);

        if (!rows.length) {
          return;
        }

        const resultRowMap = new Map<string, Record<string, unknown>>();

        for (const row of rows) {
          const slotId = getResultRowSlotId(row);
          if (!slotId) continue;
          resultRowMap.set(slotId, row);
        }

        if (!resultRowMap.size) {
          return;
        }

        setState((prev) => {
          const prunedSlots = prev.slots.filter((slotItem) => {
            const record = slotItem as unknown as Record<string, unknown>;

            const slotId = (getString(record["id"]) || "").trim();

            if (!slotId) {
              return true;
            }

            if (resultRowMap.has(slotId)) {
              return true;
            }

            // ✅ CRITICAL FIX:
            // /results refresh may temporarily omit OFF rows.
            // Do not prune OFF from parent workspace state,
            // otherwise Quick Load cannot recover it when switching from Board.
            if (isWorkspaceOffSlot(slotItem)) {
              return true;
            }

            return false;
          });

          let changed = prunedSlots.length !== prev.slots.length;

          const nextSlots = prunedSlots.map((slotItem) => {
            const resultRow = resultRowMap.get(slotItem.id);
            if (!resultRow) return slotItem;

            const currentRecord = slotItem as unknown as Record<string, unknown>;

            const incomingDispatchStatus = getString(resultRow["dispatch_status"]);

            const nextDispatchStatus =
              incomingDispatchStatus && incomingDispatchStatus.length > 0
                ? incomingDispatchStatus
                : getString(currentRecord["dispatch_status"]) || "not_sent";

            const nextWorkerResponse =
              getString(resultRow["worker_response"]) ??
              getString(resultRow["response_status"]) ??
              getString(currentRecord["worker_response"]) ??
              "";

            const nextResponseStatus =
              getString(resultRow["response_status"]) ??
              getString(currentRecord["response_status"]) ??
              "";

            const nextWhatsappStatus =
              getString(resultRow["whatsapp_status"]) ??
              getString(currentRecord["whatsapp_status"]) ??
              "";

            const nextDispatchRespondedAt =
              getString(resultRow["dispatch_responded_at"]) ??
              getString(currentRecord["dispatch_responded_at"]) ??
              "";

            const nextNotifySentAt =
              getString(resultRow["notify_sent_at"]) ??
              getString(currentRecord["notify_sent_at"]) ??
              "";

            const nextUpdatedAt =
              getString(resultRow["updated_at"]) ??
              getString(currentRecord["updated_at"]) ??
              "";

            const nextSourcePk =
              getString(resultRow["source_pk"]) ||
              getString(resultRow["pk"]) ||
              getString(currentRecord["source_pk"]) ||
              "";

            const nextSourceSk =
              getString(resultRow["source_sk"]) ||
              getString(resultRow["sk"]) ||
              getString(currentRecord["source_sk"]) ||
              "";

            const resultStatus = (getString(resultRow["status"]) || "").toLowerCase();
            const isResultUnassigned =
              resultStatus === "unassigned" || resultStatus === "open";

            const nextAssignmentStatus = isResultUnassigned
              ? "OPEN"
              : "ASSIGNED";

            const nextAssignedWorkerId = isResultUnassigned
              ? undefined
              : getString(resultRow["worker_id"]) || slotItem.assigned_worker_id;

            const nextAssignedWorkerLabel = isResultUnassigned
              ? undefined
              : getString(resultRow["worker_label"]) ||
              getString(resultRow["worker_name"]) ||
              slotItem.assigned_worker_label;

            const normalizedDispatchStatus = isResultUnassigned
              ? "not_sent"
              : nextDispatchStatus;

            const normalizedWorkerResponse = isResultUnassigned
              ? ""
              : nextWorkerResponse;

            const normalizedResponseStatus = isResultUnassigned
              ? ""
              : nextResponseStatus;

            const normalizedWhatsappStatus = isResultUnassigned
              ? ""
              : nextWhatsappStatus;

            const normalizedDispatchRespondedAt = isResultUnassigned
              ? ""
              : nextDispatchRespondedAt;

            const normalizedNotifySentAt = isResultUnassigned
              ? ""
              : nextNotifySentAt;

            const hasChanged =
              getString(currentRecord["dispatch_status"]) !== normalizedDispatchStatus ||
              getString(currentRecord["worker_response"]) !== normalizedWorkerResponse ||
              getString(currentRecord["response_status"]) !== normalizedResponseStatus ||
              getString(currentRecord["whatsapp_status"]) !== normalizedWhatsappStatus ||
              getString(currentRecord["dispatch_responded_at"]) !==
              normalizedDispatchRespondedAt ||
              getString(currentRecord["notify_sent_at"]) !== normalizedNotifySentAt ||
              getString(currentRecord["updated_at"]) !== nextUpdatedAt ||
              getString(currentRecord["source_pk"]) !== nextSourcePk ||
              getString(currentRecord["source_sk"]) !== nextSourceSk ||
              slotItem.status !== nextAssignmentStatus ||
              slotItem.assigned_worker_id !== nextAssignedWorkerId ||
              slotItem.assigned_worker_label !== nextAssignedWorkerLabel;

            if (!hasChanged) {
              return slotItem;
            }

            changed = true;

            return {
              ...slotItem,
              status: nextAssignmentStatus,
              assigned_worker_id: nextAssignedWorkerId,
              assigned_worker_label: nextAssignedWorkerLabel,

              dispatch_status: normalizedDispatchStatus || undefined,
              worker_response: normalizedWorkerResponse || undefined,
              response_status: normalizedResponseStatus || undefined,
              whatsapp_status: normalizedWhatsappStatus || undefined,
              dispatch_responded_at: normalizedDispatchRespondedAt || undefined,
              notify_sent_at: normalizedNotifySentAt || undefined,
              updated_at: nextUpdatedAt || undefined,

              // 🔥 ADD THIS (CRITICAL)
              source_pk: nextSourcePk || undefined,
              source_sk: nextSourceSk || undefined,
            } as JobSlot;
          });

          if (!changed) {
            return prev;
          }

          return {
            ...prev,
            slots: nextSlots,
          };
        });

        if (reason !== "init") {
          appendAuditItem({
            title: "Dispatch status refreshed",
            detail: `${tenantId} • ${scheduleStartDate} → ${scheduleEndDate} • ${reason}`,
          });
        }
      } catch (error) {
        console.error("[scheduler][dispatch-refresh] failed", {
          tenantId,
          scheduleStartDate,
          scheduleEndDate,
          reason,
          error,
        });
      } finally {
        dispatchRefreshInFlightRef.current = false;
      }
    },
    [tenantId, scheduleStartDate, scheduleEndDate, appendAuditItem]
  );


  const persistWorkspaceState = useCallback(
    async (
      nextState: SchedulerState,
      reason: "manual_assign" | "manual_unassign" | "board_move_swap",
      resetDispatchSlotIds: string[] = []
    ): Promise<void> => {
      if (!tenantId || !scheduleStartDate) {
        return;
      }

      const nextOutputJson: SchedulerDemoOutputJson = {
        ...outputJson,
        policy,
        state: nextState,
      };

      manualPublishQueueRef.current = manualPublishQueueRef.current
        .catch(() => undefined)
        .then(async () => {
          manualPublishInFlightRef.current = true;

          try {
            const response = await fetch("/api/scheduler/publish", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              cache: "no-store",
              body: JSON.stringify({
                tenant_id: tenantId,
                schedule_date: scheduleStartDate,
                start_date: scheduleStartDate,
                end_date: scheduleEndDate,
                week_label: weekLabel,
                reset_dispatch_slot_ids: Array.from(
                  new Set(resetDispatchSlotIds.map((id) => id.trim()).filter(Boolean))
                ),
                output_json: nextOutputJson,
              }),
            });

            const json = (await response.json().catch(() => null)) as
              | {
                ok?: boolean;
                reason?: string;
              }
              | null;

            if (!response.ok || !json?.ok) {
              toast.error({
                title: "Schedule persist failed",
                description: json?.reason || "Unable to publish latest board state",
              });

              appendAuditItem({
                title: "Schedule persist failed",
                detail: `${reason} • ${json?.reason || "publish failed"}`,
              });

              manualPublishInFlightRef.current = false;
              await refreshDispatchStatuses("publish");
              return;
            }

            appendAuditItem({
              title: "Schedule persisted",
              detail: `${reason} • ${tenantId} • ${scheduleStartDate} → ${scheduleEndDate}`,
            });

            manualPublishInFlightRef.current = false;
            await refreshDispatchStatuses("publish");
          } catch (error) {
            console.error("[scheduler][manual-publish] failed", {
              tenantId,
              scheduleStartDate,
              scheduleEndDate,
              reason,
              error,
            });

            toast.error({
              title: "Schedule persist failed",
              description: "Unable to publish latest board state",
            });

            appendAuditItem({
              title: "Schedule persist failed",
              detail: `${reason} • request error`,
            });

            manualPublishInFlightRef.current = false;
            await refreshDispatchStatuses("publish");
          } finally {
            manualPublishInFlightRef.current = false;
          }
        });

      return manualPublishQueueRef.current;
    },
    [
      tenantId,
      scheduleStartDate,
      scheduleEndDate,
      weekLabel,
      outputJson,
      policy,
      toast,
      appendAuditItem,
      refreshDispatchStatuses,
    ]
  );

  const onManualAssign = useCallback(
    (slotId: string, workerId: string | null) => {
      let nextStateSnapshot: SchedulerState | null = null;
      const resetDispatchSlotIds = [slotId];

      setState((prev) => {
        const nextSlots = resetDispatchLifecycleForSlotIds(
          buildAssignedSlots(prev, slotId, workerId),
          resetDispatchSlotIds
        );

        const nextState = {
          ...prev,
          slots: nextSlots,
        };

        nextStateSnapshot = nextState;
        return nextState;
      });

      markScheduleChanged(
        workerId
          ? `${t("scheduler.audit.manualAssignmentUpdated")} • ${t("scheduler.boardUI.shift")}: ${slotId} • ${t("scheduler.boardUI.worker")}: ${workerId}`
          : `${t("scheduler.audit.manualUnassignmentUpdated")} • ${t("scheduler.boardUI.shift")}: ${slotId}`
      );

      if (nextStateSnapshot) {
        void persistWorkspaceState(
          nextStateSnapshot,
          workerId ? "manual_assign" : "manual_unassign",
          resetDispatchSlotIds
        );
      }
    },
    [markScheduleChanged, persistWorkspaceState, t]
  );

  const onBoardMoveOrSwap = useCallback(
    (sourceSlotId: string, targetWorkerId: string, targetDayKey: string) => {
      let nextStateSnapshot: SchedulerState | null = null;
      let resetDispatchSlotIds: string[] = [sourceSlotId];

      setState((prev) => {
        const sourceSlot = prev.slots.find(
          (slotItem) => slotItem.id === sourceSlotId
        );
        if (!sourceSlot) return prev;

        const sourceDayKey = String(sourceSlot.dow);
        if (sourceDayKey !== String(targetDayKey)) {
          return prev;
        }

        const sourceWorkerId = String(sourceSlot.assigned_worker_id ?? "");
        if (!sourceWorkerId) return prev;

        if (sourceWorkerId === targetWorkerId) {
          const nextSlots = resetDispatchLifecycleForSlotIds(prev.slots, [sourceSlotId]);
          const nextState = {
            ...prev,
            slots: nextSlots,
          };

          nextStateSnapshot = nextState;
          resetDispatchSlotIds = [sourceSlotId];
          return nextState;
        }

        const targetSlot =
          prev.slots.find(
            (slotItem) =>
              slotItem.id !== sourceSlotId &&
              slotItem.status === "ASSIGNED" &&
              String(slotItem.dow) === String(targetDayKey) &&
              String(slotItem.assigned_worker_id ?? "") === targetWorkerId
          ) ?? null;

        const nextSlotsBeforeReset: JobSlot[] = prev.slots.map((slotItem) => {
          if (slotItem.id === sourceSlotId) {
            return {
              ...slotItem,
              status: "ASSIGNED" as const,
              assigned_worker_id: targetWorkerId,
              assigned_worker_label: buildWorkerDisplayLabel(
                targetWorkerId,
                prev.workers
              ),
            };
          }

          if (targetSlot && slotItem.id === targetSlot.id) {
            return {
              ...slotItem,
              status: "ASSIGNED" as const,
              assigned_worker_id: sourceWorkerId,
              assigned_worker_label: buildWorkerDisplayLabel(
                sourceWorkerId,
                prev.workers
              ),
            };
          }

          return slotItem;
        });

        resetDispatchSlotIds = [
          sourceSlotId,
          ...(targetSlot ? [targetSlot.id] : []),
        ];

        const nextState = {
          ...prev,
          slots: resetDispatchLifecycleForSlotIds(
            nextSlotsBeforeReset,
            resetDispatchSlotIds
          ),
        };

        nextStateSnapshot = nextState;
        return nextState;
      });

      markScheduleChanged(
        `${t("scheduler.audit.boardMoveSwapUpdated")} • ${t("scheduler.audit.sourceSlot")}: ${sourceSlotId} • ${t("scheduler.audit.targetWorker")}: ${targetWorkerId} • ${t("scheduler.audit.day")}: ${targetDayKey}`
      );

      if (nextStateSnapshot) {
        void persistWorkspaceState(
          nextStateSnapshot,
          "board_move_swap",
          resetDispatchSlotIds
        );
      }
    },
    [buildWorkerDisplayLabel, markScheduleChanged, persistWorkspaceState, t]
  );

  function hasPendingDispatchSlots(slots: JobSlot[]): boolean {
    return slots.some((slotItem) => {
      const record = slotItem as unknown as Record<string, unknown>;

      const dispatchStatus =
        (getString(record["dispatch_status"]) || "").trim().toLowerCase();

      const assignmentStatus = normalizeAssignmentStatusForDispatch(
        getString(record["status"]) || getString(record["assignment_status"]) || slotItem.status
      );

      return assignmentStatus === "ASSIGNED" && dispatchStatus === "pending";
    });
  }

  const stopDispatchAutoRefresh = useCallback(() => {
    if (dispatchAutoRefreshTimerRef.current !== null) {
      window.clearInterval(dispatchAutoRefreshTimerRef.current);
      dispatchAutoRefreshTimerRef.current = null;
    }

    dispatchAutoRefreshDeadlineRef.current = 0;
  }, []);

  const startDispatchAutoRefreshWindow = useCallback(
    (durationMs = 45000) => {
      if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
        return;
      }

      dispatchAutoRefreshDeadlineRef.current = Date.now() + durationMs;

      if (dispatchAutoRefreshTimerRef.current !== null) {
        return;
      }

      dispatchAutoRefreshTimerRef.current = window.setInterval(async () => {
        const latestState = dispatchAutoRefreshStateRef.current;
        const expired = Date.now() >= dispatchAutoRefreshDeadlineRef.current;

        if (
          !latestState ||
          expired ||
          !hasPendingDispatchSlots(latestState.slots)
        ) {
          stopDispatchAutoRefresh();
          return;
        }

        await refreshDispatchStatuses("manual");
      }, 4000);
    },
    [
      tenantId,
      scheduleStartDate,
      scheduleEndDate,
      refreshDispatchStatuses,
      stopDispatchAutoRefresh,
    ]
  );

  useEffect(() => {
    if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
      return;
    }

    void refreshDispatchStatuses("manual");
  }, [tenantId, scheduleStartDate, scheduleEndDate, refreshDispatchStatuses]);

  useEffect(() => {
    if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
      return;
    }

    if (!hasPendingDispatchSlots(state.slots)) {
      stopDispatchAutoRefresh();
      return;
    }

    if (
      dispatchAutoRefreshTimerRef.current === null &&
      dispatchAutoRefreshDeadlineRef.current === 0
    ) {
      startDispatchAutoRefreshWindow();
    }
  }, [
    state.slots,
    tenantId,
    scheduleStartDate,
    scheduleEndDate,
    stopDispatchAutoRefresh,
    startDispatchAutoRefreshWindow,
  ]);

  useEffect(() => {
    function handleWindowFocus() {
      void refreshDispatchStatuses("manual");
    }

    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [refreshDispatchStatuses]);

  useEffect(() => {
    return () => {
      stopDispatchAutoRefresh();
    };
  }, [stopDispatchAutoRefresh]);

  function buildDispatchIntent(input: {
    slotIds: string[];
    scope: "single_slot" | "worker_batch";
    phoneOverride?: string;
  }): DispatchIntent {
    const normalizedSlotIds = Array.from(
      new Set(input.slotIds.map((id) => id.trim()).filter(Boolean))
    );

    return {
      tenant_id: tenantId,
      slot_ids: normalizedSlotIds,
      dispatch_scope: input.scope,
      options: input.phoneOverride
        ? {
          phone_override: input.phoneOverride.trim(),
        }
        : undefined,
    };
  }

  function buildBatchActionKey(prefix: string, slotIds: string[]): string {
    const normalized = Array.from(new Set(slotIds.map((id) => id.trim()).filter(Boolean))).sort();
    return `${prefix}:${normalized.join("|")}`;
  }

  function getSlotDispatchView(slotItem: JobSlot | null) {
    if (!slotItem) {
      return {
        slot_id: "",
        display_state: "unknown" as FrontendDispatchDisplayState,
        blocked_reason: "Unable to locate selected assignment.",
        allowed_actions: [],
      };
    }

    const record = slotItem as unknown as Record<string, unknown>;

    const rawDispatchStatus =
      getString(record["dispatch_status"]) ||
      getString(record["whatsapp_status"]) ||
      undefined;

    const rawAssignmentStatus =
      getString(record["status"]) ||
      getString(record["assignment_status"]) ||
      slotItem.status ||
      undefined;

    const displayState = normalizeItemDisplayState(
      rawDispatchStatus,
      undefined,
      rawAssignmentStatus
    );

    const allowedActions = buildAllowedActions(
      displayState,
      rawAssignmentStatus,
      rawDispatchStatus
    );

    return {
      slot_id: slotItem.id,
      display_state: displayState,
      blocked_reason: buildBlockedReason(
        displayState,
        rawAssignmentStatus,
        rawDispatchStatus
      ),
      allowed_actions: allowedActions,
    };
  }

  async function handlePreviewSingleWorkerNotify(
    slotId: string,
    options?: { phoneOverride?: string }
  ): Promise<FrontendDispatchPreview> {
    if (!tenantId) {
      throw new Error("tenant_missing");
    }

    const normalizedSlotId = slotId.trim();

    if (!normalizedSlotId) {
      throw new Error("No slot id provided");
    }

    const readySlot =
      state.slots.find((s) => s.id === normalizedSlotId) ?? null;

    if (!readySlot) {
      throw new Error("slot_not_found");
    }

    const dispatchView = getSlotDispatchView(readySlot);

    if (dispatchView.display_state === "unknown") {
      throw new Error(
        dispatchView.blocked_reason ||
        "Unable to preview this assignment."
      );
    }

    const workerIdForDispatch =
      getString(
        (readySlot as unknown as Record<string, unknown>)["worker_id"]
      ) ||
      getString(
        (readySlot as unknown as Record<string, unknown>)[
        "assigned_worker_id"
        ]
      ) ||
      "";

    if (!workerIdForDispatch) {
      throw new Error(
        "Unable to resolve worker_id for single worker preview."
      );
    }

    const normalizedPhoneOverride =
      options?.phoneOverride?.trim() || "";

    const overrides = normalizedPhoneOverride
      ? {
        [`slot:${normalizedSlotId}`]:
          normalizedPhoneOverride,
      }
      : undefined;

    return await previewDispatchAssignments({
      tenant_id: tenantId,
      start_date: scheduleStartDate,
      end_date: scheduleEndDate,
      mode: "preview",
      worker_ids: [workerIdForDispatch],
      overrides,
    });
  }

  async function handleNotifySingleSlot(
    slotId: string,
    options?: { phoneOverride?: string }
  ) {
    if (!tenantId) {
      console.error("[dispatch][single] tenantId missing");

      toast.error({
        title: "Tenant missing",
        description: "Unable to resolve tenant_id",
      });

      return {
        ok: false as const,
        reason: "tenant_missing",
      };
    }

    const normalizedSlotId = slotId.trim();

    if (!normalizedSlotId) {
      return {
        ok: false as const,
        reason: "No slot id provided",
      };
    }

    if (singleNotifyInFlightRef.current.has(normalizedSlotId)) {
      const reason = "Notification is already in progress for this assignment.";

      toast.info({
        title: t("scheduler.toast.notifyFailed"),
        description: reason,
      });

      return {
        ok: false as const,
        reason,
      };
    }

    const readySlot =
      state.slots.find((s) => s.id === normalizedSlotId) ?? null;

    if (!readySlot) {
      toast.error({
        title: "Assignment not found",
        description: "Unable to locate selected assignment.",
      });

      return {
        ok: false as const,
        reason: "slot_not_found",
      };
    }

    const dispatchView = getSlotDispatchView(readySlot);

    if (!dispatchView.allowed_actions.includes("notify")) {
      const reason =
        dispatchView.blocked_reason || "This assignment is not dispatchable.";

      toast.info({
        title: t("scheduler.toast.notifyFailed"),
        description: reason,
      });

      return {
        ok: false as const,
        reason,
      };
    }

    const normalizedPhoneOverride = options?.phoneOverride?.trim() || "";

    const workerIdForDispatch =
      getString((readySlot as unknown as Record<string, unknown>)["worker_id"]) ||
      getString(
        (readySlot as unknown as Record<string, unknown>)["assigned_worker_id"]
      ) ||
      "";

    if (!workerIdForDispatch) {
      const reason = "Unable to resolve worker_id for single worker dispatch.";

      toast.error({
        title: t("scheduler.toast.notifyFailed"),
        description: reason,
      });

      return { ok: false as const, reason };
    }

    const overrides = normalizedPhoneOverride
      ? {
        [`slot:${normalizedSlotId}`]: normalizedPhoneOverride,
      }
      : undefined;

    singleNotifyInFlightRef.current.add(normalizedSlotId);

    try {
      setNotifyingSlotIds((current) =>
        current.includes(normalizedSlotId)
          ? current
          : [...current, normalizedSlotId]
      );

      const result = await sendDispatchAssignments({
        tenant_id: tenantId,
        start_date: scheduleStartDate,
        end_date: scheduleEndDate,
        mode: "send",
        worker_ids: [workerIdForDispatch],
        overrides,
      });

      if (result.ok && result.sent > 0) {
        setState((prev) => ({
          ...prev,
          slots: applyDispatchItemsToSlots(prev.slots, result.items),
        }));
      }

      await refreshDispatchStatuses("notify");

      if (!result.ok) {
        toast.error({
          title: t("scheduler.toast.notifyFailed"),
          description: result.reason,
        });

        appendAuditItem({
          title: "Single notify failed",
          detail: `${normalizedSlotId} • ${result.reason}`,
        });

        return {
          ok: false as const,
          reason: result.reason ?? "Notify failed",
        };
      }

      toast.success({
        title: t("scheduler.toast.notificationSent"),
        description: `sent: ${result.sent} • failed: ${result.failed} • skipped: ${result.skipped}`,
      });

      appendAuditItem({
        title: "Single notify completed",
        detail: `${normalizedSlotId} • worker: ${workerIdForDispatch} • sent: ${result.sent} • failed: ${result.failed} • skipped: ${result.skipped}`,
      });

      startDispatchAutoRefreshWindow();

      return { ok: true as const };
    } finally {
      singleNotifyInFlightRef.current.delete(normalizedSlotId);

      setNotifyingSlotIds((current) =>
        current.filter((id) => id !== normalizedSlotId)
      );
    }
  }

  async function handleNotifyWorkerWeeklySchedule(input: {
    workerId: string;
    slotIds: string[];
    phoneOverride?: string;
  }): Promise<{ ok: boolean; reason?: string }> {
    if (!tenantId) {
      return { ok: false, reason: "tenant_missing" };
    }

    if (!input.workerId.trim()) {
      return { ok: false, reason: "worker_id_missing" };
    }

    const normalizedSlotIds = Array.from(
      new Set(input.slotIds.map((id) => id.trim()).filter(Boolean))
    );

    if (!normalizedSlotIds.length) {
      return { ok: false, reason: "No weekly slot ids provided" };
    }

    const actionKey = buildBatchActionKey(
      `worker_weekly_notify:${input.workerId}`,
      normalizedSlotIds
    );

    if (notifyBatchInFlightRef.current.has(actionKey)) {
      const reason =
        "Weekly worker notify request already in progress for this worker.";

      toast.info({
        title: t("scheduler.toast.notifyFailed"),
        description: reason,
      });

      return { ok: false, reason };
    }

    const normalizedPhoneOverride = input.phoneOverride?.trim() || "";

    const overrides = normalizedPhoneOverride
      ? { [`worker_id:${input.workerId}`]: normalizedPhoneOverride }
      : undefined;

    notifyBatchInFlightRef.current.add(actionKey);

    try {
      const result = await sendDispatchAssignments({
        tenant_id: tenantId,
        start_date: scheduleStartDate,
        end_date: scheduleEndDate,
        mode: "send",
        worker_ids: [input.workerId],
        overrides,
      });

      if (result.ok && result.sent > 0) {
        setState((prev) => ({
          ...prev,
          slots: applyDispatchItemsToSlots(prev.slots, result.items),
        }));
      }

      await refreshDispatchStatuses("notify");

      if (!result.ok) {
        toast.error({
          title: t("scheduler.toast.notifyFailed"),
          description: result.reason ?? "Notify failed",
        });

        appendAuditItem({
          title: "Worker weekly notify failed",
          detail: `${input.workerId} • ${result.reason ?? "Notify failed"}`,
        });

        return {
          ok: false,
          reason: result.reason ?? "Notify failed",
        };
      }

      toast.success({
        title: t("scheduler.toast.notificationSent"),
        description: `worker: ${input.workerId} • sent: ${result.sent} • failed: ${result.failed} • skipped: ${result.skipped}`,
      });

      appendAuditItem({
        title: "Worker weekly notify completed",
        detail: `${input.workerId} • weekly slots: ${normalizedSlotIds.length} • sent: ${result.sent} • failed: ${result.failed} • skipped: ${result.skipped}`,
      });

      startDispatchAutoRefreshWindow();

      return { ok: true };
    } catch {
      await refreshDispatchStatuses("manual");
      return { ok: false, reason: "Request error" };
    } finally {
      notifyBatchInFlightRef.current.delete(actionKey);
    }
  }

  async function handleNotifyMultipleSlots(
    slotIds: string[],
    options?: {
      phoneOverride?: string;
      mode?: "worker_weekly" | "generic_batch";
      workerId?: string;
    }
  ): Promise<{ ok: boolean; reason?: string }> {
    if (options?.mode === "worker_weekly" && options.workerId) {
      return await handleNotifyWorkerWeeklySchedule({
        workerId: options.workerId,
        slotIds,
        phoneOverride: options.phoneOverride,
      });
    }
    if (!tenantId) {
      console.error("[dispatch][batch] tenantId missing");

      toast.error({
        title: "Tenant missing",
        description: "Unable to resolve tenant_id",
      });

      return {
        ok: false as const,
        reason: "tenant_missing",
      };
    }
    const normalizedSlotIds = Array.from(
      new Set(slotIds.map((id) => id.trim()).filter(Boolean))
    );

    if (!normalizedSlotIds.length) {
      return { ok: false as const, reason: "No slot ids provided" };
    }

    const actionKey = buildBatchActionKey("notify", normalizedSlotIds);
    if (notifyBatchInFlightRef.current.has(actionKey)) {
      const reason =
        "Notify request already in progress for the selected assignments.";

      toast.info({
        title: t("scheduler.toast.notifyFailed"),
        description: reason,
      });

      return { ok: false as const, reason };
    }

    const allowedSlotIds: string[] = [];
    const blockedReasons: string[] = [];

    for (const slotId of normalizedSlotIds) {
      const slotItem = state.slots.find((s) => s.id === slotId) ?? null;
      const dispatchView = getSlotDispatchView(slotItem);

      if (dispatchView.allowed_actions.includes("notify")) {
        allowedSlotIds.push(slotId);
      } else {
        blockedReasons.push(
          `${slotId}: ${dispatchView.blocked_reason || "Not dispatchable"}`
        );
      }
    }

    if (!allowedSlotIds.length) {
      const reason = blockedReasons[0] || "No sendable assignments found.";

      toast.info({
        title: t("scheduler.toast.notifyFailed"),
        description: reason,
      });

      appendAuditItem({
        title: "Batch notify blocked",
        detail: `${normalizedSlotIds.length} slots • ${reason}`,
      });

      return { ok: false as const, reason };
    }

    notifyBatchInFlightRef.current.add(actionKey);

    try {
      const allSlotsLite = buildDispatchSlotLiteList(
        state.slots as Array<Record<string, unknown> & { id: string }>
      );

      const intent = buildDispatchIntent({
        slotIds: allowedSlotIds,
        scope: "worker_batch",
        phoneOverride: options?.phoneOverride,
      });

      let candidates = buildNotifyCandidatesFromIntent({
        intent,
        allSlots: allSlotsLite,
      });

      const normalizedPhoneOverride = options?.phoneOverride?.trim() || "";

      if (normalizedPhoneOverride) {
        candidates = candidates.map((candidate) => ({
          ...candidate,
          phone: normalizedPhoneOverride,
        }));
      }

      if (!candidates.length) {
        const reason = "No sendable notification candidates could be built.";

        toast.error({
          title: t("scheduler.toast.notifyFailed"),
          description: reason,
        });

        appendAuditItem({
          title: "Batch notify failed",
          detail: `${allowedSlotIds.length} slots • ${reason}`,
        });

        return { ok: false as const, reason };
      }

      const result = await notifyAndNormalize({
        tenant_id: tenantId,
        mode: "send",
        candidates,
      });

      if (result.ok && result.sent > 0) {
        setState((prev) => ({
          ...prev,
          slots: applyDispatchItemsToSlots(prev.slots, result.items),
        }));
      }

      await refreshDispatchStatuses("notify");

      if (!result.ok) {
        toast.error({
          title: t("scheduler.toast.notifyFailed"),
          description: result.reason,
        });

        appendAuditItem({
          title: "Batch notify failed",
          detail: `${allowedSlotIds.length} slots • ${result.reason} • request: ${result.request_id}`,
        });

        return {
          ok: false as const,
          reason: result.reason ?? "Notify failed",
        };
      }

      toast.success({
        title: t("scheduler.toast.notificationSent"),
        description: `${result.sent} assignment(s) queued for WhatsApp • failed: ${result.failed} • skipped: ${result.skipped + blockedReasons.length}`,
      });

      appendAuditItem({
        title: "Batch notify completed",
        detail: `${allowedSlotIds.length} allowed • blocked: ${blockedReasons.length} • sent: ${result.sent} • failed: ${result.failed} • skipped: ${result.skipped} • request: ${result.request_id}`,
      });

      if (blockedReasons.length > 0) {
        toast.info({
          title: "Some assignments were not sent",
          description: blockedReasons.slice(0, 2).join(" • "),
        });
      }

      startDispatchAutoRefreshWindow();

      return { ok: true as const };
    } catch {
      await refreshDispatchStatuses("manual");
      return { ok: false as const, reason: "Request error" };
    } finally {
      notifyBatchInFlightRef.current.delete(actionKey);
    }
  }

  function openRejectedSlotForReassign(slotId: string) {
    const rejectedSlot = state.slots.find((s) => s.id === slotId) ?? null;
    const rejectedDayKey = rejectedSlot ? getSlotDayKey(rejectedSlot) : null;

    suppressNextOpenShiftFocusRef.current = true;

    setWorkflowStep("fix");
    setWorkflowDirty(true);

    setPickerSlotId(slotId);
    setFocusedSlotId(slotId);
    setHighlightedDayKey(rejectedDayKey);

    if (rightCollapsed) {
      setRightCollapsed(false);
    }

    toast.info({
      title: "Worker rejected assignment",
      description: rejectedSlot
        ? `${getOutletLabel(rejectedSlot)} • ${formatSlotTimeLabel(
          rejectedSlot
        )} • ready for reassignment`
        : "Rejected assignment opened for reassignment",
    });

    suppressNextOpenShiftFocusRef.current = false;
  }

  async function handleRespondWorkerSlots(
    slotIds: string[],
    action: "accepted" | "rejected"
  ) {
    if (!tenantId) {
      console.error("[dispatch][respond] tenantId missing");

      toast.error({
        title: "Tenant missing",
        description: "Unable to resolve tenant_id",
      });

      return {
        ok: false as const,
        reason: "tenant_missing",
      };
    }
    const normalizedSlotIds = Array.from(
      new Set(slotIds.map((id) => id.trim()).filter(Boolean))
    );

    if (!normalizedSlotIds.length) {
      return { ok: false as const, reason: "No slot ids provided" };
    }

    const actionKey = buildBatchActionKey(`respond:${action}`, normalizedSlotIds);
    if (respondBatchInFlightRef.current.has(actionKey)) {
      const reason =
        "Response update already in progress for the selected assignments.";

      toast.info({
        title: "Response update blocked",
        description: reason,
      });

      return { ok: false as const, reason };
    }

    const allowedSlotIds: string[] = [];
    const blockedReasons: string[] = [];

    for (const slotId of normalizedSlotIds) {
      const slotItem = state.slots.find((s) => s.id === slotId) ?? null;
      const dispatchView = getSlotDispatchView(slotItem);

      const canProceed =
        action === "accepted"
          ? dispatchView.allowed_actions.includes("accept")
          : dispatchView.allowed_actions.includes("reject");

      if (canProceed) {
        allowedSlotIds.push(slotId);
      } else {
        blockedReasons.push(
          `${slotId}: ${dispatchView.blocked_reason || "Respond unavailable"}`
        );
      }
    }

    if (!allowedSlotIds.length) {
      const reason = blockedReasons[0] || "No updatable assignments found.";

      toast.info({
        title: "Response update blocked",
        description: reason,
      });

      appendAuditItem({
        title: "Worker response blocked",
        detail: `${action} • ${normalizedSlotIds.length} slots • ${reason}`,
      });

      return { ok: false as const, reason };
    }

    const legacyRequests = buildLegacyRespondRequests({
      slotIds: allowedSlotIds,
      allSlots: state.slots as Array<Record<string, unknown> & { id: string }>,
      action,
      tenantId,
    });

    if (!legacyRequests.length) {
      const reason = "Missing source_pk/source_sk on selected slots.";

      toast.error({
        title: "Response update failed",
        description: reason,
      });

      appendAuditItem({
        title: "Worker response failed",
        detail: `${action} • ${allowedSlotIds.length} slots • ${reason}`,
      });

      return {
        ok: false as const,
        reason,
      };
    }
    respondBatchInFlightRef.current.add(actionKey);

    try {
      const result = await respondLegacyAndNormalize(legacyRequests);

      if (result.ok) {
        setState((prev) => ({
          ...prev,
          slots:
            action === "accepted"
              ? prev.slots.map((slotItem) =>
                allowedSlotIds.includes(slotItem.id)
                  ? ({
                    ...slotItem,
                    dispatch_status: "accepted",
                    worker_response: "accepted",
                    response_status: "accepted",
                  } as JobSlot)
                  : slotItem
              )
              : applyRejectedOutcomeToSlots(prev.slots, allowedSlotIds),
        }));
      }

      await refreshDispatchStatuses("manual");

      if (!result.ok) {
        toast.error({
          title: "Response update failed",
          description: result.reason,
        });

        appendAuditItem({
          title: "Worker response failed",
          detail: `${action} • ${legacyRequests.length} slots • ${result.reason}`,
        });

        return {
          ok: false as const,
          reason: result.reason ?? "Respond failed",
        };
      }

      if (action === "rejected") {
        appendAuditItem({
          title: "Assignment marked as rejected",
          detail: `${allowedSlotIds.length} slot(s) will be reopened via backend`,
        });
      }

      appendAuditItem({
        title:
          action === "accepted"
            ? "Worker accepted assignment"
            : "Worker rejected assignment",
        detail: `${legacyRequests.length} updated • blocked: ${blockedReasons.length}`,
      });

      toast.success({
        title: action === "accepted" ? "Worker confirmed" : "Worker rejected",
        description: `${legacyRequests.length} assignment(s) updated${blockedReasons.length > 0 ? ` • blocked: ${blockedReasons.length}` : ""
          }`,
      });

      if (blockedReasons.length > 0) {
        toast.info({
          title: "Some assignments were not updated",
          description: blockedReasons.slice(0, 2).join(" • "),
        });
      }

      startDispatchAutoRefreshWindow();

      if (action === "rejected") {
        const firstRejectedSlotId = allowedSlotIds[0];

        if (firstRejectedSlotId) {
          window.setTimeout(() => {
            openRejectedSlotForReassign(firstRejectedSlotId);
          }, 0);
        }
      }

      return { ok: true as const };
    } finally {
      respondBatchInFlightRef.current.delete(actionKey);
    }
  }

  function handleOpenShiftFocus(slotId: string, dayKey: string) {
    if (suppressNextOpenShiftFocusRef.current) {
      return;
    }

    setPickerSlotId(slotId);
    setFocusedSlotId(slotId);
    setHighlightedDayKey(dayKey);
  }

  const focusWorkspaceSlot = useCallback(
    (slotItem: JobSlot | null, nextTab: Tab = "board") => {
      if (!slotItem) return;

      const dayKey = getSlotDayKey(slotItem);

      setTab(nextTab);
      setWorkflowStep("fix");
      setPickerSlotId(slotItem.id);
      setFocusedSlotId(slotItem.id);
      setHighlightedDayKey(dayKey);

      if (rightCollapsed) {
        setRightCollapsed(false);
      }
    },
    [rightCollapsed] // ✅ include dependencies used inside
  );

  const criticalSlots = useMemo(() => {
    return state.slots.filter((slotItem) => isSlotUnassigned(slotItem));
  }, [state.slots]);

  const firstCriticalSlot = criticalSlots[0] ?? null;

  const runCopilotWorkspaceIntent = useCallback(
    (intent: SchedulerCopilotIntent) => {
      const criticalSlotsLocal = state.slots.filter((s) =>
        isSlotUnassigned(s)
      );

      const firstCriticalSlotLocal = criticalSlotsLocal[0] ?? null;

      if (intent === "INTENT:SUMMARIZE_OFF_DAYS") {
        setTab("insights");

        if (leftCollapsed) {
          setLeftCollapsed(false);
        }

        toast.info({
          title: "Copilot opened weekly insights",
        });

        return;
      }

      const nextOpenSlotId = firstUnassignedSlotId(state);
      const firstOpenSlot = nextOpenSlotId
        ? state.slots.find((slotItem) => slotItem.id === nextOpenSlotId) ?? null
        : null;

      const targetSlot =
        firstCriticalSlotLocal ?? firstOpenSlot ?? null;

      if (!targetSlot) {
        toast.info({
          title: "No open shifts found in current workspace",
        });
        return;
      }

      if (intent === "INTENT:SHOW_UNASSIGNED") {
        focusWorkspaceSlot(targetSlot, "gaps");

        toast.info({
          title: `Copilot focused open shift • ${getOutletLabel(
            targetSlot
          )} • ${formatSlotTimeLabel(targetSlot)}`,
        });

        return;
      }

      if (intent === "INTENT:EXPLAIN_UNASSIGNED") {
        focusWorkspaceSlot(targetSlot, "board");

        toast.info({
          title: `Copilot opened gap diagnosis • ${getOutletLabel(
            targetSlot
          )} • ${formatSlotTimeLabel(targetSlot)}`,
        });
      }
    },
    [state, leftCollapsed, toast, focusWorkspaceSlot]
  );

  const consumePendingCopilotIntent = useCallback((): SchedulerCopilotIntent | null => {
    try {
      const raw = sessionStorage.getItem(SCHEDULER_PENDING_INTENT_KEY);
      if (!raw) {
        return null;
      }

      sessionStorage.removeItem(SCHEDULER_PENDING_INTENT_KEY);

      const parsed = JSON.parse(raw) as {
        intent?: string;
        createdAt?: number;
      };

      const intent = (parsed.intent || "").trim() as SchedulerCopilotIntent;
      const createdAt =
        typeof parsed.createdAt === "number" ? parsed.createdAt : 0;

      const isFresh = createdAt > 0 && Date.now() - createdAt < 60_000;

      if (!isFresh) {
        return null;
      }

      if (
        intent === "INTENT:SHOW_UNASSIGNED" ||
        intent === "INTENT:EXPLAIN_UNASSIGNED" ||
        intent === "INTENT:SUMMARIZE_OFF_DAYS"
      ) {
        return intent;
      }

      return null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    function handleSchedulerCopilotIntent(event: Event) {
      const customEvent = event as CustomEvent<SchedulerCopilotIntentDetail>;
      const intent = customEvent.detail?.intent;

      if (!intent) {
        return;
      }

      runCopilotWorkspaceIntent(intent);
    }

    window.addEventListener(
      "ax:scheduler-copilot-intent",
      handleSchedulerCopilotIntent as EventListener
    );

    return () => {
      window.removeEventListener(
        "ax:scheduler-copilot-intent",
        handleSchedulerCopilotIntent as EventListener
      );
    };
  }, [runCopilotWorkspaceIntent]);

  useEffect(() => {
    const pendingIntent = consumePendingCopilotIntent();

    if (!pendingIntent) {
      return;
    }

    const timer = window.setTimeout(() => {
      runCopilotWorkspaceIntent(pendingIntent);
    }, 120);

    return () => {
      window.clearTimeout(timer);
    };
  }, [consumePendingCopilotIntent, runCopilotWorkspaceIntent]);


  const canOpenPreview = true;
  const unassigned = countUnassignedSlots(state);
  const noSendableItems = (notifyPreviewResult?.ready_to_send ?? 0) === 0;
  const notifyReadyCount = notifyPreviewResult?.ready_to_send ?? 0;

  const confidence = getConfidencePctSafe(outputJson, state);

  const totalSlots = state.slots.length;
  const assignedCount = countAssignedSlots(state);
  const coveragePct = getCoveragePct(assignedCount, totalSlots);
  const criticalShiftCount = urgentOpenShiftCount;
  const filledSlots = Math.max(0, totalSlots - unassigned);

  const {
    onAutoAssign,
    // onPublish,
    onSendNotifications,
    handleOpenNotifyPreview,
  } = useSchedulerWorkflow({
    tenantId,
    scheduleStartDate,
    scheduleEndDate,
    weekLabel,
    confidence,
    unassigned,
    ENABLE_PRE_PUBLISH_BLOCK,
    outputJson,
    state,
    policy,
    t,
    toast,
    appendAuditItem,
    refreshDispatchStatuses,
    setState,
    setLastAutoSummary,
    setWorkflowStep,
    setWorkflowDirty,
    setAutoAssignLoading,
    setPublishLoading,
    setSendLoading,
    setNotifyPreviewLoading,
    setNotifyPreviewResult,
    setShowNotifyConfirmModal,
    setShowConfirmStage,
    setSendMessage,
    setSendError,
    setPublishMessage,
    setPublishError,
  });

  const {
    activeDemoStory,
    demoPresentation,
    demoKpiValues,
    actionStrip,
    demoAccent,
  } = useSchedulerDemoPresentation({
    isDemoMode,
    demoStorySource,
    demoStoryFromQuery,
    coveragePct,
    unassigned,
    criticalShiftCount,
    assignedCount,
    totalSlots,
    confidence,
    t,
  });

  const primaryHeroBadgeLabel = useMemo(() => {
    if (workspaceUiVariant.tenantBadgeLabel) {
      return workspaceUiVariant.tenantBadgeLabel.toUpperCase();
    }

    return demoPresentation.heroBadge;
  }, [workspaceUiVariant.tenantBadgeLabel, demoPresentation.heroBadge]);

  const coverageTone = getMetricTone(
    coveragePct,
    { good: 90, warn: 70 },
    false
  );

  const openShiftTone = getMetricTone(
    unassigned,
    { good: 0, warn: 3 },
    true
  );

  const criticalTone = getMetricTone(
    criticalShiftCount,
    { good: 0, warn: 2 },
    true
  );

  const confidenceTone =
    typeof confidence === "number"
      ? confidence === 0
        ? "blue"
        : getMetricTone(confidence, { good: 80, warn: 60 }, false)
      : "blue";

  const workflowMeta = useMemo(() => {
    return getWorkflowStepMeta(workflowStep, t);
  }, [workflowStep, t]);

  const mobileTabs: Array<{ key: Tab; label: string }> = [
    { key: "board", label: t("scheduler.board") },
    { key: "gaps", label: t("scheduler.boardUI.openShifts") },
    { key: "insights", label: t("scheduler.insights") },
    { key: "config", label: t("scheduler.workspace.config") },
  ];

  const rightW = focusMode ? "0px" : rightCollapsed ? "56px" : "480px";
  const openShiftsPanelTargetId = "scheduler-open-shifts-panel";

  const nextShiftSlotId = useMemo(() => {
    if (!pickerSlotId) return firstUnassignedSlotId(state);
    return nextUnassignedSlotId(state, pickerSlotId);
  }, [pickerSlotId, state]);

  const drawerOpen = !!slot && !focusMode;
  const drawerTitle = t("scheduler.boardUI.drawerTitle");
  const drawerSubtitle = t("scheduler.boardUI.drawerSubtitle");

  const drawerDispatchView = slot ? getSlotDispatchView(slot) : null;

  function openNextUnassigned() {
    const targetSlotId = !pickerSlotId
      ? firstUnassignedSlotId(state)
      : nextUnassignedSlotId(state, pickerSlotId);

    if (!targetSlotId) {
      return;
    }

    const nextSlot = state.slots.find((s) => s.id === targetSlotId) ?? null;

    setPickerSlotId(targetSlotId);
    setFocusedSlotId(targetSlotId);
    setHighlightedDayKey(nextSlot ? getSlotDayKey(nextSlot) : null);

    toast.info({
      title: nextSlot
        ? `${t("scheduler.toast.movedToNextOpenShift")} • ${getOutletLabel(
          nextSlot
        )} • ${formatSlotTimeLabel(nextSlot)}`
        : t("scheduler.toast.movedToNextOpenShift"),
    });
  }

  async function handleRerun() {
    if (rerunLoading) return;

    try {
      setRerunLoading(true);
      setLastAutoSummary("");
      setWorkflowStep("generate");
      setWorkflowDirty(false);
      setShowConfirmStage(false);
      setShowNotifyConfirmModal(false);
      setNotifyPreviewResult(null);
      setNotifyPreviewLoading(false);

      await Promise.resolve(onRerun?.());
      await refreshDispatchStatuses("rerun");
    } finally {
      setRerunLoading(false);
    }
  }

  const assignDrawerActions = (
    <button
      type="button"
      className={[
        "rounded-lg px-2 py-1 text-xs border flex items-center gap-1",
        nextShiftSlotId
          ? "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40"
          : "border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed",
      ].join(" ")}
      onClick={openNextUnassigned}
      disabled={!nextShiftSlotId}
      title={
        nextShiftSlotId
          ? t("scheduler.tooltips.jumpToNextUnassigned")
          : t("scheduler.tooltips.noOtherUnassignedSlot")
      }
      aria-label={t("scheduler.boardUI.nextShift")}
    >
      <ArrowDownCircle size={14} />
      {t("scheduler.boardUI.nextShift")}
    </button>
  );

  function handleCriticalIssuesClick() {
    if (!firstCriticalSlot) return;

    setWorkflowStep("fix");
    setHighlightedDayKey(getSlotDayKey(firstCriticalSlot));
    setFocusedSlotId(firstCriticalSlot.id);

    if (rightCollapsed) {
      setRightCollapsed(false);
    }

    toast.info({
      title: `${t("scheduler.toast.jumpedToCriticalIssue")} • ${getOutletLabel(
        firstCriticalSlot
      )} • ${formatSlotTimeLabel(firstCriticalSlot)}`,
    });
  }

  function buildMiniDetailFromSlot(slotItem: JobSlot): SchedulerMiniDetailData {
    const record = slotItem as unknown as Record<string, unknown>;

    const dayRaw =
      record["dow"] ?? record["day"] ?? record["weekday"] ?? slotItem.dow;

    const dayLabel = formatDayLabel(dayRaw);

    const outletName = getOutletLabel(slotItem);
    const shiftLabel = formatSlotTimeLabel(slotItem);
    const duration = getSlotDurationHours(slotItem);

    const dateLabel = getString(record["date"]) ?? "";

    return {
      dayLabel,
      dateLabel,
      outletName,
      shiftLabel,
      timeLabel: duration > 0 ? `${duration.toFixed(1)}h` : "",
      priorityLabel: "Open Shift",
      openShiftCountLabel: "1 open shift",
      suggestedWorkerName: "",
      suggestedWorkerId: "",
      suggestedWorkerMeta: "",
      confidenceValue: null,
      recommendationReason:
        "Manual review required. No auto recommendation available.",
      insights: ["Shift requires coverage", "No worker assigned"],
      constraints: ["Availability", "Distance", "Work hours"],
    };
  }

  function extractResultsRows(
    payload: unknown
  ): Array<Record<string, unknown>> {
    if (!payload || typeof payload !== "object") {
      return [];
    }

    const root = payload as Record<string, unknown>;

    const directCandidates: unknown[] = [
      root["schedule_rows"],
      root["rows"],
      root["items"],
      root["results"],
      root["data"],
    ];

    for (const candidate of directCandidates) {
      if (Array.isArray(candidate)) {
        return candidate.filter(
          (item): item is Record<string, unknown> =>
            !!item && typeof item === "object"
        );
      }

      if (candidate && typeof candidate === "object") {
        const nested = candidate as Record<string, unknown>;
        const nestedCandidates: unknown[] = [
          nested["schedule_rows"],
          nested["rows"],
          nested["items"],
          nested["results"],
        ];

        for (const nestedCandidate of nestedCandidates) {
          if (Array.isArray(nestedCandidate)) {
            return nestedCandidate.filter(
              (item): item is Record<string, unknown> =>
                !!item && typeof item === "object"
            );
          }
        }
      }
    }

    return [];
  }

  function getResultRowSlotId(row: Record<string, unknown>): string {
    return (
      getString(row["slot_id"]) ||
      getString(row["slotId"]) ||
      getString(row["assignment_slot_id"]) ||
      getString(row["job_slot_id"]) ||
      getString(row["id"]) ||
      ""
    ).trim();
  }


  const quickLoadStateWeekStart = useMemo(() => {
    return getString(
      (state.week as unknown as Record<string, unknown>)["week_start"]
    );
  }, [state.week]);

  const quickLoadStateSynced =
    !scheduleStartDate || quickLoadStateWeekStart === scheduleStartDate;

  // ✅ ADD HERE (right below quickLoadStateSynced)
  function handleQuickLoadDateRangeChange(start: string, end: string): void {
    setQuickLoadLoading(true);
    handleDateRangeChange(start, end);
  }

  useEffect(() => {
    if (quickLoadStateSynced) {
      setQuickLoadLoading(false);
    }
  }, [quickLoadStateSynced]);

  const quickLoadSchedulerState = useMemo(() => {
    return buildQuickLoadSchedulerStateWithOffFallback(state);
  }, [state]);

  const desktopHeaderActions = headerActionsTarget
    ? createPortal(
      <>
        <div className="inline-flex h-9 items-center rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setViewMode("board")}
            className={[
              "h-7 rounded-lg px-3 text-xs font-semibold transition",
              viewMode === "board"
                ? "bg-white text-slate-950 shadow-sm dark:bg-slate-100 dark:text-slate-950"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200",
            ].join(" ")}
          >
            {t("scheduler.quickload.boardView")}
          </button>

          <button
            type="button"
            onClick={() => setViewMode("quickload")}
            className={[
              "h-7 rounded-lg px-3 text-xs font-semibold transition",
              viewMode === "quickload"
                ? "bg-white text-slate-950 shadow-sm dark:bg-slate-100 dark:text-slate-950"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200",
            ].join(" ")}
          >
            {t("scheduler.quickload.quickLoadView")}
          </button>
        </div>
        <button
          type="button"
          className={workspaceIconButtonClass}
          onClick={() => {
            setFocusMode((v) => !v);
            if (!focusMode) {
              setPickerSlotId(null);
              setFocusedSlotId(null);
              setHighlightedDayKey(null);
            }
          }}
          title={
            focusMode
              ? t("scheduler.tooltips.exitFocusMode")
              : t("scheduler.tooltips.focusMode")
          }
          aria-label={
            focusMode
              ? t("scheduler.tooltips.exitFocusMode")
              : t("scheduler.tooltips.focusMode")
          }
        >
          {focusMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>

        {!focusMode && (
          <>
            <button
              type="button"
              className={workspaceIconButtonClass}
              onClick={() => setLeftCollapsed((v) => !v)}
              title={
                leftCollapsed
                  ? t("scheduler.tooltips.expandConfigPanel")
                  : t("scheduler.tooltips.collapseConfigPanel")
              }
              aria-label={
                leftCollapsed
                  ? t("scheduler.tooltips.expandConfigPanel")
                  : t("scheduler.tooltips.collapseConfigPanel")
              }
            >
              {leftCollapsed ? (
                <PanelLeftOpen size={16} />
              ) : (
                <PanelLeftClose size={16} />
              )}
            </button>

            <button
              type="button"
              className={workspaceIconButtonClass}
              onClick={() => setRightCollapsed((v) => !v)}
              title={
                rightCollapsed
                  ? t("scheduler.tooltips.expandOpenShiftsPanel")
                  : t("scheduler.tooltips.collapseOpenShiftsPanel")
              }
              aria-label={
                rightCollapsed
                  ? t("scheduler.tooltips.expandOpenShiftsPanel")
                  : t("scheduler.tooltips.collapseOpenShiftsPanel")
              }
            >
              {rightCollapsed ? (
                <PanelRightOpen size={16} />
              ) : (
                <PanelRightClose size={16} />
              )}
            </button>
          </>
        )}

        <button
          type="button"
          className={
            rerunLoading
              ? workspaceDisabledButtonClass
              : workspaceSecondaryButtonClass
          }
          onClick={handleRerun}
          disabled={rerunLoading}
          title={t("scheduler.actions.rerun")}
        >
          <RefreshCw
            className={`h-4 w-4 ${rerunLoading ? "animate-spin" : ""}`}
          />
          {rerunLoading
            ? t("scheduler.status.rerunning")
            : t("scheduler.actions.rerun")}
        </button>

        <button
          type="button"
          className={
            autoAssignLoading
              ? workspaceDisabledButtonClass
              : workspacePrimaryButtonClass
          }
          onClick={onAutoAssign}
          disabled={autoAssignLoading}
          title={t("scheduler.autoAssign")}
        >
          {autoAssignLoading ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              {t("scheduler.status.assigning")}
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {t("scheduler.autoAssign")}
            </>
          )}
        </button>

        <button
          type="button"
          className={
            notifyPreviewLoading || sendLoading
              ? workspaceDisabledButtonClass
              : workspaceSuccessButtonClass
          }
          onClick={async () => {
            try {
              // await onPublish();
              await refreshDispatchStatuses("publish");
              await handleOpenNotifyPreview();
            } catch (err) {
              console.error("Confirm flow failed:", err);
            }
          }}
          disabled={notifyPreviewLoading || sendLoading}
          title={
            !canOpenPreview
              ? t(
                "scheduler.tooltips.publishBeforeNotificationConfirmation"
              )
              : noSendableItems
                ? t("scheduler.tooltips.noWorkersEligibleToNotify")
                : t("scheduler.tooltips.reviewAndConfirmWorkerNotifications")
          }
        >
          {notifyPreviewLoading ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              {t("scheduler.status.loadingPreview")}
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              {t("scheduler.confirmNotify")}
              {notifyReadyCount > 0 ? ` (${notifyReadyCount})` : ""}
            </>
          )}
        </button>
      </>,
      headerActionsTarget
    )
    : null;

  return (
    <div className="h-full flex flex-col">
      {desktopHeaderActions}

      <div className="hidden lg:block sticky top-0 z-20 bg-white/95 dark:bg-slate-950/95 backdrop-blur px-3 py-1 border-b border-slate-200/60 dark:border-slate-800/60">
        <div className="space-y-2">
          {workspaceUiVariant.showStorySwitcher ? (
            <div className="flex items-center justify-end">
              <SchedulerDemoStorySwitcher value={activeDemoStory} />
            </div>
          ) : null}

          <div
            className={[
              "rounded-xl border border-slate-200/70 dark:border-slate-800/70 px-3 py-2 transition-all duration-300",
              "bg-white/70 dark:bg-slate-950/50 backdrop-blur-sm overflow-hidden",
              demoAccent.heroShell,
            ].join(" ")}
          >
            <div className="flex items-center justify-between gap-3 text-sm">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div
                  className={[
                    "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                    demoAccent.heroBadge,
                  ].join(" ")}
                >
                  {primaryHeroBadgeLabel}
                </div>

                <div
                  className={[
                    "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                    workflowMeta.className,
                  ].join(" ")}
                >
                  {workflowMeta.label}
                </div>

                <span className="text-xs text-slate-500">
                  {filledSlots}/{totalSlots}
                </span>

                <div className="h-1.5 w-24 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${getToneProgressFillClass(coverageTone)}`}
                    style={{ width: `${coveragePct}%` }}
                  />
                </div>

                <span className={`text-xs font-semibold ${riskValueClass(coverageTone)}`}>
                  {coveragePct}%
                </span>
              </div>

              <div className="shrink-0">
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 dark:border-slate-800/70 bg-white/90 dark:bg-slate-950/80 px-3 py-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.06)] backdrop-blur-md">
                  <div className="flex flex-col items-start leading-tight px-1 transition-all duration-300 hover:shadow-md">
                    <span className="text-[10px] uppercase tracking-[0.12em] text-slate-400">
                      {demoPresentation.openShiftLabel}
                    </span>
                    <span className={`text-sm font-semibold ${riskValueClass(openShiftTone)}`}>
                      {demoKpiValues.openShiftValue}
                    </span>
                  </div>

                  <div className="h-5 w-px bg-slate-200 dark:bg-slate-800" />

                  <div className="flex flex-col items-start leading-tight px-1 transition-all duration-300 hover:shadow-md">
                    <span className="text-[10px] uppercase tracking-[0.12em] text-slate-400">
                      {demoPresentation.confidenceLabel}
                    </span>
                    <span className={`text-sm font-semibold ${riskValueClass(confidenceTone)}`}>
                      {demoKpiValues.confidenceValue}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:hidden px-4 pt-3 pb-2 space-y-2">
        {workspaceUiVariant.showStorySwitcher ? (
          <div className="overflow-x-auto no-scrollbar">
            <div className="inline-flex min-w-full rounded-full bg-slate-100 p-1 dark:bg-slate-900/70">
              <SchedulerDemoStorySwitcher value={activeDemoStory} />
            </div>
          </div>
        ) : null}

        <div
          className={[
            "rounded-2xl border px-3 py-3 shadow-sm",
            "overflow-hidden",
            demoAccent.heroShell,
          ].join(" ")}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className={[
                    "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                    demoAccent.heroBadge,
                  ].join(" ")}
                >
                  {primaryHeroBadgeLabel}
                </div>

                <div
                  className={[
                    "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                    getToneBadgeClass(actionStrip.tone),
                  ].join(" ")}
                >
                  {actionStrip.message}
                </div>
              </div>

              <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {demoPresentation.heroTitle}
              </div>

              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {filledSlots}/{totalSlots} {t("scheduler.boardUI.assigned")}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setMiniWeekPickerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                  >
                    <span>{scheduleStartDate}</span>
                    <span className="text-slate-400">→</span>
                    <span>{scheduleEndDate}</span>
                  </button>

                  <div className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                    {weekLabel}
                  </div>
                </div>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                {demoPresentation.coverageLabel}
              </div>
              <div
                className={`mt-1 text-xl font-semibold ${riskValueClass(
                  coverageTone
                )}`}
              >
                {coveragePct}%
              </div>
            </div>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
            <div
              className={[
                "h-full rounded-full transition-all duration-500",
                getToneProgressFillClass(coverageTone),
              ].join(" ")}
              style={{
                width: `${Math.max(0, Math.min(coveragePct, 100))}%`,
              }}
            />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div
              className={[
                "rounded-xl border px-3 py-2",
                getToneSoftPanelClass(openShiftTone),
              ].join(" ")}
            >
              <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                {demoPresentation.openShiftLabel}
              </div>
              <div
                className={`mt-1 text-sm font-semibold ${riskValueClass(
                  openShiftTone
                )}`}
              >
                {demoKpiValues.openShiftValue}
              </div>
            </div>

            <button
              type="button"
              className={[
                "rounded-xl border px-3 py-2 text-left",
                getToneSoftPanelClass(criticalTone),
                criticalShiftCount > 0
                  ? "active:scale-[0.99]"
                  : "cursor-default",
              ].join(" ")}
              onClick={handleCriticalIssuesClick}
              disabled={criticalShiftCount === 0}
            >
              <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                {demoPresentation.attentionLabel}
              </div>
              <div
                className={`mt-1 text-sm font-semibold ${riskValueClass(
                  criticalTone
                )}`}
              >
                {demoKpiValues.attentionValue}
              </div>
            </button>

            <div
              className={[
                "rounded-xl border px-3 py-2",
                getToneSoftPanelClass(confidenceTone),
              ].join(" ")}
            >
              <div className="text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                {demoPresentation.confidenceLabel}
              </div>
              <div
                className={`mt-1 text-sm font-semibold ${riskValueClass(
                  confidenceTone
                )}`}
              >
                {demoKpiValues.confidenceValue}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <div className="lg:hidden h-full min-h-0 overflow-auto">
          <div className="sticky top-0 z-20 bg-white/95 dark:bg-slate-950/95 px-4 pb-2 backdrop-blur">
            <div className="flex rounded-full bg-slate-100 dark:bg-slate-900/70 p-1">
              {mobileTabs.map((item) => {
                const active = tab === item.key;

                return (
                  <button
                    key={item.key}
                    onClick={() => setTab(item.key)}
                    className={[
                      "flex-1 rounded-full py-2 text-xs font-medium transition",
                      active
                        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                        : "text-slate-500",
                    ].join(" ")}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 space-y-4">
            {tab === "board" && (
              <>
                <button
                  className={[
                    "w-full h-11 rounded-xl text-sm font-semibold transition",
                    autoAssignLoading
                      ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                      : "bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.99]",
                  ].join(" ")}
                  onClick={onAutoAssign}
                  disabled={autoAssignLoading}
                >
                  {autoAssignLoading
                    ? t("scheduler.status.assigning")
                    : t("scheduler.autoAssign")}
                </button>

                <ScheduleBoardMobile
                  state={state}
                  policy={policy}
                  setPolicy={setPolicy}
                  onLoadDemo={() => { }}
                  onGenerateSlots={() => { }}
                  onAutoAssign={onAutoAssign}
                  onManualAssign={(slotId: string) => {
                    setPickerSlotId(slotId);
                  }}
                />
              </>
            )}

            {tab === "gaps" && (
              <SchedulerOpenShiftsContent
                showOpenShifts
                groups={mobileOpenShiftGroups}
                canUnassignDrop={false}
                showUnassignDropHint={false}
                enableDrag={false}
                showInstructionBanner={false}
                emptyMessage={t("scheduler.boardUI.empty.noShifts")}
                onAssignClick={(slotId) => {
                  const slotItem =
                    state.slots.find((s) => s.id === slotId) ?? null;

                  if (!slotItem) return;

                  const detail = buildMiniDetailFromSlot(slotItem);
                  handleOpenMiniDetail(detail);
                }}
              />
            )}

            {tab === "insights" &&
              (() => {
                const safeInsights = state.insights
                  ? {
                    ...state.insights,
                    submissions: {
                      received: state.insights.submissions?.received ?? 0,
                      total: state.insights.submissions?.total ?? 0,
                    },
                    fairness: {
                      avg_pt_hours: state.insights.fairness?.avg_pt_hours ?? 0,
                      top: state.insights.fairness?.top ?? [],
                      bottom: state.insights.fairness?.bottom ?? [],
                    },
                    gaps: state.insights.gaps ?? [],
                    conflicts: state.insights.conflicts ?? [],
                    recommendations: state.insights.recommendations ?? [],
                  }
                  : null;

                return (
                  <SchedulerInspectorPanel
                    insights={safeInsights}
                    auditItems={auditItems}
                    onRelaxRule={() =>
                      setPolicy({ ...policy, enforce_trained_outlet: false })
                    }
                    onRebalance={() =>
                      setPolicy({
                        ...policy,
                        fairness_weight: Math.min(0.9, policy.fairness_weight + 0.1),
                      })
                    }
                    onRerun={onAutoAssign}
                  />
                );
              })()}

            {tab === "config" && (
              <SchedulerConfigPanel
                weekLabel={weekLabel}
                cutoffLabel="Wed 23:59"
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => { }}
                onGenerateSlots={() => { }}
                onAutoAssign={onAutoAssign}
                onRerun={handleRerun}
                tenantId={tenantId}
                tenantLocked={tenantLocked}
                startDate={scheduleStartDate}
                endDate={scheduleEndDate}
                onDateRangeChange={handleDateRangeChange}
                workerTypeOptions={workerTypeOptions}
                zoneOptions={zoneOptions}
                outletOptions={outletOptions}
                selectedWorkerType={selectedWorkerType}
                setSelectedWorkerType={setSelectedWorkerType}
                selectedZone={selectedZone}
                setSelectedZone={setSelectedZone}
                selectedOutlet={selectedOutlet}
                setSelectedOutlet={setSelectedOutlet}
                selectedStatus={selectedStatus}
                setSelectedStatus={setSelectedStatus}
              />
            )}
          </div>
        </div>

        {viewMode === "quickload" ? (
          <div className="hidden lg:flex h-full min-h-0 flex-col overflow-hidden px-2 pb-2">
            <QuickLoadRoot
              schedulerState={quickLoadSchedulerState}
              startDate={scheduleStartDate}
              endDate={scheduleEndDate}
              isLoading={quickLoadLoading || !quickLoadStateSynced}
              onDateRangeChange={handleQuickLoadDateRangeChange}
            />
          </div>
        ) : (
          <div className="hidden lg:flex h-full min-h-0 items-stretch p-2 gap-3 overflow-hidden">
            <section
              className={workspaceRailShellClass}
              style={{ width: leftCollapsed ? "56px" : "320px", flex: "0 0 auto" }}
              aria-label={t("scheduler.workspace.config")}
            >
              {leftCollapsed ? (
                <button
                  type="button"
                  className="flex h-full min-h-0 w-full items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-900/30"
                  onClick={() => setLeftCollapsed(false)}
                  title={t("scheduler.tooltips.openScheduleConfig")}
                  aria-label={t("scheduler.tooltips.openScheduleConfig")}
                >
                  <div className="text-[10px] tracking-widest text-slate-500 rotate-90 select-none">
                    {t("scheduler.workspace.config")}
                  </div>
                </button>
              ) : (
                <div className={`${workspaceRailBodyClass} flex flex-col p-3`}>
                  <div className="flex-1 min-h-0">
                    <SchedulerConfigPanel
                      weekLabel={weekLabel}
                      cutoffLabel="Wed 23:59"
                      policy={policy}
                      setPolicy={setPolicy}
                      onLoadDemo={() => { }}
                      onGenerateSlots={() => { }}
                      onAutoAssign={onAutoAssign}
                      onRerun={handleRerun}
                      tenantId={tenantId}
                      tenantLocked={tenantLocked}
                      startDate={scheduleStartDate}
                      endDate={scheduleEndDate}
                      onDateRangeChange={handleDateRangeChange}
                      workerTypeOptions={workerTypeOptions}
                      zoneOptions={zoneOptions}
                      outletOptions={outletOptions}
                      selectedWorkerType={selectedWorkerType}
                      setSelectedWorkerType={setSelectedWorkerType}
                      selectedZone={selectedZone}
                      setSelectedZone={setSelectedZone}
                      selectedOutlet={selectedOutlet}
                      setSelectedOutlet={setSelectedOutlet}
                      selectedStatus={selectedStatus}
                      setSelectedStatus={setSelectedStatus}
                    />
                  </div>
                </div>
              )}
            </section>

            <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40">
              <div className="flex h-full min-h-0 flex-1 flex-col p-3">
                <div className="mb-2 shrink-0 flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold">
                    {t("scheduler.weeklySchedule")}
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-hidden">
                  <SchedulerWeeklyBoard
                    state={state}
                    policy={policy}
                    onManualAssign={onManualAssign}
                    onRefreshResults={() => refreshDispatchStatuses("manual")}
                    onBoardMoveOrSwap={onBoardMoveOrSwap}
                    onNotifySlot={handleNotifySingleSlot}
                    onPreviewNotifySlot={
                      handlePreviewSingleWorkerNotify
                    }
                    onNotifyWorkerSlots={handleNotifyMultipleSlots}
                    onRespondWorkerSlots={handleRespondWorkerSlots}
                    notifyingSlotIds={notifyingSlotIds}
                    openShiftsPortalTargetId={openShiftsPanelTargetId}
                    boardWorkerSearch={boardWorkerSearch}
                    setBoardWorkerSearch={setBoardWorkerSearch}
                    selectedWorkerType={selectedWorkerType}
                    selectedZone={selectedZone}
                    selectedOutlet={selectedOutlet}
                    selectedStatus={selectedStatus}
                    highlightedDayKey={highlightedDayKey}
                    focusedSlotId={focusedSlotId}
                    onOpenShiftFocus={handleOpenShiftFocus}
                    startDate={scheduleStartDate}
                    endDate={scheduleEndDate}
                    onDateRangeChange={handleDateRangeChange}
                  />
                </div>
              </div>
            </section>

            <section
              className={[
                "relative h-full min-h-0 overflow-hidden",
                workspaceRailShellClass,
                focusMode ? "opacity-0 pointer-events-none" : "opacity-100",
              ].join(" ")}
              style={{ width: rightW, flex: "0 0 auto" }}
              aria-label={t("scheduler.boardUI.openShifts")}
              aria-hidden={focusMode}
            >
              <div
                className={[
                  "absolute inset-0 transition-opacity duration-200",
                  rightCollapsed && !focusMode
                    ? "opacity-100"
                    : "opacity-0 pointer-events-none",
                ].join(" ")}
                aria-hidden={!rightCollapsed || focusMode}
              >
                <button
                  type="button"
                  className="flex h-full min-h-0 w-full items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-900/30"
                  onClick={() => setRightCollapsed(false)}
                  title={t("scheduler.tooltips.openShiftsPanel")}
                  aria-label={t("scheduler.tooltips.openShiftsPanel")}
                >
                  <div className="text-[10px] tracking-widest text-slate-500 -rotate-90 select-none whitespace-nowrap">
                    {t("scheduler.boardUI.openShifts")}
                  </div>
                </button>
              </div>

              <div
                className={[
                  "h-full min-h-0 overflow-hidden transition-opacity duration-200",
                  rightCollapsed || focusMode
                    ? "opacity-0 pointer-events-none"
                    : "opacity-100",
                ].join(" ")}
                aria-hidden={rightCollapsed || focusMode}
              >
                <div
                  className={`scheduler-scrollbar ${workspaceRailBodyClass} flex flex-col`}
                >
                  <div className="flex flex-1 min-h-0 flex-col p-3">
                    <div className="mb-2 shrink-0 text-sm font-semibold">
                      {t("scheduler.boardUI.openShifts")}
                    </div>

                    <div
                      id={openShiftsPanelTargetId}
                      className="flex-1 min-h-0 overflow-hidden"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
      <div className="hidden lg:block">
        <SchedulerAssignDrawer
          open={drawerOpen}
          slot={slot}
          title={drawerTitle}
          subtitle={drawerSubtitle}
          actions={assignDrawerActions}
          workers={state.workers}
          outlets={state.outlets}
          policy={policy}
          slots={state.slots}
          dispatchDisplayState={drawerDispatchView?.display_state ?? "unknown"}
          blockedReason={drawerDispatchView?.blocked_reason}
          allowedActions={drawerDispatchView?.allowed_actions ?? []}
          notifyLoading={notifyingSlotIds.includes(slot?.id || "")}
          onNotifyCurrentAssignment={() => {
            if (slot) {
              void handleNotifySingleSlot(slot.id);
            }
          }}
          onRespondWorkerSlots={handleRespondWorkerSlots}
          onClose={() => {
            setPickerSlotId(null);
            setFocusedSlotId(null);
            setHighlightedDayKey(null);
          }}
          onAssign={(
            workerId: string,
            validation: ManualVsAutoValidationResult
          ) => {
            if (workerId) {
              if (validation.overrideLevel === "aligned") {
                toast.success({
                  title: t("scheduler.toast.assignedRecommendedWorker"),
                });
              } else if (validation.overrideLevel === "low_risk_override") {
                toast.info({
                  title: t("scheduler.toast.manualOverrideApplied"),
                  description: validation.summary,
                });
              } else {
                toast.error({
                  title: t("scheduler.toast.highRiskOverride"),
                  description: validation.summary,
                });
              }
            }

            if (!slot) {
              return;
            }

            const resetDispatchSlotIds = [slot.id];
            const nextSlots = resetDispatchLifecycleForSlotIds(
              buildAssignedSlots(state, slot.id, workerId),
              resetDispatchSlotIds
            );
            const nextPickerSlotId = nextUnassignedSlotIdFromSlots(
              nextSlots,
              slot.id
            );
            const nextSlot =
              nextPickerSlotId !== null
                ? nextSlots.find((s) => s.id === nextPickerSlotId) ?? null
                : null;
            const nextHighlightedDayKey = nextSlot
              ? getSlotDayKey(nextSlot)
              : null;

            const nextStateSnapshot: SchedulerState = {
              ...state,
              slots: nextSlots,
            };

            setState(nextStateSnapshot);

            setWorkflowStep("fix");
            setWorkflowDirty(true);

            appendAuditItem({
              title: workerId
                ? t("scheduler.audit.manualAssign")
                : t("scheduler.audit.manualUnassign"),
              detail: workerId
                ? `${t("scheduler.boardUI.shift")}: ${slot.id} • ${t("scheduler.boardUI.worker")}: ${workerId} • ${validation.summary}`
                : `${t("scheduler.boardUI.shift")}: ${slot.id}`,
            });

            void persistWorkspaceState(
              nextStateSnapshot,
              workerId ? "manual_assign" : "manual_unassign",
              resetDispatchSlotIds
            );

            setPickerSlotId(nextPickerSlotId);
            setFocusedSlotId(nextPickerSlotId);
            setHighlightedDayKey(nextHighlightedDayKey);
          }}
          onUnassign={() => {
            setPickerSlotId(null);
            setFocusedSlotId(null);
            setHighlightedDayKey(null);
          }}
        />
      </div>

      <SchedulerNotifyConfirmModal
        open={showNotifyConfirmModal}
        previewResult={notifyPreviewResult}
        sendLoading={sendLoading}
        noSendableItems={noSendableItems}
        secondaryButtonClass={workspaceSecondaryButtonClass}
        successButtonClass={workspaceSuccessButtonClass}
        disabledButtonClass={workspaceDisabledButtonClass}
        t={t}
        onClose={() => setShowNotifyConfirmModal(false)}
        onConfirm={onSendNotifications}
      />

      <SchedulerMiniDetailSheet
        open={miniDetailOpen}
        detail={miniDetail}
        onClose={handleCloseMiniDetail}
        onAssign={() => {
          if (!miniDetail) return;
        }}
        onSwap={() => { }}
        onOverride={() => { }}
      />

      <SchedulerMiniWeekPickerSheet
        open={miniWeekPickerOpen}
        startDate={scheduleStartDate}
        endDate={scheduleEndDate}
        onClose={() => setMiniWeekPickerOpen(false)}
        onChange={handleDateRangeChange}
      />
    </div>
  );
}

export default function SchedulerWorkspaceView(props: {
  outputJson: SchedulerDemoOutputJson;
  tenantId?: string;
  onRerun?: () => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
}) {
  return (
    <SchedulerToastProvider>
      <SchedulerWorkspaceViewContent {...props} />
    </SchedulerToastProvider>
  );
}