"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerWeeklyBoardGrid.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-18
   - INIT: extracted heavy weekly board grid from SchedulerWeeklyBoard
   - IMPROVE: heavy slot grouping, worker windowing, drawers, and DnD now mount after parent shell paint
   - KEEP: existing board UI behaviors, quick add, delete, notify, copy, and drawer flows

   2026-05-08
    - FIX: prevent progressiveWorkers fallback recovery from bypassing active board search filtering
    - FIX: ensure SchedulerWeeklyBoardGrid only restores missing assigned workers when search is inactive
    - FIX: align worker summary count with actual rendered board rows during search mode
    - KEEP: existing projection recovery behavior for partial /results refresh and missing worker hydration
    - KEEP: existing board rendering, DnD, notify, copy-week, open-shift, and virtualization flows unchanged
    - RESULT: worker search now correctly filters visible scheduler rows without ghost worker reinjection
    - FIX: prioritize worker master phone number when opening single worker notify modal
    - FIX: prevent false "No phone number" state when worker master already contains contact data
    - IMPROVE: notify runtime now resolves phone from worker entity before slot projection fallback
    - KEEP: existing temporary phone override flow and slot-level fallback behavior unchanged
    - KEEP: existing notify modal UX, dispatch flow, and worker assignment projection unchanged
    - RESULT: notify modal now correctly reflects worker master contact information
    - ADD: onPreviewNotifySlot support for worker-row Single Send WhatsApp
    - ADD: backend previewItems/skippedItems storage in confirmWorkerNotify state
    - ADD: normalizePreviewDispatchItems type guard for safe preview result consumption
    - ADD: handleOpenWorkerNotifyModal to load backend preview before opening modal
    - CHANGE: worker-row Send WhatsApp now opens backend-driven preview modal
    - CHANGE: confirm send uses onNotifySlot for worker-scoped dispatch instead of batch worker notify path
    - KEEP: local sendableSlots fallback for backward compatibility
    - KEEP: batch notify, card notify, DnD, copy-week, quick add, and drawer flows unchanged
    - RESULT: supervisor can preview current worker weekly WhatsApp schedule and skipped reasons before confirming send

    2026-05-09
    - FIX: worker-row WhatsApp confirm flow no longer dispatches only the first sendable slot
    - FIX: align previewed weekly assignments with actual dispatch payload during worker-level notify
    - CHANGE: replace single-slot onNotifySlot(firstSendableSlot.id) execution with multi-slot onNotifyWorkerSlots(slotIds) dispatch
    - ADD: normalized slotIds collection from worker weekly runtime scope before dispatch execution
    - ADD: weeklyVisibleSlots runtime projection for worker-level weekly WhatsApp flow
    - ADD: strict worker ownership validation before board slot projection rendering
    - FIX: prevent stale assigned_worker_id / worker_label projection leakage across worker rows
    - FIX: isolate assignedSlotsIndex rendering to resolved worker ownership only
    - FIX: isolate assignedSlotsByWorker notify scope to resolved worker ownership only
    - KEEP: existing card-level single notify flow unchanged
    - KEEP: existing drawer notify flow unchanged
    - KEEP: existing sendableSlots dispatch semantics unchanged
    - KEEP: existing OFF / pending / accepted projection visibility unchanged
    - KEEP: existing DnD, copy-week, open-shift, quick-add, and batch notify flows unchanged
    - KEEP: backward compatibility for legacy notify runtime paths unchanged
    - RESULT: worker-level “Send WhatsApp” now correctly sends the full worker weekly runtime scope instead of only one assignment card
    - RESULT: preview runtime semantics now align with actual dispatch execution semantics
    - RESULT: worker rows remain strictly single-worker scoped and no longer leak assignments between workers
    - FIX: align worker-row Send WhatsApp with single-worker weekly notify scope
    - ADD: pass mode="worker_weekly" and workerId through onNotifyWorkerSlots
    - ADD: preserve weeklyVisibleSlots as the runtime send scope including OFF / pending / accepted rows
    - FIX: worker row notify guard now depends on weekly assigned slots instead of sendable-only slots
    - KEEP: card-level single notify, drawer notify, batch notify, DnD, copy-week, quick-add, and open-shift flows unchanged
    - RESULT: worker-row Send WhatsApp now sends the selected worker's weekly schedule instead of degrading to single-slot notify
    
   ====================================================================== */

import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Send } from "lucide-react";
import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from "@dnd-kit/core";

import type {
  DayOfWeek,
  JobSlot,
  SchedulerPolicy,
  SchedulerState,
} from "../types";
import type { ManualVsAutoValidationResult } from "../application/validateManualVsAutoAssignment";
import type {
  FrontendDispatchItem,
  FrontendDispatchPreview,
  FrontendSlotDispatchView,
} from "../workspace/dispatch/dispatchTypes";
import {
  addDaysUtc,
  canAssignWorkerToSlot,
  formatHoursLabel,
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
import {
  buildAggregatedOpenShiftCardsForDay,
  buildAggregatedOpenShiftGroups,
} from "../workspace/sections/weeklyBoardOpenShift";
import {
  getDispatchDrawerSubtitle,
  getSlotDispatchViewFromBoard,
} from "../workspace/sections/weeklyBoardDispatch";
import {
  QUICK_ADD_TIME_OPTIONS,
  addHoursToTimeOption,
  getEndTimeOptionsAfter,
} from "../workspace/utils/quickAddTime";
import { quickAddSchedulerApi } from "../workspace/api/schedulerWorkspaceApi";
import { validateManualVsAutoAssignment } from "../application/validateManualVsAutoAssignment";
import {
  logSchedulerGovernanceEvent,
  type SchedulerGovernanceEvent,
} from "../application/logSchedulerGovernanceEvent";
import { useI18n } from "@/i18n/LanguageProvider";

import WorkerPicker from "./WorkerPicker";
import WeeklyBoardCell from "./WeeklyBoardCell";
import WeeklyBoardAssignmentCard from "./WeeklyBoardAssignmentCard";
import WeeklyBoardAssignmentCardPreview from "./WeeklyBoardAssignmentCardPreview";
import SchedulerOpenShiftsContent, {
  type OpenShiftGroup,
} from "./SchedulerOpenShiftsContent";
import SchedulerAssignOpenShiftContent from "./SchedulerAssignOpenShiftContent";
import SchedulerDrawer from "./SchedulerDrawer";
import ConfirmModal from "./ConfirmModal";
import SchedulerQuickAddModal from "./SchedulerQuickAddModal";
import type {
  QuickAddDraft,
  QuickAddFieldErrors,
} from "./SchedulerQuickAddModal";
import SchedulerSingleNotifyConfirmModal from "@/components/scheduler/workspace/sections/SchedulerSingleNotifyConfirmModal";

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

type CellAssignTarget = {
  workerId: string;
  dayKey: string;
};

const WorkerRow = React.memo(function WorkerRow({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
});

const MAX_HOURS_PER_DAY = 12;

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

  const assignedLabel = getString(record["assigned_worker_label"]).trim();
  const workerLabel = getString(record["worker_label"]).trim();

  const assignedLabelId =
    assignedLabel.split("—")[0]?.trim() ||
    assignedLabel.split("-")[0]?.trim() ||
    "";

  const workerLabelId =
    workerLabel.split("—")[0]?.trim() ||
    workerLabel.split("-")[0]?.trim() ||
    "";

  return (
    getString(record["assigned_worker_id"]).trim() ||
    getString(record["worker_id"]).trim() ||
    assignedLabelId ||
    workerLabelId ||
    getString(record["assigned_worker_name"]).trim() ||
    getString(record["worker_name"]).trim() ||
    getWorkerId(slot) ||
    `UNKNOWN_${slot.id}`
  );
}
function getBoardSlotMapKey(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  const workerId = normalizeId(getResolvedAssignedWorkerId(slot));
  const date = getSlotBoardDate(slot);
  const outlet = getString(record["outlet_id"]).trim();
  const shift = getString(record["shift"]).trim();

  return `${workerId}__${date}__${outlet}__${shift}`;
}
function toBoardSlot(slot: JobSlot): JobSlot {
  const boardSlotId = getOriginalSlotId(slot);

  return {
    ...(slot as unknown as Record<string, unknown>),
    id: boardSlotId,
    original_slot_id: slot.id,
  } as unknown as JobSlot;
}

function getOriginalSlotId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return getString(record["original_slot_id"]).trim() || slot.id;
}
function getSlotBoardDate(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["date"]).trim() ||
    getString(record["schedule_date"]).trim() ||
    getString(record["shift_date"]).trim() ||
    getString(record["slot_date"]).trim() ||
    getString(record["work_date"]).trim()
  );
}
function normalizeId(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

function isAssignedLikeSlot(slot: JobSlot): boolean {
  if (isAssignedSlot(slot)) return true;

  const record = slot as unknown as Record<string, unknown>;
  const status = getString(record["status"]).trim().toLowerCase();
  const workerId = getResolvedAssignedWorkerId(slot).trim();

  return (
    !!workerId &&
    (status === "assigned" ||
      isOffSlot(slot) ||
      status === "discipline_issue")
  );
}
function isOffSlot(slot: JobSlot): boolean {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["status"]).trim().toLowerCase() === "off" ||
    getString(record["shift"]).trim().toUpperCase() === "OFF" ||
    getString(record["outlet_id"]).trim().toUpperCase() === "OFF" ||
    getString(record["outlet_name"]).trim().toUpperCase() === "OFF"
  );
}
function getWorkerKey(workerId: string): string {
  return normalizeId(workerId);
}

function getWorkerDayKey(workerId: string, dayKey: string): string {
  return `${getWorkerKey(workerId)}__${dayKey}`;
}

function normalizeWorkerType(value: string): string {
  const normalized = value.trim().toLowerCase();

  if (
    normalized === "ft" ||
    normalized === "full_time" ||
    normalized === "full-time" ||
    normalized === "full time"
  ) {
    return "full_time";
  }

  if (
    normalized === "pt" ||
    normalized === "part_time" ||
    normalized === "part-time" ||
    normalized === "part time"
  ) {
    return "part_time";
  }

  return normalized;
}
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

export default function SchedulerWeeklyBoardGrid(props: {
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

  onPreviewNotifySlot?: (
    slotId: string,
    options?: { phoneOverride?: string }
  ) => Promise<FrontendDispatchPreview>;
  onNotifyWorkerSlots: (
    slotIds: string[],
    options?: {
      phoneOverride?: string;
      mode?: "worker_weekly" | "generic_batch";
      workerId?: string;
    }
  ) => Promise<{ ok: boolean; reason?: string }>;
  onRespondWorkerSlots: (
    slotIds: string[],
    action: "accepted" | "rejected"
  ) => Promise<{ ok: boolean; reason?: string }>;
  notifyingSlotIds: string[];
  openShiftsPortalTargetId?: string;
  boardWorkerSearch?: string;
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
  injectedSlots: JobSlot[];
  hiddenDeletedSlotIds: string[];
  deletingSlotIds: string[];
  onDeleteSlot: (slotId: string) => void | Promise<void>;
  onCopyPreviousWeek: (
    worker: SchedulerState["workers"][number]
  ) => void | Promise<void>;
  copyingWorkerId: string | null;
  bulkCopying: boolean;
  dndReady: boolean;
  boardScrollRef: React.MutableRefObject<HTMLDivElement | null>;
  days: WeeklyBoardDay[];
  weekStartIso: string;
  onInjectQuickCreatedSlot: (slot: JobSlot) => void;
}) {
  const {
    state,
    policy,
    onManualAssign,
    onBoardMoveOrSwap,
    onNotifySlot,
    onPreviewNotifySlot,
    onNotifyWorkerSlots,
    onRespondWorkerSlots,
    notifyingSlotIds,
    openShiftsPortalTargetId,
    boardWorkerSearch,
    selectedWorkerType,
    selectedZone,
    selectedOutlet,
    selectedStatus,
    highlightedDayKey = null,
    onOpenShiftFocus,
    injectedSlots,
    hiddenDeletedSlotIds,
    deletingSlotIds,
    onDeleteSlot,
    onCopyPreviousWeek,
    copyingWorkerId,
    bulkCopying,
    dndReady,
    boardScrollRef,
    days,
    weekStartIso,
    onInjectQuickCreatedSlot,
  } = props;

  const { t } = useI18n();

  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);
  const [cellAssignTarget, setCellAssignTarget] = useState<CellAssignTarget | null>(null);
  const [activeDragDayKey, setActiveDragDayKey] = useState<string | null>(null);
  const [activeDragType, setActiveDragType] = useState<BoardDragData["type"] | null>(null);
  const [activeDragSlot, setActiveDragSlot] = useState<JobSlot | null>(null);
  const [activeDropTarget, setActiveDropTarget] = useState<{
    workerId: string | null;
    dayKey: string | null;
  }>({
    workerId: null,
    dayKey: null,
  });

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
  const [respondingSlotIds, setRespondingSlotIds] = useState<string[]>([]);

  const [confirmWorkerNotify, setConfirmWorkerNotify] = useState<{
    workerId: string;
    workerName: string;

    phone?: string;
    phoneOverride?: string;

    /* existing UI projection */
    slots: JobSlot[];

    /* existing dispatch eligibility */
    sendableSlots: JobSlot[];

    /* =========================================================
       ADDITIVE:
       worker weekly runtime scope
       ---------------------------------------------------------
       preserves:
       - OFF rows
       - accepted rows
       - pending rows
       ========================================================= */
    weeklyVisibleSlots?: JobSlot[];

    previewItems?: FrontendDispatchItem[];
    skippedItems?: FrontendDispatchItem[];
  } | null>(null);
  const [confirmWorkerNotifySubmitting, setConfirmWorkerNotifySubmitting] =
    useState(false);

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

  const effectiveHighlightedDayKey =
    highlightedDayKey ?? activeDayKey ?? hoverDayKey;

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
  const lastMergedSlotsRef = useRef<Map<string, JobSlot>>(new Map());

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

    function isDeleted(slot: JobSlot): boolean {
      const record = slot as unknown as Record<string, unknown>;
      return record["is_deleted"] === true;
    }

    function isHidden(slot: JobSlot): boolean {
      const { id, slotId } = getSlotIdentity(slot);
      return (!!id && hiddenSet.has(id)) || (!!slotId && hiddenSet.has(slotId));
    }

    for (const slot of state.slots) {
      if (isHidden(slot) || isDeleted(slot)) continue;
      map.set(getBoardSlotMapKey(slot), slot);
    }

    for (const slot of injectedSlots) {
      if (isHidden(slot) || isDeleted(slot)) continue;
      map.set(getBoardSlotMapKey(slot), slot);
    }

    // Keep last known valid assigned/OFF slots if parent refresh briefly drops them.
    for (const [key, previousSlot] of lastMergedSlotsRef.current.entries()) {
      if (map.has(key)) continue;
      if (isHidden(previousSlot) || isDeleted(previousSlot)) continue;
      if (!isAssignedLikeSlot(previousSlot)) continue;

      map.set(key, previousSlot);
    }

    lastMergedSlotsRef.current = map;

    return Array.from(map.values());
  }, [state.slots, injectedSlots, hiddenDeletedSlotIds]);

  const baseAssignedSlots = useMemo(
    () =>
      mergedSlots.filter((slot) => {
        const record = slot as unknown as Record<string, unknown>;

        const isDeleted = record["is_deleted"] === true;

        return !isDeleted && isAssignedLikeSlot(slot);
      }),
    [mergedSlots]
  );

  const baseUnassignedSlots = useMemo(
    () => mergedSlots.filter((slot) => isUnassignedSlot(slot)),
    [mergedSlots]
  );

  const visibleWorkers = useMemo(() => {
    const keyword = (boardWorkerSearch || "").trim().toLowerCase();
    const selectedType = normalizeWorkerType(selectedWorkerType);

    return state.workers.filter((worker) => {
      const workerId = getWorkerDisplayLabel(worker).toLowerCase();
      const workerName = getWorkerPersonName(worker).toLowerCase();
      const workerType = normalizeWorkerType(getWorkerType(worker));

      if (
        keyword &&
        !workerId.includes(keyword) &&
        !workerName.includes(keyword)
      ) {
        return false;
      }

      if (
        selectedType !== "all" &&
        workerType &&
        workerType !== selectedType
      ) {
        return false;
      }

      return true;
    });
  }, [boardWorkerSearch, selectedWorkerType, state.workers]);



  const assignedSlots = useMemo(() => {
    return baseAssignedSlots
      .filter((slot) => {
        if (selectedOutlet !== "all" && getOutletLabel(slot) !== selectedOutlet) {
          return false;
        }

        if (selectedZone !== "all") {
          const outletZone = getOutletZoneBySlot(slot, state.outlets);
          if (outletZone !== selectedZone) return false;
        }

        return true;
      })
      .map(toBoardSlot);
  }, [baseAssignedSlots, selectedOutlet, selectedZone, state.outlets]);

  const progressiveWorkers = useMemo(() => {
    const assignedWorkerKeys = new Set(
      assignedSlots.map((slot) => getWorkerKey(getResolvedAssignedWorkerId(slot)))
    );

    const workerMap = new Map<string, SchedulerState["workers"][number]>();

    for (const worker of visibleWorkers) {
      const workerKey = getWorkerKey(worker.id);
      if (assignedWorkerKeys.has(workerKey)) {
        workerMap.set(workerKey, worker);
      }
    }

    if (!boardWorkerSearch?.trim()) {
      for (const slot of assignedSlots) {
        const workerId = normalizeId(getResolvedAssignedWorkerId(slot));
        const workerKey = getWorkerKey(workerId);

        if (!workerId || workerMap.has(workerKey)) continue;

        const record = slot as unknown as Record<string, unknown>;
        const workerName =
          getString(record["assigned_worker_name"]) ||
          getString(record["worker_name"]) ||
          workerId;

        workerMap.set(workerKey, {
          id: workerId,
          name: workerName,
          worker_name: workerName,
          display_label:
            getString(record["assigned_worker_label"]) ||
            getString(record["worker_label"]) ||
            workerId,
          type: normalizeWorkerType(getString(record["worker_type"])),
        } as unknown as SchedulerState["workers"][number]);
      }
    }

    for (const worker of visibleWorkers) {
      const workerKey = getWorkerKey(worker.id);
      if (!workerMap.has(workerKey)) {
        workerMap.set(workerKey, worker);
      }
    }

    return Array.from(workerMap.values()).sort((a, b) => {
      const aLabel = getWorkerDisplayLabel(a).toUpperCase();
      const bLabel = getWorkerDisplayLabel(b).toUpperCase();

      return aLabel.localeCompare(bLabel);
    });
  }, [visibleWorkers, assignedSlots]);

  const hasMoreWorkers = false;

  const viewportWorkers = progressiveWorkers;
  const assignedSlotsIndex = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const slot of assignedSlots) {
      const workerId = normalizeId(getResolvedAssignedWorkerId(slot));
      const slotDate = getSlotBoardDate(slot);
      const dayKey = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      if (dayKey === "" || !workerId) continue;

      const normalizedResolvedWorkerId = normalizeId(
        getResolvedAssignedWorkerId(slot)
      );

      if (normalizedResolvedWorkerId !== workerId) {
        continue;
      }

      const key = getWorkerDayKey(workerId, dayKey);
      const current = map.get(key) ?? [];

      current.push(slot);

      map.set(key, current);
    }

    for (const [key, slots] of map.entries()) {
      map.set(key, sortAssignedSlots(slots));
    }

    return map;
  }, [assignedSlots, weekStartIso]);

  const unassignedSlots = useMemo(() => {
    return baseUnassignedSlots.filter((slot) => {
      if (selectedOutlet !== "all" && getOutletLabel(slot) !== selectedOutlet) {
        return false;
      }

      if (selectedZone !== "all") {
        const outletZone = getOutletZoneBySlot(slot, state.outlets);
        if (outletZone !== selectedZone) return false;
      }

      return true;
    });
  }, [baseUnassignedSlots, selectedOutlet, selectedZone, state.outlets]);

  const slotById = useMemo(() => {
    const map = new Map<string, JobSlot>();

    for (const slot of assignedSlots) {
      map.set(slot.id, slot);
      map.set(getOriginalSlotId(slot), slot);
    }

    for (const slot of unassignedSlots) {
      map.set(slot.id, slot);
    }

    return map;
  }, [assignedSlots, unassignedSlots]);

  const dayLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const day of days) {
      map.set(day.key, day.label);
    }
    return map;
  }, [days]);

  const MAX_OPEN_SHIFTS_PER_DAY = 20;

  const limitedUnassignedSlots = useMemo(() => {
    const byDay = new Map<string, JobSlot[]>();

    for (const day of days) {
      byDay.set(day.key, []);
    }

    for (const slot of unassignedSlots) {
      const slotDate = getSlotBoardDate(slot);
      const dayKey = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      const list = byDay.get(dayKey);

      if (dayKey === "" || !list) continue;
      if (list.length >= MAX_OPEN_SHIFTS_PER_DAY) continue;

      list.push(slot);
    }

    return days.flatMap((day) => byDay.get(day.key) ?? []);
  }, [unassignedSlots, days, weekStartIso]);

  const unassignedSlotsByDay = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const slot of limitedUnassignedSlots) {
      const slotDate = getSlotBoardDate(slot);
      const key = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      if (key === "") continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(slot);
    }

    return map;
  }, [limitedUnassignedSlots, weekStartIso]);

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
      const workerId = normalizeId(getResolvedAssignedWorkerId(slot));
      const slotDate = getSlotBoardDate(slot);
      const dayKey = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      if (dayKey === "" || !workerId) continue;

      const key = `${workerId}__${dayKey}`;
      const current = map.get(key) ?? 0;
      map.set(key, current + getSlotDurationHours(slot));
    }

    return map;
  }, [assignedSlots, weekStartIso]);

  const workerDayEligibleCache = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const worker of viewportWorkers) {
      for (const day of days) {
        const key = getWorkerDayKey(worker.id, day.key);

        if (!openShiftDayKeys.has(day.key)) {
          map.set(key, []);
          continue;
        }

        const assignedHoursForDay =
          assignedHoursByWorkerDayMap.get(`${normalizeId(worker.id)}__${day.key}`) ?? 0;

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
    viewportWorkers,
    days,
    openShiftDayKeys,
    unassignedSlotsByDay,
    assignedHoursByWorkerDayMap,
    assignedSlots,
    state.outlets,
  ]);

  const showOpenShifts = selectedStatus === "all" || selectedStatus === "open";
  const showAssignedBoard = true;

  const aggregatedOpenShiftGroups = useMemo<OpenShiftGroup[]>(() => {
    if (!showOpenShifts || !limitedUnassignedSlots.length) return [];

    return buildAggregatedOpenShiftGroups({
      visibleAssignedSlots: assignedSlots,
      visibleUnassignedSlots: limitedUnassignedSlots,
      days,
      dayLabelMap,
      weekStartIso,
    });
  }, [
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
      map.set(normalizeId(worker.id), 0);
    }

    const viewportWorkerSet = new Set(
      viewportWorkers.map((worker) => normalizeId(worker.id))
    );

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      const workerKey = normalizeId(workerId);

      if (!workerKey || !viewportWorkerSet.has(workerKey)) continue;

      const current = map.get(workerKey) ?? 0;
      map.set(workerKey, current + getSlotDurationHours(slot));
    }

    return map;
  }, [assignedSlots, viewportWorkers]);

  const assignedSlotsByWorker = useMemo(() => {
    const map = new Map<string, JobSlot[]>();
    const viewportWorkerSet = new Set(
      viewportWorkers.map((worker) => normalizeId(worker.id))
    );

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      const workerKey = normalizeId(workerId);

      if (!workerKey || !viewportWorkerSet.has(workerKey)) continue;

      const normalizedResolvedWorkerId = normalizeId(
        getResolvedAssignedWorkerId(slot)
      );

      if (normalizedResolvedWorkerId !== workerKey) {
        continue;
      }

      const current = map.get(workerKey) ?? [];

      current.push(slot);

      map.set(workerKey, current);
    }

    for (const [workerId, slots] of map.entries()) {
      const sortedSlots = [...slots].sort((a, b) => {
        const aDate = getString((a as unknown as Record<string, unknown>)["date"]);
        const bDate = getString((b as unknown as Record<string, unknown>)["date"]);

        if (aDate !== bDate) return aDate.localeCompare(bDate);

        const aStart = getString((a as unknown as Record<string, unknown>)["start"]);
        const bStart = getString((b as unknown as Record<string, unknown>)["start"]);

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

    return (
      state.workers.find((worker) => worker.id === assignedWorkerId) ?? null
    );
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
    return (
      visibleWorkers.find((worker) => worker.id === cellAssignTarget.workerId) ??
      null
    );
  }, [cellAssignTarget, visibleWorkers]);

  const cellAssignEligibleSlots = useMemo(() => {
    if (!cellAssignTarget || !cellAssignWorker) return [];

    const key = getWorkerDayKey(
      cellAssignWorker.id,
      cellAssignTarget.dayKey
    );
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

  const isDragActive = activeDragType !== null;
  const isAssignedCardDrag = activeDragType === "slot-card";

  const showUnassignDropHint = isAssignedCardDrag;
  const canUnassignDrop = isAssignedCardDrag;

  const openShiftsPanelContent = (
    <SchedulerOpenShiftsContent
      showOpenShifts={showOpenShifts}
      groups={isDragActive ? [] : aggregatedOpenShiftGroups}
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
    if (!slot) return false;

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
          type:
            source === "drag_open_shift"
              ? "drag_open_shift"
              : "open_shift_assign",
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
    if (!slot) return false;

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

    if (data.type === "slot-card" && data.slotId) {
      const slot = slotById.get(data.slotId) ?? null;
      setActiveDragSlot(slot);
      return;
    }

    setActiveDragSlot(null);
  }

  function handleDragMove(event: DragMoveEvent) {
    const overData = event.over?.data.current as BoardDropData | undefined;

    if (!overData) {
      setActiveDropTarget((current) => {
        if (current.workerId === null && current.dayKey === null) {
          return current;
        }

        return {
          workerId: null,
          dayKey: null,
        };
      });
      return;
    }

    if (overData.type === "board-cell") {
      setActiveDropTarget((current) => {
        if (
          current.workerId === overData.targetWorkerId &&
          current.dayKey === overData.targetDayKey
        ) {
          return current;
        }

        return {
          workerId: overData.targetWorkerId,
          dayKey: overData.targetDayKey,
        };
      });
      return;
    }

    setActiveDropTarget((current) => {
      if (current.workerId === null && current.dayKey === null) {
        return current;
      }

      return {
        workerId: null,
        dayKey: null,
      };
    });
  }

  function handleDragCancel() {
    setActiveDragDayKey(null);
    setActiveDragType(null);
    setActiveDragSlot(null);
    setActiveDropTarget({
      workerId: null,
      dayKey: null,
    });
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
      fieldErrors.outlet = t(
        "scheduler.quickAdd.validationOutletRequiredForShift"
      );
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
        worker_label: `${quickCreateTarget.workerId} — ${getWorkerPersonName(
          worker
        )}`,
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

      onInjectQuickCreatedSlot(newSlot);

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

  function normalizePreviewDispatchItems(
    value: unknown
  ): FrontendDispatchItem[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((item): item is FrontendDispatchItem => {
      if (!item || typeof item !== "object") {
        return false;
      }

      const record = item as Record<string, unknown>;

      return (
        typeof record["slot_id"] === "string" &&
        typeof record["worker_id"] === "string" &&
        typeof record["raw_dispatch_status"] === "string" &&
        Array.isArray(record["allowed_actions"])
      );
    });
  }

  async function handleOpenWorkerNotifyModal(input: {
    worker: SchedulerState["workers"][number];
    workerAssignedSlots: JobSlot[];
  }) {
    const { worker, workerAssignedSlots } = input;

    /* =========================================================
       LEGACY:
       dispatch-action eligible slots
       ---------------------------------------------------------
       Used by:
       - existing notify runtime
       - card-level notify semantics
       - dispatch eligibility
       ========================================================= */

    // const eligibleSendableSlots = workerAssignedSlots.filter((slot) =>
    //   getSlotDispatchViewFromBoard(slot).allowed_actions.includes("notify")
    // );

    /* =========================================================
       ADDITIVE:
       weekly runtime visibility scope
       ---------------------------------------------------------
       IMPORTANT:
       - preserves OFF rows
       - preserves accepted/pending rows
       - aligns preview + send semantics
       - NOT replacing sendableSlots
       ========================================================= */

    const weeklyVisibleSlots = workerAssignedSlots.filter(Boolean);

    const eligibleSendableSlots = weeklyVisibleSlots.filter((slot) =>
      getSlotDispatchViewFromBoard(slot).allowed_actions.includes("notify")
    );

    if (!weeklyVisibleSlots.length) return;

    const firstSlot = eligibleSendableSlots[0] ?? weeklyVisibleSlots[0];
    const firstRecord = firstSlot as unknown as Record<string, unknown>;
    const workerRecord = worker as unknown as Record<string, unknown>;

    let previewItems: FrontendDispatchItem[] = [];
    let skippedItems: FrontendDispatchItem[] = [];

    if (onPreviewNotifySlot) {
      try {
        const previewResult = await onPreviewNotifySlot(firstSlot.id);

        previewItems = normalizePreviewDispatchItems(
          previewResult.preview_items ?? previewResult.items
        );

        skippedItems = normalizePreviewDispatchItems(
          previewResult.skipped_items
        );
      } catch (error) {
        console.error("[single_notify][preview_failed]", error);
      }
    }

    setConfirmWorkerNotify({
      workerId: worker.id,

      workerName:
        getString(firstRecord["assigned_worker_name"]) ||
        getString(firstRecord["worker_name"]) ||
        getString(firstRecord["assigned_worker_label"]) ||
        getWorkerDisplayLabel(worker),

      phone:
        getString(workerRecord["phone"]) ||
        getString(workerRecord["worker_phone"]) ||
        getString(workerRecord["phone_number"]) ||
        getString(firstRecord["worker_phone"]) ||
        getString(firstRecord["assigned_worker_phone"]),

      phoneOverride: undefined,

      /* existing */
      slots: workerAssignedSlots,

      /* existing */
      sendableSlots: eligibleSendableSlots,

      /* ADDITIVE */
      weeklyVisibleSlots,

      previewItems,
      skippedItems,
    });
  }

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

  function handleDragEnd(event: DragEndEvent) {
    const activeData = event.active.data.current as BoardDragData | undefined;
    const overData = event.over?.data.current as BoardDropData | undefined;

    setActiveDragDayKey(null);
    setActiveDragType(null);
    setActiveDragSlot(null);
    setActiveDropTarget({
      workerId: null,
      dayKey: null,
    });

    if (!activeData || !overData) return;

    if (
      activeData.type === "unassigned-slot" &&
      overData.type === "board-cell"
    ) {
      if (activeData.dayKey !== overData.targetDayKey) return;

      const targetWorker =
        visibleWorkers.find((worker) => worker.id === overData.targetWorkerId) ??
        null;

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

      if (!applied) return;
      return;
    }

    if (
      activeData.type === "slot-card" &&
      overData.type === "open-shifts-dropzone"
    ) {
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

  const assignedBoardContent = (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden h-full rounded-[22px] border border-slate-200/70 dark:border-slate-800/80 bg-white/92 dark:bg-slate-950/90 shadow-[0_12px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm">
      {viewportWorkers.length === 0 ? (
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
                      setHoverDayKey((current) =>
                        current === day.key ? null : current
                      )
                    }
                    onClick={() => {
                      setActiveDayKey((current) =>
                        current === day.key ? null : day.key
                      );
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


              {viewportWorkers.map((worker) => (
                <WorkerRow key={worker.id}>
                  <div className="sticky left-0 z-[70] bg-white dark:bg-slate-950 border-b border-r border-slate-200 dark:border-slate-800 px-4 py-3 shadow-sm">
                    {(() => {
                      const workerAssignedSlots =
                        assignedSlotsByWorker.get(normalizeId(worker.id)) ?? [];

                      const sendableSlots = workerAssignedSlots.filter((slot) =>
                        getSlotDispatchViewFromBoard(slot).allowed_actions.includes(
                          "notify"
                        )
                      );

                      const workerNotifySummaryState =
                        getWorkerNotifySummaryState(
                          workerAssignedSlots,
                          getSlotDispatchViewFromBoard
                        );

                      const workerNotifyCopy = getWorkerNotifySummaryCopy(
                        workerNotifySummaryState
                      );

                      const workerNotifyGuard = {
                        disabled: workerAssignedSlots.length === 0,
                        reason: workerAssignedSlots.length === 0 ? workerNotifyCopy.helperText : "",
                      };

                      return (
                        <>
                          <div className="text-[12px] font-bold tracking-[-0.01em] text-slate-900 dark:text-slate-100 whitespace-normal break-words leading-4">
                            {getWorkerPersonName(worker) || getWorkerDisplayLabel(worker)}
                          </div>

                          <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 whitespace-normal break-words leading-4">
                            {getWorkerDisplayLabel(worker)}
                          </div>

                          <div className="mt-2 flex flex-col items-start gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {formatHoursLabel(
                                  workerHoursMap.get(normalizeId(worker.id)) ?? 0
                                )}{" "}
                                {t("scheduler.boardUI.assigned").toLowerCase()}
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  void handleOpenWorkerNotifyModal({
                                    worker,
                                    workerAssignedSlots,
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
                                onClick={() => onCopyPreviousWeek(worker)}
                                disabled={
                                  copyingWorkerId === worker.id || bulkCopying
                                }
                                className={[
                                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-all duration-150",
                                  copyingWorkerId === worker.id || bulkCopying
                                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
                                    : "border-blue-200 bg-blue-50 text-blue-700 hover:-translate-y-0.5 hover:bg-blue-100 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300 dark:hover:bg-blue-950/40",
                                ].join(" ")}
                                title={t("scheduler.copyPrevWeek")}
                              >
                                <span>
                                  {copyingWorkerId === worker.id ? "⏳" : "📋"}
                                </span>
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
                    const workerKey = normalizeId(worker.id);

                    const cellDayKey =
                      /^\d+$/.test(day.key)
                        ? day.key
                        : getBoardDayKeyFromSlotDate(weekStartIso, day.key);

                    const cellSlots =
                      cellDayKey
                        ? assignedSlotsIndex.get(`${workerKey}__${cellDayKey}`) ?? []
                        : [];
                    const totalHoursForDay = cellSlots.reduce(
                      (sum, slot) => sum + getSlotDurationHours(slot),
                      0
                    );

                    const canDrop =
                      activeDragDayKey === null || activeDragDayKey === day.key;

                    const isActiveDropCell =
                      activeDropTarget.workerId === worker.id &&
                      activeDropTarget.dayKey === day.key;

                    const assignedHoursForCell =
                      cellDayKey
                        ? assignedHoursByWorkerDayMap.get(`${workerKey}__${cellDayKey}`) ?? 0
                        : 0;

                    const eligibleOpenSlotsForCell = isDragActive
                      ? []
                      : workerDayEligibleCache.get(getWorkerDayKey(worker.id, cellDayKey)) ?? [];

                    const showInlineAdd =
                      !isDragActive &&
                      assignedHoursForCell < MAX_HOURS_PER_DAY &&
                      eligibleOpenSlotsForCell.length > 0;

                    const disableInlineAdd = isDragActive;

                    return (
                      <WeeklyBoardCell
                        onClickEmpty={() => openQuickCreate(worker, day.key)}
                        key={`${normalizeId(worker.id)}-${day.key}`}
                        workerId={worker.id}
                        dayKey={day.key}
                        canDrop={canDrop}
                        isDropHintVisible={isActiveDropCell}
                        isHighlightedDay={effectiveHighlightedDayKey === day.key}
                        showInlineAdd={showInlineAdd}
                        isDragActive={isDragActive}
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
                                const dispatchView = getSlotDispatchViewFromBoard(slot);
                                const originalSlotId = getOriginalSlotId(slot);

                                return (
                                  <WeeklyBoardAssignmentCard
                                    key={slot.id}
                                    dispatchView={dispatchView}
                                    attemptCount={dispatchView.attempt_count}
                                    latestAttemptNo={dispatchView.latest_attempt_no}
                                    slot={slot}
                                    onEdit={() => setPickerSlotId(slot.id)}
                                    onDelete={() => {
                                      void onDeleteSlot(originalSlotId);
                                    }}
                                    onNotify={() => {
                                      void handleNotifySlot(slot.id);
                                    }}
                                    deleting={
                                      deletingSlotIds.includes(slot.id) ||
                                      deletingSlotIds.includes(originalSlotId)
                                    }
                                    notifying={
                                      notifyingSlotIds.includes(slot.id) ||
                                      respondingSlotIds.includes(slot.id) ||
                                      notifyingSlotIds.includes(originalSlotId) ||
                                      respondingSlotIds.includes(originalSlotId)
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

            </div>
          </div>

          <div className="shrink-0 flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t("scheduler.boardUI.showingWorkersTotal")
                .replace("{{shown}}", String(viewportWorkers.length))
                .replace("{{total}}", String(state.workers.length))}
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
  );

  const boardBody = (
    <>
      {!openShiftsPortalTargetId && (
        <div className="mb-3 flex flex-1 min-h-0 flex-col border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/30 p-3">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
            {t("scheduler.boardUI.openShifts")}
          </div>
          {openShiftsPanelContent}
        </div>
      )}

      {showAssignedBoard ? assignedBoardContent : null}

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
            ? `${getWorkerLabel(cellAssignWorker)} • ${dayLabelMap.get(cellAssignTarget.dayKey) ||
            cellAssignTarget.dayKey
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
              dayLabelMap.get(cellAssignTarget.dayKey) ||
              cellAssignTarget.dayKey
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

      {openShiftsPortalTargetId
        ? (() => {
          const el =
            typeof document !== "undefined"
              ? document.getElementById(openShiftsPortalTargetId)
              : null;

          return el ? createPortal(openShiftsPanelContent, el) : null;
        })()
        : null}

      <SchedulerQuickAddModal
        key={`${quickCreateTarget?.workerId || "no-worker"}-${quickCreateDateIso || "no-date"
          }`}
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
        applyDuration={(durationHours) => {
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
        }}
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

            /* =========================================================
   ADDITIVE:
   prefer weekly runtime visibility scope
   while preserving legacy sendableSlots fallback
   ========================================================= */

            const runtimeNotifySlots =
              confirmWorkerNotify.weeklyVisibleSlots?.length
                ? confirmWorkerNotify.weeklyVisibleSlots
                : confirmWorkerNotify.sendableSlots;

            const slotIds = runtimeNotifySlots
              .map((slot) => slot.id)
              .filter(Boolean);

            if (!slotIds.length) return;

            const notifyResult = await onNotifyWorkerSlots(slotIds, {
              phoneOverride: normalizedPhoneOverride || undefined,
              mode: "worker_weekly",
              workerId: confirmWorkerNotify.workerId,
            });

            if (!notifyResult.ok) return;

            setConfirmWorkerNotify(null);
          } finally {
            setConfirmWorkerNotifySubmitting(false);
          }
        }}
        workerName={confirmWorkerNotify?.workerName || ""}
        phone={
          confirmWorkerNotify?.phoneOverride ||
          confirmWorkerNotify?.phone ||
          ""
        }
        slots={confirmWorkerNotify?.slots || []}
        sendableSlots={confirmWorkerNotify?.sendableSlots || []}
        previewItems={
          confirmWorkerNotify?.previewItems || []
        }
        skippedItems={
          confirmWorkerNotify?.skippedItems || []
        }
      />
    </>
  );

  return dndReady ? (
    <DndContext
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
    >
      {boardBody}

      <DragOverlay>
        {activeDragSlot ? (
          <div className="pointer-events-none w-full max-w-[180px]">
            <WeeklyBoardAssignmentCardPreview
              slot={activeDragSlot}
              dispatchView={getSlotDispatchViewFromBoard(activeDragSlot)}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  ) : (
    boardBody
  );
}