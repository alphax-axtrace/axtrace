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
    
    2026-05-25
    - CHANGE: remove explicit `any` usage in SchedulerWorkspaceView.tsx
    - CHANGE: replace `(readySlot as any)` with safe record casting (`as unknown as Record<string, unknown>`)
    - CHANGE: standardize worker_id resolution using typed slotRecord access pattern
    - KEEP: existing dispatch logic, preview flow, and notify behavior unchanged
    - KEEP: no changes to runtime state, overlay logic, or /results integration
    - RESULT: type-safe worker resolution without introducing union type conflicts or breaking dispatch flow
   
   2026-05-26
    - ADD: Filter button in workspace header (between Confirm & Notify and Master Data)
    - ADD: showBoardFilters state to control QuickLoad filter visibility
    - CHANGE: pass showBoardFilters to QuickLoadRuntimeSection as showFilters prop
    - KEEP: all existing scheduler actions (Rerun, Auto Assign, Confirm & Notify) unchanged
    - KEEP: header portal structure unchanged (no breaking changes)
    - CHANGE: delegate header action rendering to SchedulerWorkspaceHeaderActions component
    - ADD: pass through onRefresh and onOpenMasterData from Shell without modifying existing logic
    - CHANGE: remove fallback handlers for onRefresh and onOpenMasterData in OperationalWorkspaceRenderer
    - CHANGE: delegate refresh and master data control to SchedulerWorkspaceView via optional props (no fake handlers)

    2026-05-27
    - CHANGE: pass showBoardFilters into SchedulerWeeklyBoard for Plan-mode filter visibility control
    - KEEP: existing Runtime QuickLoad showFilters wiring unchanged
    - KEEP: workspace header Filter button behavior and action layout unchanged
    - RESULT: same Filter button now controls Runtime filter bar and Plan filter bar consistently

    2026-05-28
   - CHANGE: default filter panel state to expanded on initial load
   - KEEP: existing filter toggle interaction and animation behavior
   - KEEP: additive-only UI state update without changing filter logic
    ====================================================================== */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/LanguageProvider";
import { ArrowDownCircle } from "lucide-react";

import { useSchedulerWorkflow } from "./workspace/hooks/useSchedulerWorkflow";
import { useSchedulerDemoPresentation } from "./workspace/hooks/useSchedulerDemoPresentation";
import { resolveWorkspaceUiVariant } from "./workspace/utils/resolveWorkspaceUiVariants";
import type { SchedulerAuditItem } from "./ui/SchedulerInspectorPanel";
import SchedulerAssignDrawer from "./workspace/sections/SchedulerAssignDrawer";
import SchedulerNotifyConfirmModal from "./workspace/sections/SchedulerNotifyConfirmModal";
import SchedulerWorkspaceHeaderActions from "./workspace/sections/SchedulerWorkspaceHeaderActions";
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

import type {
  SchedulerPolicy,
  SchedulerState,
  JobSlot,
  DayOfWeek,
} from "./types";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";
import type { ManualVsAutoValidationResult } from "./application/validateManualVsAutoAssignment";
import { resolveSchedulerDemoStory } from "./demo/resolveSchedulerDemoStory";
import SchedulerDemoStorySwitcher from "./demo/SchedulerDemoStorySwitcher";

import SchedulerWeeklyBoard from "./ui/SchedulerWeeklyBoard";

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
import SchedulerMobileRuntimeView from "@/components/scheduler/runtime-mobile/SchedulerMobileRuntimeView";
import { SchedulerQuickLoadRuntimeSection } from "./quickload/SchedulerQuickLoadRuntimeSection";
import {
  projectBoardRows,
  replaceBoardRowsForWorkerDate,
  sortRuntimeWorkerRows,
  toBoardRows,
  type SchedulerBoardRow,
} from "@/components/scheduler/shared/boardProjection";

import {
  addShiftRuntimeAction,
  moveShiftRuntimeAction,
} from "@/components/scheduler/shared/runtimeActions";
import {
  fetchRuntimeRowsForWorkerDate,
  prepopulateWeekScheduleApi,
  undoPrepopulateWeekScheduleApi,
} from "./workspace/api/schedulerWorkspaceApi";
import {
  buildQuickLoadState,
  buildWorkerWeekRows,
} from "./quickload/quickLoadTransform";

type Tab = "board" | "gaps" | "insights" | "config";
type FilterStatus = "all" | "assigned" | "open";
type DispatchOverlayPatch = Partial<JobSlot> & Record<string, unknown>;
type DispatchOverlayByKey = Record<string, DispatchOverlayPatch>;
type WorkflowStep = "generate" | "fix" | "publish" | "confirm";
type SchedulerCopilotIntent =
  | "INTENT:SHOW_UNASSIGNED"
  | "INTENT:EXPLAIN_UNASSIGNED"
  | "INTENT:SUMMARIZE_OFF_DAYS";

type SchedulerCopilotIntentDetail = {
  intent: SchedulerCopilotIntent;
};

// const DISABLE_AUTO_ASSIGN = true;
const DISABLE_NOTIFY = true;

const SCHEDULER_PENDING_INTENT_KEY = "ax:scheduler-copilot-pending-intent";
const RUNTIME_REHYDRATE_BATCH_SIZE = 4;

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

  return (
    status === "OFF" ||
    shift === "OFF" ||
    outletId === "OFF" ||
    outletName === "OFF"
  );
}
function normalizeAssignmentStatusForDispatch(
  status: unknown,
): "ASSIGNED" | "OPEN" | "REVIEW" | "UNKNOWN" {
  const normalized = getString(status)?.trim().toUpperCase() || "";

  if (
    normalized === "ASSIGNED" ||
    normalized === "PENDING" ||
    normalized === "ACCEPTED"
  ) {
    return "ASSIGNED";
  }

  if (
    normalized === "OPEN" ||
    normalized === "UNASSIGNED" ||
    normalized === "REJECTED" ||
    normalized === "TIMEOUT"
  ) {
    return "OPEN";
  }

  if (
    normalized === "MANUAL_REVIEW" ||
    normalized === "NEED_REVIEW" ||
    normalized === "REVIEW" ||
    normalized === "REQUEST_CHANGES" ||
    normalized === "CHANGES_REQUESTED"
  ) {
    return "REVIEW";
  }

  return "UNKNOWN";
}

function resetDispatchLifecycleFields(slotItem: JobSlot): JobSlot {
  const normalizedStatus = normalizeAssignmentStatusForDispatch(
    slotItem.status,
  );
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
  slotIds: string[],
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
  defaultDispatchStatus?: "pending" | "accepted",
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
  slotIds: string[],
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

function normalizeWorkspaceRuntimeCategory(value: unknown): string {
  const normalized =
    typeof value === "string" ? value.trim().toUpperCase() : "";

  if (
    normalized === "SHIFT" ||
    normalized === "STANDBY" ||
    normalized === "SCHOOL" ||
    normalized === "OFF" ||
    normalized === "DISCIPLINE_ISSUE"
  ) {
    return normalized;
  }

  return "SHIFT";
}

function formatWorkspaceIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function buildWorkspaceIsoDateRange(
  startDate: string,
  endDate: string,
): string[] {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return [];
  }

  const dates: string[] = [];
  const cursor = new Date(start);

  while (cursor <= end) {
    dates.push(formatWorkspaceIsoDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return dates;
}

function resolveWorkspaceRuntimeWorkerId(
  record: Record<string, unknown>,
): string {
  return String(
    record["worker_id"] ??
      record["assigned_worker_id"] ??
      record["source_worker_id"] ??
      "",
  ).trim();
}

function normalizeRuntimeReplacementRows(input: {
  workerId: string;
  date: string;
  rows: SchedulerBoardRow[];
}): SchedulerBoardRow[] {
  return input.rows.map((row) => {
    const record = row as unknown as Record<string, unknown>;

    const resolvedWorkerId =
      getString(record["assigned_worker_id"]) ||
      getString(record["worker_id"]) ||
      input.workerId;

    const resolvedWorkerName =
      getString(record["assigned_worker_name"]) ||
      getString(record["worker_name"]) ||
      resolvedWorkerId;

    return {
      ...row,
      worker_id: resolvedWorkerId,
      worker_name: resolvedWorkerName,
      assigned_worker_id: resolvedWorkerId,
      assigned_worker_name: resolvedWorkerName,
      assigned_worker_label:
        getString(record["assigned_worker_label"]) ||
        getString(record["worker_label"]) ||
        resolvedWorkerId,
      date: getString(record["date"]) || input.date,
      schedule_date: getString(record["schedule_date"]) || input.date,
    } as SchedulerBoardRow;
  });
}

function SchedulerWorkspaceViewContent(props: {
  outputJson: SchedulerDemoOutputJson;
  tenantId?: string;
  onRerun?: () => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
  onOpenMasterData?: () => void;
  onRefresh?: () => void;
  refreshLoading?: boolean;
}) {
  const {
    outputJson,
    tenantId: tenantIdProp,
    onRerun,
    startDate: startDateProp,
    endDate: endDateProp,
    onDateRangeChange,
    onOpenMasterData,
    onRefresh,
    refreshLoading = false,
  } = props;

  const { t } = useI18n();
  const toast = useSchedulerToast();
  const searchParams = useSearchParams();
  const ENABLE_PRE_PUBLISH_BLOCK =
    process.env.NEXT_PUBLIC_ENABLE_PRE_PUBLISH_BLOCK === "true";

  const [tab, setTab] = useState<Tab>("gaps");
  const [viewMode, setViewMode] = useState<"board" | "quickload">("quickload");

  const [state, setState] = useState<SchedulerState>(() =>
    buildInitialWorkspaceState(outputJson),
  );

  const [dispatchOverlayByKey, setDispatchOverlayByKey] =
    useState<DispatchOverlayByKey>({});

  type RuntimeReplacementSlice = {
    workerId: string;
    date: string;
    rows: SchedulerBoardRow[];
  };

  const [runtimeReplacementSlices, setRuntimeReplacementSlices] = useState<
    RuntimeReplacementSlice[]
  >([]);

  const [runtimeInitialHydrated, setRuntimeInitialHydrated] =
    useState<boolean>(false);

  const [runtimeRehydrateLoading, setRuntimeRehydrateLoading] =
    useState<boolean>(false);

  const [runtimeHydrationProgress, setRuntimeHydrationProgress] = useState<{
    currentWorkerId: string;
    completed: number;
    total: number;
  }>({
    currentWorkerId: "",
    completed: 0,
    total: 0,
  });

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
    buildSafePolicy(outputJson.policy),
  );
  const [lastAutoSummary, setLastAutoSummary] = useState<string>("");
  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);
  const [focusedSlotId, setFocusedSlotId] = useState<string | null>(null);
  const [highlightedDayKey, setHighlightedDayKey] = useState<string | null>(
    null,
  );
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(true);
  const [rightCollapsed, setRightCollapsed] = useState<boolean>(true);
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [autoAssignLoading, setAutoAssignLoading] = useState<boolean>(false);
  const [undoAutoAssignLoading, setUndoAutoAssignLoading] =
    useState<boolean>(false);
  const [lastGenerationRunId, setLastGenerationRunId] = useState<string>("");
  const [autoAssignUndoVisible, setAutoAssignUndoVisible] =
    useState<boolean>(false);
  const [autoAssignFeedbackMessage, setAutoAssignFeedbackMessage] =
    useState<string>("");
  const [autoAssignFeedbackTone, setAutoAssignFeedbackTone] = useState<
    "success" | "warning" | "error"
  >("success");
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
  const [showBoardFilters, setShowBoardFilters] = useState<boolean>(true);
  const [workflowStep, setWorkflowStep] = useState<WorkflowStep>("generate");
  const [workflowDirty, setWorkflowDirty] = useState<boolean>(false);
  const [notifyPreviewLoading, setNotifyPreviewLoading] = useState(false);
  const [notifyPreviewResult, setNotifyPreviewResult] =
    useState<FrontendDispatchPreview | null>(null);

  const [miniDetailOpen, setMiniDetailOpen] = useState(false);
  const [miniDetail, setMiniDetail] = useState<SchedulerMiniDetailData | null>(
    null,
  );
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
  const initialDispatchRefreshKeyRef = useRef<string>("");
  const initialDispatchRefreshTimerRef = useRef<number | null>(null);
  const pendingRuntimeRehydrateRef = useRef(false);
  const runtimeRehydrateInFlightRef = useRef(false);
  const initialRuntimeRehydrateKeyRef = useRef<string>("");

  useEffect(() => {
    setState(buildInitialWorkspaceState(outputJson));
    setDispatchOverlayByKey({});
    setRuntimeReplacementSlices((current) => current);
    setRuntimeInitialHydrated(false);
    setRuntimeRehydrateLoading(false);
    setRuntimeHydrationProgress({
      currentWorkerId: "",
      completed: 0,
      total: 0,
    });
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
    setUndoAutoAssignLoading(false);
    setLastGenerationRunId("");
    setAutoAssignUndoVisible(false);
    setAutoAssignFeedbackMessage("");
    setAutoAssignFeedbackTone("success");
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
      handleOpenMiniWeekPicker as EventListener,
    );

    return () => {
      window.removeEventListener(
        "ax:scheduler-mini-open-week-picker",
        handleOpenMiniWeekPicker as EventListener,
      );
    };
  }, []);

  const tenantId = useMemo(() => {
    return (
      tenantIdProp?.trim().toLowerCase() ||
      resolveTenantIdFromUrl() ||
      ""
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

  const rehydrateRuntimeAssignments = useCallback(async () => {
    if (runtimeRehydrateInFlightRef.current) {
      pendingRuntimeRehydrateRef.current = true;

      return;
    }

    if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
      return;
    }

    const workerIds = state.workers
      .map((worker) =>
        String(
          (worker as unknown as Record<string, unknown>)["id"] ?? "",
        ).trim(),
      )
      .filter((workerId) => workerId.length > 0);

    if (!workerIds.length) {
      setRuntimeInitialHydrated(true);
      return;
    }

    const dates = buildWorkspaceIsoDateRange(
      scheduleStartDate,
      scheduleEndDate,
    );

    if (!dates.length) {
      setRuntimeInitialHydrated(true);
      return;
    }

    runtimeRehydrateInFlightRef.current = true;
    setRuntimeRehydrateLoading(true);

    try {
      const requests = workerIds.flatMap((workerId) =>
        dates.map((date) => ({
          workerId,
          date,
        })),
      );

      const results: RuntimeReplacementSlice[] = [];
      setRuntimeHydrationProgress({
        currentWorkerId: workerIds[0] ?? "",
        completed: 0,
        total: workerIds.length,
      });
      for (
        let workerIndex = 0;
        workerIndex < workerIds.length;
        workerIndex += 1
      ) {
        const workerId = workerIds[workerIndex];

        if (!workerId) {
          continue;
        }

        setRuntimeHydrationProgress({
          currentWorkerId: workerId,
          completed: workerIndex,
          total: workerIds.length,
        });

        const workerRequests = dates.map((date) => ({
          workerId,
          date,
        }));

        for (
          let index = 0;
          index < workerRequests.length;
          index += RUNTIME_REHYDRATE_BATCH_SIZE
        ) {
          const batch = workerRequests.slice(
            index,
            index + RUNTIME_REHYDRATE_BATCH_SIZE,
          );

          const batchResults = await Promise.all(
            batch.map(async ({ workerId, date }) => {
              const result = await fetchRuntimeRowsForWorkerDate({
                tenant_id: tenantId,
                worker_id: workerId,
                date,
              });

              if (!result.ok) {
                return {
                  workerId,
                  date,
                  rows: [] as SchedulerBoardRow[],
                };
              }

              const activeItems = result.items.filter((item) => {
                const record = item as Record<string, unknown>;
                const isDeleted =
                  record["is_deleted"] === true ||
                  String(record["is_deleted"] ?? "").toLowerCase() === "true";

                const deletedAt = String(record["deleted_at"] ?? "").trim();

                return !isDeleted && !deletedAt;
              });

              return {
                workerId,
                date,
                rows: normalizeRuntimeReplacementRows({
                  workerId,
                  date,
                  rows: toBoardRows(
                    activeItems as unknown as SchedulerBoardRow[],
                  ),
                }),
              };
            }),
          );

          results.push(...batchResults);
        }

        setRuntimeHydrationProgress({
          currentWorkerId: workerId,
          completed: workerIndex + 1,
          total: workerIds.length,
        });
      }

      setRuntimeReplacementSlices((current) => {
        const replacementKeys = new Set(
          results.map((slice) => `${slice.workerId}#${slice.date}`),
        );

        const otherSlices = current.filter(
          (slice) => !replacementKeys.has(`${slice.workerId}#${slice.date}`),
        );

        return [...otherSlices, ...results];
      });
    } finally {
      runtimeRehydrateInFlightRef.current = false;
      setRuntimeInitialHydrated(true);
      setRuntimeRehydrateLoading(false);

      if (pendingRuntimeRehydrateRef.current) {
        pendingRuntimeRehydrateRef.current = false;
        void rehydrateRuntimeAssignments();
      }
    }
  }, [tenantId, scheduleStartDate, scheduleEndDate, state.workers]);

  const handleWorkspaceRefresh = useCallback(() => {
    pendingRuntimeRehydrateRef.current = true;

    void Promise.resolve(onRefresh?.()).catch(() => {
      pendingRuntimeRehydrateRef.current = false;
    });
  }, [onRefresh, tenantId, scheduleStartDate, scheduleEndDate]);

  useEffect(() => {
    if (!pendingRuntimeRehydrateRef.current) {
      return;
    }

    pendingRuntimeRehydrateRef.current = false;

    void rehydrateRuntimeAssignments();
  }, [outputJson, rehydrateRuntimeAssignments]);

  useEffect(() => {
    if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
      setRuntimeInitialHydrated(true);
      return;
    }

    if (!state.workers.length) {
      return;
    }

    const rehydrateKey = [
      tenantId,
      scheduleStartDate,
      scheduleEndDate,
      state.workers.length,
    ].join("|");

    if (initialRuntimeRehydrateKeyRef.current === rehydrateKey) {
      return;
    }

    initialRuntimeRehydrateKeyRef.current = rehydrateKey;

    void rehydrateRuntimeAssignments();
  }, [
    tenantId,
    scheduleStartDate,
    scheduleEndDate,
    state.workers.length,
    rehydrateRuntimeAssignments,
  ]);

  const [headerActionsTarget, setHeaderActionsTarget] =
    useState<HTMLElement | null>(null);

  useEffect(() => {
    function resolveTarget() {
      const el = document.getElementById("scheduler-workspace-header-actions");
      setHeaderActionsTarget(el);
    }

    resolveTarget();

    const observer = new MutationObserver(resolveTarget);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, []);

  const runtimeSlots = useMemo(() => {
    const baseRows = toBoardRows(state.slots as unknown as SchedulerBoardRow[]);

    const projectedRows = runtimeReplacementSlices.reduce(
      (rows, slice) =>
        replaceBoardRowsForWorkerDate({
          currentRows: rows,
          replacementRows: slice.rows,
          workerId: slice.workerId,
          date: slice.date,
        }),
      baseRows,
    );

    return projectBoardRows({
      baseRows: projectedRows,
      injectedRows: [],
      optimisticDeletedRowIds: [],
    }) as unknown as JobSlot[];
  }, [state.slots, runtimeReplacementSlices]);

  const runtimeState = useMemo<SchedulerState>(() => {
    return {
      ...state,
      slots: runtimeSlots,
    };
  }, [state, runtimeSlots]);

  const findRuntimeSlotById = useCallback(
    (slotId: string): JobSlot | null => {
      const normalizedSlotId = slotId.trim();
      if (!normalizedSlotId) return null;

      return (
        runtimeSlots.find((slotItem) => slotItem.id === normalizedSlotId) ??
        null
      );
    },
    [runtimeSlots],
  );

  const slot = useMemo(() => {
    if (!pickerSlotId) return null;
    return findRuntimeSlotById(pickerSlotId);
  }, [pickerSlotId, findRuntimeSlotById]);

  const openSlots = useMemo(() => {
    return runtimeSlots.filter((s) => isSlotUnassigned(s));
  }, [runtimeSlots]);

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
        record["dow"] ?? record["day"] ?? record["weekday"] ?? openSlot.dow,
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
      (a, b) => Number(a[0]) - Number(b[0]),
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
          .filter((value) => value.trim().length > 0),
      ),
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

    for (const slotItem of runtimeSlots) {
      const zone = getOutletZoneBySlot(slotItem, state.outlets);
      if (zone.trim()) zoneSet.add(zone);
    }

    return Array.from(zoneSet).sort((a, b) => a.localeCompare(b));
  }, [state.outlets, state.slots, state.workers]);

  const outletOptions = useMemo(() => {
    const values = Array.from(
      new Set(
        runtimeSlots
          .map((slotItem) => getOutletLabel(slotItem))
          .filter((value) => value.trim().length > 0),
      ),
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
    [],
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
    [appendAuditItem, t],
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
      reason: "init" | "notify" | "publish" | "rerun" | "manual" = "manual",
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
          },
        );

        const json = (await response.json().catch(() => null)) as {
          ok?: boolean;
          reason?: string;
          rows?: Array<Record<string, unknown>>;
          items?: Array<Record<string, unknown>>;
          results?: Array<Record<string, unknown>>;
          data?: unknown;
        } | null;

        if (!response.ok || !json?.ok) {
          return;
        }

        const rows = extractResultsRows(json);
        if (!rows.length) {
          return;
        }

        const resultMap = indexResultRowsByRefreshIdentity(rows);

        if (!resultMap.size) {
          return;
        }

        const overlay = buildDispatchOverlayFromRows(rows);

        setDispatchOverlayByKey((prev) => ({
          ...prev,
          ...overlay,
        }));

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
    [tenantId, scheduleStartDate, scheduleEndDate, appendAuditItem],
  );

  const persistWorkspaceState = useCallback(
    async (
      nextState: SchedulerState,
      reason: "manual_assign" | "manual_unassign" | "board_move_swap",
      resetDispatchSlotIds: string[] = [],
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
                  new Set(
                    resetDispatchSlotIds.map((id) => id.trim()).filter(Boolean),
                  ),
                ),
                output_json: nextOutputJson,
              }),
            });

            const json = (await response.json().catch(() => null)) as {
              ok?: boolean;
              reason?: string;
            } | null;

            if (!response.ok || !json?.ok) {
              toast.error({
                title: "Schedule persist failed",
                description:
                  json?.reason || "Unable to publish latest board state",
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
    ],
  );

  const onManualAssign = useCallback(
    (slotId: string, workerId: string | null) => {
      let nextStateSnapshot: SchedulerState | null = null;
      const resetDispatchSlotIds = [slotId];

      setState((prev) => {
        const nextSlots = resetDispatchLifecycleForSlotIds(
          buildAssignedSlots(prev, slotId, workerId),
          resetDispatchSlotIds,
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
          : `${t("scheduler.audit.manualUnassignmentUpdated")} • ${t("scheduler.boardUI.shift")}: ${slotId}`,
      );

      if (nextStateSnapshot) {
        void persistWorkspaceState(
          nextStateSnapshot,
          workerId ? "manual_assign" : "manual_unassign",
          resetDispatchSlotIds,
        );
      }
    },
    [markScheduleChanged, persistWorkspaceState, t],
  );

  const onBoardMoveOrSwap = useCallback(
    async (sourceSlot: JobSlot, targetWorkerId: string, targetDate: string) => {
      if (!tenantId) {
        toast.error({
          title: "Move failed",
          description: "Unable to resolve tenant.",
        });
        return;
      }

      // const sourceDayKey = String(sourceSlot.dow ?? "");
      // if (sourceDayKey !== String(targetDayKey)) {
      //   toast.info({
      //     title: "Move skipped",
      //     description: "Cross-day move is not enabled for this board yet.",
      //   });
      //   return;
      // }

      const sourceRecord = sourceSlot as unknown as Record<string, unknown>;

      const sourceRuntimeShiftId =
        getString(sourceRecord["source_sk"]) ||
        getString(sourceRecord["sk"]) ||
        getString(sourceRecord["slot_id"]) ||
        sourceSlot.id;

      const sourceWorkerId = resolveWorkspaceRuntimeWorkerId(sourceRecord);

      if (!sourceWorkerId) {
        toast.error({
          title: "Move failed",
          description: "Unable to resolve source worker.",
        });
        return;
      }

      const sourceDate = String(
        sourceRecord["date"] ?? sourceRecord["schedule_date"] ?? "",
      ).trim();

      if (!sourceDate) {
        toast.error({
          title: "Move failed",
          description: "Unable to resolve source date.",
        });
        return;
      }

      const targetWorker = state.workers.find(
        (worker) => worker.id === targetWorkerId,
      );

      const targetWorkerName = targetWorker?.name?.trim() || targetWorkerId;

      const result = await moveShiftRuntimeAction({
        tenantId,
        sourceShiftId: sourceRuntimeShiftId,
        sourceWorkerId,
        sourceDate,
        targetWorkerId,
        targetWorkerName,
        targetDate,
        category: normalizeWorkspaceRuntimeCategory(
          sourceRecord["shift"] ?? sourceRecord["category"],
        ),
        outletId:
          getString(sourceRecord["outlet_id"]) ||
          getString(sourceRecord["restaurant_id"]) ||
          "",
        outletName:
          getString(sourceRecord["outlet_name"]) ||
          getString(sourceRecord["restaurant_name"]) ||
          getString(sourceRecord["outlet_id"]) ||
          "",
        start:
          getString(sourceRecord["start"]) ||
          getString(sourceRecord["start_time"]) ||
          "",
        end:
          getString(sourceRecord["end"]) ||
          getString(sourceRecord["end_time"]) ||
          "",
        remarks: String(sourceRecord["remarks"] ?? "").trim() || undefined,
        actor: "plan_board_move",
        deleteReason: "plan_board_move",
        patch: {
          onRuntimeRowsPatched: ({ workerId, date, rows }) => {
            const normalizedRows = normalizeRuntimeReplacementRows({
              workerId,
              date,
              rows,
            });

            setRuntimeReplacementSlices((current) => {
              const otherSlices = current.filter(
                (slice) =>
                  !(slice.workerId === workerId && slice.date === date),
              );

              return [
                ...otherSlices,
                {
                  workerId,
                  date,
                  rows: normalizedRows,
                },
              ];
            });
          },
        },
      });

      if (!result.ok) {
        toast.error({
          title: "Move failed",
          description:
            "Unable to move this shift. Please refresh and try again.",
        });
        return;
      }

      markScheduleChanged(
        `${t("scheduler.audit.sourceSlot")}: ${sourceSlot.id} • ${t(
          "scheduler.audit.targetWorker",
        )}: ${targetWorkerId} • Date: ${targetDate}`,
      );

      appendAuditItem({
        title: "Plan board move patched",
        detail: `${sourceWorkerId} → ${targetWorkerId} • ${sourceDate}`,
      });
    },
    [
      tenantId,
      runtimeSlots,
      state.slots,
      state.workers,
      toast,
      markScheduleChanged,
      appendAuditItem,
      t,
    ],
  );

  const handleQuickAddRuntime = useCallback(
    async (payload: {
      workerId: string;
      workerName: string;
      date: string;
      category: string;
      outletId: string;
      outletName: string;
      start: string;
      end: string;
      remarks?: string;
    }): Promise<{ ok: boolean; reason?: string }> => {
      if (!tenantId) {
        toast.error({
          title: "Quick Add failed",
          description: "Unable to resolve tenant.",
        });

        return { ok: false, reason: "tenant_missing" };
      }

      const category = normalizeWorkspaceRuntimeCategory(payload.category);

      const mode =
        category === "OFF"
          ? "off"
          : category === "DISCIPLINE_ISSUE"
            ? "discipline_issue"
            : "shift";

      const result = await addShiftRuntimeAction({
        tenantId,
        date: payload.date,
        workerId: payload.workerId,
        workerName: payload.workerName,
        mode,
        category,
        outletId: payload.outletId,
        outletName: payload.outletName,
        start: payload.start,
        end: payload.end,
        remarks: payload.remarks,
        patch: {
          onRuntimeRowsPatched: ({ workerId, date, rows }) => {
            const normalizedRows = normalizeRuntimeReplacementRows({
              workerId,
              date,
              rows,
            });

            setRuntimeReplacementSlices((current) => {
              const otherSlices = current.filter(
                (slice) =>
                  !(slice.workerId === workerId && slice.date === date),
              );

              return [
                ...otherSlices,
                {
                  workerId,
                  date,
                  rows: normalizedRows,
                },
              ];
            });
          },
        },
      });

      if (!result.ok) {
        toast.error({
          title: "Quick Add failed",
          description:
            "Unable to create this shift. Please refresh and try again.",
        });

        return { ok: false, reason: "quick_add_failed" };
      }

      markScheduleChanged(
        `Quick Add • Worker: ${payload.workerId} • Date: ${payload.date} • ${payload.start}-${payload.end}`,
      );

      appendAuditItem({
        title: "Plan board quick add patched",
        detail: `${payload.workerId} • ${payload.date} • ${payload.outletName}`,
      });

      return { ok: true };
    },
    [tenantId, toast, markScheduleChanged, appendAuditItem],
  );

  function hasPendingDispatchSlots(slots: JobSlot[]): boolean {
    return slots.some((slotItem) => {
      const record = slotItem as unknown as Record<string, unknown>;

      const dispatchStatus = (getString(record["dispatch_status"]) || "")
        .trim()
        .toLowerCase();

      const assignmentStatus = normalizeAssignmentStatusForDispatch(
        getString(record["status"]) ||
          getString(record["assignment_status"]) ||
          slotItem.status,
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

      // ✅ 用 runtimeState，不是 state
      dispatchAutoRefreshStateRef.current = runtimeState;

      if (dispatchAutoRefreshTimerRef.current !== null) {
        return;
      }

      dispatchAutoRefreshTimerRef.current = window.setInterval(async () => {
        const latestRuntimeState = dispatchAutoRefreshStateRef.current;
        const expired = Date.now() >= dispatchAutoRefreshDeadlineRef.current;

        if (
          !latestRuntimeState ||
          expired ||
          !hasPendingDispatchSlots(latestRuntimeState.slots)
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
      runtimeState, // ✅ 必须加
      refreshDispatchStatuses,
      stopDispatchAutoRefresh,
    ],
  );

  function buildDispatchIntent(input: {
    slotIds: string[];
    scope: "single_slot" | "worker_batch";
    phoneOverride?: string;
  }): DispatchIntent {
    const normalizedSlotIds = Array.from(
      new Set(input.slotIds.map((id) => id.trim()).filter(Boolean)),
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

  useEffect(() => {
    if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
      return;
    }

    if (runtimeSlots.length === 0) {
      return;
    }

    const refreshKey = [
      tenantId,
      scheduleStartDate,
      scheduleEndDate,
      runtimeSlots.length,
    ].join("|");

    if (initialDispatchRefreshKeyRef.current === refreshKey) {
      return;
    }

    initialDispatchRefreshKeyRef.current = refreshKey;

    if (initialDispatchRefreshTimerRef.current !== null) {
      window.clearTimeout(initialDispatchRefreshTimerRef.current);
    }

    initialDispatchRefreshTimerRef.current = window.setTimeout(() => {
      initialDispatchRefreshTimerRef.current = null;
      void refreshDispatchStatuses("init");
    }, 600);

    return () => {
      if (initialDispatchRefreshTimerRef.current !== null) {
        window.clearTimeout(initialDispatchRefreshTimerRef.current);
        initialDispatchRefreshTimerRef.current = null;
      }
    };
  }, [
    tenantId,
    scheduleStartDate,
    scheduleEndDate,
    runtimeSlots.length,
    refreshDispatchStatuses,
  ]);

  function buildBatchActionKey(prefix: string, slotIds: string[]): string {
    const normalized = Array.from(
      new Set(slotIds.map((id) => id.trim()).filter(Boolean)),
    ).sort();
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
      rawAssignmentStatus,
    );

    const allowedActions = buildAllowedActions(
      displayState,
      rawAssignmentStatus,
      rawDispatchStatus,
    );

    return {
      slot_id: slotItem.id,
      display_state: displayState,
      blocked_reason: buildBlockedReason(
        displayState,
        rawAssignmentStatus,
        rawDispatchStatus,
      ),
      allowed_actions: allowedActions,
    };
  }

  async function handlePreviewSingleWorkerNotify(
    slotId: string,
    options?: { phoneOverride?: string },
  ): Promise<FrontendDispatchPreview> {
    if (!tenantId) {
      throw new Error("tenant_missing");
    }

    const normalizedSlotId = slotId.trim();

    if (!normalizedSlotId) {
      throw new Error("No slot id provided");
    }

    const readySlot = findRuntimeSlotById(normalizedSlotId);

    if (!readySlot) {
      throw new Error("slot_not_found");
    }

    const dispatchView = getSlotDispatchView(readySlot);

    if (dispatchView.display_state === "unknown") {
      throw new Error(
        dispatchView.blocked_reason || "Unable to preview this assignment.",
      );
    }

    const workerIdForDispatch =
      getString(
        (readySlot as unknown as Record<string, unknown>)["worker_id"],
      ) ||
      getString(
        (readySlot as unknown as Record<string, unknown>)["assigned_worker_id"],
      ) ||
      "";

    if (!workerIdForDispatch) {
      throw new Error("Unable to resolve worker_id for single worker preview.");
    }

    const normalizedPhoneOverride = options?.phoneOverride?.trim() || "";

    const overrides = normalizedPhoneOverride
      ? {
          [`slot:${normalizedSlotId}`]: normalizedPhoneOverride,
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
    options?: { phoneOverride?: string },
  ) {
    if (!tenantId) {
      return { ok: false as const, reason: "tenant_missing" };
    }

    const normalizedSlotId = slotId.trim();
    if (!normalizedSlotId) {
      return { ok: false as const, reason: "No slot id provided" };
    }
    const readySlot = findRuntimeSlotById(normalizedSlotId);
    if (!readySlot) {
      return { ok: false as const, reason: "slot_not_found" };
    }

    const slotRecord = readySlot as unknown as Record<string, unknown>;

    const workerIdForDispatch =
      getString(slotRecord["worker_id"]) ||
      getString(slotRecord["assigned_worker_id"]) ||
      "";

    if (!workerIdForDispatch) {
      return { ok: false as const, reason: "worker_id_missing" };
    }

    const overrides = options?.phoneOverride?.trim()
      ? { [`slot:${normalizedSlotId}`]: options.phoneOverride.trim() }
      : undefined;

    try {
      setNotifyingSlotIds((prev) =>
        prev.includes(normalizedSlotId) ? prev : [...prev, normalizedSlotId],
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
        setDispatchOverlayByKey((prev) => ({
          ...prev,
          ...buildDispatchOverlayFromRows(result.items || []),
        }));
      }

      await refreshDispatchStatuses("notify");

      startDispatchAutoRefreshWindow();

      return { ok: result.ok };
    } finally {
      setNotifyingSlotIds((prev) =>
        prev.filter((id) => id !== normalizedSlotId),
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
      new Set(input.slotIds.map((id) => id.trim()).filter(Boolean)),
    );

    if (!normalizedSlotIds.length) {
      return { ok: false, reason: "No weekly slot ids provided" };
    }

    const actionKey = buildBatchActionKey(
      `worker_weekly_notify:${input.workerId}`,
      normalizedSlotIds,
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
        setDispatchOverlayByKey((prev) => ({
          ...prev,
          ...buildDispatchOverlayFromRows(result.items || []),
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
    },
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
      new Set(slotIds.map((id) => id.trim()).filter(Boolean)),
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
      const slotItem = findRuntimeSlotById(slotId);
      const dispatchView = getSlotDispatchView(slotItem);

      if (dispatchView.allowed_actions.includes("notify")) {
        allowedSlotIds.push(slotId);
      } else {
        blockedReasons.push(
          `${slotId}: ${dispatchView.blocked_reason || "Not dispatchable"}`,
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
        runtimeSlots as Array<Record<string, unknown> & { id: string }>,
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
        setDispatchOverlayByKey((prev) => ({
          ...prev,
          ...buildDispatchOverlayFromRows(result.items || []),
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
    const rejectedSlot = findRuntimeSlotById(slotId);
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
            rejectedSlot,
          )} • ready for reassignment`
        : "Rejected assignment opened for reassignment",
    });

    suppressNextOpenShiftFocusRef.current = false;
  }

  async function handleRespondWorkerSlots(
    slotIds: string[],
    action: "accepted" | "rejected",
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
      new Set(slotIds.map((id) => id.trim()).filter(Boolean)),
    );

    if (!normalizedSlotIds.length) {
      return { ok: false as const, reason: "No slot ids provided" };
    }

    const actionKey = buildBatchActionKey(
      `respond:${action}`,
      normalizedSlotIds,
    );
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
      const slotItem = findRuntimeSlotById(slotId);
      const dispatchView = getSlotDispatchView(slotItem);

      const canProceed =
        action === "accepted"
          ? dispatchView.allowed_actions.includes("accept")
          : dispatchView.allowed_actions.includes("reject");

      if (canProceed) {
        allowedSlotIds.push(slotId);
      } else {
        blockedReasons.push(
          `${slotId}: ${dispatchView.blocked_reason || "Respond unavailable"}`,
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
      allSlots: runtimeSlots as Array<Record<string, unknown> & { id: string }>,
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
                    : slotItem,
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
        description: `${legacyRequests.length} assignment(s) updated${
          blockedReasons.length > 0
            ? ` • blocked: ${blockedReasons.length}`
            : ""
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
    [rightCollapsed], // ✅ include dependencies used inside
  );

  const criticalSlots = useMemo(() => {
    return runtimeSlots.filter((slotItem) => isSlotUnassigned(slotItem));
  }, [runtimeSlots]);

  const firstCriticalSlot = criticalSlots[0] ?? null;

  const runCopilotWorkspaceIntent = useCallback(
    (intent: SchedulerCopilotIntent) => {
      const criticalSlotsLocal = runtimeSlots.filter((s) =>
        isSlotUnassigned(s),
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

      const nextOpenSlotId = firstUnassignedSlotId(runtimeState);
      const firstOpenSlot = nextOpenSlotId
        ? (runtimeSlots.find((slotItem) => slotItem.id === nextOpenSlotId) ??
          null)
        : null;

      const targetSlot = firstCriticalSlotLocal ?? firstOpenSlot ?? null;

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
            targetSlot,
          )} • ${formatSlotTimeLabel(targetSlot)}`,
        });

        return;
      }

      if (intent === "INTENT:EXPLAIN_UNASSIGNED") {
        focusWorkspaceSlot(targetSlot, "board");

        toast.info({
          title: `Copilot opened gap diagnosis • ${getOutletLabel(
            targetSlot,
          )} • ${formatSlotTimeLabel(targetSlot)}`,
        });
      }
    },
    [state, leftCollapsed, toast, focusWorkspaceSlot],
  );

  const consumePendingCopilotIntent =
    useCallback((): SchedulerCopilotIntent | null => {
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
      handleSchedulerCopilotIntent as EventListener,
    );

    return () => {
      window.removeEventListener(
        "ax:scheduler-copilot-intent",
        handleSchedulerCopilotIntent as EventListener,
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
  const unassigned = countUnassignedSlots(runtimeState);
  const noSendableItems = (notifyPreviewResult?.ready_to_send ?? 0) === 0;
  const notifyReadyCount = notifyPreviewResult?.ready_to_send ?? 0;

  const confidence = getConfidencePctSafe(outputJson, runtimeState);

  const totalSlots = runtimeSlots.length;
  const assignedCount = countAssignedSlots(runtimeState);
  const coveragePct = getCoveragePct(assignedCount, totalSlots);
  const criticalShiftCount = urgentOpenShiftCount;
  const filledSlots = Math.max(0, totalSlots - unassigned);

  const {
    onAutoAssign: onLegacyAutoAssign,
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
    state: runtimeState,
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
    false,
  );

  const openShiftTone = getMetricTone(unassigned, { good: 0, warn: 3 }, true);

  const criticalTone = getMetricTone(
    criticalShiftCount,
    { good: 0, warn: 2 },
    true,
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
    if (!pickerSlotId) return firstUnassignedSlotId(runtimeState);
    return nextUnassignedSlotId(runtimeState, pickerSlotId);
  }, [pickerSlotId, runtimeState]);

  const drawerOpen = !!slot && !focusMode;
  const drawerTitle = t("scheduler.boardUI.drawerTitle");
  const drawerSubtitle = t("scheduler.boardUI.drawerSubtitle");

  const drawerDispatchView = slot ? getSlotDispatchView(slot) : null;

  function openNextUnassigned() {
    const targetSlotId = !pickerSlotId
      ? firstUnassignedSlotId(runtimeState)
      : nextUnassignedSlotId(runtimeState, pickerSlotId);

    if (!targetSlotId) {
      return;
    }

    const nextSlot = findRuntimeSlotById(targetSlotId);

    setPickerSlotId(targetSlotId);
    setFocusedSlotId(targetSlotId);
    setHighlightedDayKey(nextSlot ? getSlotDayKey(nextSlot) : null);

    toast.info({
      title: nextSlot
        ? `${t("scheduler.toast.movedToNextOpenShift")} • ${getOutletLabel(
            nextSlot,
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

  async function handlePrepopulateAutoAssign() {
    if (autoAssignLoading) return;

    if (runtimeRehydrateInFlightRef.current) {
      toast.info({
        title: t("scheduler.masterData.scheduleGeneration.refreshing"),
        description: t(
          "scheduler.masterData.scheduleGeneration.waitForRefresh",
        ),
      });
      return;
    }

    if (!tenantId || !scheduleStartDate) {
      toast.error({
        title: t("scheduler.masterData.scheduleGeneration.failedTitle"),
        description: t(
          "scheduler.masterData.scheduleGeneration.tenantOrDateMissing",
        ),
      });
      return;
    }

    const confirmed = window.confirm(
      [
        t("scheduler.masterData.scheduleGeneration.confirmTitle"),
        "",
        `${t("scheduler.masterData.scheduleGeneration.confirmWeek")}: ${scheduleStartDate} → ${scheduleEndDate}`,
        t("scheduler.masterData.scheduleGeneration.confirmDescription"),
      ].join("\n"),
    );

    if (!confirmed) {
      return;
    }

    try {
      setAutoAssignLoading(true);

      const result = await prepopulateWeekScheduleApi({
        tenant_id: tenantId,
        target_week_start: scheduleStartDate,
      });

      if (!result.ok) {
        throw new Error(
          result.reason ||
            t("scheduler.masterData.scheduleGeneration.failedDescription"),
        );
      }

      const generated = result.generated ?? 0;
      const fixedWorkerAssignments = result.fixed_worker_assignments ?? 0;
      const miscCrewAssignments = result.misc_crew_assignments ?? 0;

      const successMessage = `${t(
        "scheduler.masterData.scheduleGeneration.generated",
      )}: ${generated} • ${t(
        "scheduler.masterData.scheduleGeneration.fixedWorkerAssignments",
      )}: ${fixedWorkerAssignments} • ${t(
        "scheduler.masterData.scheduleGeneration.miscCrewAssignments",
      )}: ${miscCrewAssignments}`;

      setLastGenerationRunId("");
      setAutoAssignUndoVisible(false);
      setAutoAssignFeedbackMessage("");
      setAutoAssignFeedbackTone("success");

      toast.success({
        title: t("scheduler.masterData.scheduleGeneration.successTitle"),
        description: successMessage,
      });

      appendAuditItem({
        title: t("scheduler.masterData.scheduleGeneration.successTitle"),
        detail: `${tenantId} • ${scheduleStartDate} → ${scheduleEndDate} • ${t(
          "scheduler.masterData.scheduleGeneration.generated",
        )}: ${generated} • ${t(
          "scheduler.masterData.scheduleGeneration.fixedWorkerAssignments",
        )}: ${fixedWorkerAssignments} • ${t(
          "scheduler.masterData.scheduleGeneration.miscCrewAssignments",
        )}: ${miscCrewAssignments}`,
      });

      const generationRunId = result.generation_run_id || "";

      await rehydrateRuntimeAssignments();

      setLastGenerationRunId(generationRunId);
      setAutoAssignFeedbackMessage(successMessage);
      setAutoAssignFeedbackTone("success");
      setAutoAssignUndoVisible(Boolean(generationRunId));
    } catch (error: unknown) {
      toast.error({
        title: t("scheduler.masterData.scheduleGeneration.failedTitle"),
        description:
          error instanceof Error
            ? error.message
            : t("scheduler.masterData.scheduleGeneration.failedDescription"),
      });
    } finally {
      setAutoAssignLoading(false);
    }
  }

  async function handleUndoLastAutoAssign() {
    if (undoAutoAssignLoading) return;
    if (!tenantId || !lastGenerationRunId) return;

    if (runtimeRehydrateInFlightRef.current) {
      toast.info({
        title: t("scheduler.masterData.scheduleGeneration.refreshing"),
        description: t(
          "scheduler.masterData.scheduleGeneration.waitForRefresh",
        ),
      });
      return;
    }

    const confirmed = window.confirm(
      t("scheduler.masterData.scheduleGeneration.undoConfirm"),
    );

    if (!confirmed) return;

    try {
      setUndoAutoAssignLoading(true);

      const result = await undoPrepopulateWeekScheduleApi({
        tenant_id: tenantId,
        generation_run_id: lastGenerationRunId,
      });

      if (!result.ok) {
        throw new Error(
          result.reason ||
            t("scheduler.masterData.scheduleGeneration.undoFailed"),
        );
      }

      const rollbackCount = result.rollback_count ?? 0;
      const skippedCount = result.skipped_count ?? 0;

      appendAuditItem({
        title: t("scheduler.masterData.scheduleGeneration.undoSuccess"),
        detail: `${tenantId} • ${scheduleStartDate} → ${scheduleEndDate} • rollback: ${rollbackCount} • skipped: ${skippedCount}`,
      });

      await rehydrateRuntimeAssignments();

      setLastGenerationRunId("");
      setAutoAssignUndoVisible(false);
      setAutoAssignFeedbackMessage(
        `${t("scheduler.masterData.scheduleGeneration.undoSuccess")} • ${t("scheduler.masterData.scheduleGeneration.removed")}: ${rollbackCount} • ${t(
          "scheduler.masterData.scheduleGeneration.skipped",
        )}: ${skippedCount}`,
      );
      setAutoAssignFeedbackTone("success");
    } catch (error: unknown) {
      setAutoAssignFeedbackMessage(
        error instanceof Error
          ? error.message
          : t("scheduler.masterData.scheduleGeneration.undoFailed"),
      );
      setAutoAssignFeedbackTone("error");
    } finally {
      setUndoAutoAssignLoading(false);
    }
  }

  async function reloadWorkspaceResults(
    reason: "manual" | "tab_return" = "manual",
  ) {
    if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
      return;
    }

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
      },
    );

    const json = await response.json();

    if (!response.ok || !json?.ok) {
      return;
    }

    const rows = extractResultsRows(json);

    if (!rows.length) {
      return;
    }

    // ✅ ONLY update overlay
    setDispatchOverlayByKey((prev) => ({
      ...prev,
      ...buildDispatchOverlayFromRows(rows),
    }));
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
        firstCriticalSlot,
      )} • ${formatSlotTimeLabel(firstCriticalSlot)}`,
    });
  }

  function extractResultsRows(
    payload: unknown,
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
            !!item && typeof item === "object",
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
                !!item && typeof item === "object",
            );
          }
        }
      }
    }

    return [];
  }

  function getResultRowSlotId(row: Record<string, unknown>): string {
    return (
      getString(row["source_sk"]) ||
      getString(row["sk"]) ||
      getString(row["id"]) ||
      getString(row["slot_id"]) ||
      getString(row["slotId"]) ||
      getString(row["assignment_slot_id"]) ||
      getString(row["job_slot_id"]) ||
      ""
    ).trim();
  }

  function buildRefreshIdentityKeys(record: Record<string, unknown>): string[] {
    const keys = new Set<string>();

    const date = (getString(record["date"]) || "").trim();
    const sourceSk = (getString(record["source_sk"]) || "").trim();
    const sk = (getString(record["sk"]) || "").trim();
    const id = (getString(record["id"]) || "").trim();
    const rawId = (getString(record["id"]) || "").trim();

    const slotId = (
      getString(record["slot_id"]) ||
      getString(record["slotId"]) ||
      getString(record["assignment_slot_id"]) ||
      getString(record["job_slot_id"]) ||
      (rawId &&
      !rawId.startsWith("RESTAURANT#") &&
      !rawId.startsWith("ATTEMPT#")
        ? rawId
        : "") ||
      ""
    ).trim();

    const workerId = (
      getString(record["worker_id"]) ||
      getString(record["assigned_worker_id"]) ||
      ""
    ).trim();

    const outletId = (
      getString(record["outlet_id"]) ||
      getString(record["restaurant_id"]) ||
      ""
    ).trim();

    const start = (
      getString(record["start"]) ||
      getString(record["start_time"]) ||
      ""
    ).trim();

    const end = (
      getString(record["end"]) ||
      getString(record["end_time"]) ||
      ""
    ).trim();

    if (sourceSk) keys.add(`source_sk:${sourceSk}`);
    if (sk) keys.add(`sk:${sk}`);
    if (id) keys.add(`id:${id}`);
    // if (slotId) keys.add(`slot_id:${slotId}`);

    if (date && sourceSk) keys.add(`date_source_sk:${date}|${sourceSk}`);
    if (date && sk) keys.add(`date_sk:${date}|${sk}`);
    // if (date && slotId) keys.add(`date_slot_id:${date}|${slotId}`);
    if (date && slotId && workerId) {
      keys.add(`date_slot_worker:${date}|${slotId}|${workerId}`);
    }

    if (workerId && date && outletId && start && end) {
      keys.add(`assignment:${workerId}|${date}|${outletId}|${start}|${end}`);
    }

    return Array.from(keys);
  }

  function indexResultRowsByRefreshIdentity(
    rows: Array<Record<string, unknown>>,
  ): Map<string, Record<string, unknown>> {
    const resultMap = new Map<string, Record<string, unknown>>();

    for (const row of rows) {
      const entityType = (getString(row["entity_type"]) || "")
        .trim()
        .toUpperCase();

      if (entityType === "DISPATCH_ATTEMPT") continue;

      const rowId = getResultRowSlotId(row);
      if (rowId.startsWith("ATTEMPT#")) continue;

      for (const key of buildRefreshIdentityKeys(row)) {
        if (!resultMap.has(key)) {
          resultMap.set(key, row);
        }
      }
    }

    return resultMap;
  }

  function buildDispatchOverlayFromRows(
    rows: Array<Record<string, unknown>>,
  ): DispatchOverlayByKey {
    const overlayByKey: DispatchOverlayByKey = {};

    for (const row of rows) {
      const entityType = (getString(row["entity_type"]) || "")
        .trim()
        .toUpperCase();

      if (entityType === "DISPATCH_ATTEMPT") continue;

      const rowId = getResultRowSlotId(row);
      if (rowId.startsWith("ATTEMPT#")) continue;

      const runtimeState =
        getString(row["runtime_state"]) ||
        getString(row["status"]) ||
        getString(row["assignment_status"]) ||
        getString(row["dispatch_status"]) ||
        undefined;

      const normalizedRuntimeState = runtimeState
        ? runtimeState.trim().toUpperCase()
        : undefined;

      const isOpen =
        normalizedRuntimeState === "OPEN" ||
        normalizedRuntimeState === "UNASSIGNED" ||
        normalizedRuntimeState === "REJECTED";

      const rowWorkerId =
        getString(row["worker_id"]) ||
        getString(row["assigned_worker_id"]) ||
        undefined;

      const rowWorkerName =
        getString(row["worker_name"]) ||
        getString(row["assigned_worker_name"]) ||
        undefined;

      const rowWorkerLabel =
        getString(row["worker_label"]) ||
        getString(row["assigned_worker_label"]) ||
        getString(row["worker_name"]) ||
        undefined;

      const overlay: DispatchOverlayPatch = {
        runtime_state: runtimeState,
        status: isOpen ? "OPEN" : normalizedRuntimeState,
        dispatch_status: getString(row["dispatch_status"]) || undefined,
        worker_response: isOpen
          ? undefined
          : getString(row["worker_response"]) ||
            getString(row["response_status"]) ||
            undefined,
        response_status: isOpen
          ? undefined
          : getString(row["response_status"]) || undefined,
        whatsapp_status: isOpen
          ? undefined
          : getString(row["whatsapp_status"]) || undefined,
        dispatch_responded_at:
          getString(row["dispatch_responded_at"]) || undefined,
        notify_sent_at: getString(row["notify_sent_at"]) || undefined,
        updated_at: getString(row["updated_at"]) || undefined,
        attempt_count:
          typeof row["attempt_count"] === "number"
            ? (row["attempt_count"] as number)
            : undefined,
        latest_attempt_no:
          typeof row["latest_attempt_no"] === "number"
            ? (row["latest_attempt_no"] as number)
            : undefined,
        ...(isOpen
          ? {
              assigned_worker_id: undefined,
              assigned_worker_name: undefined,
              assigned_worker_label: undefined,
              worker_response: undefined,
              response_status: undefined,
              whatsapp_status: undefined,
            }
          : {
              ...(rowWorkerId ? { assigned_worker_id: rowWorkerId } : {}),
              ...(rowWorkerName ? { assigned_worker_name: rowWorkerName } : {}),
              ...(rowWorkerLabel
                ? { assigned_worker_label: rowWorkerLabel }
                : {}),
            }),
      } as DispatchOverlayPatch;

      for (const key of buildRefreshIdentityKeys(row)) {
        overlayByKey[key] = overlay;
      }
    }

    return overlayByKey;
  }

  function applyDispatchOverlayToSlot(
    slotItem: JobSlot,
    overlayByKey: DispatchOverlayByKey,
  ): JobSlot {
    const record = slotItem as unknown as Record<string, unknown>;

    for (const key of buildRefreshIdentityKeys(record)) {
      const overlay = overlayByKey[key];
      if (overlay) {
        return {
          ...slotItem,
          ...overlay,
        } as JobSlot;
      }
    }

    return slotItem;
  }

  function findMatchingResultRowForSlot(
    slotItem: JobSlot,
    resultMap: Map<string, Record<string, unknown>>,
  ): Record<string, unknown> | null {
    const record = slotItem as unknown as Record<string, unknown>;

    for (const key of buildRefreshIdentityKeys(record)) {
      const matched = resultMap.get(key);
      if (matched) return matched;
    }

    return null;
  }

  function patchSlotWithResultRow(
    slotItem: JobSlot,
    row: Record<string, unknown>,
  ): JobSlot {
    const slotRecord = slotItem as unknown as Record<string, unknown>;

    const rawStatus =
      getString(row["runtime_state"]) ||
      getString(row["status"]) ||
      getString(row["assignment_status"]) ||
      getString(slotRecord["status"]) ||
      "";

    const normalizedStatus = rawStatus.trim().toUpperCase();

    const isOpen =
      normalizedStatus === "UNASSIGNED" || normalizedStatus === "OPEN";

    const nextDispatchStatus = isOpen
      ? "not_sent"
      : getString(row["dispatch_status"]) ||
        getString(slotRecord["dispatch_status"]) ||
        "not_sent";

    return {
      ...slotItem,

      // Keep structural slot fields from /run.
      // Patch only runtime / dispatch overlay fields.
      status: normalizedStatus || slotItem.status,

      source_pk:
        getString(row["source_pk"]) ||
        getString(row["pk"]) ||
        getString(slotRecord["source_pk"]) ||
        undefined,

      source_sk:
        getString(row["source_sk"]) ||
        getString(row["sk"]) ||
        getString(slotRecord["source_sk"]) ||
        undefined,

      slot_id:
        getString(row["slot_id"]) ||
        getString(row["slotId"]) ||
        getString(slotRecord["slot_id"]) ||
        undefined,

      assigned_worker_id: isOpen
        ? undefined
        : getString(row["worker_id"]) ||
          getString(row["assigned_worker_id"]) ||
          getString(slotRecord["assigned_worker_id"]) ||
          undefined,

      assigned_worker_name: isOpen
        ? undefined
        : getString(row["worker_name"]) ||
          getString(slotRecord["assigned_worker_name"]) ||
          undefined,

      assigned_worker_label: isOpen
        ? undefined
        : getString(row["worker_label"]) ||
          getString(row["assigned_worker_label"]) ||
          getString(row["worker_name"]) ||
          getString(slotRecord["assigned_worker_label"]) ||
          undefined,

      worker_phone:
        getString(row["worker_phone"]) ||
        getString(slotRecord["worker_phone"]) ||
        undefined,

      dispatch_status: nextDispatchStatus,

      worker_response: isOpen
        ? undefined
        : getString(row["worker_response"]) ||
          getString(row["response_status"]) ||
          getString(slotRecord["worker_response"]) ||
          undefined,

      response_status: isOpen
        ? undefined
        : getString(row["response_status"]) ||
          getString(slotRecord["response_status"]) ||
          undefined,

      whatsapp_status: isOpen
        ? undefined
        : getString(row["whatsapp_status"]) ||
          getString(slotRecord["whatsapp_status"]) ||
          undefined,

      dispatch_responded_at:
        getString(row["dispatch_responded_at"]) ||
        getString(slotRecord["dispatch_responded_at"]) ||
        undefined,

      notify_sent_at:
        getString(row["notify_sent_at"]) ||
        getString(slotRecord["notify_sent_at"]) ||
        undefined,

      updated_at:
        getString(row["updated_at"]) ||
        getString(slotRecord["updated_at"]) ||
        undefined,

      remarks:
        getString(row["remarks"]) || getString(slotRecord["remarks"]) || "",

      flags: Array.isArray(row["flags"])
        ? row["flags"]
        : (slotItem.flags ?? []),
    } as JobSlot;
  }
  const effectiveRefreshLoading = refreshLoading || runtimeRehydrateLoading;
  const desktopHeaderActions = headerActionsTarget
    ? createPortal(
        <SchedulerWorkspaceHeaderActions
          viewMode={viewMode}
          onViewModeChange={(mode) => {
            setViewMode(mode);

            if (mode === "quickload") {
              void reloadWorkspaceResults("tab_return");
            }
          }}
          onRefresh={handleWorkspaceRefresh}
          refreshLoading={effectiveRefreshLoading}
          onToggleFilter={() => setShowBoardFilters((v) => !v)}
          onOpenMasterData={() => {
            onOpenMasterData?.();
          }}
          onRerun={handleRerun}
          onAutoAssign={handlePrepopulateAutoAssign}
          onConfirmNotify={async () => {
            await refreshDispatchStatuses("publish");
            await handleOpenNotifyPreview();
          }}
          rerunLoading={rerunLoading}
          autoAssignLoading={autoAssignLoading}
          confirmNotifyLoading={notifyPreviewLoading}
          autoAssignDisabled={
            !tenantId || autoAssignLoading || effectiveRefreshLoading
          }
          confirmNotifyDisabled={
            DISABLE_NOTIFY || notifyPreviewLoading || sendLoading
          }
          notifyReadyCount={notifyReadyCount}
          labels={{
            runtime: t("scheduler.quickload.quickLoadView"),
            plan: t("scheduler.quickload.boardView"),
            refresh: t("scheduler.actions.refresh"),
            filter: t("scheduler.actions.filter"),
            masterData: t("scheduler.masterData.title"),
            rerun: t("scheduler.actions.rerun"),
            rerunning: t("scheduler.status.rerunning"),
            autoAssign: t("scheduler.autoAssign"),
            assigning: t("scheduler.status.assigning"),
            confirmNotify: t("scheduler.confirmNotify"),
            loadingPreview: t("scheduler.status.loadingPreview"),
          }}
        />,
        headerActionsTarget,
      )
    : null;

  const mobileQuickLoadState = useMemo(() => {
    return buildQuickLoadState(runtimeState);
  }, [runtimeState]);

  const runtimeHydrationBannerVisible =
    !runtimeInitialHydrated || runtimeRehydrateLoading;

  const mobileWorkerWeekRows = useMemo(() => {
    return sortRuntimeWorkerRows(
      buildWorkerWeekRows({
        quickLoadState: mobileQuickLoadState,
        startDate: scheduleStartDate,
        workerIds: ["all"],
        outletIds: ["all"],
      }),
    );
  }, [mobileQuickLoadState, scheduleStartDate]);
  return (
    <div className="h-full flex flex-col">
      {desktopHeaderActions}
      <div className="hidden lg:block sticky top-0 z-20 bg-white/95 dark:bg-slate-950/95 backdrop-blur px-3 border-b border-slate-200/60 dark:border-slate-800/60">
        <div className="space-y-2">
          {workspaceUiVariant.showStorySwitcher ? (
            <div className="flex items-center justify-end">
              <SchedulerDemoStorySwitcher value={activeDemoStory} />
            </div>
          ) : null}
          {tenantId !== "infinix" && (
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

                  <span
                    className={`text-xs font-semibold ${riskValueClass(coverageTone)}`}
                  >
                    {coveragePct}%
                  </span>
                </div>

                <div className="shrink-0">
                  <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 dark:border-slate-800/70 bg-white/90 dark:bg-slate-950/80 px-3 py-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.06)] backdrop-blur-md">
                    <div className="flex flex-col items-start leading-tight px-1 transition-all duration-300 hover:shadow-md">
                      <span className="text-[10px] uppercase tracking-[0.12em] text-slate-400">
                        {demoPresentation.openShiftLabel}
                      </span>
                      <span
                        className={`text-sm font-semibold ${riskValueClass(openShiftTone)}`}
                      >
                        {demoKpiValues.openShiftValue}
                      </span>
                    </div>

                    <div className="h-5 w-px bg-slate-200 dark:bg-slate-800" />

                    <div className="flex flex-col items-start leading-tight px-1 transition-all duration-300 hover:shadow-md">
                      <span className="text-[10px] uppercase tracking-[0.12em] text-slate-400">
                        {demoPresentation.confidenceLabel}
                      </span>
                      <span
                        className={`text-sm font-semibold ${riskValueClass(confidenceTone)}`}
                      >
                        {demoKpiValues.confidenceValue}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {tenantId !== "infinix" && (
        <div className="hidden lg:hidden px-4 pt-3 pb-2 space-y-2">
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
                    coverageTone,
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
                    openShiftTone,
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
                    criticalTone,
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
                    confidenceTone,
                  )}`}
                >
                  {demoKpiValues.confidenceValue}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="flex-1 min-h-0">
        {runtimeHydrationBannerVisible ? (
          <div className="mx-2 mt-1 flex h-8 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
            <div className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" />

            <span className="shrink-0 font-semibold">
              {t("scheduler.runtime.loadingAssignments")}
            </span>

            <span className="shrink-0 opacity-70">
              · {runtimeHydrationProgress.completed}/
              {runtimeHydrationProgress.total}
            </span>

            <span className="min-w-0 truncate opacity-80">
              · {runtimeHydrationProgress.currentWorkerId}
            </span>
          </div>
        ) : null}
        <div className="lg:hidden h-full min-h-0 overflow-auto">
          <SchedulerMobileRuntimeView
            tenantId={tenantId}
            rows={mobileWorkerWeekRows}
            startDate={scheduleStartDate}
          />
        </div>

        {viewMode === "quickload" ? (
          <div className="hidden lg:flex h-full min-h-0 flex-col overflow-hidden px-2 pb-2">
            <SchedulerQuickLoadRuntimeSection
              schedulerState={runtimeState}
              tenantId={tenantId}
              startDate={scheduleStartDate}
              endDate={scheduleEndDate}
              refreshLoading={refreshLoading}
              autoAssignFeedbackMessage={autoAssignFeedbackMessage}
              autoAssignFeedbackTone={autoAssignFeedbackTone}
              autoAssignUndoVisible={autoAssignUndoVisible}
              autoAssignUndoLoading={undoAutoAssignLoading}
              onUndoLastAutoAssign={handleUndoLastAutoAssign}
              onDismissAutoAssignFeedback={() => {
                setAutoAssignFeedbackMessage("");
                setLastGenerationRunId("");
                setAutoAssignUndoVisible(false);
              }}
              onDateRangeChange={handleDateRangeChange}
              onRefreshResults={refreshDispatchStatuses}
              onPreviewNotifySlot={handlePreviewSingleWorkerNotify}
              onNotifyWorkerSlots={handleNotifyMultipleSlots}
              onRuntimeRowsPatched={({ workerId, date, rows }) => {
                const normalizedRows = normalizeRuntimeReplacementRows({
                  workerId,
                  date,
                  rows,
                });

                setRuntimeReplacementSlices((current) => {
                  const otherSlices = current.filter(
                    (slice) =>
                      !(slice.workerId === workerId && slice.date === date),
                  );

                  return [
                    ...otherSlices,
                    {
                      workerId,
                      date,
                      rows: normalizedRows,
                    },
                  ];
                });
              }}
              showFilters={showBoardFilters}
            />
          </div>
        ) : (
          <div className="hidden lg:flex h-full min-h-0 items-stretch p-2 gap-3 overflow-hidden">
            <section
              className={workspaceRailShellClass}
              style={{
                width: leftCollapsed ? "56px" : "320px",
                flex: "0 0 auto",
              }}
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
                      onLoadDemo={() => {}}
                      onGenerateSlots={() => {}}
                      onAutoAssign={onLegacyAutoAssign}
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
                <div className="min-h-0 flex-1 overflow-hidden">
                  <SchedulerWeeklyBoard
                    state={runtimeState}
                    dispatchOverlayByKey={{}}
                    policy={policy}
                    autoAssignFeedbackMessage={autoAssignFeedbackMessage}
                    autoAssignFeedbackTone={autoAssignFeedbackTone}
                    autoAssignUndoVisible={autoAssignUndoVisible}
                    autoAssignUndoLoading={undoAutoAssignLoading}
                    onUndoLastAutoAssign={handleUndoLastAutoAssign}
                    onDismissAutoAssignFeedback={() => {
                      setAutoAssignFeedbackMessage("");
                      setLastGenerationRunId("");
                      setAutoAssignUndoVisible(false);
                    }}
                    onQuickAddRuntime={handleQuickAddRuntime}
                    showFilters={showBoardFilters}
                    onManualAssign={onManualAssign}
                    onRefreshResults={() => refreshDispatchStatuses("manual")}
                    onRuntimeRowsPatched={({ workerId, date, rows }) => {
                      const normalizedRows = normalizeRuntimeReplacementRows({
                        workerId,
                        date,
                        rows,
                      });

                      setRuntimeReplacementSlices((current) => {
                        const otherSlices = current.filter(
                          (slice) =>
                            !(
                              slice.workerId === workerId && slice.date === date
                            ),
                        );

                        return [
                          ...otherSlices,
                          {
                            workerId,
                            date,
                            rows: normalizedRows,
                          },
                        ];
                      });
                    }}
                    onBoardMoveOrSwap={onBoardMoveOrSwap}
                    onNotifySlot={handleNotifySingleSlot}
                    onPreviewNotifySlot={handlePreviewSingleWorkerNotify}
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
          slots={runtimeSlots}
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
            validation: ManualVsAutoValidationResult,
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
              resetDispatchSlotIds,
            );
            const nextPickerSlotId = nextUnassignedSlotIdFromSlots(
              nextSlots,
              slot.id,
            );
            const nextSlot =
              nextPickerSlotId !== null
                ? (nextSlots.find((s) => s.id === nextPickerSlotId) ?? null)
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
              resetDispatchSlotIds,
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
        onSwap={() => {}}
        onOverride={() => {}}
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
  onOpenMasterData?: () => void;
  onRefresh?: () => void;
  refreshLoading?: boolean;
}) {
  return (
    <SchedulerToastProvider>
      <SchedulerWorkspaceViewContent {...props} />
    </SchedulerToastProvider>
  );
}
