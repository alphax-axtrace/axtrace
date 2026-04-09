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
  CheckCircle2,
  Send,
} from "lucide-react";

import { useSchedulerWorkflow } from "./workspace/hooks/useSchedulerWorkflow";
import { useSchedulerDemoPresentation } from "./workspace/hooks/useSchedulerDemoPresentation";
import { resolveWorkspaceUiVariant } from "./workspace/utils/resolveWorkspaceUiVariants";

import SchedulerAssignDrawer from "./workspace/sections/SchedulerAssignDrawer";
import SchedulerNotifyConfirmModal from "./workspace/sections/SchedulerNotifyConfirmModal";

import {
  type NotificationCandidate,
  type WhatsAppDispatchPreviewResponse,
} from "./workspace/api/schedulerWorkspaceApi";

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
  const [notificationCandidates, setNotificationCandidates] = useState<
    NotificationCandidate[]
  >([]);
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
    useState<WhatsAppDispatchPreviewResponse | null>(null);
  const [miniDetailOpen, setMiniDetailOpen] = useState(false);
  const [miniDetail, setMiniDetail] =
    useState<SchedulerMiniDetailData | null>(null);
  const [miniWeekPickerOpen, setMiniWeekPickerOpen] = useState(false);

  const dispatchRefreshInFlightRef = useRef(false);

  useEffect(() => {
    setState(buildInitialWorkspaceState(outputJson));
    setPolicy(buildSafePolicy(outputJson.policy));
    setLastAutoSummary("");
    setPublishMessage("");
    setPublishError("");
    setNotificationCandidates([]);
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

    const nextRange = resolveInitialDateRange({
      outputJson,
      startDate: startDateProp,
      endDate: endDateProp,
    });

    setScheduleStartDate(nextRange.start);
    setScheduleEndDate(nextRange.end);
  }, [outputJson, startDateProp, endDateProp]);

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
    return openSlots.filter((slot) => {
      const priority = getOpenShiftPriority({
        dayKey: getSlotDayKey(slot),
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

  const onManualAssign = useCallback(
    (slotId: string, workerId: string | null) => {
      setState((prev) => ({
        ...prev,
        slots: buildAssignedSlots(prev, slotId, workerId),
      }));

      markScheduleChanged(
        workerId
          ? `${t("scheduler.audit.manualAssignmentUpdated")} • ${t("scheduler.boardUI.shift")}: ${slotId} • ${t("scheduler.boardUI.worker")}: ${workerId}`
          : `${t("scheduler.audit.manualUnassignmentUpdated")} • ${t("scheduler.boardUI.shift")}: ${slotId}`
      );
    },
    [markScheduleChanged, t]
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

  const onBoardMoveOrSwap = useCallback(
    (sourceSlotId: string, targetWorkerId: string, targetDayKey: string) => {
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
          return prev;
        }

        const targetSlot =
          prev.slots.find(
            (slotItem) =>
              slotItem.id !== sourceSlotId &&
              slotItem.status === "ASSIGNED" &&
              String(slotItem.dow) === String(targetDayKey) &&
              String(slotItem.assigned_worker_id ?? "") === targetWorkerId
          ) ?? null;

        const nextSlots: JobSlot[] = prev.slots.map((slotItem) => {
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

        return {
          ...prev,
          slots: nextSlots,
        };
      });

      markScheduleChanged(
        `${t("scheduler.audit.boardMoveSwapUpdated")} • ${t("scheduler.audit.sourceSlot")}: ${sourceSlotId} • ${t("scheduler.audit.targetWorker")}: ${targetWorkerId} • ${t("scheduler.audit.day")}: ${targetDayKey}`
      );
    },
    [buildWorkerDisplayLabel, markScheduleChanged, t]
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
          let changed = false;

          const nextSlots = prev.slots.map((slotItem) => {
            const resultRow = resultRowMap.get(slotItem.id);
            if (!resultRow) return slotItem;

            const currentRecord = slotItem as unknown as Record<string, unknown>;

            const nextDispatchStatus =
              getString(resultRow["dispatch_status"]) ??
              getString(currentRecord["dispatch_status"]) ??
              "";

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

            const hasChanged =
              getString(currentRecord["dispatch_status"]) !== nextDispatchStatus ||
              getString(currentRecord["worker_response"]) !== nextWorkerResponse ||
              getString(currentRecord["response_status"]) !== nextResponseStatus ||
              getString(currentRecord["whatsapp_status"]) !== nextWhatsappStatus ||
              getString(currentRecord["dispatch_responded_at"]) !==
              nextDispatchRespondedAt ||
              getString(currentRecord["notify_sent_at"]) !== nextNotifySentAt ||
              getString(currentRecord["updated_at"]) !== nextUpdatedAt;

            if (!hasChanged) {
              return slotItem;
            }

            changed = true;

            return {
              ...slotItem,
              dispatch_status: nextDispatchStatus || undefined,
              worker_response: nextWorkerResponse || undefined,
              response_status: nextResponseStatus || undefined,
              whatsapp_status: nextWhatsappStatus || undefined,
              dispatch_responded_at: nextDispatchRespondedAt || undefined,
              notify_sent_at: nextNotifySentAt || undefined,
              updated_at: nextUpdatedAt || undefined,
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

  useEffect(() => {
    if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
      return;
    }

    void refreshDispatchStatuses("manual");
  }, [tenantId, scheduleStartDate, scheduleEndDate, refreshDispatchStatuses]);

  function buildSingleNotificationCandidate(
    slotItem: JobSlot
  ): NotificationCandidate | null {
    const record = slotItem as unknown as Record<string, unknown>;

    const workerId =
      getString(record["assigned_worker_id"]) ||
      getString(record["worker_id"]) ||
      "";

    const workerLabel =
      getString(record["assigned_worker_label"]) ||
      getString(record["worker_label"]) ||
      workerId;

    const workerPhone =
      getString(record["assigned_worker_phone"]) ||
      getString(record["worker_phone"]) ||
      getString(record["phone"]) ||
      "";

    const date = getString(record["date"]) || "";

    const outlet =
      getString(record["outlet_name"]) ||
      getString(record["restaurant_name"]) ||
      getOutletLabel(slotItem);

    const shift = getString(record["shift"]) || "";

    const day =
      formatDayLabel(
        record["dow"] ?? record["day"] ?? record["weekday"] ?? slotItem.dow
      ) || "";

    const start = getString(record["start"]) || slotItem.start || "";
    const end = getString(record["end"]) || slotItem.end || "";

    const slotId =
      getString(record["id"]) ||
      getString(record["slot_id"]) ||
      slotItem.id;

    if (!workerId || !workerPhone || !date || !slotId) {
      return null;
    }

    return {
      slotId,
      workerId,
      workerLabel,
      weekLabel,
      date,
      outlet,
      shift,
      day,
      start,
      end,
      timeLabel: formatSlotTimeLabel(slotItem),
      phone: workerPhone,
    } as NotificationCandidate;
  }

  async function handleNotifySingleSlot(slotId: string) {
    const slotItem = state.slots.find((s) => s.id === slotId) ?? null;

    if (!slotItem) {
      toast.error({
        title: t("scheduler.toast.notifyFailed"),
        description: "Unable to locate assignment for notification.",
      });
      return { ok: false as const, reason: "Slot not found" };
    }

    const candidate = buildSingleNotificationCandidate(slotItem);

    if (!candidate) {
      toast.error({
        title: t("scheduler.toast.notifyFailed"),
        description: "Worker phone or assignment details are missing.",
      });
      return {
        ok: false as const,
        reason: "Missing notification candidate fields",
      };
    }

    try {
      setNotifyingSlotIds((current) =>
        current.includes(slotId) ? current : [...current, slotId]
      );

      const response = await fetch("/api/scheduler/notify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantId || "infinix",
          week_label: weekLabel,
          notificationCandidates: [candidate],
        }),
      });

      const result = (await response.json().catch(() => null)) as
        | {
          ok?: boolean;
          reason?: string;
          sent?: number;
          failed?: number;
          skipped?: number;
        }
        | null;

      if (!response.ok || !result?.ok) {
        const reason =
          result?.reason?.trim() || "Failed to send WhatsApp notification.";

        toast.error({
          title: t("scheduler.toast.notifyFailed"),
          description: reason,
        });

        appendAuditItem({
          title: "Single notification failed",
          detail: `${slotId} • ${reason}`,
        });

        return { ok: false as const, reason };
      }

      if (Number(result.sent ?? 0) <= 0) {
        const reason =
          Number(result.skipped ?? 0) > 0
            ? "Notification skipped."
            : "Notification was not sent.";

        toast.info({
          title: t("scheduler.toast.notificationPreviewReady"),
          description: reason,
        });

        appendAuditItem({
          title: "Single notification skipped",
          detail: `${slotId} • ${reason}`,
        });

        return { ok: false as const, reason };
      }

      setState((prev) => ({
        ...prev,
        slots: prev.slots.map((slotEntry) => {
          if (slotEntry.id !== slotId) return slotEntry;

          return {
            ...slotEntry,
            dispatch_status: "pending",
          };
        }),
      }));

      await refreshDispatchStatuses("notify");

      appendAuditItem({
        title: "Single notification sent",
        detail: `${slotId} • ${candidate.workerId}`,
      });

      toast.success({
        title: t("scheduler.toast.notificationSent"),
        description: `${getOutletLabel(slotItem)} • ${formatSlotTimeLabel(
          slotItem
        )}`,
      });

      return { ok: true as const };
    } catch (error) {
      console.error("[scheduler][single-notify] request error", {
        slotId,
        error,
      });

      toast.error({
        title: t("scheduler.toast.notifyFailed"),
        description: "Failed to send WhatsApp notification.",
      });

      appendAuditItem({
        title: "Single notification failed",
        detail: `${slotId} • request error`,
      });

      return { ok: false as const, reason: "Request error" };
    } finally {
      setNotifyingSlotIds((current) => current.filter((id) => id !== slotId));
    }
  }

  async function handleNotifyMultipleSlots(slotIds: string[], phoneOverride?: string) {
    const normalizedSlotIds = Array.from(
      new Set(slotIds.map((id) => id.trim()).filter(Boolean))
    );

    if (!normalizedSlotIds.length) {
      toast.error({
        title: t("scheduler.toast.notifyFailed"),
        description: "No assignments selected for notification.",
      });
      return { ok: false as const, reason: "No slot ids provided" };
    }

    const slotItems = normalizedSlotIds
      .map((slotId) => state.slots.find((s) => s.id === slotId) ?? null)
      .filter((slotItem): slotItem is JobSlot => !!slotItem);

    if (!slotItems.length) {
      toast.error({
        title: t("scheduler.toast.notifyFailed"),
        description: "Unable to locate assignments for notification.",
      });
      return { ok: false as const, reason: "Slots not found" };
    }

    const candidates = slotItems
      .map((slotItem) => {
        const base = buildSingleNotificationCandidate(slotItem);
        if (!base) return null;

        // ✅ override phone (Single Notify only)
        if (phoneOverride && phoneOverride.trim()) {
          return {
            ...base,
            phone: phoneOverride.trim(),
          };
        }

        return base;
      })
      .filter((candidate): candidate is NotificationCandidate => !!candidate);

    if (!candidates.length) {
      toast.error({
        title: t("scheduler.toast.notifyFailed"),
        description: "Worker phone or assignment details are missing.",
      });
      return {
        ok: false as const,
        reason: "Missing notification candidate fields",
      };
    }

    const candidateSlotIdSet = new Set(
      candidates.map((candidate) => candidate.slotId)
    );

    try {
      setNotifyingSlotIds((current) => {
        const merged = new Set(current);
        for (const slotId of candidateSlotIdSet) {
          merged.add(slotId);
        }
        return Array.from(merged);
      });

      const response = await fetch("/api/scheduler/notify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantId || "infinix",
          week_label: weekLabel,
          notificationCandidates: candidates,
        }),
      });

      const result = (await response.json().catch(() => null)) as
        | {
          ok?: boolean;
          reason?: string;
          sent?: number;
          failed?: number;
          skipped?: number;
        }
        | null;

      if (!response.ok || !result?.ok) {
        const reason =
          result?.reason?.trim() || "Failed to send WhatsApp notifications.";

        toast.error({
          title: t("scheduler.toast.notifyFailed"),
          description: reason,
        });

        appendAuditItem({
          title: "Weekly worker notification failed",
          detail: `${candidates.length} assignments • ${reason}`,
        });

        return { ok: false as const, reason };
      }

      if (Number(result.sent ?? 0) <= 0) {
        const reason =
          Number(result.skipped ?? 0) > 0
            ? "Notifications skipped."
            : "Notifications were not sent.";

        toast.info({
          title: t("scheduler.toast.notificationPreviewReady"),
          description: reason,
        });

        appendAuditItem({
          title: "Weekly worker notification skipped",
          detail: `${candidates.length} assignments • ${reason}`,
        });

        return { ok: false as const, reason };
      }

      setState((prev) => ({
        ...prev,
        slots: prev.slots.map((slotEntry) => {
          if (!candidateSlotIdSet.has(slotEntry.id)) return slotEntry;

          return {
            ...slotEntry,
            dispatch_status: "pending",
          };
        }),
      }));

      await refreshDispatchStatuses("notify");

      appendAuditItem({
        title: "Weekly worker notification sent",
        detail: `${candidates.length} assignments • ${candidates[0]?.workerId ?? ""
          }`,
      });

      toast.success({
        title: t("scheduler.toast.notificationSent"),
        description: `${candidates.length} assignments queued for WhatsApp`,
      });

      return { ok: true as const, reason: undefined };
    } catch (error) {
      console.error("[scheduler][batch-notify] request error", {
        slotIds: normalizedSlotIds,
        error,
      });

      toast.error({
        title: t("scheduler.toast.notifyFailed"),
        description: "Failed to send WhatsApp notifications.",
      });

      appendAuditItem({
        title: "Weekly worker notification failed",
        detail: `${normalizedSlotIds.length} assignments • request error`,
      });

      return { ok: false as const, reason: "Request error" };
    } finally {
      setNotifyingSlotIds((current) =>
        current.filter((id) => !candidateSlotIdSet.has(id))
      );
    }
  }

  async function handleRespondWorkerSlots(
    slotIds: string[],
    action: "accepted" | "rejected"
  ) {
    const normalizedSlotIds = Array.from(
      new Set(slotIds.map((id) => id.trim()).filter(Boolean))
    );

    if (!normalizedSlotIds.length) {
      return {
        ok: false as const,
        reason: "No slot ids provided",
      };
    }

    const dispatchStatus = action === "accepted" ? "accepted" : "rejected";

    const targetSlots = normalizedSlotIds
      .map((slotId) => state.slots.find((slotItem) => slotItem.id === slotId) ?? null)
      .filter((slotItem): slotItem is JobSlot => !!slotItem);

    if (!targetSlots.length) {
      return {
        ok: false as const,
        reason: "No matching slots found",
      };
    }

    const slotPayloads = targetSlots
      .map((slotItem) => {
        const record = slotItem as unknown as Record<string, unknown>;

        const sourcePk =
          getString(record["source_pk"]) ||
          getString(record["sourcePk"]) ||
          getString(record["pk"]) ||
          "";

        const sourceSk =
          getString(record["source_sk"]) ||
          getString(record["sourceSk"]) ||
          getString(record["sk"]) ||
          "";

        if (!sourcePk || !sourceSk) {
          return null;
        }

        return {
          slotId: slotItem.id,
          source_pk: sourcePk,
          source_sk: sourceSk,
        };
      })
      .filter(
        (
          item
        ): item is {
          slotId: string;
          source_pk: string;
          source_sk: string;
        } => !!item
      );

    if (!slotPayloads.length) {
      const reason = "Missing source_pk/source_sk on selected slots.";

      toast.error({
        title: "Response update failed",
        description: reason,
      });

      appendAuditItem({
        title: "Worker response failed",
        detail: `${action} • ${normalizedSlotIds.length} slots • ${reason}`,
      });

      return {
        ok: false as const,
        reason,
      };
    }

    const failedSlots: Array<{ slotId: string; reason: string }> = [];

    try {
      for (const payload of slotPayloads) {
        console.log("[Workspace RESPOND FETCH]", {
          slotId: payload.slotId,
          source_pk: payload.source_pk,
          source_sk: payload.source_sk,
          dispatch_status: dispatchStatus,
        });

        const response = await fetch("/api/scheduler/respond", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            source_pk: payload.source_pk,
            source_sk: payload.source_sk,
            dispatch_status: dispatchStatus,
          }),
        });

        const result = (await response.json().catch(() => null)) as
          | {
            ok?: boolean;
            reason?: string;
            message?: string;
          }
          | null;

        if (!response.ok || !result?.ok) {
          failedSlots.push({
            slotId: payload.slotId,
            reason:
              result?.reason?.trim() ||
              result?.message?.trim() ||
              "Failed to update worker response.",
          });
        }
      }

      if (failedSlots.length > 0) {
        const reason =
          failedSlots.length === slotPayloads.length
            ? failedSlots[0]?.reason || "Failed to update worker response."
            : `${failedSlots.length} of ${slotPayloads.length} assignment(s) failed`;

        toast.error({
          title: "Response update failed",
          description: reason,
        });

        appendAuditItem({
          title: "Worker response failed",
          detail: `${action} • ${failedSlots.length}/${slotPayloads.length} failed`,
        });

        await refreshDispatchStatuses("manual");

        return {
          ok: false as const,
          reason,
        };
      }

      await refreshDispatchStatuses("manual");

      appendAuditItem({
        title:
          action === "accepted"
            ? "Worker accepted assignment"
            : "Worker rejected assignment",
        detail: `${slotPayloads.length} slots`,
      });

      toast.success({
        title:
          action === "accepted"
            ? "Worker confirmed"
            : "Worker rejected",
        description: `${slotPayloads.length} assignment(s) updated`,
      });

      return { ok: true as const };
    } catch (error) {
      console.error("[scheduler][respond] request error", {
        slotIds: normalizedSlotIds,
        action,
        error,
      });

      toast.error({
        title: "Response update failed",
        description: "Request error",
      });

      appendAuditItem({
        title: "Worker response failed",
        detail: `${action} • ${normalizedSlotIds.length} slots • request error`,
      });

      return {
        ok: false as const,
        reason: "Request error",
      };
    }
  }

  function handleOpenShiftFocus(slotId: string, dayKey: string) {
    setPickerSlotId(slotId);
    setFocusedSlotId(slotId);
    setHighlightedDayKey(dayKey);
  }

  const canOpenPreview = true;
  const isPublishDisabled = publishLoading || !workflowDirty;
  const unassigned = countUnassignedSlots(state);
  const noSendableItems = (notifyPreviewResult?.ready_to_send ?? 0) === 0;
  const notifyReadyCount = notifyPreviewResult?.ready_to_send ?? 0;

  const criticalSlots = useMemo(() => {
    return state.slots.filter((slot) => isSlotUnassigned(slot));
  }, [state.slots]);

  const firstCriticalSlot = criticalSlots[0] ?? null;
  const confidence = getConfidencePctSafe(outputJson, state);

  const totalSlots = state.slots.length;
  const assignedCount = countAssignedSlots(state);
  const coveragePct = getCoveragePct(assignedCount, totalSlots);
  const criticalShiftCount = urgentOpenShiftCount;
  const filledSlots = Math.max(0, totalSlots - unassigned);

  const {
    onAutoAssign,
    onPublish,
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
    setNotificationCandidates,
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

  const drawerSlotRecord = (slot ?? null) as Record<string, unknown> | null;

  const drawerWhatsappUiState: "idle" | "pending" | "accepted" | "rejected" | "no_response" =
    getString(drawerSlotRecord?.["dispatch_status"]) === "pending"
      ? "pending"
      : getString(drawerSlotRecord?.["dispatch_status"]) === "accepted"
        ? "accepted"
        : getString(drawerSlotRecord?.["dispatch_status"]) === "rejected"
          ? "rejected"
          : getString(drawerSlotRecord?.["worker_response"]) === "no_response"
            ? "no_response"
            : "idle";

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


  const desktopHeaderActions = headerActionsTarget
    ? createPortal(
      <>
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
              await onPublish();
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

              {/* BADGES */}
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className={[
                  "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                  demoAccent.heroBadge,
                ].join(" ")}>
                  {primaryHeroBadgeLabel}
                </div>

                <div className={[
                  "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                  workflowMeta.className,
                ].join(" ")}>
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

              {/* KPI INLINE */}


              <div className="shrink-0">
                <div className="
    flex items-center gap-3
    rounded-2xl
    border border-slate-200/70 dark:border-slate-800/70
    bg-white/90 dark:bg-slate-950/80
    px-3 py-1.5
    shadow-[0_2px_8px_rgba(0,0,0,0.06)]
    backdrop-blur-md
  ">

                  {/* OPEN SHIFTS */}
                  <div className="flex flex-col items-start leading-tight px-1  transition-all duration-300 hover:shadow-md">
                    <span className="text-[10px] uppercase tracking-[0.12em] text-slate-400">
                      {demoPresentation.openShiftLabel}
                    </span>
                    <span className={`text-sm font-semibold ${riskValueClass(openShiftTone)}`}>
                      {demoKpiValues.openShiftValue}
                    </span>
                  </div>

                  <div className="h-5 w-px bg-slate-200 dark:bg-slate-800" />

                  {/* NEEDS ATTENTION (clickable) */}
                  <button
                    type="button"
                    onClick={handleCriticalIssuesClick}
                    disabled={criticalShiftCount === 0}
                    className={`
        flex flex-col items-start leading-tight px-1 rounded-lg
        transition-all duration-150
        ${criticalShiftCount > 0
                        ? "hover:bg-slate-50 dark:hover:bg-slate-900/60 active:scale-[0.97]"
                        : "cursor-default"}
      `}
                  >
                    <span className="text-[10px] uppercase tracking-[0.12em] text-slate-400">
                      {demoPresentation.attentionLabel}
                    </span>
                    <span className={`text-sm font-semibold ${criticalShiftCount > 0
                      ? riskValueClass(criticalTone)
                      : "text-slate-400 dark:text-slate-500"
                      }`}>
                      {demoKpiValues.attentionValue}
                    </span>
                  </button>

                  <div className="h-5 w-px bg-slate-200 dark:bg-slate-800" />

                  {/* CONFIDENCE */}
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
            {/* Tabs (primary control) */}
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

            {tab === "insights" && (() => {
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
                  onBoardMoveOrSwap={onBoardMoveOrSwap}
                  onNotifySlot={handleNotifySingleSlot}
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
          whatsappUiState={drawerWhatsappUiState}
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

            const nextSlots = buildAssignedSlots(state, slot.id, workerId);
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

            setState((prev) => ({
              ...prev,
              slots: nextSlots,
            }));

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