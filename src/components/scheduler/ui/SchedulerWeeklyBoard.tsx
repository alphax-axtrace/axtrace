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
import { Send, Hourglass, CircleCheck, CircleX, AlertCircle } from "lucide-react";
import {
  DndContext,
  type DragEndEvent,
  type DragStartEvent,
  type DragCancelEvent,
  useDraggable,
  useDroppable,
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
  type AggregatedOpenShiftCard,
  type OpenShiftGroup,
} from "./SchedulerOpenShiftsContent";
import {
  getOpenShiftPriority,
  compareOpenShiftPriority,
  getOpenShiftPriorityBadgeClass,
  getOpenShiftPriorityLabel,
} from "./openShiftPriority";
import SchedulerSearchBar from "./SchedulerSearchBar";
import SchedulerDrawer from "./SchedulerDrawer";
import ConfirmModal from "./ConfirmModal";
import { validateManualVsAutoAssignment } from "../application/validateManualVsAutoAssignment";
import {
  logSchedulerGovernanceEvent,
  type SchedulerGovernanceEvent,
} from "../application/logSchedulerGovernanceEvent";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  quickAddSchedulerApi,
  copyPreviousWeekSchedulerApi,
  deleteSlotSchedulerApi,
} from "../workspace/api/schedulerWorkspaceApi";
import {
  QUICK_ADD_TIME_OPTIONS,
  addHoursToTimeOption,
  formatTimeOptionLabel,
  getEndTimeOptionsAfter,
} from "../workspace/utils/quickAddTime";
import {
  addDaysUtc,
  buildOpenShiftAggregateKey,
  buildPaginationItems,
  canAssignWorkerToSlot,
  formatDurationHours,
  formatHoursLabel,
  formatShortDateUtc,
  formatTimeRange,
  getEligibleOpenSlotsForWorkerDay,
  getOutletLabel,
  getOutletZoneBySlot,
  getShiftLabel,
  getSlotDurationHours,
  getSlotRemarks,
  getSlotStatus,
  getString,
  getStringArray,
  getWorkerDisplayLabel,
  getWorkerId,
  getWorkerLabel,
  getWorkerLocationPreferences,
  getWorkerPersonName,
  getWorkerType,
  isAssignedSlot,
  isPastSchedulerDay,
  isTodayBoardDay,
  isUnassignedSlot,
  parseHourMinutes,
  parseIsoDateAsUtc,
  rangesOverlap,
  slotConflictsWithAssignedSlot,
  sortAssignedSlots,
  sortSlotsWithinDay,
  type WeeklyBoardDay,
  workerAllowsSlotLocation,
} from "../workspace/utils/weeklyBoardHelpers";
import { buildSlotDispatchView } from "../workspace/dispatch/dispatchMappers";
import type {
  FrontendDispatchDisplayState,
  FrontendSlotDispatchView,
} from "../workspace/dispatch/dispatchTypes";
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
  | "rejected"
  | "unavailable";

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

function getOutletLocationTokensBySlot(
  slot: JobSlot,
  outlets: SchedulerState["outlets"]
): string[] {
  const record = slot as unknown as Record<string, unknown>;
  const slotOutletId = getString(record["outlet_id"]).trim();
  const slotOutletName =
    (getString(record["outlet_name"]) || getString(record["outlet"])).trim();

  const outlet =
    outlets.find((o) => {
      const outletRecord = o as unknown as Record<string, unknown>;
      const outletId = getString(outletRecord["id"]).trim();
      const outletName = getString(outletRecord["name"]).trim();
      return (
        (slotOutletId && outletId === slotOutletId) ||
        (slotOutletName && outletName === slotOutletName)
      );
    }) ?? null;

  const outletRecord = outlet as unknown as Record<string, unknown> | null;

  const tokens = [
    slotOutletId,
    slotOutletName,
    outletRecord ? getString(outletRecord["zone"]).trim() : "",
    outletRecord ? getString(outletRecord["location"]).trim() : "",
    outletRecord ? getString(outletRecord["name"]).trim() : "",
  ];

  return tokens.filter(Boolean);
}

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

function buildAggregatedOpenShiftGroups(args: {
  visibleAssignedSlots: JobSlot[];
  visibleUnassignedSlots: JobSlot[];
  days: WeeklyBoardDay[];
  dayLabelMap: Map<string, string>;
  weekStartIso: string;
}): OpenShiftGroup[] {
  const {
    visibleAssignedSlots,
    visibleUnassignedSlots,
    days,
    dayLabelMap,
    weekStartIso,
  } = args;
  const aggregateMap = new Map<
    string,
    {
      dayKey: string;
      outletLabel: string;
      shiftLabel: string;
      timeLabel: string;
      assignedSlots: JobSlot[];
      openSlots: JobSlot[];
    }
  >();

  const allVisibleSlots = [...visibleAssignedSlots, ...visibleUnassignedSlots];

  for (const slot of allVisibleSlots) {
    const aggregateKey = buildOpenShiftAggregateKey(slot);
    const existing = aggregateMap.get(aggregateKey) ?? {
      dayKey: String(slot.dow),
      outletLabel: getOutletLabel(slot),
      shiftLabel: getShiftLabel(slot),
      timeLabel: formatTimeRange(slot),
      assignedSlots: [],
      openSlots: [],
    };

    if (isAssignedSlot(slot)) {
      existing.assignedSlots.push(slot);
    } else if (isUnassignedSlot(slot)) {
      existing.openSlots.push(slot);
    }

    aggregateMap.set(aggregateKey, existing);
  }

  const byDay = new Map<string, AggregatedOpenShiftCard[]>();

  for (const [aggregateKey, aggregate] of aggregateMap.entries()) {
    const requiredCount = aggregate.assignedSlots.length + aggregate.openSlots.length;
    const assignedCount = aggregate.assignedSlots.length;
    const openCount = aggregate.openSlots.length;

    if (requiredCount <= 0 || openCount <= 0) continue;

    const representativeOpenSlot = sortSlotsWithinDay(aggregate.openSlots)[0];
    if (!representativeOpenSlot) continue;

    const priority = getOpenShiftPriority({
      dayKey: aggregate.dayKey,
      assignedCount,
      openCount,
      isPastDay: isPastSchedulerDay(aggregate.dayKey, weekStartIso),
    });

    const card: AggregatedOpenShiftCard = {
      aggregateKey,
      dayKey: aggregate.dayKey,
      dayLabel: dayLabelMap.get(aggregate.dayKey) || aggregate.dayKey,
      outletLabel: aggregate.outletLabel,
      shiftLabel: aggregate.shiftLabel,
      timeLabel: aggregate.timeLabel,
      requiredCount,
      assignedCount,
      openCount,
      representativeOpenSlot,
      priority,
    };

    const current = byDay.get(aggregate.dayKey) ?? [];
    current.push(card);
    byDay.set(aggregate.dayKey, current);
  }

  const groups: OpenShiftGroup[] = [];

  for (const day of days) {
    const items = [...(byDay.get(day.key) ?? [])];

    items.sort((a, b) => {
      const priorityCompare = compareOpenShiftPriority(a.priority, b.priority);
      if (priorityCompare !== 0) return priorityCompare;

      const timeCompare = a.timeLabel.localeCompare(b.timeLabel);
      if (timeCompare !== 0) return timeCompare;

      const outletCompare = a.outletLabel.localeCompare(b.outletLabel);
      if (outletCompare !== 0) return outletCompare;

      return a.aggregateKey.localeCompare(b.aggregateKey);
    });

    if (!items.length) continue;

    groups.push({
      dayKey: day.key,
      dayLabel: dayLabelMap.get(day.key) || day.label,
      items,
    });
  }

  return groups;
}

function buildAggregatedOpenShiftCardsForDay(args: {
  assignedSlots: JobSlot[];
  eligibleOpenSlots: JobSlot[];
  dayKey: string;
  dayLabel: string;
  weekStartIso: string;
}): AggregatedOpenShiftCard[] {
  const { assignedSlots, eligibleOpenSlots, dayKey, dayLabel, weekStartIso } =
    args;

  const aggregateMap = new Map<
    string,
    {
      outletLabel: string;
      shiftLabel: string;
      timeLabel: string;
      assignedSlots: JobSlot[];
      openSlots: JobSlot[];
    }
  >();

  const sameDayAssignedSlots = assignedSlots.filter(
    (slot) => String(slot.dow) === dayKey
  );

  const allSlots = [...sameDayAssignedSlots, ...eligibleOpenSlots];

  for (const slot of allSlots) {
    const aggregateKey = buildOpenShiftAggregateKey(slot);

    const existing = aggregateMap.get(aggregateKey) ?? {
      outletLabel: getOutletLabel(slot),
      shiftLabel: getShiftLabel(slot),
      timeLabel: formatTimeRange(slot),
      assignedSlots: [],
      openSlots: [],
    };

    if (isAssignedSlot(slot)) {
      existing.assignedSlots.push(slot);
    } else if (isUnassignedSlot(slot)) {
      existing.openSlots.push(slot);
    }

    aggregateMap.set(aggregateKey, existing);
  }

  const items: AggregatedOpenShiftCard[] = [];

  for (const [aggregateKey, aggregate] of aggregateMap.entries()) {
    const requiredCount = aggregate.assignedSlots.length + aggregate.openSlots.length;
    const assignedCount = aggregate.assignedSlots.length;
    const openCount = aggregate.openSlots.length;

    if (openCount <= 0) continue;

    const representativeOpenSlot = sortSlotsWithinDay(aggregate.openSlots)[0];
    if (!representativeOpenSlot) continue;

    const priority = getOpenShiftPriority({
      dayKey,
      assignedCount,
      openCount,
      isPastDay: isPastSchedulerDay(dayKey, weekStartIso),
    });

    items.push({
      aggregateKey,
      dayKey,
      dayLabel,
      outletLabel: aggregate.outletLabel,
      shiftLabel: aggregate.shiftLabel,
      timeLabel: aggregate.timeLabel,
      requiredCount,
      assignedCount,
      openCount,
      representativeOpenSlot,
      priority,
    });
  }

  items.sort((a, b) => {
    const priorityCompare = compareOpenShiftPriority(a.priority, b.priority);
    if (priorityCompare !== 0) return priorityCompare;

    const timeCompare = a.timeLabel.localeCompare(b.timeLabel);
    if (timeCompare !== 0) return timeCompare;

    const outletCompare = a.outletLabel.localeCompare(b.outletLabel);
    if (outletCompare !== 0) return outletCompare;

    return a.aggregateKey.localeCompare(b.aggregateKey);
  });

  return items;
}

function InlineAddSlotButton(props: {
  onClick: () => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  const { onClick, compact = false, disabled = false } = props;
  const { t } = useI18n();

  return (
    <button
      type="button"
      disabled={disabled}
      className={[
        "w-full rounded-xl border transition-colors",
        disabled
          ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500"
          : "border-dashed border-slate-300 bg-slate-50/80 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300 dark:hover:bg-slate-900/70",
        compact ? "px-2 py-1.5 text-[11px]" : "min-h-[54px] px-2 py-1.5 text-[11px]",
      ].join(" ")}
      onClick={onClick}
      title={t("scheduler.boardUI.assign")}
      aria-label={t("scheduler.boardUI.assign")}
    >
      <div className="flex h-full w-full items-center justify-center">
        <div className="flex items-center gap-1.5">
          <span className="text-base font-semibold leading-none">+</span>
          {!compact ? (
            <span className="text-[11px] font-semibold tracking-wide">
              {t("scheduler.boardUI.assign")}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}

function DraggableAssignmentCard(props: {
  slot: JobSlot;
  dispatchView: FrontendSlotDispatchView;
  onEdit: (slotId: string) => void;
  onDelete: (slotId: string) => void;
  onNotify: (slotId: string) => void;
  deleting?: boolean;
  notifying?: boolean;
}) {
  const {
    slot,
    dispatchView,
    onEdit,
    onDelete,
    onNotify,
    deleting = false,
    notifying = false,
  } = props;

  const { t } = useI18n();

  const workerId = getResolvedAssignedWorkerId(slot);
  const dayKey = String(slot.dow);
  const remarks = getSlotRemarks(slot);
  const outletLabel = getOutletLabel(slot);

  const shiftLabel = getShiftLabel(slot).toUpperCase();

  const isOff =
    getSlotStatus(slot) === "OFF" ||
    outletLabel.toUpperCase() === "OFF" ||
    shiftLabel === "OFF";

  const slotRecord = slot as unknown as Record<string, unknown>;
  const outletId = getString(slotRecord["outlet_id"]).toUpperCase();

  const isDiscipline =
    getSlotStatus(slot) === "DISCIPLINE_ISSUE" ||
    outletId === "DISCIPLINE_ISSUE" ||
    shiftLabel === "DISCIPLINE_ISSUE";

  const displayState = dispatchView.display_state;

  const isSendable = displayState === "sendable";
  const isPending = displayState === "pending";
  const isAccepted = displayState === "accepted";
  const isRejected = displayState === "rejected";
  const isSkipped = displayState === "skipped";
  const isIgnored = displayState === "ignored";
  const isAlreadyDispatched = displayState === "already_dispatched";

  const isNonSendableState =
    isSkipped || isIgnored || isAlreadyDispatched;

  const canNotify = dispatchView.can_notify;
  const showWhatsappControls = false;

  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `slot:${slot.id}`,
      data: {
        type: "slot-card",
        slotId: slot.id,
        sourceWorkerId: workerId,
        dayKey,
      } satisfies DragCardData,
    });

  const style = transform
    ? {
      transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      zIndex: 30,
    }
    : undefined;

  const duration = getSlotDurationHours(slot);
  const progressWidth = `${Math.min(100, (duration / 12) * 100)}%`;

  const accentClass = isOff
    ? "bg-slate-300 dark:bg-slate-700"
    : isDiscipline
      ? "bg-red-500 dark:bg-red-500"
      : isSendable
        ? "bg-blue-500 dark:bg-blue-500"
        : isPending
          ? "bg-yellow-400 dark:bg-yellow-500"
          : isAccepted
            ? "bg-emerald-500 dark:bg-emerald-500"
            : isRejected
              ? "bg-red-500 dark:bg-red-500"
              : isNonSendableState
                ? "bg-orange-500 dark:bg-orange-500"
                : "bg-slate-300 dark:bg-slate-600";

  const progressClass = isOff
    ? "bg-slate-300 dark:bg-slate-700"
    : isDiscipline
      ? "bg-red-400 dark:bg-red-400"
      : isSendable
        ? "bg-blue-400 dark:bg-blue-500"
        : isPending
          ? "bg-yellow-400 dark:bg-yellow-500"
          : isAccepted
            ? "bg-emerald-400 dark:bg-emerald-500"
            : isRejected
              ? "bg-red-400 dark:bg-red-500"
              : isNonSendableState
                ? "bg-orange-400 dark:bg-orange-500"
                : "bg-slate-300 dark:bg-slate-600";

  const outletParts = outletLabel.includes(" - ")
    ? outletLabel.split(" - ")
    : [outletLabel];

  const primaryOutlet = outletParts.slice(0, 2).join(" · ");
  const secondaryOutlet =
    outletParts.length > 2 ? outletParts.slice(2).join(" · ") : "";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        "group relative w-full overflow-hidden rounded-2xl border transition-all duration-200",
        isOff
          ? "border-slate-200 bg-slate-50/95 dark:border-slate-700 dark:bg-slate-900/60"
          : isDiscipline
            ? "border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20"
            : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-950/90",

        // WhatsApp state colors
        isSendable
          ? "border-blue-200 bg-blue-50 dark:border-blue-900/40 dark:bg-blue-950/20"
          : "",
        isPending
          ? "border-yellow-200 bg-white dark:border-yellow-800/70 dark:bg-slate-950/90"
          : "",
        isAccepted
          ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/20"
          : "",
        isRejected
          ? "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/20"
          : "",
        isNonSendableState
          ? "border-orange-300 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/20"
          : "",

        "backdrop-blur-sm px-3 py-2",
        (slot as unknown as Record<string, unknown>)["source"] === "COPY_WEEK"
          ? "animate-[fadeIn_0.25s_ease-out]"
          : "",
        deleting
          ? "scale-[0.98] opacity-40 blur-[1px] pointer-events-none"
          : "",

        // state emphasis
        isPending
          ? "ring-1 ring-yellow-200/70 shadow-[0_6px_18px_rgba(234,179,8,0.08)]"
          : "",
        isAccepted
          ? "ring-2 ring-emerald-300 shadow-[0_0_0_1px_rgba(16,185,129,0.20),0_10px_28px_rgba(16,185,129,0.18)]"
          : "",
        isRejected
          ? "ring-2 ring-red-300 shadow-[0_0_0_1px_rgba(239,68,68,0.18),0_10px_24px_rgba(239,68,68,0.10)]"
          : "",
        isNonSendableState
          ? "ring-1 ring-orange-200/80 shadow-[0_6px_18px_rgba(249,115,22,0.10)]"
          : "",

        isDragging
          ? "opacity-90 shadow-lg"
          : "shadow-[0_4px_14px_rgba(15,23,42,0.08)] hover:shadow-[0_10px_24px_rgba(15,23,42,0.12)] hover:-translate-y-[1px]",
      ].join(" ")}
      title={t("scheduler.boardUI.assign")}
    >
      <div
        className={["absolute left-0 top-0 bottom-0 w-1", accentClass].join(" ")}
      />

      {!isOff ? (
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-slate-200/80 to-transparent opacity-70 dark:via-slate-700/60" />
      ) : null}

      <div className="flex items-start gap-2">
        <div
          className="min-w-0 flex-1 cursor-pointer"
          onClick={() => onEdit(slot.id)}
          title={t("scheduler.boardUI.assign")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onEdit(slot.id);
            }
          }}
        >
          {!isOff && !isDiscipline ? (
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {isSendable ? (
                  <span className="inline-flex rounded-full border border-blue-200 bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300">
                    Ready
                  </span>
                ) : null}

                {isPending ? (
                  <span className="inline-flex rounded-full border border-yellow-200 bg-yellow-50 px-2 py-0.5 text-[10px] font-semibold text-yellow-700 dark:border-yellow-800/70 dark:bg-yellow-950/20 dark:text-yellow-300">
                    Pending
                  </span>
                ) : null}

                {isAccepted ? (
                  <span className="inline-flex rounded-full border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                    Confirmed
                  </span>
                ) : null}

                {isRejected ? (
                  <span className="inline-flex rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300">
                    Rejected
                  </span>
                ) : null}

                {isSkipped ? (
                  <span className="inline-flex rounded-full border border-orange-300 bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-300">
                    Skipped
                  </span>
                ) : null}

                {isIgnored ? (
                  <span className="inline-flex rounded-full border border-orange-300 bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-300">
                    Ignored
                  </span>
                ) : null}

                {isAlreadyDispatched ? (
                  <span className="inline-flex rounded-full border border-orange-300 bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-300">
                    Already dispatched
                  </span>
                ) : null}
              </div>

              {showWhatsappControls ? (
                <div
                  className="shrink-0"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                >
                  {isSendable ? (
                    <button
                      type="button"
                      disabled={notifying}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onNotify(slot.id);
                      }}
                      title={notifying ? "Sending WhatsApp..." : "Send WhatsApp"}
                      aria-label={notifying ? "Sending WhatsApp..." : "Send WhatsApp"}
                      className={[
                        "inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150",
                        notifying
                          ? "cursor-not-allowed bg-emerald-300 text-white shadow-none"
                          : "bg-emerald-500 text-white shadow-[0_4px_12px_rgba(16,185,129,0.18)] hover:-translate-y-0.5 hover:bg-emerald-600 active:translate-y-0",
                      ].join(" ")}
                    >
                      {notifying ? <Hourglass className="h-4 w-4" /> : <Send className="h-3.5 w-3.5" />}
                    </button>
                  ) : isPending ? (
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                      <Hourglass className="h-4 w-4" />
                    </div>
                  ) : isAccepted ? (
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <CircleCheck className="h-4 w-4" />
                    </div>
                  ) : isRejected ? (
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-100 text-red-700">
                      <CircleX className="h-4 w-4" />
                    </div>
                  ) : isNonSendableState ? (
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-100 text-red-700">
                      <AlertCircle className="h-4 w-4" />
                    </div>
                  ) : (
                    <div className="h-9 w-9" />
                  )}
                </div>
              ) : null}
            </div>
          ) : null}

          {isOff ? (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <span className="rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {t("scheduler.boardUI.off")}
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  {formatDurationHours(slot)?.replace("hrs", "h")}
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                  {formatTimeOptionLabel(slot.start)} → {formatTimeOptionLabel(slot.end)}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] font-bold tracking-[0.08em] text-slate-400 dark:text-slate-500">
                    {formatDurationHours(slot)?.replace("hrs", "h")}
                  </div>

                  <div
                    className={[
                      "shrink-0 select-none rounded-xl border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-400",
                      "hover:border-slate-300 hover:text-slate-600 cursor-grab active:cursor-grabbing",
                      "dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-500 dark:hover:text-slate-300",
                      isDragging ? "shadow-sm" : "",
                    ].join(" ")}
                    {...attributes}
                    {...listeners}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                  >
                    ⋮
                  </div>
                </div>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800">
                <div
                  className={["h-full rounded-full", progressClass].join(" ")}
                  style={{ width: progressWidth }}
                />
              </div>

              <div className="mt-2.5">
                <div className="flex flex-col items-start gap-1">
                  <div
                    className={[
                      "w-full truncate text-[12px] font-semibold",
                      isDiscipline
                        ? "text-red-700 dark:text-red-300"
                        : "text-slate-700 dark:text-slate-200",
                    ].join(" ")}
                  >
                    {primaryOutlet}
                  </div>
                </div>

                {secondaryOutlet ? (
                  <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {secondaryOutlet}
                  </div>
                ) : null}

                {(slot as unknown as Record<string, unknown>)["source"] === "COPY_WEEK" ? (
                  <span className="mt-1 inline-flex max-w-full rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
                    {t("scheduler.copiedBadge")}
                  </span>
                ) : null}
              </div>
            </>
          )}

          {remarks ? (
            <div className="mt-2 flex items-start gap-1.5 rounded-md border border-amber-200/70 bg-amber-50/70 px-2 py-1 text-[10px] leading-4 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-200">
              <span className="mt-[1px]">⚠</span>
              <span className="line-clamp-2">{remarks}</span>
            </div>
          ) : null}

          {showWhatsappControls ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {(isRejected || isNonSendableState) ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onEdit(slot.id);
                  }}
                  className="inline-flex rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Reassign
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onDelete(slot.id);
        }}
        disabled={deleting}
        className={[
          "absolute bottom-2 right-2 z-10",
          "h-7 w-7 rounded-full flex items-center justify-center",
          "transition-all duration-200",
          deleting
            ? "bg-slate-200 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500"
            : [
              "opacity-0 scale-90 translate-y-1",
              "group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0",
              "bg-white/95 backdrop-blur",
              "text-red-500",
              "hover:bg-red-50 hover:text-red-600",
              "shadow-sm hover:shadow-md",
              "dark:bg-slate-950/90 dark:text-red-400 dark:hover:bg-red-950/30",
            ].join(" "),
        ].join(" ")}
        title={deleting ? "Deleting..." : "Delete"}
      >
        {deleting ? (
          <span className="animate-spin text-[12px]">⏳</span>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="M19 6l-1 14H6L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
          </svg>
        )}
      </button>
    </div>

  );
}

function getWorkerNotifySummaryState(
  slots: JobSlot[],
  getDispatchView: (slot: JobSlot) => FrontendSlotDispatchView
): WorkerNotifySummaryState {
  if (!slots.length) {
    return "unavailable";
  }

  const dispatchViews = slots.map(getDispatchView);

  const hasSendable = dispatchViews.some((view) => view.can_notify);
  if (hasSendable) {
    return "sendable";
  }

  const hasPending = dispatchViews.some(
    (view) => view.display_state === "pending"
  );
  if (hasPending) {
    return "pending";
  }

  const hasRejected = dispatchViews.some(
    (view) => view.display_state === "rejected"
  );
  if (hasRejected) {
    return "rejected";
  }

  const allAccepted =
    dispatchViews.length > 0 &&
    dispatchViews.every((view) => view.display_state === "accepted");

  if (allAccepted) {
    return "accepted";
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

      case "rejected":
        return [
          base,
          "cursor-not-allowed border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300",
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

    case "rejected":
      return {
        buttonLabel: "Rejected assignments",
        helperText: "This worker has rejected assignments. Review or resend if allowed.",
      };

    default:
      return {
        buttonLabel: "Send WhatsApp",
        helperText: "No notify-eligible assignments",
      };
  }
}

function SchedulerAssignOpenShiftContent(props: {
  worker: SchedulerState["workers"][number];
  dayKey: string;
  dayLabel: string;
  items: AggregatedOpenShiftCard[];
  onAssign: (slotId: string) => void;
}) {
  const { worker, dayLabel, items, onAssign } = props;
  const [searchText, setSearchText] = useState("");
  const { t } = useI18n();

  const filteredItems = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    if (!keyword) return items;

    return items.filter((item) => {
      const haystack = [
        item.outletLabel,
        item.dayLabel,
        item.timeLabel,
        item.shiftLabel,
        formatDurationHours(item.representativeOpenSlot),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(keyword);
    });
  }, [items, searchText]);

  return (
    <div className="flex h-full min-h-0 flex-col rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="shrink-0 space-y-4">
        <section className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t("scheduler.boardUI.worker")}
              </div>

              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {getWorkerLabel(worker)}
              </div>

              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {worker.id} • {dayLabel}
              </div>

              <div className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                {t("scheduler.boardUI.drawerSubtitle")}
              </div>
            </div>

            <div className="shrink-0">
              <div className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {t("scheduler.boardUI.openShift")}
              </div>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-2">
          <SchedulerSearchBar
            value={searchText}
            onChange={setSearchText}
            onReset={() => setSearchText("")}
            placeholder={t("scheduler.filters.searchShift")}
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        <div className="mt-4 space-y-3">
          <section className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.boardUI.openShifts")}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {filteredItems.length}
                </div>
              </div>

              <div className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {filteredItems.length > 0
                  ? t("scheduler.status.ready")
                  : t("scheduler.status.unavailable")}
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {!filteredItems.length ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 dark:border-slate-800">
                  <div className="text-sm text-slate-700 dark:text-slate-200">
                    {items.length > 0
                      ? t("scheduler.boardUI.empty.noMatch")
                      : t("scheduler.boardUI.empty.noShifts")}
                  </div>

                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {items.length > 0
                      ? t("common.search")
                      : t("scheduler.boardUI.empty.noShifts")}
                  </div>
                </div>
              ) : (
                <>
                  {filteredItems.map((item) => (
                    <button
                      key={item.aggregateKey}
                      type="button"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-left transition hover:bg-slate-50 active:scale-[0.995] dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900/40"
                      onClick={() => onAssign(item.representativeOpenSlot.id)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {item.outletLabel}
                            </div>

                            <span className={getOpenShiftPriorityBadgeClass(item.priority)}>
                              {getOpenShiftPriorityLabel(item.priority)}
                            </span>
                          </div>

                          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {dayLabel} • {item.timeLabel}
                            {formatDurationHours(item.representativeOpenSlot)
                              ? ` • ${formatDurationHours(item.representativeOpenSlot)}`
                              : ""}
                          </div>

                          <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                            {item.assignedCount} / {item.requiredCount}{" "}
                            {t("scheduler.boardUI.assigned").toLowerCase()}
                          </div>
                        </div>

                        <div className="shrink-0 rounded-full border-slate-200 bg-white dark:bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                          {t("scheduler.boardUI.assign")}
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

const DroppableBoardCell = React.memo(function DroppableBoardCell(props: {
  workerId: string;
  dayKey: string;
  canDrop: boolean;
  isDropHintVisible: boolean;
  isHighlightedDay: boolean;
  showInlineAdd: boolean;
  isDragActive: boolean;
  disableInlineAdd: boolean;
  onInlineAdd: () => void;
  onClickEmpty?: () => void;
  children: React.ReactNode;
}) {
  const {
    workerId,
    dayKey,
    canDrop,
    isDropHintVisible,
    isHighlightedDay,
    showInlineAdd,
    isDragActive,
    disableInlineAdd,
    onInlineAdd,
    onClickEmpty,
    children,
  } = props;

  const { t } = useI18n();

  const { setNodeRef } = useDroppable({
    id: `cell:${workerId}:${dayKey}`,
    disabled: !canDrop,
    data: {
      type: "board-cell",
      targetWorkerId: workerId,
      targetDayKey: dayKey,
    },
  });

  const attachNodeRef = useCallback(
    (node: HTMLDivElement | null) => {
      setNodeRef(node);
    },
    [setNodeRef]
  );

  const hasChildren = React.Children.toArray(children).some(Boolean);

  return (
    <div
      ref={attachNodeRef}
      className={[
        "relative border-b border-r border-slate-200 dark:border-slate-800 p-1.5 min-h-[58px] bg-white/90 dark:bg-slate-950/90 transition-colors",
        isHighlightedDay ? "bg-amber-50/40 dark:bg-amber-950/10" : "",
        isDragActive && !canDrop
          ? "bg-slate-50/70 dark:bg-slate-900/30 opacity-55"
          : "",
      ].join(" ")}
    >
      {hasChildren ? (
        <div className="flex flex-col gap-1.5">
          {children}
          {showInlineAdd ? (
            <InlineAddSlotButton
              onClick={onInlineAdd}
              compact
              disabled={disableInlineAdd}
            />
          ) : null}
        </div>
      ) : showInlineAdd ? (
        <div className="h-full flex">
          <InlineAddSlotButton onClick={onInlineAdd} disabled={disableInlineAdd} />
        </div>
      ) : (
        <button
          type="button"
          onClick={onClickEmpty}
          className="h-full w-full cursor-pointer text-left"
        >
          <div
            className={[
              "h-full rounded-xl border px-3 py-2 flex items-center justify-center text-center transition-colors",
              isDragActive && !canDrop
                ? "border-dashed border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/30"
                : isHighlightedDay
                  ? "border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/10"
                  : "border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/10",
            ].join(" ")}
          >
            {isDropHintVisible && canDrop ? (
              <div>
                <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  {t("scheduler.boardUI.dropHere")}
                </div>
                <div className="mt-1 text-[10px] text-slate-500">
                  {t("scheduler.boardUI.dragHint")}
                </div>
              </div>
            ) : isDragActive && !canDrop ? (
              <div>
                <div className="text-[11px] text-slate-400">
                  {t("scheduler.boardUI.noShift")}
                </div>
              </div>
            ) : (
              <div>
                <div
                  className={[
                    "text-[11px]",
                    isHighlightedDay
                      ? "text-amber-600 dark:text-amber-300"
                      : "text-slate-400",
                  ].join(" ")}
                >
                  {isHighlightedDay
                    ? t("scheduler.boardUI.status.needAttention")
                    : t("scheduler.boardUI.noShift")}
                </div>
              </div>
            )}
          </div>
        </button>
      )}
    </div>
  );
});

const WorkerRow = React.memo(function WorkerRow({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
});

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
    slotId: string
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
  const [workerPage, setWorkerPage] = useState(1);
  const [workerPageSize, setWorkerPageSize] = useState(10);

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

  // copy system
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

  useEffect(() => {
    if (!highlightedDayKey) return;

    const scrollContainer = boardScrollRef.current;
    const targetHeader = dayHeaderRefs.current[highlightedDayKey];

    if (!scrollContainer || !targetHeader) return;

    const containerRect = scrollContainer.getBoundingClientRect();
    const targetRect = targetHeader.getBoundingClientRect();

    const currentScrollLeft = scrollContainer.scrollLeft;
    const targetLeftWithinContainer =
      targetRect.left - containerRect.left + currentScrollLeft;
    const targetRightWithinContainer = targetLeftWithinContainer + targetRect.width;

    const visibleLeft = currentScrollLeft;
    const visibleRight = currentScrollLeft + scrollContainer.clientWidth;

    const horizontalPadding = 24;

    if (
      targetLeftWithinContainer >= visibleLeft + horizontalPadding &&
      targetRightWithinContainer <= visibleRight - horizontalPadding
    ) {
      return;
    }

    const nextScrollLeft = Math.max(
      0,
      targetLeftWithinContainer - 240 - horizontalPadding
    );

    scrollContainer.scrollTo({
      left: nextScrollLeft,
      behavior: "smooth",
    });
  }, [highlightedDayKey]);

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

    function isHidden(slot: JobSlot) {
      const record = slot as unknown as Record<string, unknown>;
      const id = getString(record["id"]);
      const slotId = getString(record["slot_id"]);

      return hiddenSet.has(id) || hiddenSet.has(slotId);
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

  const totalWorkerPages = Math.max(
    1,
    Math.ceil(visibleWorkers.length / workerPageSize)
  );

  const forcedFirstPage =
    deferredBoardWorkerSearch.trim().length > 0 ||
    selectedWorkerType !== "all" ||
    selectedZone !== "all" ||
    selectedOutlet !== "all" ||
    selectedStatus !== "all";

  const resolvedWorkerPage = forcedFirstPage ? 1 : workerPage;
  const safeWorkerPage = Math.min(resolvedWorkerPage, totalWorkerPages);

  const pagedWorkers = useMemo(() => {
    const start = (safeWorkerPage - 1) * workerPageSize;
    const end = start + workerPageSize;
    return visibleWorkers.slice(start, end);
  }, [visibleWorkers, safeWorkerPage, workerPageSize]);

  const workerPaginationItems = useMemo(() => {
    return buildPaginationItems(safeWorkerPage, totalWorkerPages);
  }, [safeWorkerPage, totalWorkerPages]);

  useEffect(() => {
    boardScrollRef.current?.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, [safeWorkerPage]);

  const slotById = useMemo(() => {
    const map = new Map<string, JobSlot>();
    for (const s of mergedSlots) {
      map.set(s.id, s);
    }
    return map;
  }, [mergedSlots]);

  const assignedSlots = useMemo(() => {
    const filtered = baseAssignedSlots.filter((slot) => {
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

    const dedupedByBusinessKey = new Map<string, JobSlot>();

    for (const slot of filtered) {
      const record = slot as unknown as Record<string, unknown>;

      const workerId = getResolvedAssignedWorkerId(slot);
      const date = getString(record["date"]).trim();
      const outletId =
        getString(record["outlet_id"]).trim() ||
        getString(record["restaurant_id"]).trim();
      const start = getString(record["start"]).trim();
      const end = getString(record["end"]).trim();

      const businessKey = [workerId, date, outletId, start, end].join("__");

      const existing = dedupedByBusinessKey.get(businessKey);

      if (!existing) {
        dedupedByBusinessKey.set(businessKey, slot);
        continue;
      }

      const existingScore = getDispatchSignalScore(existing);
      const nextScore = getDispatchSignalScore(slot);

      if (nextScore >= existingScore) {
        dedupedByBusinessKey.set(businessKey, slot);
      }
    }

    return Array.from(dedupedByBusinessKey.values());
  }, [baseAssignedSlots, selectedOutlet, selectedZone, state.outlets]);

  const assignedSlotsIndex = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      const dayKey = String(slot.dow);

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
  }, [assignedSlots]);

  const unassignedSlots = useMemo(() => {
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
  }, [baseUnassignedSlots, selectedOutlet, selectedZone, state.outlets]);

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
      const dayKey = String(slot.dow);
      const list = byDay.get(dayKey);

      if (!list) continue;
      if (list.length >= MAX_OPEN_SHIFTS_PER_DAY) continue;

      list.push(slot);
    }

    return days.flatMap((day) => byDay.get(day.key) ?? []);
  }, [unassignedSlots, days]);

  const unassignedSlotsByDay = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const slot of limitedUnassignedSlots) {
      const key = String(slot.dow);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(slot);
    }

    return map;
  }, [limitedUnassignedSlots]);

  const workerDayEligibleCache = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const worker of pagedWorkers) {
      for (const day of days) {
        const key = `${worker.id}__${day.key}`;
        const slotsForDay = unassignedSlotsByDay.get(day.key) ?? [];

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
  }, [pagedWorkers, days, unassignedSlotsByDay, assignedSlots, state.outlets]);

  const showOpenShifts = selectedStatus === "all" || selectedStatus === "open";
  const showAssignedBoard =
    selectedStatus === "all" || selectedStatus === "assigned";

  const aggregatedOpenShiftGroups = useMemo(() => {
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

    for (const worker of pagedWorkers) {
      map.set(worker.id, 0);
    }

    const pagedWorkerSet = new Set(pagedWorkers.map((w) => w.id));

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      if (!workerId || !pagedWorkerSet.has(workerId)) continue;

      const current = map.get(workerId) ?? 0;
      map.set(workerId, current + getSlotDurationHours(slot));
    }

    return map;
  }, [assignedSlots, pagedWorkers]);

  const assignedHoursByWorkerDayMap = useMemo(() => {
    const map = new Map<string, number>();

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      const dayKey = String(slot.dow);

      if (!workerId) continue;

      const key = `${workerId}__${dayKey}`;
      const current = map.get(key) ?? 0;
      map.set(key, current + getSlotDurationHours(slot));
    }

    return map;
  }, [assignedSlots]);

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
      display_state: slotDispatchView.display_state,
      blocked_reason: slotDispatchView.blocked_reason ?? null,
      allowed_actions: [
        ...(slotDispatchView.can_notify ? (["notify", "send"] as const) : []),
        ...(slotDispatchView.can_accept ? (["accept"] as const) : []),
        ...(slotDispatchView.can_reject ? (["reject"] as const) : []),
      ],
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

      try {
        const workerId = quickCreateTarget.workerId;

        type RecentQuickAddItem = {
          workerId: string;
          outletId: string;
          outletName: string;
          startTime: string;
          endTime: string;
          mode: QuickAddDraft["mode"];
          updatedAt: number;
        };

        type RecentQuickAddStore = Record<string, RecentQuickAddItem[]>;

        const selectedOutletOption =
          quickCreateOutletOptions.find(
            (item) => item.id === quickCreateDraft.locationId
          ) ?? null;

        const raw = window.localStorage.getItem(
          "axtrace.scheduler.quickadd.recent.v1"
        );

        let store: RecentQuickAddStore = {};

        if (raw) {
          try {
            const parsed = JSON.parse(raw) as unknown;

            if (
              parsed &&
              typeof parsed === "object" &&
              !Array.isArray(parsed)
            ) {
              store = parsed as RecentQuickAddStore;
            }
          } catch {
            // ignore parse error
          }
        }

        const currentItems = Array.isArray(store[workerId])
          ? store[workerId]
          : [];

        const normalizedOutletId =
          quickCreateDraft.mode === "off"
            ? "OFF"
            : quickCreateDraft.mode === "discipline_issue"
              ? "DISCIPLINE_ISSUE"
              : quickCreateDraft.locationId;

        const normalizedOutletName =
          quickCreateDraft.mode === "off"
            ? t("scheduler.quickAddSpecialOff")
            : quickCreateDraft.mode === "discipline_issue"
              ? t("scheduler.quickAddSpecialDisciplineIssue")
              : selectedOutletOption?.name || quickCreateDraft.locationId;

        const nextItem: RecentQuickAddItem = {
          workerId,
          outletId: normalizedOutletId,
          outletName: normalizedOutletName,
          startTime: quickCreateDraft.startTime,
          endTime: quickCreateDraft.endTime,
          mode: quickCreateDraft.mode,
          updatedAt: Date.now(),
        };

        const deduped = currentItems.filter((item) => {
          return !(
            item.workerId === nextItem.workerId &&
            item.outletId === nextItem.outletId &&
            item.startTime === nextItem.startTime &&
            item.endTime === nextItem.endTime &&
            item.mode === nextItem.mode
          );
        });

        store[workerId] = [nextItem, ...deduped]
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .slice(0, 5);

        window.localStorage.setItem(
          "axtrace.scheduler.quickadd.recent.v1",
          JSON.stringify(store)
        );

        window.dispatchEvent(
          new CustomEvent<{ workerId: string }>(
            "axtrace.quickadd.recent.updated",
            {
              detail: { workerId },
            }
          )
        );
      } catch {
        // ignore storage failure
      }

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
      return;
    }
  }

  function toLocalIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getBoardDateIso(weekStartIso: string, dayKey: string): string {
    const base = parseIsoDateAsUtc(weekStartIso);
    if (!base) return "";

    const next = addDaysUtc(base, Number(dayKey));

    const y = next.getUTCFullYear();
    const m = String(next.getUTCMonth() + 1).padStart(2, "0");
    const d = String(next.getUTCDate()).padStart(2, "0");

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

  function getSlotDispatchViewFromBoard(
    slot: JobSlot
  ): FrontendSlotDispatchView {
    const record = slot as unknown as Record<string, unknown>;

    const rawDispatchStatus =
      getString(record["dispatch_status"]) ||
      getString(record["whatsapp_status"]) ||
      undefined;

    const rawWorkerResponse =
      getString(record["worker_response"]) ||
      getString(record["response_status"]) ||
      getString(record["whatsapp_status"]) ||
      undefined;

    const rawResponseStatus =
      getString(record["response_status"]) ||
      getString(record["whatsapp_status"]) ||
      undefined;

    const rawSkipReason = getString(record["skip_reason"]) || undefined;

    const view = buildSlotDispatchView({
      slot_id: slot.id,
      raw_dispatch_status: rawDispatchStatus,
      raw_worker_response: rawWorkerResponse,
      raw_response_status: rawResponseStatus,
      raw_skip_reason: rawSkipReason,
    });

    console.log("[board slot dispatch]", {
      slotId: slot.id,
      rawDispatchStatus,
      rawWorkerResponse,
      rawResponseStatus,
      rawSkipReason,
      displayState: view.display_state,
      outlet: getString(record["outlet_name"]),
      date: getString(record["date"]),
      start: getString(record["start"]),
      end: getString(record["end"]),
    });

    return view;
  }

  function getDispatchDrawerSubtitle(
    displayState: FrontendDispatchDisplayState
  ): string {
    switch (displayState) {
      case "sendable":
        return "Ready";
      case "pending":
        return "Pending confirmation";
      case "accepted":
        return "Confirmed";
      case "rejected":
        return "Rejected";
      case "skipped":
        return "Skipped";
      case "ignored":
        return "Ignored";
      case "already_dispatched":
        return "Already dispatched";
      default:
        return "";
    }
  }


  async function handleNotifySlot(slotId: string) {
    const slot = slotById.get(slotId) ?? null;
    if (!slot) {
      return;
    }

    const dispatchView = getSlotDispatchViewFromBoard(slot);
    if (!dispatchView.can_notify) {
      return;
    }

    await onNotifySlot(slotId);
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
          ? dispatchView.can_accept
          : dispatchView.can_reject;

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

  return (
    <>
      <DndContext
        onDragStart={handleDragStart}
        onDragCancel={handleDragCancel}
        onDragEnd={handleDragEnd}
      >
        <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
          <div className="
shrink-0
mb-3
px-4 py-3
flex flex-col gap-3

rounded-2xl
border border-slate-200/60 dark:border-slate-800/60

bg-white/85 dark:bg-slate-950/80
backdrop-blur-2xl

shadow-[0_12px_40px_rgba(15,23,42,0.12)]
supports-[backdrop-filter]:bg-white/70
dark:supports-[backdrop-filter]:bg-slate-950/70
">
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
                  </div >
                </div >

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {visibleWorkers.length} {t("scheduler.boardUI.workers").toLowerCase()} •{" "}
                    {days.length} {t("scheduler.shifts").toLowerCase()} • {t("common.page")}{" "}
                    {safeWorkerPage} {t("common.of")} {totalWorkerPages}
                  </span>
                  <span>
                    {t("scheduler.boardUI.assigned")}: {assignedSlots.length} •{" "}
                    {t("scheduler.boardUI.openShifts")}: {unassignedSlots.length}
                  </span>
                </div>
              </div >

              <SchedulerSearchBar
                value={boardWorkerSearch || ""}
                onChange={(value) => setBoardWorkerSearch?.(value)}
                onReset={() => setBoardWorkerSearch?.("")}
                placeholder={t("scheduler.filters.searchWorker")}
                wrapperClassName="w-full max-w-md"
              />
            </div >

            {
              copyWeekMessage ? (
                <div
                  className={
                    [
                      "rounded-2xl border px-3 py-2.5 text-xs font-medium shadow-sm",
                      copyWeekMessageTone === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                        : copyWeekMessageTone === "warning"
                          ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                          : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300",
                    ].join(" ")
                  }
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
              ) : null
            }
            {
              bulkCopyProgress ? (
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
                        width: `${(bulkCopyProgress.current / bulkCopyProgress.total) * 100
                          }%`,
                      }}
                    >
                      <div className="absolute inset-y-0 -left-2/3 w-2/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.2s_linear_infinite]" />
                    </div>
                  </div>
                </div>
              ) : null
            }
            {
              workerCopyProgress ? (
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
                        width: `${(workerCopyProgress.current / workerCopyProgress.total) * 100
                          }%`,
                      }}
                    >
                      <div className="absolute inset-y-0 -left-2/3 w-2/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.2s_linear_infinite]" />
                    </div>
                  </div>
                </div>
              ) : null
            }
            {
              undoProgress ? (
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
                        width: `${(undoProgress.current / undoProgress.total) * 100
                          }%`,
                      }}
                    >
                      <div className="absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.2s_linear_infinite]" />
                    </div>
                  </div>
                </div>
              ) : null
            }
          </div >

          {!openShiftsPortalTargetId && (
            <div className="flex flex-1 min-h-0 flex-col border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/30 p-3">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                {t("scheduler.boardUI.openShifts")}
              </div>
              {openShiftsPanelContent}
            </div>
          )
          }

          {
            showAssignedBoard ? (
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

                        {pagedWorkers.map((worker) => (
                          <WorkerRow key={worker.id}>
                            <div className="sticky left-0 z-[70] bg-white dark:bg-slate-950 border-b border-r border-slate-200 dark:border-slate-800 px-4 py-3 shadow-sm">
                              {(() => {
                                const workerAssignedSlots = assignedSlots
                                  .filter((slot) => getResolvedAssignedWorkerId(slot) === worker.id)
                                  .sort((a, b) => {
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

                                const sendableSlots = workerAssignedSlots.filter(
                                  (slot) => getSlotDispatchViewFromBoard(slot).can_notify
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
                                            const sendableSlots = workerAssignedSlots.filter(
                                              (slot) => getSlotDispatchViewFromBoard(slot).can_notify
                                            );

                                            if (!sendableSlots.length) return;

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
                                              sendableSlots,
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
                                                    : workerNotifySummaryState === "rejected"
                                                      ? "bg-red-500 text-white"
                                                      : "bg-slate-300 text-white dark:bg-slate-700"
                                                : "bg-emerald-500 text-white",
                                            ].join(" ")}
                                          >
                                            <Send className="h-3 w-3" />
                                          </span>

                                          {/* <span>{t("scheduler.sendWhatsapp")}</span> */}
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
                                                : workerNotifySummaryState === "rejected"
                                                  ? "text-red-700 dark:text-red-300"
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
                                <DroppableBoardCell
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
                                        {cellSlots.map((slot) => (
                                          <DraggableAssignmentCard
                                            key={slot.id}
                                            dispatchView={getSlotDispatchViewFromBoard(slot)}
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
                                        ))}
                                      </div>
                                    </div>
                                  ) : null}
                                </DroppableBoardCell>
                              );
                            })}
                          </WorkerRow>
                        ))}
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-4 py-3 bg-white dark:bg-slate-950">
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span>
                          {t("common.showing")}{" "}
                          {visibleWorkers.length === 0
                            ? 0
                            : (safeWorkerPage - 1) * workerPageSize + 1}
                          –{Math.min(safeWorkerPage * workerPageSize, visibleWorkers.length)}{" "}
                          {t("common.of")} {visibleWorkers.length}
                        </span>

                        <select
                          value={workerPageSize}
                          onChange={(e) => {
                            setWorkerPageSize(Number(e.target.value));
                            setWorkerPage(1);
                          }}
                          className="h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-700 dark:text-slate-200 outline-none"
                        >
                          <option value={10}>10</option>
                          <option value={15}>15</option>
                          <option value={25}>25</option>
                          <option value={50}>50</option>
                          <option value={100}>100</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setWorkerPage((p) => Math.max(1, p - 1))}
                          disabled={safeWorkerPage <= 1 || forcedFirstPage}
                          className="inline-flex h-8 items-center rounded-lg border border-slate-200 dark:border-slate-800 px-3 text-xs text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {t("common.prev")}
                        </button>

                        {workerPaginationItems.map((item, index) => {
                          if (item === "...") {
                            return (
                              <div
                                key={`ellipsis-${index}`}
                                className="inline-flex h-8 min-w-[24px] items-center justify-center px-1 text-xs text-slate-400"
                              >
                                ...
                              </div>
                            );
                          }

                          const isActive = item === safeWorkerPage;

                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => setWorkerPage(item)}
                              disabled={forcedFirstPage}
                              className={[
                                "inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg px-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed",
                                isActive
                                  ? "bg-blue-600 font-semibold text-white"
                                  : "border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/30",
                              ].join(" ")}
                            >
                              {item}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => setWorkerPage((p) => Math.min(totalWorkerPages, p + 1))}
                          disabled={safeWorkerPage >= totalWorkerPages || forcedFirstPage}
                          className="inline-flex h-8 items-center rounded-lg border border-slate-200 dark:border-slate-800 px-3 text-xs text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {t("common.next")}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : null
          }

          <SchedulerDrawer
            open={!!pickerSlot}
            title={t("scheduler.boardUI.assign")}
            subtitle={
              pickerSlot
                ? getDispatchDrawerSubtitle(
                  getSlotDispatchViewFromBoard(pickerSlot).display_state
                )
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
        </div >

        {
          openShiftsPortalTargetId
            ? (() => {
              const el =
                typeof document !== "undefined"
                  ? document.getElementById(openShiftsPortalTargetId)
                  : null;

              return el ? createPortal(openShiftsPanelContent, el) : null;
            })()
            : null}
      </DndContext >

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