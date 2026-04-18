"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerWeeklyBoard.tsx

   PURPOSE
   ----------------------------------------------------------------------
   MVP desktop weekly scheduler board.

   This component provides:
   - worker x day board layout
   - full-week columns (Mon-Sun) for scheduler visibility
   - worker rows derived from current scheduler workers
   - per-cell assignment rendering for assigned schedule slots
   - compact empty-state rendering for workers with no assignment on a day
   - click-to-reassign interaction using WorkerPicker
   - desktop drag-and-drop move / swap within the same day

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-10 to 2026-04-02
   - KEEP: existing board, drag/drop, governance, quick add, and filtering behavior unchanged

   2026-04-05
   - ADD: Copy Previous Week (worker-level)
   - ADD: instant slot injection (no reload)
   - ADD: per-worker loading + result feedback
   - KEEP: no regression to existing scheduler flows

   2026-04-06
   - ADD: local WhatsApp flow UI state on assignment cards (ready / pending / accepted / rejected / no_response)
   - ADD: Notify action and demo response controls on scheduler slot cards
   - ADD: accepted / rejected / no-response visual emphasis for demo clarity
   - KEEP: existing drag/drop, quick add, copy previous week, and delete slot flows unchanged
   - IMPROVE: tone down per-card WhatsApp send action to reduce CTA dominance
   - IMPROVE: reduce pending-state background intensity and keep emphasis on badge / accent / progress
   - UPDATE: normalize outlet text color so WhatsApp state colors remain the primary visual signal
   - UPDATE: replace technical WhatsApp queued message with concise product-facing success feedback
   - IMPROVE: align no_response ring styling with orange attention state

   2026-04-07
   - FIX: stop using local WhatsApp UI state as primary assignment status source
   - FIX: derive scheduler WhatsApp status primarily from backend response fields
   - IMPROVE: normalize backend response mapping for accepted / rejected / pending / no_response states
   - FIX: restrict local WhatsApp override to temporary pending-only UI state
   - PREP: remove fake success assumptions before real dispatch notify API wiring
   - FIX: replace fake slot-level WhatsApp notify with real dispatch notify API call
   - ADD: per-slot notify loading state to prevent duplicate sends during request
   - FIX: only transition scheduler card to pending after notify API success
   - IMPROVE: validate worker phone / assignment payload before dispatch notify request
   - IMPROVE: extend backend status normalization for queued and expired states
   - REFACTOR: remove board-owned direct notify API call for single-slot WhatsApp actions
   - ALIGN: delegate slot-level notify handling to workspace container
   - KEEP: local WhatsApp pending override only for immediate UI transition
   - IMPROVE: use workspace-owned per-slot notify loading state for board and drawer consistency
   - FIX: dedupe assigned scheduler cards by worker/date/outlet/time business key to prevent duplicate board rendering
   - ADD: require single-assignment confirmation modal before slot-level WhatsApp notify
   - FIX: worker weekly notify modal now sends all selected worker assignments instead of only the first slot
   - ADD: board support for workspace-owned worker-level batch notify action
   - ADD: board support for workspace-owned worker-level batch respond action
   - ALIGN: weekly worker confirm now follows notify + per-assignment respond loop using existing backend contracts
   - KEEP: existing single-slot notify behavior unchanged for slot cards and drawer

   2026-04-08
   - ADD: required onRespondWorkerSlots prop to SchedulerWeeklyBoard contract
   - ALIGN: board props contract with upcoming worker response flow
   - KEEP: no UI trigger changes yet for accept / reject actions
   - KEEP: no change to notify, drag/drop, quick add, or assignment behavior
   - PREP: safe placeholder contract for backend-driven response flow
   - FIX: allow notify action for no_response slot states on weekly board
   - FIX: allow worker-level weekly notify when assignments are no_response and otherwise sendable
   - FIX: align board slot and worker notify guards with workspace dispatch execution rules
   - KEEP: existing board interactions, notify modal flow, and drag/drop behavior unchanged

   2026-04-10 — Phase 4 (Contract-Driven Dispatch Primary)
   - REMOVE: board-owned dispatch business guard/state inference
   - CHANGE: consume backend-driven dispatch actionability from workspace contract
   - KEEP: board as UI consumer only for notify/respond availability

   2026-04-10 — Phase 4 cleanup (Contract-Driven Dispatch alignment)
   - REMOVE: duplicated board-local dispatch helper/type definitions
   - FIX: keep single getSlotDispatchViewFromBoard() using raw dispatch_status / worker_response
   - FIX: import FrontendDispatchDisplayState for contract-typed drawer subtitle rendering
   - FIX: drawer subtitle now derives from FrontendSlotDispatchView.display_state
   - REMOVE: outdated idle / no_response drawer subtitle mapping
   - REMOVE: dead code void onRespondWorkerSlots
   - ALIGN: board card state rendering with dispatch contract display_state
   - FIX: align pickerDispatch payload with WorkerPicker shared dispatch contract
   - ADD: include `slot_id` in pickerDispatch passed to WorkerPicker
   - FIX: normalize `blocked_reason` to `undefined` instead of `null` for contract compatibility
   - ALIGN: pass contract-safe dispatch payload into WorkerPicker without changing board behavior
   - KEEP: existing board notify, respond, drag/drop, and drawer flows unchanged

   2026-04-12
   - FIX: worker-level notify summary uses contract-native `notify` action only
   - FIX: worker weekly notify button no longer depends on legacy `send` semantics
   - FIX: board-level respond guard remains contract-driven through allowed_actions
   - ALIGN: board becomes pure UI consumer of backend dispatch contract

   2026-04-13
   - HARDEN: remove rejected-state dependency from board UI logic
   - HARDEN: worker summary priority now follows pending > accepted > sendable
   - ALIGN: board consumes hardened dispatch state model strictly via getSlotDispatchViewFromBoard
   
   2026-04-13 (PHASE 2 — ATTEMPT UI CONSUMPTION)
  - CHANGE: board now reads attempt metadata from dispatchView
  - ADD: pass attempt_count and latest_attempt_no to card component
  - ADD: drawer subtitle enhancement:
    → "Attempt X of Y • <state>"
  - CHANGE: picker drawer subtitle uses attempt-aware display
  - KEEP: getSlotDispatchViewFromBoard as single source for UI state
  - REMOVE: any implicit UI inference from worker_response / legacy fields
  - ALIGN: board fully consumes dispatch contract (no local logic)
  - GUARANTEE: no change to notify / respond / drag / assign flows
    
   ====================================================================== */

import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";
import { Send } from "lucide-react";
import {
  DndContext,
  type DragCancelEvent,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import type {
  DayOfWeek,
  JobSlot,
  SchedulerPolicy,
  SchedulerState,
} from "../types";
import type { ManualVsAutoValidationResult } from "../application/validateManualVsAutoAssignment";
import SchedulerDateRangePicker from "./SchedulerDateRangePicker";

import WorkerPicker from "./WorkerPicker";
import SchedulerOpenShiftsContent, {
  type OpenShiftGroup,
} from "./SchedulerOpenShiftsContent";
import WeeklyBoardAssignmentCard from "./WeeklyBoardAssignmentCard";
import WeeklyBoardCell from "./WeeklyBoardCell";
import SchedulerAssignOpenShiftContent from "./SchedulerAssignOpenShiftContent";
import SchedulerDrawer from "./SchedulerDrawer";
import ConfirmModal from "./ConfirmModal";
import { validateManualVsAutoAssignment } from "../application/validateManualVsAutoAssignment";
import {
  logSchedulerGovernanceEvent,
  type SchedulerGovernanceEvent,
} from "../application/logSchedulerGovernanceEvent";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  copyPreviousWeekSchedulerApi,
  deleteSlotSchedulerApi,
  quickAddSchedulerApi,
} from "../workspace/api/schedulerWorkspaceApi";
import {
  QUICK_ADD_TIME_OPTIONS,
  addHoursToTimeOption,
  getEndTimeOptionsAfter,
} from "../workspace/utils/quickAddTime";
import {
  addDaysUtc,
  canAssignWorkerToSlot,
  formatHoursLabel,
  formatShortDateUtc,
  getEligibleOpenSlotsForWorkerDay,
  getOutletLabel,
  getOutletZoneBySlot,
  getSlotDurationHours,
  getString,
  getWorkerDisplayLabel,
  getWorkerId,
  getWorkerLabel,
  getWorkerPersonName,
  getWorkerType,
  isAssignedSlot,
  isTodayBoardDay,
  isUnassignedSlot,
  parseIsoDateAsUtc,
  sortAssignedSlots,
  type WeeklyBoardDay,
} from "../workspace/utils/weeklyBoardHelpers";
import type { FrontendSlotDispatchView } from "../workspace/dispatch/dispatchTypes";
import {
  buildAggregatedOpenShiftCardsForDay,
  buildAggregatedOpenShiftGroups,
} from "../workspace/sections/weeklyBoardOpenShift";
import {
  getDispatchDrawerSubtitle,
  getSlotDispatchViewFromBoard,
} from "../workspace/sections/weeklyBoardDispatch";
import SchedulerQuickAddModal from "./SchedulerQuickAddModal";
import type {
  QuickAddDraft,
  QuickAddFieldErrors,
} from "./SchedulerQuickAddModal";
import SchedulerSingleNotifyConfirmModal from "@/components/scheduler/workspace/sections/SchedulerSingleNotifyConfirmModal";
import SchedulerSearchBar from "./SchedulerSearchBar";

type FilterStatus = "all" | "assigned" | "open";

type DragUnassignedCardData = {
  type: "unassigned-slot";
  slotId: string;
  dayKey: string;
};

type DragCardData = {
  type: "slot-card";
  slotId: string;
  sourceWorkerId: string;
  dayKey: string;
};

type OpenShiftDropData = {
  type: "open-shifts-dropzone";
};

type DropCellData = {
  type: "board-cell";
  targetWorkerId: string;
  targetDayKey: string;
};

type BoardDragData = DragCardData | DragUnassignedCardData;
type BoardDropData = DropCellData | OpenShiftDropData;

type WorkerNotifySummaryState =
  | "sendable"
  | "pending"
  | "accepted"
  | "unavailable";

function getWorkerNotifySummaryState(
  slots: JobSlot[],
  getDispatchView: (slot: JobSlot) => FrontendSlotDispatchView
): WorkerNotifySummaryState {
  if (!slots.length) {
    return "unavailable";
  }

  const dispatchViews = slots.map(getDispatchView);

  if (dispatchViews.some((view) => view.display_state === "pending")) {
    return "pending";
  }

  if (
    dispatchViews.length > 0 &&
    dispatchViews.every((view) => view.display_state === "accepted")
  ) {
    return "accepted";
  }

  if (dispatchViews.some((view) => view.allowed_actions.includes("notify"))) {
    return "sendable";
  }

  return "unavailable";
}

function getWorkerNotifyButtonClassName(
  summaryState: WorkerNotifySummaryState,
  disabled: boolean
): string {
  const base =
    "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-all duration-150";

  if (disabled) {
    switch (summaryState) {
      case "pending":
        return [
          base,
          "cursor-not-allowed border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300",
        ].join(" ");
      case "accepted":
        return [
          base,
          "cursor-not-allowed border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300",
        ].join(" ");
      default:
        return [
          base,
          "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500",
        ].join(" ");
    }
  }

  return [
    base,
    "border-emerald-200 bg-emerald-50 text-emerald-700 hover:-translate-y-0.5 hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300 dark:hover:bg-emerald-950/40",
  ].join(" ");
}

function getWorkerNotifySummaryCopy(
  summaryState: WorkerNotifySummaryState
): {
  buttonLabel: string;
  helperText: string;
} {
  switch (summaryState) {
    case "sendable":
      return {
        buttonLabel: "Send WhatsApp",
        helperText: "",
      };
    case "pending":
      return {
        buttonLabel: "Waiting for response",
        helperText: "Assignments already sent and awaiting worker response.",
      };
    case "accepted":
      return {
        buttonLabel: "All confirmed",
        helperText: "All visible assignments for this worker are confirmed.",
      };
    default:
      return {
        buttonLabel: "Send WhatsApp",
        helperText: "No notify-eligible assignments",
      };
  }
}

const WorkerRow = React.memo(function WorkerRow({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
});

const MAX_HOURS_PER_DAY = 12;
const BOARD_ROW_HEIGHT_PX = 180;
const BOARD_OVERSCAN_ROWS = 6;

function createEmptyQuickCreateDraft(): QuickAddDraft {
  return {
    mode: "shift",
    locationId: "",
    startTime: "",
    endTime: "",
    remarks: "",
  };
}

function getResolvedAssignedWorkerId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["assigned_worker_id"]).trim() ||
    getString(record["worker_id"]).trim() ||
    getWorkerId(slot) ||
    `UNKNOWN_${slot.id}`
  );
}

type CellAssignTarget = {
  workerId: string;
  dayKey: string;
};

function getDispatchSignalScore(slot: JobSlot): number {
  const record = slot as unknown as Record<string, unknown>;

  const signals = [
    getString(record["dispatch_status"]).trim(),
    getString(record["worker_response"]).trim(),
    getString(record["response_status"]).trim(),
    getString(record["whatsapp_status"]).trim(),
  ];

  return signals.filter(Boolean).length;
}

export default function SchedulerWeeklyBoard(props: {
  state: SchedulerState;
  policy: SchedulerPolicy;
  onManualAssign: (slotId: string, workerId: string | null) => void;
  onBoardMoveOrSwap: (
    sourceSlotId: string,
    targetWorkerId: string,
    targetDayKey: string
  ) => void;
  onNotifySlot: (
    slotId: string,
    options?: { phoneOverride?: string }
  ) => Promise<{ ok: boolean; reason?: string }>;
  onNotifyWorkerSlots: (
    slotIds: string[],
    options?: { phoneOverride?: string }
  ) => Promise<{ ok: boolean; reason?: string }>;
  onRespondWorkerSlots: (
    slotIds: string[],
    action: "accepted" | "rejected"
  ) => Promise<{ ok: boolean; reason?: string }>;
  notifyingSlotIds: string[];
  openShiftsPortalTargetId?: string;
  boardWorkerSearch?: string;
  setBoardWorkerSearch?: (value: string) => void;
  selectedWorkerType: string;
  selectedZone: string;
  selectedOutlet: string;
  selectedStatus: FilterStatus;
  highlightedDayKey?: string | null;
  focusedSlotId?: string | null;
  onOpenShiftFocus?: (slotId: string, dayKey: string) => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
}) {
  const {
    state,
    policy,
    onManualAssign,
    onBoardMoveOrSwap,
    onNotifySlot,
    onNotifyWorkerSlots,
    onRespondWorkerSlots,
    notifyingSlotIds,
    openShiftsPortalTargetId,
    boardWorkerSearch,
    setBoardWorkerSearch,
    selectedWorkerType,
    selectedZone,
    selectedOutlet,
    selectedStatus,
    highlightedDayKey = null,
    onOpenShiftFocus,
    startDate,
    endDate,
    onDateRangeChange,
  } = props;

  const { t } = useI18n();

  const deferredBoardWorkerSearch = useDeferredValue(boardWorkerSearch || "");
  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);
  const [cellAssignTarget, setCellAssignTarget] = useState<CellAssignTarget | null>(null);
  const [activeDragDayKey, setActiveDragDayKey] = useState<string | null>(null);
  const [activeDragType, setActiveDragType] = useState<BoardDragData["type"] | null>(null);
  const [activeDragSlotId, setActiveDragSlotId] = useState<string | null>(null);
const INITIAL_VISIBLE_WORKERS = 6;
const LOAD_MORE_WORKERS_STEP = 8;

  const [visibleWorkerCount, setVisibleWorkerCount] = useState(
    INITIAL_VISIBLE_WORKERS
  );
  const [isAutoLoadingMore, setIsAutoLoadingMore] = useState(false);
  const [boardScrollTop, setBoardScrollTop] = useState(0);
  const [boardViewportHeight, setBoardViewportHeight] = useState(0);
const [boardHydrated, setBoardHydrated] = useState(false);
const [openShiftHydrated, setOpenShiftHydrated] = useState(false);
const [boardUiReady, setBoardUiReady] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    payload?: {
      type:
      | "replace_assign"
      | "open_shift_assign"
      | "drag_open_shift"
      | "drag_assigned_swap";
      slotId: string;
      workerId: string | null;
      targetDayKey?: string;
      validation: ManualVsAutoValidationResult;
      governanceEvent: SchedulerGovernanceEvent & {
        status?: "review_open" | "confirmed" | "cancelled";
      };
      onConfirmAction: () => void;
    };
  }>({ open: false });

  const [quickCreateOpen, setQuickCreateOpen] = useState(false);

  const [quickCreateTarget, setQuickCreateTarget] = useState<{
    workerId: string;
    workerName: string;
    dateKey: string;
  } | null>(null);

  const [quickCreateDraft, setQuickCreateDraft] =
    useState<QuickAddDraft>(createEmptyQuickCreateDraft());
  const [quickAddOutletQuery, setQuickAddOutletQuery] = useState("");
  const [quickCreateSaving, setQuickCreateSaving] = useState(false);
  const [quickAddError, setQuickAddError] = useState("");
  const [quickAddFieldErrors, setQuickAddFieldErrors] =
    useState<QuickAddFieldErrors>({});
  const [quickCreatedSlots, setQuickCreatedSlots] = useState<JobSlot[]>([]);
  const [deletingSlotIds, setDeletingSlotIds] = useState<string[]>([]);
  const [hiddenDeletedSlotIds, setHiddenDeletedSlotIds] = useState<string[]>([]);

  const [copyingWorkerId, setCopyingWorkerId] = useState<string | null>(null);
  const [workerCopyProgress, setWorkerCopyProgress] = useState<{
    workerId: string;
    workerLabel: string;
    current: number;
    total: number;
  } | null>(null);

  const [bulkCopying, setBulkCopying] = useState(false);
  const [bulkCopyProgress, setBulkCopyProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const [undoCopyLoading, setUndoCopyLoading] = useState(false);
  const [undoProgress, setUndoProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const [lastCopiedSlotIds, setLastCopiedSlotIds] = useState<string[]>([]);

  const [copyWeekMessage, setCopyWeekMessage] = useState("");
  const [copyWeekMessageKind, setCopyWeekMessageKind] = useState<
    "copy" | "delete" | "undo" | "other"
  >("other");

  const [copyWeekMessageTone, setCopyWeekMessageTone] = useState<
    "success" | "warning" | "error"
  >("success");

  const [respondingSlotIds, setRespondingSlotIds] = useState<string[]>([]);
  const [confirmWorkerNotify, setConfirmWorkerNotify] = useState<{
    workerId: string;
    workerName: string;
    phone?: string;
    phoneOverride?: string;
    slots: JobSlot[];
    sendableSlots: JobSlot[];
  } | null>(null);
  const [confirmWorkerNotifySubmitting, setConfirmWorkerNotifySubmitting] =
    useState(false);

  const boardScrollRef = useRef<HTMLDivElement | null>(null);
  const autoLoadTimeoutRef = useRef<number | null>(null);
  const dayHeaderRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [hoverDayKey, setHoverDayKey] = useState<string | null>(null);
  const [activeDayKey, setActiveDayKey] = useState<string | null>(null);

  const registerDayHeaderRef = useCallback(
    (dayKey: string) => (node: HTMLDivElement | null) => {
      if (dayHeaderRefs.current[dayKey] === node) return;
      dayHeaderRefs.current[dayKey] = node;
    },
    []
  );
const [dndReady, setDndReady] = useState(false);
  const effectiveHighlightedDayKey = highlightedDayKey ?? activeDayKey ?? hoverDayKey;

  const days = useMemo<WeeklyBoardDay[]>(() => {
    const fullWeek: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
    const weekStartRaw = getString(
      (state.week as unknown as Record<string, unknown>)["week_start"]
    );
    const weekStartDate = parseIsoDateAsUtc(weekStartRaw);

    return fullWeek.map((d) => {
      const headerLabel = [
        t("scheduler.days.mon"),
        t("scheduler.days.tue"),
        t("scheduler.days.wed"),
        t("scheduler.days.thu"),
        t("scheduler.days.fri"),
        t("scheduler.days.sat"),
        t("scheduler.days.sun"),
      ][Number(d)];
      const dateLabel =
        weekStartDate !== null
          ? formatShortDateUtc(addDaysUtc(weekStartDate, Number(d)))
          : "";

      return {
        key: String(d),
        label: headerLabel,
        raw: d,
        sortValue: Number(d),
        dateLabel,
      };
    });
  }, [state.week, t]);

  const weekStartIso = useMemo(() => {
    return getString(
      (state.week as unknown as Record<string, unknown>)["week_start"]
    );
  }, [state.week]);

useEffect(() => {
  setBoardHydrated(false);
  setOpenShiftHydrated(false);
  setBoardUiReady(false);

  const boardFrame = window.requestAnimationFrame(() => {
    setBoardHydrated(true);

    const uiFrame = window.requestAnimationFrame(() => {
      setBoardUiReady(true);
    });

    (window as typeof window & { __schedulerBoardUiFrame?: number }).__schedulerBoardUiFrame =
      uiFrame;
  });

  const openShiftFrame = window.requestAnimationFrame(() => {
    setOpenShiftHydrated(true);
  });

  return () => {
    window.cancelAnimationFrame(boardFrame);
    window.cancelAnimationFrame(openShiftFrame);

    const uiFrame = (window as typeof window & {
      __schedulerBoardUiFrame?: number;
    }).__schedulerBoardUiFrame;

    if (typeof uiFrame === "number") {
      window.cancelAnimationFrame(uiFrame);
    }
  };
}, [
  weekStartIso,
  deferredBoardWorkerSearch,
  selectedWorkerType,
  selectedZone,
  selectedOutlet,
  selectedStatus,
]);

useEffect(() => {
  setDndReady(false);

  const id = window.requestAnimationFrame(() => {
    setDndReady(true);
  });

  return () => {
    window.cancelAnimationFrame(id);
  };
}, [weekStartIso]);

  function getBoardDateIso(weekStartIsoValue: string, dayKey: string): string {
    const base = parseIsoDateAsUtc(weekStartIsoValue);
    if (!base) return "";

    const next = addDaysUtc(base, Number(dayKey));

    const y = next.getUTCFullYear();
    const m = String(next.getUTCMonth() + 1).padStart(2, "0");
    const d = String(next.getUTCDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
  }

  function getBoardDayKeyFromSlotDate(
    weekStartIsoValue: string,
    slotDate: string
  ): string {
    const weekStart = parseIsoDateAsUtc(weekStartIsoValue);
    const date = parseIsoDateAsUtc(slotDate);

    if (!weekStart || !date) return "";

    const diffMs = date.getTime() - weekStart.getTime();
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

    if (diffDays < 0 || diffDays > 6) return "";

    return String(diffDays);
  }

  const visibleQuickCreatedSlots = useMemo(() => {
    const base = parseIsoDateAsUtc(weekStartIso);
    if (!base) return quickCreatedSlots;

    const weekEndIso = getBoardDateIso(weekStartIso, "6");

    return quickCreatedSlots.filter((slot) => {
      const slotDate = getString((slot as unknown as Record<string, unknown>)["date"]);
      return !!slotDate && slotDate >= weekStartIso && slotDate <= weekEndIso;
    });
  }, [quickCreatedSlots, weekStartIso]);

  const mergedSlots = useMemo(() => {
    const hiddenSet = new Set(hiddenDeletedSlotIds);
    const map = new Map<string, JobSlot>();

    function getSlotIdentity(slot: JobSlot): { id: string; slotId: string } {
      const record = slot as unknown as Record<string, unknown>;
      return {
        id: getString(record["id"]),
        slotId: getString(record["slot_id"]),
      };
    }

    const reappearedIds = new Set<string>();

    for (const slot of state.slots) {
      const { id, slotId } = getSlotIdentity(slot);
      if (id) reappearedIds.add(id);
      if (slotId) reappearedIds.add(slotId);
    }

    for (const slot of visibleQuickCreatedSlots) {
      const { id, slotId } = getSlotIdentity(slot);
      if (id) reappearedIds.add(id);
      if (slotId) reappearedIds.add(slotId);
    }

    function isHidden(slot: JobSlot): boolean {
      const { id, slotId } = getSlotIdentity(slot);
      const hiddenById = id ? hiddenSet.has(id) : false;
      const hiddenBySlotId = slotId ? hiddenSet.has(slotId) : false;

      const hasReappeared =
        (id && reappearedIds.has(id)) || (slotId && reappearedIds.has(slotId));

      if (hasReappeared) {
        return false;
      }

      return hiddenById || hiddenBySlotId;
    }

    for (const slot of state.slots) {
      if (isHidden(slot)) continue;
      map.set(slot.id, slot);
    }

    for (const slot of visibleQuickCreatedSlots) {
      if (isHidden(slot)) continue;
      map.set(slot.id, slot);
    }

    return Array.from(map.values());
  }, [state.slots, visibleQuickCreatedSlots, hiddenDeletedSlotIds]);

  const baseAssignedSlots = useMemo(
    () => mergedSlots.filter((slot) => isAssignedSlot(slot)),
    [mergedSlots]
  );

  const baseUnassignedSlots = useMemo(
    () => mergedSlots.filter((slot) => isUnassignedSlot(slot)),
    [mergedSlots]
  );

  const visibleWorkers = useMemo(() => {
    const keyword = deferredBoardWorkerSearch.trim().toLowerCase();

    return state.workers.filter((worker) => {
      const workerId = getWorkerDisplayLabel(worker).toLowerCase();
      const workerName = getWorkerPersonName(worker).toLowerCase();
      const workerType = getWorkerType(worker).toLowerCase();

      if (keyword && !workerId.includes(keyword) && !workerName.includes(keyword)) {
        return false;
      }

      if (
        selectedWorkerType !== "all" &&
        workerType !== selectedWorkerType.toLowerCase()
      ) {
        return false;
      }

      return true;
    });
  }, [deferredBoardWorkerSearch, selectedWorkerType, state.workers]);

useEffect(() => {
  setVisibleWorkerCount(INITIAL_VISIBLE_WORKERS);
  setBoardScrollTop(0);

  if (boardScrollRef.current) {
    boardScrollRef.current.scrollTop = 0;
  }
}, [
  weekStartIso,
  deferredBoardWorkerSearch,
  selectedWorkerType,
  selectedZone,
  selectedOutlet,
  selectedStatus,
  startDate,
  endDate,
]);

  const progressiveWorkers = useMemo(() => {
    return visibleWorkers.slice(0, visibleWorkerCount);
  }, [visibleWorkers, visibleWorkerCount]);

  const hasMoreWorkers = progressiveWorkers.length < visibleWorkers.length;

  const viewportWindow = useMemo(() => {
    const totalRows = progressiveWorkers.length;

    if (totalRows === 0) {
      return {
        startIndex: 0,
        endIndex: 0,
        topSpacerHeight: 0,
        bottomSpacerHeight: 0,
      };
    }

    const safeViewportHeight =
      boardViewportHeight > 0 ? boardViewportHeight : BOARD_ROW_HEIGHT_PX * 6;

    const visibleRowCount = Math.ceil(safeViewportHeight / BOARD_ROW_HEIGHT_PX);
    const rawStartIndex = Math.floor(boardScrollTop / BOARD_ROW_HEIGHT_PX);

    const startIndex = Math.max(0, rawStartIndex - BOARD_OVERSCAN_ROWS);
    const endIndex = Math.min(
      totalRows,
      rawStartIndex + visibleRowCount + BOARD_OVERSCAN_ROWS
    );

    const topSpacerHeight = startIndex * BOARD_ROW_HEIGHT_PX;
    const bottomSpacerHeight = Math.max(
      0,
      (totalRows - endIndex) * BOARD_ROW_HEIGHT_PX
    );

    return {
      startIndex,
      endIndex,
      topSpacerHeight,
      bottomSpacerHeight,
    };
  }, [progressiveWorkers.length, boardScrollTop, boardViewportHeight]);

  const viewportWorkers = useMemo(() => {
    return progressiveWorkers.slice(
      viewportWindow.startIndex,
      viewportWindow.endIndex
    );
  }, [progressiveWorkers, viewportWindow]);

  useEffect(() => {
    const scrollContainer = boardScrollRef.current;
    if (!scrollContainer) return;

    let isScrollFramePending = false;

    function clearPendingAutoLoad() {
      if (autoLoadTimeoutRef.current !== null) {
        window.clearTimeout(autoLoadTimeoutRef.current);
        autoLoadTimeoutRef.current = null;
      }
    }

    function updateViewportMetrics(container: HTMLDivElement) {
      setBoardScrollTop(container.scrollTop);
      setBoardViewportHeight(container.clientHeight);
    }

    function handleScroll() {
      const currentContainer = boardScrollRef.current;
      if (!currentContainer) return;

      if (!isScrollFramePending) {
        isScrollFramePending = true;

        window.requestAnimationFrame(() => {
          const latestContainer = boardScrollRef.current;
          if (latestContainer) {
            updateViewportMetrics(latestContainer);
          }
          isScrollFramePending = false;
        });
      }

      if (!hasMoreWorkers) {
        clearPendingAutoLoad();
        return;
      }

      if (isAutoLoadingMore) return;

      const distanceFromBottom =
        currentContainer.scrollHeight -
        currentContainer.scrollTop -
        currentContainer.clientHeight;

      if (distanceFromBottom > 240) {
        clearPendingAutoLoad();
        return;
      }

      if (autoLoadTimeoutRef.current !== null) return;

      autoLoadTimeoutRef.current = window.setTimeout(() => {
        setIsAutoLoadingMore(true);

        setVisibleWorkerCount((current) => {
          const next = Math.min(
            current + LOAD_MORE_WORKERS_STEP,
            visibleWorkers.length
          );
          return next;
        });

        setIsAutoLoadingMore(false);
        autoLoadTimeoutRef.current = null;
      }, 120);
    }

    updateViewportMetrics(scrollContainer);

    scrollContainer.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      scrollContainer.removeEventListener("scroll", handleScroll);
      clearPendingAutoLoad();
    };
  }, [hasMoreWorkers, isAutoLoadingMore, visibleWorkers.length]);

  const slotById = useMemo(() => {
    const map = new Map<string, JobSlot>();
    for (const s of mergedSlots) {
      map.set(s.id, s);
    }
    return map;
  }, [mergedSlots]);

const assignedSlots = useMemo(() => {
  if (!boardHydrated) return [];

  const filtered = baseAssignedSlots.filter((slot) => {
    if (selectedOutlet !== "all" && getOutletLabel(slot) !== selectedOutlet) {
      return false;
    }

    if (selectedZone !== "all") {
      const outletZone = getOutletZoneBySlot(slot, state.outlets);
      if (outletZone !== selectedZone) return false;
    }

    return true;
  });

  return filtered;
}, [baseAssignedSlots, selectedOutlet, selectedZone, boardHydrated, state.outlets]);

  const assignedSlotsIndex = useMemo(() => {
    if (!boardHydrated) return new Map<string, JobSlot[]>();
    const map = new Map<string, JobSlot[]>();

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      const slotDate = getString((slot as unknown as Record<string, unknown>)["date"]);
      const dayKey = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      if (!dayKey) continue;

      if (!workerId) continue;

      const key = `${workerId}__${dayKey}`;
      const current = map.get(key) ?? [];
      current.push(slot);
      map.set(key, current);
    }

    for (const [key, slots] of map.entries()) {
      map.set(key, sortAssignedSlots(slots));
    }

    return map;
  }, [assignedSlots, boardHydrated, weekStartIso]);

  const unassignedSlots = useMemo(() => {
    if (!openShiftHydrated) return [];

    return baseUnassignedSlots.filter((slot) => {
      if (selectedOutlet !== "all" && getOutletLabel(slot) !== selectedOutlet) {
        return false;
      }

      if (selectedZone !== "all") {
        const outletZone = getOutletZoneBySlot(slot, state.outlets);
        if (outletZone !== selectedZone) {
          return false;
        }
      }

      return true;
    });
  }, [
    openShiftHydrated,
    baseUnassignedSlots,
    selectedOutlet,
    selectedZone,
    state.outlets,
  ]);

  const dayLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const day of days) {
      map.set(day.key, day.label);
    }
    return map;
  }, [days]);

  const MAX_OPEN_SHIFTS_PER_DAY = 20;

  const limitedUnassignedSlots = useMemo(() => {
    if (!openShiftHydrated) return [];

    const byDay = new Map<string, JobSlot[]>();

    for (const day of days) {
      byDay.set(day.key, []);
    }

    for (const slot of unassignedSlots) {
      const slotDate = getString((slot as unknown as Record<string, unknown>)["date"]);
      const dayKey = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      const list = byDay.get(dayKey);

      if (!dayKey || !list) continue;
      if (list.length >= MAX_OPEN_SHIFTS_PER_DAY) continue;

      list.push(slot);
    }

    return days.flatMap((day) => byDay.get(day.key) ?? []);
  }, [openShiftHydrated, unassignedSlots, days, weekStartIso]);

  const unassignedSlotsByDay = useMemo(() => {
    if (!openShiftHydrated) return new Map<string, JobSlot[]>();

    const map = new Map<string, JobSlot[]>();

    for (const slot of limitedUnassignedSlots) {
      const slotDate = getString((slot as unknown as Record<string, unknown>)["date"]);
      const key = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(slot);
    }

    return map;
  }, [openShiftHydrated, limitedUnassignedSlots, weekStartIso]);

  const openShiftDayKeys = useMemo(() => {
    const keys = new Set<string>();

    for (const [dayKey, slots] of unassignedSlotsByDay.entries()) {
      if (slots.length > 0) {
        keys.add(dayKey);
      }
    }

    return keys;
  }, [unassignedSlotsByDay]);

  const assignedHoursByWorkerDayMap = useMemo(() => {
    const map = new Map<string, number>();

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      const slotDate = getString((slot as unknown as Record<string, unknown>)["date"]);
      const dayKey = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      if (!dayKey) continue;

      if (!workerId) continue;

      const key = `${workerId}__${dayKey}`;
      const current = map.get(key) ?? 0;
      map.set(key, current + getSlotDurationHours(slot));
    }

    return map;
  }, [assignedSlots, weekStartIso]);

  const workerDayEligibleCache = useMemo(() => {
    if (!openShiftHydrated) return new Map<string, JobSlot[]>();

    const map = new Map<string, JobSlot[]>();

    for (const worker of viewportWorkers) {
      for (const day of days) {
        const key = `${worker.id}__${day.key}`;

        // Skip days with no open shifts
        if (!openShiftDayKeys.has(day.key)) {
          map.set(key, []);
          continue;
        }

        // Skip expensive eligibility checks if worker already at max hours
        const assignedHoursForDay =
          assignedHoursByWorkerDayMap.get(`${worker.id}__${day.key}`) ?? 0;

        if (assignedHoursForDay >= MAX_HOURS_PER_DAY) {
          map.set(key, []);
          continue;
        }

        const slotsForDay = unassignedSlotsByDay.get(day.key) ?? [];

        if (!slotsForDay.length) {
          map.set(key, []);
          continue;
        }

        map.set(
          key,
          getEligibleOpenSlotsForWorkerDay({
            worker,
            dayKey: day.key,
            unassignedSlots: slotsForDay,
            assignedSlots,
            outlets: state.outlets,
            maxHoursPerDay: MAX_HOURS_PER_DAY,
          })
        );
      }
    }

    return map;
  }, [
    openShiftHydrated,
    viewportWorkers,
    days,
    openShiftDayKeys,
    unassignedSlotsByDay,
    assignedHoursByWorkerDayMap,
    assignedSlots,
    state.outlets,
  ]);

  const showOpenShifts = selectedStatus === "all" || selectedStatus === "open";
  const showAssignedBoard =
    selectedStatus === "all" || selectedStatus === "assigned";

  const aggregatedOpenShiftGroups = useMemo<OpenShiftGroup[]>(() => {
    if (!openShiftHydrated) return [];
    if (!showOpenShifts || !limitedUnassignedSlots.length) return [];

    return buildAggregatedOpenShiftGroups({
      visibleAssignedSlots: assignedSlots,
      visibleUnassignedSlots: limitedUnassignedSlots,
      days,
      dayLabelMap,
      weekStartIso,
    });
  }, [
    openShiftHydrated,
    showOpenShifts,
    assignedSlots,
    limitedUnassignedSlots,
    days,
    dayLabelMap,
    weekStartIso,
  ]);

  const workerHoursMap = useMemo(() => {
    const map = new Map<string, number>();

    for (const worker of viewportWorkers) {
      map.set(worker.id, 0);
    }

    const viewportWorkerSet = new Set(viewportWorkers.map((w) => w.id));

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      if (!workerId || !viewportWorkerSet.has(workerId)) continue;

      const current = map.get(workerId) ?? 0;
      map.set(workerId, current + getSlotDurationHours(slot));
    }

    return map;
  }, [assignedSlots, viewportWorkers]);

const assignedSlotsByWorker = useMemo(() => {
  const map = new Map<string, JobSlot[]>();
  const viewportWorkerSet = new Set(viewportWorkers.map((worker) => worker.id));

  for (const slot of assignedSlots) {
    const workerId = getResolvedAssignedWorkerId(slot);
    if (!workerId || !viewportWorkerSet.has(workerId)) continue;

    const current = map.get(workerId) ?? [];
    current.push(slot);
    map.set(workerId, current);
  }

  for (const [workerId, slots] of map.entries()) {
    const sortedSlots = [...slots].sort((a, b) => {
      const aDate = getString(
        (a as unknown as Record<string, unknown>)["date"]
      );
      const bDate = getString(
        (b as unknown as Record<string, unknown>)["date"]
      );

      if (aDate !== bDate) return aDate.localeCompare(bDate);

      const aStart = getString(
        (a as unknown as Record<string, unknown>)["start"]
      );
      const bStart = getString(
        (b as unknown as Record<string, unknown>)["start"]
      );

      return aStart.localeCompare(bStart);
    });

    map.set(workerId, sortedSlots);
  }

  return map;
}, [assignedSlots, viewportWorkers]);

  const pickerSlot = useMemo(() => {
    if (!pickerSlotId) return null;
    return slotById.get(pickerSlotId) ?? null;
  }, [pickerSlotId, slotById]);

  const pickerCurrentWorker = useMemo(() => {
    if (!pickerSlot) return null;

    const assignedWorkerId = getResolvedAssignedWorkerId(pickerSlot);
    if (!assignedWorkerId) return null;

    return state.workers.find((worker) => worker.id === assignedWorkerId) ?? null;
  }, [pickerSlot, state.workers]);

  const pickerDispatch = useMemo(() => {
    if (!pickerSlot) return null;

    const slotDispatchView = getSlotDispatchViewFromBoard(pickerSlot);

    return {
      slot_id: pickerSlot.id,
      display_state: slotDispatchView.display_state,
      blocked_reason: slotDispatchView.blocked_reason ?? undefined,
      allowed_actions: slotDispatchView.allowed_actions,
    };
  }, [pickerSlot]);

  const cellAssignWorker = useMemo(() => {
    if (!cellAssignTarget) return null;
    return visibleWorkers.find((worker) => worker.id === cellAssignTarget.workerId) ?? null;
  }, [cellAssignTarget, visibleWorkers]);

  const cellAssignEligibleSlots = useMemo(() => {
    if (!cellAssignTarget || !cellAssignWorker) return [];

    const key = `${cellAssignWorker.id}__${cellAssignTarget.dayKey}`;
    return workerDayEligibleCache.get(key) ?? [];
  }, [cellAssignTarget, cellAssignWorker, workerDayEligibleCache]);

  const cellAssignEligibleItems = useMemo(() => {
    if (!cellAssignTarget) return [];

    return buildAggregatedOpenShiftCardsForDay({
      assignedSlots,
      eligibleOpenSlots: cellAssignEligibleSlots,
      dayKey: cellAssignTarget.dayKey,
      dayLabel: dayLabelMap.get(cellAssignTarget.dayKey) || cellAssignTarget.dayKey,
      weekStartIso,
    });
  }, [
    cellAssignTarget,
    assignedSlots,
    cellAssignEligibleSlots,
    dayLabelMap,
    weekStartIso,
  ]);

  const effectivePolicy = useMemo(
    () => ({
      ...policy,
      max_daily_hours: 12,
      enforce_trained_outlet: false,
    }),
    [policy]
  );

  const showUnassignDropHint = activeDragType === "slot-card";
  const canUnassignDrop = activeDragType === "slot-card";

  const openShiftsPanelContent = (
    <SchedulerOpenShiftsContent
      showOpenShifts={showOpenShifts}
      groups={aggregatedOpenShiftGroups}
      canUnassignDrop={canUnassignDrop}
      showUnassignDropHint={showUnassignDropHint}
      onAssignClick={(slotId, dayKey) => {
        if (onOpenShiftFocus) {
          onOpenShiftFocus(slotId, dayKey);
          return;
        }
        setPickerSlotId(slotId);
      }}
      enableDrag
      showInstructionBanner
      emptyMessage={t("scheduler.boardUI.empty.noShifts")}
    />
  );

  function shouldRequireOverrideConfirmation(
    validation: ManualVsAutoValidationResult
  ): boolean {
    return (
      validation.overrideLevel === "medium_risk_override" ||
      validation.overrideLevel === "high_risk_override"
    );
  }

  function handleConfirmOverride() {
    if (!confirmState.payload) return;

    logSchedulerGovernanceEvent({
      ...confirmState.payload.governanceEvent,
      status: "confirmed",
    });

    confirmState.payload.onConfirmAction();

    setConfirmState({ open: false });
  }

  function handleCancelOverride() {
    if (confirmState.payload) {
      logSchedulerGovernanceEvent({
        ...confirmState.payload.governanceEvent,
        status: "cancelled",
        cancelled: true,
      });
    }

    setConfirmState({ open: false });
  }

  function handleGovernedManualAssign(args: {
    slotId: string;
    workerId: string | null;
    validation: ManualVsAutoValidationResult;
    source: "replace_drawer";
  }): boolean {
    const { slotId, workerId, validation, source } = args;

    const governanceEvent: SchedulerGovernanceEvent = {
      kind: "scheduler_manual_override_review_v1",
      source,
      slotId,
      selectedWorkerId: workerId,
      overrideLevel: validation.overrideLevel,
      summary: validation.summary,
      bestMatchWorkerId: validation.bestMatchWorkerId ?? null,
      isValidated: validation.isValidated,
      status: "review_open",
      timestamp: new Date().toISOString(),
    };

    logSchedulerGovernanceEvent(governanceEvent);

    if (shouldRequireOverrideConfirmation(validation)) {
      setConfirmState({
        open: true,
        payload: {
          type: "replace_assign",
          slotId,
          workerId,
          validation,
          governanceEvent,
          onConfirmAction: () => {
            onManualAssign(slotId, workerId);
          },
        },
      });

      return false;
    }

    onManualAssign(slotId, workerId);
    return true;
  }

  function handleGovernedOpenShiftAssign(args: {
    slotId: string;
    workerId: string;
    source: "assign_open_shift_drawer" | "drag_open_shift";
  }): boolean {
    const { slotId, workerId, source } = args;

    const slot = slotById.get(slotId) ?? null;
    if (!slot) {
      return false;
    }

    const validation = validateManualVsAutoAssignment({
      slot,
      slots: state.slots,
      workers: state.workers,
      outlets: state.outlets,
      policy: effectivePolicy,
      selectedWorkerId: workerId,
    });

    const governanceEvent: SchedulerGovernanceEvent = {
      kind: "scheduler_manual_override_review_v1",
      source,
      slotId,
      selectedWorkerId: workerId,
      overrideLevel: validation.overrideLevel,
      summary: validation.summary,
      bestMatchWorkerId: validation.bestMatchWorkerId ?? null,
      isValidated: validation.isValidated,
      status: "review_open",
      timestamp: new Date().toISOString(),
    };

    logSchedulerGovernanceEvent(governanceEvent);

    if (shouldRequireOverrideConfirmation(validation)) {
      setConfirmState({
        open: true,
        payload: {
          type: source === "drag_open_shift" ? "drag_open_shift" : "open_shift_assign",
          slotId,
          workerId,
          validation,
          governanceEvent,
          onConfirmAction: () => {
            onManualAssign(slotId, workerId);
          },
        },
      });

      return false;
    }

    onManualAssign(slotId, workerId);
    return true;
  }

  function handleGovernedBoardMoveOrSwap(args: {
    slotId: string;
    targetWorkerId: string;
    targetDayKey: string;
    source: "drag_assigned_swap";
  }): boolean {
    const { slotId, targetWorkerId, targetDayKey, source } = args;

    const slot = slotById.get(slotId) ?? null;
    if (!slot) {
      return false;
    }

    const validation = validateManualVsAutoAssignment({
      slot,
      slots: state.slots,
      workers: state.workers,
      outlets: state.outlets,
      policy: effectivePolicy,
      selectedWorkerId: targetWorkerId,
    });

    const governanceEvent: SchedulerGovernanceEvent = {
      kind: "scheduler_manual_override_review_v1",
      source,
      slotId,
      selectedWorkerId: targetWorkerId,
      targetDayKey,
      overrideLevel: validation.overrideLevel,
      summary: validation.summary,
      bestMatchWorkerId: validation.bestMatchWorkerId ?? null,
      isValidated: validation.isValidated,
      status: "review_open",
      timestamp: new Date().toISOString(),
    };

    logSchedulerGovernanceEvent(governanceEvent);

    if (shouldRequireOverrideConfirmation(validation)) {
      setConfirmState({
        open: true,
        payload: {
          type: "drag_assigned_swap",
          slotId,
          workerId: targetWorkerId,
          targetDayKey,
          validation,
          governanceEvent,
          onConfirmAction: () => {
            onBoardMoveOrSwap(slotId, targetWorkerId, targetDayKey);
          },
        },
      });

      return false;
    }

    onBoardMoveOrSwap(slotId, targetWorkerId, targetDayKey);
    return true;
  }

  function openQuickCreate(
    worker: SchedulerState["workers"][number],
    dayKey: string
  ) {
    setQuickCreateTarget({
      workerId: worker.id,
      workerName: `${getWorkerDisplayLabel(worker)} — ${getWorkerPersonName(worker)}`,
      dateKey: dayKey,
    });

    setQuickCreateDraft(createEmptyQuickCreateDraft());
    setQuickAddOutletQuery("");
    setQuickAddError("");
    setQuickAddFieldErrors({});
    setQuickCreateOpen(true);
  }

  function handleDragStart(event: DragStartEvent) {
    const data = event.active.data.current as BoardDragData | undefined;
    if (!data) return;
    setActiveDragDayKey(data.dayKey ?? null);
    setActiveDragType(data.type);
    setActiveDragSlotId(data.slotId ?? null);
  }

  function handleDragCancel(_event: DragCancelEvent) {
    setActiveDragDayKey(null);
    setActiveDragType(null);
    setActiveDragSlotId(null);
  }

  function validateQuickCreateDraft(
    draft: QuickAddDraft
  ): {
    valid: boolean;
    fieldErrors: QuickAddFieldErrors;
    summaryError: string;
  } {
    const fieldErrors: QuickAddFieldErrors = {};

    if (!draft.startTime) {
      fieldErrors.start = t("scheduler.quickAdd.validationStartRequired");
    }

    if (!draft.endTime) {
      fieldErrors.end = t("scheduler.quickAdd.validationEndRequired");
    }

    if (
      draft.startTime &&
      draft.endTime &&
      draft.startTime >= draft.endTime
    ) {
      fieldErrors.end = t("scheduler.quickAdd.validationEndAfterStart");
    }

    if (draft.mode === "shift" && !draft.locationId.trim()) {
      fieldErrors.outlet = t("scheduler.quickAdd.validationOutletRequiredForShift");
    }

    const valid = Object.keys(fieldErrors).length === 0;

    return {
      valid,
      fieldErrors,
      summaryError: valid
        ? ""
        : t("scheduler.quickAdd.validationRequiredSummary"),
    };
  }

  async function handleQuickCreateSave() {
    if (!quickCreateTarget) return;

    setQuickAddError("");

    const validation = validateQuickCreateDraft(quickCreateDraft);
    setQuickAddFieldErrors(validation.fieldErrors);

    if (!validation.valid) {
      setQuickAddError(validation.summaryError);
      return;
    }

    const mode = quickCreateDraft.mode;
    const locationId = quickCreateDraft.locationId.trim();
    const startTime = quickCreateDraft.startTime.trim();
    const endTime = quickCreateDraft.endTime.trim();
    const remarks = quickCreateDraft.remarks.trim();

    const worker = state.workers.find(
      (item) => item.id === quickCreateTarget.workerId
    );
    if (!worker) return;

    const slotDate = getBoardDateIso(weekStartIso, quickCreateTarget.dateKey);
    const isOffMode = mode === "off";
    const isDisciplineIssue = mode === "discipline_issue";

    const effectiveLocationId = isOffMode
      ? "OFF"
      : isDisciplineIssue
        ? "DISCIPLINE_ISSUE"
        : locationId;

    const outlet =
      state.outlets.find((item) => {
        const record = item as unknown as Record<string, unknown>;
        const id = getString(record["id"]).trim();
        const name = getString(record["name"]).trim();

        return id === effectiveLocationId || name === effectiveLocationId;
      }) ?? null;

    const outletRecord = outlet as unknown as Record<string, unknown> | null;

    try {
      setQuickCreateSaving(true);

      const result = await quickAddSchedulerApi({
        tenant_id:
          getString((state as unknown as Record<string, unknown>)["tenant_id"]) ||
          "infinix",
        date: slotDate,
        worker_id: quickCreateTarget.workerId,
        worker_name: getWorkerPersonName(worker),
        worker_label: `${quickCreateTarget.workerId} — ${getWorkerPersonName(worker)}`,
        worker_phone: "",
        mode,
        outlet_id:
          mode === "shift"
            ? outletRecord
              ? getString(outletRecord["id"])
              : effectiveLocationId
            : undefined,
        outlet_name:
          mode === "shift"
            ? outletRecord
              ? getString(outletRecord["name"])
              : effectiveLocationId
            : undefined,
        start: startTime,
        end: endTime,
        remarks: remarks || undefined,
      });

      if (!result.ok || !result.item) {
        console.error("[scheduler][quick-add] failed", result);
        setQuickAddError(
          typeof result.reason === "string" && result.reason.trim()
            ? result.reason
            : t("scheduler.quickAdd.validationSaveFailed")
        );
        return;
      }

      const normalizedBoardStatus =
        result.item.status === "discipline_issue"
          ? "ASSIGNED"
          : result.item.status.toUpperCase();

      const newSlot = {
        id: result.item.id,
        slot_id: result.item.slot_id,
        date: result.item.date,
        dow: result.item.dow as DayOfWeek,
        start: result.item.start,
        end: result.item.end,
        shift: result.item.shift,
        status: normalizedBoardStatus,
        assigned_worker_id: result.item.worker_id,
        assigned_worker_name: result.item.worker_name,
        assigned_worker_label: result.item.worker_label,
        outlet_id: result.item.outlet_id,
        outlet_name: result.item.outlet_name,
        remarks: result.item.remarks ?? "",
        source: result.item.source ?? "QUICK_ADD",
      } as unknown as JobSlot;

      setQuickCreatedSlots((current) => {
        const withoutSameId = current.filter((slot) => slot.id !== newSlot.id);
        return [...withoutSameId, newSlot];
      });

      setQuickCreateOpen(false);
      setQuickCreateTarget(null);
      setQuickCreateDraft(createEmptyQuickCreateDraft());
      setQuickAddOutletQuery("");
      setQuickAddError("");
      setQuickAddFieldErrors({});
    } catch (error) {
      console.error("[scheduler][quick-add] request error", error);
      setQuickAddError(t("scheduler.quickAdd.validationSaveFailed"));
    } finally {
      setQuickCreateSaving(false);
    }
  }

  function normalizeCopiedApiItemToBoardSlot(item: {
    id: string;
    slot_id: string;
    date: string;
    dow: number;
    start: string;
    end: string;
    shift: string;
    status: string;
    outlet_id: string;
    outlet_name: string;
    worker_id: string;
    worker_name: string;
    worker_label: string;
    remarks?: string;
    source?: string;
  }): JobSlot {
    const normalizedBoardStatus =
      item.status === "discipline_issue"
        ? "ASSIGNED"
        : item.status.toUpperCase();

    return {
      id: item.id,
      slot_id: item.slot_id,
      date: item.date,
      dow: item.dow as DayOfWeek,
      start: item.start,
      end: item.end,
      shift: item.shift,
      status: normalizedBoardStatus,
      assigned_worker_id: item.worker_id,
      assigned_worker_name: item.worker_name,
      assigned_worker_label: item.worker_label,
      outlet_id: item.outlet_id,
      outlet_name: item.outlet_name,
      remarks: item.remarks ?? "",
      source: item.source ?? "COPY_WEEK",
    } as unknown as JobSlot;
  }

  function getTenantId(): string {
    return (
      getString((state as unknown as Record<string, unknown>)["tenant_id"]) ||
      "infinix"
    );
  }

  function showCopyFeedback(
    message: string,
    tone: "success" | "warning" | "error" = "success",
    kind: "copy" | "delete" | "undo" | "other" = "other"
  ) {
    setCopyWeekMessage(message);
    setCopyWeekMessageTone(tone);
    setCopyWeekMessageKind(kind);
  }

  function mergeInjectedSlots(slots: JobSlot[]) {
    if (!slots.length) return;

    const restoredIds = new Set<string>();

    for (const slot of slots) {
      const record = slot as unknown as Record<string, unknown>;
      const id = getString(record["id"]);
      const slotId = getString(record["slot_id"]);

      if (id) restoredIds.add(id);
      if (slotId) restoredIds.add(slotId);
    }

    setHiddenDeletedSlotIds((current) =>
      current.filter((id) => !restoredIds.has(id))
    );

    setQuickCreatedSlots((current) => {
      const map = new Map<string, JobSlot>();

      for (const slot of current) {
        map.set(slot.id, slot);
      }

      for (const slot of slots) {
        map.set(slot.id, slot);
      }

      return Array.from(map.values());
    });
  }

  async function runCopyPreviousWeek(workerId: string) {
    const result = await copyPreviousWeekSchedulerApi({
      tenant_id: getTenantId(),
      worker_id: workerId,
      target_week_start: weekStartIso,
    });

    if (!result.ok) {
      return {
        ok: false as const,
        copied: 0,
        skipped: 0,
        slots: [] as JobSlot[],
        reason:
          typeof result.reason === "string" && result.reason.trim()
            ? result.reason
            : t("scheduler.copyPrevWeekFailed"),
      };
    }

    const copiedItems = Array.isArray(result.items) ? result.items : [];
    const slots = copiedItems.map(normalizeCopiedApiItemToBoardSlot);

    return {
      ok: true as const,
      copied: result.copied ?? 0,
      skipped: result.skipped ?? 0,
      slots,
      reason: "",
    };
  }

  async function handleDeleteSlot(slotId: string) {
    const confirmed =
      typeof window === "undefined"
        ? true
        : window.confirm(t("scheduler.deleteSlotConfirm"));

    if (!confirmed) {
      return;
    }

    try {
      setDeletingSlotIds((current) =>
        current.includes(slotId) ? current : [...current, slotId]
      );

      const tenantId = getTenantId();

      const result = await deleteSlotSchedulerApi({
        tenant_id: tenantId,
        slot_id: slotId,
        actor: "user",
        delete_reason: "manual_delete",
        start_date: weekStartIso,
        end_date: getBoardDateIso(weekStartIso, "6"),
      });

      if (!result.ok) {
        showCopyFeedback(
          typeof result.reason === "string" && result.reason.trim()
            ? result.reason
            : t("scheduler.deleteSlotFailed"),
          "error",
          "delete"
        );
        return;
      }

      setHiddenDeletedSlotIds((current) => {
        const next = new Set(current);
        next.add(slotId);
        return Array.from(next);
      });

      setQuickCreatedSlots((current) =>
        current.filter((slot) => {
          const record = slot as unknown as Record<string, unknown>;
          const id = getString(record["id"]);
          const sid = getString(record["slot_id"]);
          return id !== slotId && sid !== slotId;
        })
      );

      showCopyFeedback(t("scheduler.deleteSlotSuccess"), "success", "delete");
      setLastCopiedSlotIds([]);
    } catch (error) {
      console.error("[scheduler][delete-slot] request error", error);
      showCopyFeedback(t("scheduler.deleteSlotFailed"), "error", "delete");
    } finally {
      setDeletingSlotIds((current) => current.filter((id) => id !== slotId));
    }
  }

  async function handleCopyPreviousWeek(
    worker: SchedulerState["workers"][number]
  ) {
    try {
      setCopyingWorkerId(worker.id);
      setWorkerCopyProgress({
        workerId: worker.id,
        workerLabel: getWorkerDisplayLabel(worker),
        current: 0,
        total: 1,
      });
      setLastCopiedSlotIds([]);
      showCopyFeedback("", "success", "copy");

      const result = await runCopyPreviousWeek(worker.id);
      setWorkerCopyProgress({
        workerId: worker.id,
        workerLabel: getWorkerDisplayLabel(worker),
        current: 1,
        total: 1,
      });

      if (!result.ok) {
        showCopyFeedback(result.reason, "error", "copy");
        return;
      }

      mergeInjectedSlots(result.slots);
      setLastCopiedSlotIds(result.slots.map((slot) => slot.id));

      if (result.copied > 0) {
        showCopyFeedback(
          `${getWorkerDisplayLabel(worker)} • ${result.copied} ${t("scheduler.copyWorkerSuccess")}${result.skipped > 0
            ? ` • ${result.skipped} ${t("scheduler.copyWorkerSkippedCount")}`
            : ""
          }`,
          "success",
          "copy"
        );
        return;
      }

      if (result.skipped > 0) {
        showCopyFeedback(
          `${getWorkerDisplayLabel(worker)} • ${t("scheduler.copyWorkerSkipped")} (${result.skipped})`,
          "warning",
          "copy"
        );
        return;
      }

      showCopyFeedback(
        `${getWorkerDisplayLabel(worker)} • ${t("scheduler.copyWorkerNothing")}`,
        "warning",
        "copy"
      );
    } catch (error) {
      console.error("[scheduler][copy-previous-week] request error", error);
      showCopyFeedback(t("scheduler.copyPrevWeekFailed"), "error", "copy");
    } finally {
      setCopyingWorkerId(null);
      setWorkerCopyProgress(null);
    }
  }

  async function handleCopyAllWorkers() {
    if (bulkCopying) return;

    const workersToCopy = visibleWorkers;
    if (!workersToCopy.length) {
      showCopyFeedback(t("scheduler.copyAllNoWorkers"), "warning", "copy");
      return;
    }

    try {
      setBulkCopying(true);
      setBulkCopyProgress({ current: 0, total: workersToCopy.length });
      setLastCopiedSlotIds([]);
      showCopyFeedback("", "success", "copy");

      let copied = 0;
      let skipped = 0;
      let failed = 0;
      const collectedSlots: JobSlot[] = [];

      for (let index = 0; index < workersToCopy.length; index += 1) {
        const worker = workersToCopy[index];

        setBulkCopyProgress({
          current: index + 1,
          total: workersToCopy.length,
        });

        try {
          const result = await runCopyPreviousWeek(worker.id);

          if (!result.ok) {
            failed += 1;
            continue;
          }

          copied += result.copied;
          skipped += result.skipped;
          collectedSlots.push(...result.slots);
        } catch (error) {
          console.error("[scheduler][bulk-copy] worker failed", {
            workerId: worker.id,
            error,
          });
          failed += 1;
        }
      }

      mergeInjectedSlots(collectedSlots);
      setLastCopiedSlotIds(collectedSlots.map((slot) => slot.id));

      if (copied > 0) {
        showCopyFeedback(
          `${t("scheduler.copyAllSuccess")} • ${copied} • ${skipped}${failed > 0 ? ` • ${failed}` : ""
          }`,
          failed > 0 ? "warning" : "success",
          "copy"
        );
        return;
      }

      if (skipped > 0) {
        showCopyFeedback(
          `${t("scheduler.copyAllSkipped")} • ${skipped}`,
          "warning",
          "copy"
        );
        return;
      }

      if (failed > 0) {
        showCopyFeedback(
          `${t("scheduler.copyAllPartial")} • ${failed}`,
          "error",
          "copy"
        );
        return;
      }

      showCopyFeedback(t("scheduler.copyAllNothing"), "warning", "copy");
    } catch (error) {
      console.error("[scheduler][bulk-copy] request error", error);
      showCopyFeedback(t("scheduler.copyAllFailed"), "error", "copy");
    } finally {
      setBulkCopying(false);
      setBulkCopyProgress(null);
    }
  }

  async function handleUndoLastCopy() {
    if (undoCopyLoading) return;
    if (!lastCopiedSlotIds.length) return;

    try {
      setUndoCopyLoading(true);
      setUndoProgress({
        current: 0,
        total: lastCopiedSlotIds.length,
      });

      const tenantId = getTenantId();
      const nextHiddenIds = new Set<string>();

      for (let index = 0; index < lastCopiedSlotIds.length; index += 1) {
        const slotId = lastCopiedSlotIds[index];

        setUndoProgress({
          current: index + 1,
          total: lastCopiedSlotIds.length,
        });

        try {
          const result = await deleteSlotSchedulerApi({
            tenant_id: tenantId,
            slot_id: slotId,
            actor: "user",
            delete_reason: "undo_copy_previous_week",
            start_date: weekStartIso,
            end_date: getBoardDateIso(weekStartIso, "6"),
          });

          if (result.ok) {
            nextHiddenIds.add(slotId);
          }
        } catch (error) {
          console.error("[scheduler][undo-copy] slot rollback failed", {
            slotId,
            error,
          });
        }
      }

      if (nextHiddenIds.size > 0) {
        setHiddenDeletedSlotIds((current) => {
          const merged = new Set(current);
          for (const id of nextHiddenIds) {
            merged.add(id);
          }
          return Array.from(merged);
        });

        setQuickCreatedSlots((current) =>
          current.filter((slot) => {
            const record = slot as unknown as Record<string, unknown>;
            const id = getString(record["id"]);
            const sid = getString(record["slot_id"]);
            return !nextHiddenIds.has(id) && !nextHiddenIds.has(sid);
          })
        );
      }

      const failedIds = lastCopiedSlotIds.filter(
        (slotId) => !nextHiddenIds.has(slotId)
      );

      if (nextHiddenIds.size > 0 && failedIds.length === 0) {
        showCopyFeedback(t("scheduler.undoSuccess"), "success", "undo");
      } else if (nextHiddenIds.size > 0 && failedIds.length > 0) {
        showCopyFeedback(
          `${t("scheduler.undoPartial")} • ${nextHiddenIds.size} • ${failedIds.length}`,
          "warning",
          "undo"
        );
      } else {
        showCopyFeedback(t("scheduler.undoFailed"), "error", "undo");
      }

      setLastCopiedSlotIds(failedIds);
    } catch (error) {
      console.error("[scheduler][undo-copy] request error", error);
      showCopyFeedback(t("scheduler.undoFailed"), "error", "undo");
    } finally {
      setUndoCopyLoading(false);
      setUndoProgress(null);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const activeData = event.active.data.current as BoardDragData | undefined;
    const overData = event.over?.data.current as BoardDropData | undefined;

    setActiveDragDayKey(null);
    setActiveDragType(null);
    setActiveDragSlotId(null);

    if (!activeData || !overData) return;

    if (activeData.type === "unassigned-slot" && overData.type === "board-cell") {
      if (activeData.dayKey !== overData.targetDayKey) return;

      const targetWorker =
        visibleWorkers.find((worker) => worker.id === overData.targetWorkerId) ?? null;

      const candidateSlot =
        state.slots.find((slot) => slot.id === activeData.slotId) ?? null;

      if (!targetWorker || !candidateSlot) return;

      const canAssign = canAssignWorkerToSlot({
        worker: targetWorker,
        dayKey: overData.targetDayKey,
        candidateSlot,
        assignedSlots,
        outlets: state.outlets,
        maxHoursPerDay: MAX_HOURS_PER_DAY,
      });

      if (!canAssign) return;

      const applied = handleGovernedOpenShiftAssign({
        slotId: activeData.slotId,
        workerId: overData.targetWorkerId,
        source: "drag_open_shift",
      });

      if (!applied) {
        return;
      }

      return;
    }

    if (activeData.type === "slot-card" && overData.type === "open-shifts-dropzone") {
      onManualAssign(activeData.slotId, null);
      return;
    }

    if (activeData.type === "slot-card" && overData.type === "board-cell") {
      if (activeData.dayKey !== overData.targetDayKey) return;

      handleGovernedBoardMoveOrSwap({
        slotId: activeData.slotId,
        targetWorkerId: overData.targetWorkerId,
        targetDayKey: overData.targetDayKey,
        source: "drag_assigned_swap",
      });
    }
  }

  function toLocalIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function applyQuickAddDuration(durationHours: number) {
    if (!quickCreateDraft.startTime) {
      setQuickAddError(t("scheduler.quickAdd.validationStartRequired"));
      return;
    }

    const suggestedEndTime = addHoursToTimeOption(
      quickCreateDraft.startTime,
      durationHours
    );

    if (!suggestedEndTime) {
      setQuickAddError(t("scheduler.quickAdd.validationEndRequired"));
      return;
    }

    setQuickAddError("");
    setQuickAddFieldErrors((current) => ({
      ...current,
      end: undefined,
    }));

    setQuickCreateDraft((current) => ({
      ...current,
      endTime: suggestedEndTime,
    }));
  }

  const quickCreateDateIso = quickCreateTarget
    ? getBoardDateIso(weekStartIso, quickCreateTarget.dateKey)
    : "";

  const quickAddEndTimeOptions = useMemo(() => {
    return getEndTimeOptionsAfter(quickCreateDraft.startTime);
  }, [quickCreateDraft.startTime]);

  const quickCreateOutletOptions = useMemo(() => {
    const specialOptions = [
      { id: "OFF", name: t("scheduler.quickAddSpecialOff") },
      {
        id: "DISCIPLINE_ISSUE",
        name: t("scheduler.quickAddSpecialDisciplineIssue"),
      },
    ];

    const outletOptions = state.outlets.map((item) => {
      const record = item as unknown as Record<string, unknown>;
      return {
        id: getString(record["id"]).trim(),
        name: getString(record["name"]).trim(),
      };
    });

    return [...specialOptions, ...outletOptions].filter(
      (item, index, array) =>
        !!item.id &&
        array.findIndex((candidate) => candidate.id === item.id) === index
    );
  }, [state.outlets, t]);

  const filteredOutletOptions = useMemo(() => {
    const keyword = quickAddOutletQuery.trim().toLowerCase();
    if (!keyword) return quickCreateOutletOptions;

    return quickCreateOutletOptions.filter((item) => {
      const text = `${item.id} ${item.name}`.toLowerCase();
      return text.includes(keyword);
    });
  }, [quickCreateOutletOptions, quickAddOutletQuery]);

  async function handleNotifySlot(
    slotId: string,
    options?: { phoneOverride?: string }
  ): Promise<{ ok: boolean; reason?: string }> {
    const slot = slotById.get(slotId) ?? null;

    if (!slot) {
      return {
        ok: false,
        reason: "Slot not found",
      };
    }

    const dispatchView = getSlotDispatchViewFromBoard(slot);

    if (!dispatchView.allowed_actions.includes("notify")) {
      return {
        ok: false,
        reason: dispatchView.blocked_reason || "Notify unavailable",
      };
    }

    return await onNotifySlot(slotId, options);
  }

  async function handleRespondWorkerSlotsGuarded(
    slotIds: string[],
    action: "accepted" | "rejected"
  ): Promise<{ ok: boolean; reason?: string }> {
    const normalizedSlotIds = Array.from(
      new Set(slotIds.map((id) => id.trim()).filter(Boolean))
    );

    if (!normalizedSlotIds.length) {
      return { ok: false, reason: "No slot ids provided" };
    }

    for (const slotId of normalizedSlotIds) {
      const slot = slotById.get(slotId);
      if (!slot) {
        return { ok: false, reason: "Slot not found" };
      }

      const dispatchView = getSlotDispatchViewFromBoard(slot);
      const canProceed =
        action === "accepted"
          ? dispatchView.allowed_actions.includes("accept")
          : dispatchView.allowed_actions.includes("reject");

      if (!canProceed) {
        return {
          ok: false,
          reason: dispatchView.blocked_reason || "Action unavailable",
        };
      }
    }

    setRespondingSlotIds((current) => {
      const next = new Set(current);
      for (const slotId of normalizedSlotIds) {
        next.add(slotId);
      }
      return Array.from(next);
    });

    try {
      return await onRespondWorkerSlots(normalizedSlotIds, action);
    } finally {
      setRespondingSlotIds((current) =>
        current.filter((id) => !normalizedSlotIds.includes(id))
      );
    }
  }
const boardLoadingContent = (
  <div className="flex flex-1 min-h-0 flex-col overflow-hidden h-full rounded-[22px] border border-slate-200/70 dark:border-slate-800/80 bg-white/92 dark:bg-slate-950/90 shadow-[0_12px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm">
    <div className="grid min-w-[1180px]" style={{ gridTemplateColumns: `240px repeat(${days.length}, minmax(140px, 1fr))` }}>
      <div className="sticky left-0 top-0 z-[90] border-b border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {t("scheduler.boardUI.worker")}
      </div>

      {days.map((day) => (
        <div
          key={day.key}
          className="sticky top-0 z-[80] border-b border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-3 text-center"
        >
          <div className="text-sm font-semibold text-slate-400">{day.label}</div>
          <div className="mt-0.5 text-[11px] text-slate-300 dark:text-slate-600">
            {day.dateLabel || "—"}
          </div>
        </div>
      ))}

      {Array.from({ length: 5 }).map((_, index) => (
        <React.Fragment key={`skeleton-row-${index}`}>
          <div className="sticky left-0 z-[70] border-b border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3">
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-2 h-2.5 w-32 rounded bg-slate-100 dark:bg-slate-900" />
            <div className="mt-3 h-5 w-20 rounded-full bg-slate-100 dark:bg-slate-900" />
          </div>

          {days.map((day) => (
            <div
              key={`skeleton-cell-${index}-${day.key}`}
              className="min-h-[180px] border-b border-r border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/60 p-3"
            >
              <div className="space-y-2">
                <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-900" />
                <div className="h-10 rounded-2xl bg-slate-50 dark:bg-slate-900/60" />
              </div>
            </div>
          ))}
        </React.Fragment>
      ))}
    </div>
  </div>
);

const boardContent = (
  <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
          <div className="shrink-0 mb-3 px-4 py-3 flex flex-col gap-3 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 bg-white/85 dark:bg-slate-950/80 backdrop-blur-2xl shadow-[0_12px_40px_rgba(15,23,42,0.12)] supports-[backdrop-filter]:bg-white/70 dark:supports-[backdrop-filter]:bg-slate-950/70">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                    <button
                      type="button"
                      onClick={() => {
                        if (!startDate) return;

                        const d = new Date(`${startDate}T12:00:00`);
                        d.setDate(d.getDate() - 7);

                        const start = new Date(d);
                        const end = new Date(d);
                        end.setDate(end.getDate() + 6);

                        onDateRangeChange?.(
                          toLocalIsoDate(start),
                          toLocalIsoDate(end)
                        );
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 transition-all duration-150 hover:-translate-y-0.5 hover:bg-slate-100 hover:text-slate-700 active:translate-y-0 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      aria-label={t("scheduler.navigation.previousWeek")}
                      title={t("scheduler.navigation.previousWeek")}
                    >
                      ←
                    </button>

                    <div className="origin-left scale-[0.96]">
                      <SchedulerDateRangePicker
                        startDate={startDate || ""}
                        endDate={endDate || ""}
                        onChange={(nextStart, nextEnd) => {
                          onDateRangeChange?.(nextStart, nextEnd);
                        }}
                        variant="default"
                        presetMode="weekly"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!startDate) return;

                        const d = new Date(`${startDate}T12:00:00`);
                        d.setDate(d.getDate() + 7);

                        const start = new Date(d);
                        const end = new Date(d);
                        end.setDate(end.getDate() + 6);

                        onDateRangeChange?.(
                          toLocalIsoDate(start),
                          toLocalIsoDate(end)
                        );
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 transition-all duration-150 hover:-translate-y-0.5 hover:bg-slate-100 hover:text-slate-700 active:translate-y-0 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      aria-label={t("scheduler.navigation.nextWeek")}
                      title={t("scheduler.navigation.nextWeek")}
                    >
                      →
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const today = new Date();
                        const jsDay = today.getDay();

                        const offset = jsDay === 0 ? -6 : 1 - jsDay;

                        const monday = new Date(today);
                        monday.setHours(12, 0, 0, 0);
                        monday.setDate(today.getDate() + offset);

                        const sunday = new Date(monday);
                        sunday.setDate(monday.getDate() + 6);

                        onDateRangeChange?.(
                          toLocalIsoDate(monday),
                          toLocalIsoDate(sunday)
                        );
                      }}
                      className="ml-1 inline-flex h-8 items-center rounded-xl bg-blue-50 px-3 text-xs font-semibold text-blue-700 transition-all duration-150 hover:-translate-y-0.5 hover:bg-blue-100 active:translate-y-0 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50"
                    >
                      {t("scheduler.navigation.thisWeek")}
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyAllWorkers}
                      disabled={bulkCopying || copyingWorkerId !== null}
                      className={[
                        "inline-flex h-8 items-center rounded-xl px-3 text-xs font-semibold transition-all duration-150",
                        bulkCopying || copyingWorkerId !== null
                          ? "cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                          : "bg-emerald-50 text-emerald-700 hover:-translate-y-0.5 hover:bg-emerald-100 active:translate-y-0 dark:bg-emerald-950/30 dark:text-emerald-300 dark:hover:bg-emerald-950/50",
                      ].join(" ")}
                    >
                      {bulkCopying
                        ? `⏳ ${t("scheduler.copyPrevWeekAllLoading")}`
                        : `📋 ${t("scheduler.copyPrevWeekAll")}`}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {visibleWorkers.length} {t("scheduler.boardUI.workers").toLowerCase()} •{" "}
                    {days.length} {t("scheduler.shifts").toLowerCase()} • {t("common.page")}{" "}
                    {progressiveWorkers.length} / {visibleWorkers.length} {t("scheduler.boardUI.workers").toLowerCase()}
                  </span>
                  <span>
                    {t("scheduler.boardUI.assigned")}: {assignedSlots.length} •{" "}
                    {t("scheduler.boardUI.openShifts")}: {unassignedSlots.length}
                  </span>
                </div>
              </div>

              <SchedulerSearchBar
                value={boardWorkerSearch || ""}
                onChange={(value: string) => setBoardWorkerSearch?.(value)}
                onReset={() => setBoardWorkerSearch?.("")}
                placeholder={t("scheduler.filters.searchWorker")}
                wrapperClassName="w-full max-w-md"
              />
            </div>

            {copyWeekMessage ? (
              <div
                className={[
                  "rounded-2xl border px-3 py-2.5 text-xs font-medium shadow-sm",
                  copyWeekMessageTone === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                    : copyWeekMessageTone === "warning"
                      ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                      : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{copyWeekMessage}</span>

                  {lastCopiedSlotIds.length > 0 &&
                    copyWeekMessage !== "" &&
                    copyWeekMessageKind === "copy" ? (
                    <button
                      type="button"
                      onClick={handleUndoLastCopy}
                      disabled={undoCopyLoading || bulkCopying || copyingWorkerId !== null}
                      className={[
                        "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all duration-150",
                        undoCopyLoading || bulkCopying || copyingWorkerId !== null
                          ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900",
                      ].join(" ")}
                    >
                      {undoCopyLoading
                        ? t("scheduler.undoCopyLoading")
                        : t("scheduler.undoCopy")}
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}

            {bulkCopyProgress ? (
              <div className="mt-2 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>⚡ {t("scheduler.copyProgressLabel")}</span>
                  <span>
                    {bulkCopyProgress.current} / {bulkCopyProgress.total}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="relative h-full overflow-hidden rounded-full bg-emerald-500 transition-all duration-300"
                    style={{
                      width: `${(bulkCopyProgress.current / bulkCopyProgress.total) * 100}%`,
                    }}
                  >
                    <div className="absolute inset-y-0 -left-2/3 w-2/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.2s_linear_infinite]" />
                  </div>
                </div>
              </div>
            ) : null}

            {workerCopyProgress ? (
              <div className="mt-2 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    📋 {t("scheduler.copyPrevWeekLoading")}
                    {workerCopyProgress.workerLabel
                      ? ` • ${workerCopyProgress.workerLabel}`
                      : ""}
                  </span>
                  <span>
                    {workerCopyProgress.current} / {workerCopyProgress.total}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="relative h-full overflow-hidden rounded-full bg-emerald-500 transition-all duration-300"
                    style={{
                      width: `${(workerCopyProgress.current / workerCopyProgress.total) * 100}%`,
                    }}
                  >
                    <div className="absolute inset-y-0 -left-2/3 w-2/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.2s_linear_infinite]" />
                  </div>
                </div>
              </div>
            ) : null}

            {undoProgress ? (
              <div className="mt-2 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>↩️ {t("scheduler.undoProgressLabel")}</span>
                  <span>
                    {undoProgress.current} / {undoProgress.total}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="relative h-full overflow-hidden rounded-full bg-amber-500 transition-all duration-300"
                    style={{
                      width: `${(undoProgress.current / undoProgress.total) * 100}%`,
                    }}
                  >
                    <div className="absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.2s_linear_infinite]" />
                  </div>
                </div>
              </div>
            ) : null}
          </div>

{!openShiftsPortalTargetId && (
  <div className="flex flex-1 min-h-0 flex-col border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/30 p-3">
    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
      {t("scheduler.boardUI.openShifts")}
    </div>

    {boardUiReady ? (
      openShiftsPanelContent
    ) : (
      <div className="space-y-2">
        <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-900" />
        <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-900" />
        <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-900" />
      </div>
    )}
  </div>
)}
{showAssignedBoard ? (
  !boardUiReady ? (
    boardLoadingContent
  ) : (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden h-full rounded-[22px] border border-slate-200/70 dark:border-slate-800/80 bg-white/92 dark:bg-slate-950/90 shadow-[0_12px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm">
              {visibleWorkers.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {t("scheduler.boardUI.empty.noWorkers")}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {t("scheduler.filters.searchWorker")}
                  </div>
                </div>
              ) : (
                <>
                  <div
                    ref={boardScrollRef}
                    className="flex-1 min-h-0 overflow-auto scroll-smooth h-full"
                  >
                    <div
                      className="min-w-[1180px] grid bg-slate-50/30 dark:bg-slate-900/10"
                      style={{
                        gridTemplateColumns: `240px repeat(${days.length}, minmax(140px, 1fr))`,
                      }}
                    >
                      <div className="sticky left-0 top-0 z-[90] bg-white dark:bg-slate-950 border-b border-r border-slate-200 dark:border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 shadow-sm">
                        {t("scheduler.boardUI.worker")}
                      </div>

                      {days.map((day) => {
                        const isActiveDay = effectiveHighlightedDayKey === day.key;
                        const isExternalFocusedDay = highlightedDayKey === day.key;
                        const weekStartRaw = getString(
                          (state.week as unknown as Record<string, unknown>)["week_start"]
                        );
                        const isTodayColumn = isTodayBoardDay(day, weekStartRaw);

                        return (
                          <div
                            key={day.key}
                            ref={registerDayHeaderRef(day.key)}
                            data-day-key={day.key}
                            onMouseEnter={() => setHoverDayKey(day.key)}
                            onMouseLeave={() =>
                              setHoverDayKey((current) => (current === day.key ? null : current))
                            }
                            onClick={() => {
                              setActiveDayKey((current) => (current === day.key ? null : day.key));
                            }}
                            className={[
                              "sticky top-0 z-[80] border-b border-r border-slate-200 dark:border-slate-800 px-3 py-3 text-center backdrop-blur-md shadow-sm transition-all duration-200 cursor-pointer select-none",
                              "bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900/70",
                              isTodayColumn
                                ? "bg-blue-50/80 dark:bg-blue-950/20 ring-1 ring-inset ring-blue-200 dark:ring-blue-900/40 shadow-[inset_0_-2px_0_rgba(59,130,246,0.25)]"
                                : "",
                              isExternalFocusedDay
                                ? "bg-amber-100 dark:bg-amber-950/30 ring-1 ring-amber-300/70 dark:ring-amber-700/40"
                                : isActiveDay
                                  ? "bg-amber-50 dark:bg-amber-950/15 ring-1 ring-amber-200 dark:ring-amber-800/30"
                                  : "",
                            ].join(" ")}
                          >
                            <div
                              className={[
                                "text-sm font-semibold transition-colors",
                                isExternalFocusedDay
                                  ? "text-amber-800 dark:text-amber-200"
                                  : isTodayColumn
                                    ? "text-blue-700 dark:text-blue-300"
                                    : isActiveDay
                                      ? "text-amber-700 dark:text-amber-300"
                                      : "text-slate-800 dark:text-slate-100",
                              ].join(" ")}
                            >
                              {day.label}
                            </div>

                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {day.dateLabel || "—"}
                            </div>

                            {isTodayColumn ? (
                              <div className="mt-1 inline-flex rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:bg-blue-950/30 dark:text-blue-300">
                                {t("scheduler.navigation.today")}
                              </div>
                            ) : isExternalFocusedDay ? (
                              <div className="mt-1 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                                {t("scheduler.boardUI.status.needAttention")}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}

                      {viewportWindow.topSpacerHeight > 0 ? (
                        <div
                          style={{
                            gridColumn: `1 / span ${days.length + 1}`,
                            height: `${viewportWindow.topSpacerHeight}px`,
                          }}
                        />
                      ) : null}

                      {viewportWorkers.map((worker) => (
                        <WorkerRow key={worker.id}>
                          <div className="sticky left-0 z-[70] bg-white dark:bg-slate-950 border-b border-r border-slate-200 dark:border-slate-800 px-4 py-3 shadow-sm">
                            {(() => {
                              const workerAssignedSlots = assignedSlotsByWorker.get(worker.id) ?? [];

                              const sendableSlots = workerAssignedSlots.filter((slot) =>
                                getSlotDispatchViewFromBoard(slot).allowed_actions.includes("notify")
                              );

                              const workerNotifySummaryState = getWorkerNotifySummaryState(
                                workerAssignedSlots,
                                getSlotDispatchViewFromBoard
                              );

                              const workerNotifyCopy =
                                getWorkerNotifySummaryCopy(workerNotifySummaryState);

                              const workerNotifyGuard = {
                                disabled: sendableSlots.length === 0,
                                reason: workerNotifyCopy.helperText,
                              };

                              return (
                                <>
                                  <div className="text-[12px] font-bold tracking-[-0.01em] text-slate-900 dark:text-slate-100 whitespace-normal break-words leading-4">
                                    {getWorkerDisplayLabel(worker)}
                                  </div>

                                  <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 whitespace-normal break-words leading-4">
                                    {getWorkerPersonName(worker)}
                                  </div>

                                  <div className="mt-2 flex flex-col items-start gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <div className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                        {formatHoursLabel(workerHoursMap.get(worker.id) ?? 0)}{" "}
                                        {t("scheduler.boardUI.assigned").toLowerCase()}
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          const eligibleSendableSlots = workerAssignedSlots.filter((slot) =>
                                            getSlotDispatchViewFromBoard(slot).allowed_actions.includes("notify")
                                          );

                                          if (!eligibleSendableSlots.length) return;

                                          const firstSlot = workerAssignedSlots[0];
                                          const firstRecord =
                                            firstSlot as unknown as Record<string, unknown>;

                                          setConfirmWorkerNotify({
                                            workerId: worker.id,
                                            workerName:
                                              getString(firstRecord["assigned_worker_name"]) ||
                                              getString(firstRecord["worker_name"]) ||
                                              getString(firstRecord["assigned_worker_label"]) ||
                                              getWorkerDisplayLabel(worker),
                                            phone:
                                              getString(firstRecord["worker_phone"]) ||
                                              getString(firstRecord["assigned_worker_phone"]),
                                            phoneOverride: undefined,
                                            slots: workerAssignedSlots,
                                            sendableSlots: eligibleSendableSlots,
                                          });
                                        }}
                                        disabled={workerNotifyGuard.disabled}
                                        className={getWorkerNotifyButtonClassName(
                                          workerNotifySummaryState,
                                          workerNotifyGuard.disabled
                                        )}
                                        title={
                                          workerNotifyGuard.disabled
                                            ? workerNotifyGuard.reason
                                            : "Send WhatsApp"
                                        }
                                        aria-label={
                                          workerNotifyGuard.disabled
                                            ? workerNotifyGuard.reason
                                            : "Send WhatsApp"
                                        }
                                      >
                                        <span
                                          className={[
                                            "inline-flex h-5 w-5 items-center justify-center rounded-full",
                                            workerNotifyGuard.disabled
                                              ? workerNotifySummaryState === "accepted"
                                                ? "bg-emerald-500 text-white"
                                                : workerNotifySummaryState === "pending"
                                                  ? "bg-amber-500 text-white"
                                                  : "bg-slate-300 text-white dark:bg-slate-700"
                                              : "bg-emerald-500 text-white",
                                          ].join(" ")}
                                        >
                                          <Send className="h-3 w-3" />
                                        </span>

                                        <span>{workerNotifyCopy.buttonLabel}</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleCopyPreviousWeek(worker)}
                                        disabled={copyingWorkerId === worker.id || bulkCopying}
                                        className={[
                                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-all duration-150",
                                          copyingWorkerId === worker.id || bulkCopying
                                            ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
                                            : "border-blue-200 bg-blue-50 text-blue-700 hover:-translate-y-0.5 hover:bg-blue-100 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300 dark:hover:bg-blue-950/40",
                                        ].join(" ")}
                                        title={t("scheduler.copyPrevWeek")}
                                      >
                                        <span>{copyingWorkerId === worker.id ? "⏳" : "📋"}</span>
                                        <span>
                                          {copyingWorkerId === worker.id
                                            ? t("scheduler.copyPrevWeekLoading")
                                            : t("scheduler.copyPrevWeek")}
                                        </span>
                                      </button>
                                    </div>

                                    {workerNotifyGuard.reason ? (
                                      <div
                                        className={[
                                          "text-[10px] font-medium",
                                          workerNotifySummaryState === "accepted"
                                            ? "text-emerald-700 dark:text-emerald-300"
                                            : workerNotifySummaryState === "pending"
                                              ? "text-amber-700 dark:text-amber-300"
                                              : "text-slate-500 dark:text-slate-400",
                                        ].join(" ")}
                                      >
                                        {workerNotifyGuard.reason}
                                      </div>
                                    ) : null}
                                  </div>
                                </>
                              );
                            })()}
                          </div>

                          {days.map((day) => {
                            const cellSlots =
                              assignedSlotsIndex.get(`${worker.id}__${day.key}`) ?? [];
                            const totalHoursForDay = cellSlots.reduce((sum, slot) => {
                              return sum + getSlotDurationHours(slot);
                            }, 0);
                            const canDrop =
                              activeDragDayKey === null || activeDragDayKey === day.key;

                            const assignedHoursForCell =
                              assignedHoursByWorkerDayMap.get(`${worker.id}__${day.key}`) ?? 0;

                            const eligibleOpenSlotsForCell =
                              workerDayEligibleCache.get(`${worker.id}__${day.key}`) ?? [];

                            const showInlineAdd =
                              openShiftHydrated &&
                              assignedHoursForCell < MAX_HOURS_PER_DAY &&
                              eligibleOpenSlotsForCell.length > 0;

                            const activeDraggedSlot =
                              activeDragType === "unassigned-slot" && activeDragSlotId
                                ? slotById.get(activeDragSlotId) ?? null
                                : null;

                            const draggedSlotCanAssignToCell =
                              activeDraggedSlot !== null &&
                              canAssignWorkerToSlot({
                                worker,
                                dayKey: day.key,
                                candidateSlot: activeDraggedSlot,
                                assignedSlots,
                                outlets: state.outlets,
                                maxHoursPerDay: MAX_HOURS_PER_DAY,
                              });

                            const disableInlineAdd =
                              showInlineAdd &&
                              activeDragType === "unassigned-slot" &&
                              activeDragDayKey === day.key &&
                              activeDraggedSlot !== null &&
                              !draggedSlotCanAssignToCell;

                            return (
                              <WeeklyBoardCell
                                onClickEmpty={() => openQuickCreate(worker, day.key)}
                                key={`${worker.id}-${day.key}`}
                                workerId={worker.id}
                                dayKey={day.key}
                                canDrop={canDrop}
                                isDropHintVisible={activeDragDayKey === day.key}
                                isHighlightedDay={effectiveHighlightedDayKey === day.key}
                                showInlineAdd={showInlineAdd}
                                isDragActive={activeDragDayKey !== null}
                                disableInlineAdd={disableInlineAdd}
                                onInlineAdd={() => openQuickCreate(worker, day.key)}
                              >
                                {totalHoursForDay > 0 ? (
                                  <div className="mb-[2px] flex justify-end">
                                    <div
                                      className={[
                                        "inline-flex items-center rounded-full px-2 py-[2px] text-[10px] font-semibold",
                                        totalHoursForDay >= 10
                                          ? "bg-rose-100 text-rose-700 shadow-[0_0_0_1px_rgba(244,63,94,0.18)] dark:bg-rose-900/30 dark:text-rose-300"
                                          : totalHoursForDay >= 8
                                            ? "bg-amber-100 text-amber-700 shadow-[0_0_0_1px_rgba(245,158,11,0.18)] dark:bg-amber-900/30 dark:text-amber-300"
                                            : "bg-emerald-50 text-emerald-700 shadow-[0_0_0_1px_rgba(16,185,129,0.16)] dark:bg-emerald-900/30 dark:text-emerald-300",
                                      ].join(" ")}
                                      title={`${formatHoursLabel(totalHoursForDay)}`}
                                    >
                                      {formatHoursLabel(totalHoursForDay)}
                                    </div>
                                  </div>
                                ) : null}

                                {cellSlots.length ? (
                                  <div>
                                    <div className="mb-1 flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() => openQuickCreate(worker, day.key)}
                                        className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                                      >
                                        {t("scheduler.addShift")}
                                      </button>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                      {cellSlots.map((slot) => {
                                        const dispatchView = getSlotDispatchViewFromBoard(slot); // 👈 就加这一行

                                        return (
                                          <WeeklyBoardAssignmentCard
                                            key={slot.id}
                                            dispatchView={dispatchView}

                                            attemptCount={dispatchView.attempt_count}
                                            latestAttemptNo={dispatchView.latest_attempt_no}

                                            slot={slot}
                                            onEdit={(slotId) => setPickerSlotId(slotId)}
                                            onDelete={(slotId) => handleDeleteSlot(slotId)}
                                            onNotify={(slotId) => {
                                              handleNotifySlot(slotId);
                                            }}
                                            deleting={deletingSlotIds.includes(slot.id)}
                                            notifying={
                                              notifyingSlotIds.includes(slot.id) ||
                                              respondingSlotIds.includes(slot.id)
                                            }
                                          />
                                        );
                                      })}
                                    </div>
                                  </div>
                                ) : null}
                              </WeeklyBoardCell>
                            );
                          })}
                        </WorkerRow>
                      ))}

                      {viewportWindow.bottomSpacerHeight > 0 ? (
                        <div
                          style={{
                            gridColumn: `1 / span ${days.length + 1}`,
                            height: `${viewportWindow.bottomSpacerHeight}px`,
                          }}
                        />
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Showing {progressiveWorkers.length} of {visibleWorkers.length}
                    </div>

                    {hasMoreWorkers ? (
                      <div className="text-xs text-slate-400 dark:text-slate-500">
                        Scroll to load more
                      </div>
                    ) : null}
                  </div>
                </>
              )}
    </div>
  )
) : null}

          <SchedulerDrawer
            open={!!pickerSlot}
            title={t("scheduler.boardUI.assign")}
            subtitle={
              pickerSlot
                ? (() => {
                  const view = getSlotDispatchViewFromBoard(pickerSlot);

                  const base = getDispatchDrawerSubtitle(view.display_state);

                  if (view.attempt_count && view.latest_attempt_no) {
                    return `Attempt ${view.latest_attempt_no} of ${view.attempt_count} • ${base}`;
                  }

                  return base;
                })()
                : t("scheduler.boardUI.drawerSubtitle")
            }
            onClose={() => {
              if (pickerSlot && respondingSlotIds.includes(pickerSlot.id)) {
                return;
              }
              setPickerSlotId(null);
            }}
          >
            {pickerSlot ? (
              <WorkerPicker
                showBulkTip={false}
                currentWorker={pickerCurrentWorker}
                mode="replace"
                slot={pickerSlot}
                workers={state.workers}
                outlets={state.outlets}
                policy={effectivePolicy}
                slots={state.slots}
                dispatch={pickerDispatch}
                notifyLoading={
                  notifyingSlotIds.includes(pickerSlot.id) ||
                  respondingSlotIds.includes(pickerSlot.id)
                }
                onNotifyCurrentAssignment={() => handleNotifySlot(pickerSlot.id)}
                onRespondWorkerSlots={handleRespondWorkerSlotsGuarded}
                onAssign={(workerId, validation) => {
                  const applied = handleGovernedManualAssign({
                    slotId: pickerSlot.id,
                    workerId: workerId ?? null,
                    validation,
                    source: "replace_drawer",
                  });

                  if (applied) {
                    setPickerSlotId(null);
                  }
                }}
                onUnassign={() => {
                  onManualAssign(pickerSlot.id, null);
                  setPickerSlotId(null);
                }}
              />
            ) : null}
          </SchedulerDrawer>

          <SchedulerDrawer
            open={!!cellAssignTarget && !!cellAssignWorker}
            title={t("scheduler.boardUI.drawerTitle")}
            subtitle={
              cellAssignWorker && cellAssignTarget
                ? `${getWorkerLabel(cellAssignWorker)} • ${dayLabelMap.get(cellAssignTarget.dayKey) || cellAssignTarget.dayKey
                }`
                : t("scheduler.boardUI.drawerSubtitle")
            }
            onClose={() => setCellAssignTarget(null)}
          >
            {cellAssignTarget && cellAssignWorker ? (
              <SchedulerAssignOpenShiftContent
                worker={cellAssignWorker}
                dayKey={cellAssignTarget.dayKey}
                dayLabel={
                  dayLabelMap.get(cellAssignTarget.dayKey) || cellAssignTarget.dayKey
                }
                items={cellAssignEligibleItems}
                onAssign={(slotId) => {
                  const applied = handleGovernedOpenShiftAssign({
                    slotId,
                    workerId: cellAssignTarget.workerId,
                    source: "assign_open_shift_drawer",
                  });

                  if (applied) {
                    setCellAssignTarget(null);
                  }
                }}
              />
            ) : null}
          </SchedulerDrawer>

          <ConfirmModal
            open={confirmState.open}
            title={t("scheduler.conflicts")}
            description={
              confirmState.payload ? (
                <div>
                  <div className="mb-2 inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">
                    {t("scheduler.conflicts")}
                  </div>

                  {confirmState.payload.validation.bestMatchWorkerId ? (
                    <div className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                      {t("scheduler.boardUI.worker")}:{" "}
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {confirmState.payload.validation.bestMatchWorkerId}
                      </span>
                    </div>
                  ) : null}

                  <div className="mb-2 text-sm text-slate-700 dark:text-slate-200">
                    {confirmState.payload.validation.summary}
                  </div>

                  {confirmState.payload.validation.reasons?.length ? (
                    <ul className="ml-4 list-disc text-xs text-slate-600 dark:text-slate-300">
                      {confirmState.payload.validation.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null
            }
            confirmText={t("common.confirm")}
            cancelText={t("common.cancel")}
            variant="danger"
            onConfirm={handleConfirmOverride}
            onCancel={handleCancelOverride}
          />
    {openShiftsPortalTargetId &&
      (() => {
        const el =
          typeof document !== "undefined"
            ? document.getElementById(openShiftsPortalTargetId)
            : null;

        return el ? createPortal(openShiftsPanelContent, el) : null;
      })()}

  </div>
);

return (
  <>
    {dndReady ? (
      <DndContext
        onDragStart={handleDragStart}
        onDragCancel={handleDragCancel}
        onDragEnd={handleDragEnd}
      >
        {boardContent}
      </DndContext>
    ) : (
      boardContent
    )}

    <SchedulerQuickAddModal
        key={`${quickCreateTarget?.workerId || "no-worker"}-${quickCreateDateIso || "no-date"}`}
        open={quickCreateOpen}
        onClose={() => {
          setQuickCreateOpen(false);
          setQuickCreateTarget(null);
          setQuickCreateDraft(createEmptyQuickCreateDraft());
          setQuickAddOutletQuery("");
          setQuickAddError("");
          setQuickAddFieldErrors({});
        }}
        onSave={handleQuickCreateSave}
        saving={quickCreateSaving}
        draft={quickCreateDraft}
        setDraft={setQuickCreateDraft}
        outletQuery={quickAddOutletQuery}
        setOutletQuery={(value) => {
          setQuickAddOutletQuery(value);
          setQuickAddError("");
          setQuickAddFieldErrors((current) => ({
            ...current,
            outlet: undefined,
          }));
        }}
        filteredOutletOptions={filteredOutletOptions}
        allOutletOptions={quickCreateOutletOptions}
        startOptions={QUICK_ADD_TIME_OPTIONS}
        endOptions={quickAddEndTimeOptions}
        applyDuration={applyQuickAddDuration}
        error={quickAddError}
        fieldErrors={quickAddFieldErrors}
        workerLabel={quickCreateTarget?.workerName || ""}
        workerId={quickCreateTarget?.workerId || ""}
        dateLabel={quickCreateDateIso || ""}
      />

      <SchedulerSingleNotifyConfirmModal
        open={!!confirmWorkerNotify}
        onClose={() => {
          if (confirmWorkerNotifySubmitting) return;
          setConfirmWorkerNotify(null);
        }}
        onConfirm={async (phoneOverride?: string) => {
          if (confirmWorkerNotifySubmitting) return;
          if (!confirmWorkerNotify?.sendableSlots.length) return;

          setConfirmWorkerNotifySubmitting(true);

          try {
            const normalizedPhoneOverride =
              typeof phoneOverride === "string" ? phoneOverride.trim() : "";

            const nextPhone =
              normalizedPhoneOverride || confirmWorkerNotify.phone || "";

            setConfirmWorkerNotify((current) =>
              current
                ? {
                  ...current,
                  phone: nextPhone,
                  phoneOverride: normalizedPhoneOverride || undefined,
                }
                : current
            );

            const slotIds = confirmWorkerNotify.sendableSlots.map((slot) => slot.id);

            const notifyResult = await onNotifyWorkerSlots(slotIds, {
              phoneOverride: normalizedPhoneOverride || undefined,
            });

            if (!notifyResult.ok) return;

            setConfirmWorkerNotify(null);
          } finally {
            setConfirmWorkerNotifySubmitting(false);
          }
        }}
        workerName={confirmWorkerNotify?.workerName || ""}
        phone={confirmWorkerNotify?.phoneOverride || confirmWorkerNotify?.phone || ""}
        slots={confirmWorkerNotify?.slots || []}
        sendableSlots={confirmWorkerNotify?.sendableSlots || []}
      />
    </>
  );
}