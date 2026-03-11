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
   2026-03-10
   - ✅ ADD: new MVP-safe desktop weekly board shell
   - ✅ ADD: worker-row / weekday-column board layout
   - ✅ ADD: assignment card rendering from current SchedulerState slots
   - ✅ ADD: compact outlet / time / status display
   - ✅ ADD: simple board legend and empty-state handling
   - ✅ ADD: click assigned card to open WorkerPicker for manual reassignment
   - ✅ FIX: board now always renders full week columns (Mon-Sun) instead of only slot-derived days
   - ✅ ADD: desktop same-day drag-and-drop move / swap interaction
   - ✅ ADD: open shifts pool for unassigned slots
   - ✅ UPDATE: worker row now shows assigned hours
   - ✅ UPDATE: summary now shows assigned slot count + open shift count
   - ✅ UPDATE: open shift card now shows weekday + time more clearly
   - ✅ UPDATE: empty board cells now show clearer drop / no-shift state
   - ✅ ADD: local filter bar for worker type, zone, outlet, and status
   - ✅ KEEP: mobile unchanged
   - ✅ KEEP: no cross-day drag in MVP
   - ✅ UPDATE: support portal-based desktop Open Shifts rendering into workspace right panel
   - ✅ FIX: avoid duplicate Open Shifts rendering when workspace panel target is provided
   - ✅ ADD: support multiple assigned slots in the same worker/day cell (stacked cards)
   - ✅ FIX: board cell now renders all same-day assigned slots instead of only earliest slot

   2026-03-11
   - ✅ FIX: open shift can only be assigned into the same day column
   - ✅ ADD: assigned card can now be dragged back into Open Shifts to become unassigned
   - ✅ ADD: Open Shifts panel now exposes a droppable unassign zone with drag hint
   - ✅ UPDATE: assigned cards are more compact for planner-friendly density
   - ✅ ADD: weekday header now shows small date label under Mon/Tue/etc
   - ✅ ADD: lightweight day distribution summary to help verify weekly slot data
   - ✅ ADD: weekly board header now shows full week range label on the right
   - ✅ UPDATE: remove MVP / Step debug wording for more product-like UI
   - ✅ UPDATE: simplify drag guidance copy for end-user readability

   2026-03-11
   - ✅ REMOVE: center board-local filter bar UI
   - ✅ REMOVE: board-owned filter state for Worker Type, Zone, Outlet, and Status
   - ✅ ADD: receive filter values from parent workspace via props
   - ✅ KEEP: existing filtering behavior for workers, assigned slots, unassigned slots, and Open Shifts
   - ✅ KEEP: drag/drop, WorkerPicker, and portal-based Open Shifts rendering unchanged

   2026-03-11
   - ✅ FIX: Zone filter no longer hides worker rows
   - ✅ UPDATE: Zone now filters schedule slots only (assigned + unassigned)
   - ✅ KEEP: Worker Type remains worker-row filter
   - ✅ KEEP: Outlet and Status behavior unchanged
   ====================================================================== */

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  type DragEndEvent,
  type DragStartEvent,
  type DragCancelEvent,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import type { DayOfWeek, JobSlot, SchedulerPolicy, SchedulerState } from "../types";
import { dowLabel } from "../engine/utils";
import WorkerPicker from "./WorkerPicker";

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

type DropCellData = {
  type: "board-cell";
  targetWorkerId: string;
  targetDayKey: string;
};

type OpenShiftDropData = {
  type: "open-shifts-dropzone";
};

type BoardDragData = DragCardData | DragUnassignedCardData;
type BoardDropData = DropCellData | OpenShiftDropData;

type BoardDay = {
  key: string;
  label: string;
  raw: DayOfWeek;
  sortValue: number;
  dateLabel: string;
};

function isUnassignedSlot(slot: JobSlot): boolean {
  const raw = (slot as unknown as Record<string, unknown>)["status"];
  const status = String(raw ?? "").toUpperCase();
  return !status || status === "UNASSIGNED" || status === "OPEN";
}

function getString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function getSlotStatus(slot: JobSlot): string {
  const raw = (slot as unknown as Record<string, unknown>)["status"];
  return String(raw ?? "").toUpperCase();
}

function isAssignedSlot(slot: JobSlot): boolean {
  return getSlotStatus(slot) === "ASSIGNED";
}

function formatTimeRange(slot: JobSlot): string {
  const start = getString((slot as unknown as Record<string, unknown>)["start"]);
  const end = getString((slot as unknown as Record<string, unknown>)["end"]);

  if (start && end) return `${start} - ${end}`;
  if (start) return start;

  const shift = getString((slot as unknown as Record<string, unknown>)["shift"]);
  return shift || "Shift";
}

function getOutletLabel(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  return (
    getString(record["outlet_name"]) ||
    getString(record["outlet"]) ||
    getString(record["outlet_id"]) ||
    "Outlet"
  );
}

function getWorkerId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  return getString(record["assigned_worker_id"]);
}

function getWorkerLabel(worker: SchedulerState["workers"][number]): string {
  if (worker.name?.trim()) {
    return `${worker.name}`;
  }
  return worker.id;
}

function getWorkerType(worker: SchedulerState["workers"][number]): string {
  const record = worker as unknown as Record<string, unknown>;
  return getString(record["worker_type"]) || getString(record["type"]) || "";
}

function getOutletZoneBySlot(
  slot: JobSlot,
  outlets: SchedulerState["outlets"]
): string {
  const record = slot as unknown as Record<string, unknown>;
  const slotOutletId = getString(record["outlet_id"]);
  const slotOutletName =
    getString(record["outlet_name"]) || getString(record["outlet"]);

  const outlet =
    outlets.find((o) => {
      const outletRecord = o as unknown as Record<string, unknown>;
      const outletId = getString(outletRecord["id"]);
      const outletName = getString(outletRecord["name"]);
      return (
        (slotOutletId && outletId === slotOutletId) ||
        (slotOutletName && outletName === slotOutletName)
      );
    }) ?? null;

  if (!outlet) return "";

  const outletRecord = outlet as unknown as Record<string, unknown>;
  return (
    getString(outletRecord["zone"]) ||
    getString(outletRecord["location"]) ||
    ""
  );
}

function getCellAssignments(
  slots: JobSlot[],
  workerId: string,
  dayKey: string
): JobSlot[] {
  const assigned = slots.filter(
    (slot) =>
      isAssignedSlot(slot) &&
      getWorkerId(slot) === workerId &&
      String(slot.dow) === dayKey
  );

  if (!assigned.length) return [];

  assigned.sort((a, b) => {
    const aStart = getString((a as unknown as Record<string, unknown>)["start"]);
    const bStart = getString((b as unknown as Record<string, unknown>)["start"]);
    return aStart.localeCompare(bStart) || a.id.localeCompare(b.id);
  });

  return assigned;
}

function parseHourMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hh = Number(match[1]);
  const mm = Number(match[2]);

  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
}

function getSlotDurationHours(slot: JobSlot): number {
  const start = getString((slot as unknown as Record<string, unknown>)["start"]);
  const end = getString((slot as unknown as Record<string, unknown>)["end"]);

  const startMin = parseHourMinutes(start);
  const endMin = parseHourMinutes(end);

  if (startMin === null || endMin === null) return 0;
  if (endMin <= startMin) return 0;

  return (endMin - startMin) / 60;
}

function formatHoursLabel(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}h` : `${rounded.toFixed(1)}h`;
}

function parseIsoDateAsUtc(isoDate: string): Date | null {
  const m = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;

  const year = Number(m[1]);
  const monthIndex = Number(m[2]) - 1;
  const day = Number(m[3]);

  if (!Number.isFinite(year) || !Number.isFinite(monthIndex) || !Number.isFinite(day)) {
    return null;
  }

  return new Date(Date.UTC(year, monthIndex, day));
}

function addDaysUtc(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function formatShortDateUtc(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

function formatFullDateUtc(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function DraggableAssignmentCard(props: {
  slot: JobSlot;
  onEdit: (slotId: string) => void;
}) {
  const { slot, onEdit } = props;

  const workerId = getWorkerId(slot);
  const dayKey = String(slot.dow);

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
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
    }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        "w-full text-left rounded-lg border border-emerald-200",
        "bg-emerald-50/90 dark:border-emerald-900/40 dark:bg-emerald-950/20",
        "px-2.5 py-1.5 hover:shadow-sm transition-shadow cursor-grab active:cursor-grabbing",
        isDragging ? "opacity-60 shadow-lg" : "",
      ].join(" ")}
      title="Drag to move or swap within the same day"
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 line-clamp-1">
            {getOutletLabel(slot)}
          </div>

          <div className="text-[11px] text-emerald-700/90 dark:text-emerald-200 mt-0.5">
            {formatTimeRange(slot)}
          </div>

          <div className="mt-1.5 inline-flex rounded-full border border-emerald-300 dark:border-emerald-800 px-1.5 py-0.5 text-[9px] font-medium text-emerald-700 dark:text-emerald-300">
            {getSlotStatus(slot) || "ASSIGNED"}
          </div>
        </div>

        <button
          type="button"
          className="shrink-0 rounded-md border border-emerald-300 dark:border-emerald-800 px-1.5 py-0.5 text-[9px] font-medium text-emerald-700 dark:text-emerald-300 bg-white/80 dark:bg-slate-950/50"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onEdit(slot.id);
          }}
          title="Edit assignment"
        >
          Edit
        </button>
      </div>
    </div>
  );
}

function DraggableUnassignedCard(props: {
  slot: JobSlot;
  dayLabel: string;
}) {
  const { slot, dayLabel } = props;

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `unassigned:${slot.id}`,
    data: {
      type: "unassigned-slot",
      slotId: slot.id,
      dayKey: String(slot.dow),
    } satisfies DragUnassignedCardData,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px,0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        "rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs cursor-grab",
        isDragging ? "opacity-60 shadow-lg" : "",
      ].join(" ")}
      {...attributes}
      {...listeners}
    >
      <div className="font-semibold text-amber-900">{getOutletLabel(slot)}</div>
      <div className="text-[11px] text-amber-700 mt-0.5">
        {dayLabel} • {formatTimeRange(slot)}
      </div>
      <div className="mt-1 text-[10px] text-amber-600">UNASSIGNED</div>
    </div>
  );
}

function DroppableBoardCell(props: {
  workerId: string;
  dayKey: string;
  canDrop: boolean;
  isDropHintVisible: boolean;
  children: React.ReactNode;
}) {
  const { workerId, dayKey, canDrop, isDropHintVisible, children } = props;

  const { setNodeRef, isOver } = useDroppable({
    id: `cell:${workerId}:${dayKey}`,
    disabled: !canDrop,
    data: {
      type: "board-cell",
      targetWorkerId: workerId,
      targetDayKey: dayKey,
    } satisfies DropCellData,
  });

  return (
    <div
      ref={setNodeRef}
      className={[
        "border-b border-r border-slate-200 dark:border-slate-800 p-2 min-h-[96px] bg-white dark:bg-slate-950",
        isOver && canDrop
          ? "ring-2 ring-emerald-400 ring-inset bg-emerald-50/40 dark:bg-emerald-950/10"
          : "",
      ].join(" ")}
    >
      {children ? (
        children
      ) : (
        <div className="h-full rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/10 px-3 py-2 flex items-center justify-center text-center">
          {isDropHintVisible ? (
            <div>
              <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                Drop shift here
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Same day only</div>
            </div>
          ) : (
            <div>
              <div className="text-[11px] text-slate-400">No shift</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function OpenShiftsPanelContent(props: {
  showOpenShifts: boolean;
  unassignedSlots: JobSlot[];
  dayLabelMap: Map<string, string>;
  canUnassignDrop: boolean;
  showUnassignDropHint: boolean;
}) {
  const {
    showOpenShifts,
    unassignedSlots,
    dayLabelMap,
    canUnassignDrop,
    showUnassignDropHint,
  } = props;

  const { setNodeRef, isOver } = useDroppable({
    id: "open-shifts-dropzone",
    disabled: !canUnassignDrop,
    data: {
      type: "open-shifts-dropzone",
    } satisfies OpenShiftDropData,
  });

  return (
    <div ref={setNodeRef} className="space-y-3">
      {showUnassignDropHint ? (
        <div
          className={[
            "rounded-xl border px-3 py-3 text-xs transition-colors",
            isOver && canUnassignDrop
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 text-slate-500",
          ].join(" ")}
        >
          {isOver && canUnassignDrop
            ? "Release to move this assigned shift back into Open Shifts."
            : "Drag an assigned shift here to unassign it."}
        </div>
      ) : null}

      {!showOpenShifts ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 px-3 py-3 text-xs text-slate-500">
          Open shifts are hidden by the current status filter.
        </div>
      ) : !unassignedSlots.length ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 px-3 py-3 text-xs text-slate-500">
          No open shifts for the current filters.
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3">
            <div className="text-xs text-amber-700">
              Drag an open shift onto a worker cell to assign it. Same-day board rules still apply.
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {unassignedSlots.map((slot) => (
              <DraggableUnassignedCard
                key={slot.id}
                slot={slot}
                dayLabel={dayLabelMap.get(String(slot.dow)) || String(slot.dow)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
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
  openShiftsPortalTargetId?: string;
  selectedWorkerType: string;
  selectedZone: string;
  selectedOutlet: string;
  selectedStatus: FilterStatus;
}) {
  const {
    state,
    policy,
    onManualAssign,
    onBoardMoveOrSwap,
    openShiftsPortalTargetId,
    selectedWorkerType,
    selectedZone,
    selectedOutlet,
    selectedStatus,
  } = props;

  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);
  const [activeDragDayKey, setActiveDragDayKey] = useState<string | null>(null);
  const [activeDragType, setActiveDragType] = useState<BoardDragData["type"] | null>(null);
  const [openShiftsPortalNode, setOpenShiftsPortalNode] = useState<Element | null>(null);

  useEffect(() => {
    if (!openShiftsPortalTargetId) {
      setOpenShiftsPortalNode(null);
      return;
    }

    const el = document.getElementById(openShiftsPortalTargetId);
    setOpenShiftsPortalNode(el);
  }, [openShiftsPortalTargetId]);

  const days = useMemo<BoardDay[]>(() => {
    const fullWeek: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
    const weekStartRaw = getString(
      (state.week as unknown as Record<string, unknown>)["week_start"]
    );
    const weekStartDate = parseIsoDateAsUtc(weekStartRaw);

    return fullWeek.map((d) => {
      const headerLabel = dowLabel(Number(d) as 0 | 1 | 2 | 3 | 4 | 5 | 6);
      const dateLabel =
        weekStartDate !== null ? formatShortDateUtc(addDaysUtc(weekStartDate, Number(d))) : "";

      return {
        key: String(d),
        label: headerLabel,
        raw: d,
        sortValue: Number(d),
        dateLabel,
      };
    });
  }, [state.week]);

  const weekRangeLabel = useMemo(() => {
    const weekStartRaw = getString(
      (state.week as unknown as Record<string, unknown>)["week_start"]
    );

    const start = parseIsoDateAsUtc(weekStartRaw);
    if (!start) return "";

    const end = addDaysUtc(start, 6);

    return `${formatFullDateUtc(start)} → ${formatFullDateUtc(end)}`;
  }, [state.week]);

  const baseAssignedSlots = useMemo(
    () => state.slots.filter((slot) => isAssignedSlot(slot)),
    [state.slots]
  );

  const baseUnassignedSlots = useMemo(
    () => state.slots.filter((slot) => isUnassignedSlot(slot)),
    [state.slots]
  );

  const visibleWorkers = useMemo(() => {
    return state.workers.filter((worker) => {
      if (
        selectedWorkerType !== "all" &&
        getWorkerType(worker) !== selectedWorkerType
      ) {
        return false;
      }

      return true;
    });
  }, [selectedWorkerType, state.workers]);

  const assignedSlots = useMemo(() => {
    return baseAssignedSlots.filter((slot) => {
      if (
        selectedOutlet !== "all" &&
        getOutletLabel(slot) !== selectedOutlet
      ) {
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
  }, [baseAssignedSlots, selectedOutlet, selectedZone, state.outlets]);

  const unassignedSlots = useMemo(() => {
    return baseUnassignedSlots.filter((slot) => {
      if (
        selectedOutlet !== "all" &&
        getOutletLabel(slot) !== selectedOutlet
      ) {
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

  const totalAssigned = assignedSlots.length;

  const workerHoursMap = useMemo(() => {
    const map = new Map<string, number>();

    for (const worker of visibleWorkers) {
      map.set(worker.id, 0);
    }

    for (const slot of baseAssignedSlots) {
      const workerId = getWorkerId(slot);
      if (!workerId) continue;

      const current = map.get(workerId) ?? 0;
      map.set(workerId, current + getSlotDurationHours(slot));
    }

    return map;
  }, [baseAssignedSlots, visibleWorkers]);

  const dayLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const day of days) {
      map.set(day.key, day.label);
    }
    return map;
  }, [days]);

  const pickerSlot = useMemo(() => {
    if (!pickerSlotId) return null;
    return state.slots.find((slot) => slot.id === pickerSlotId) ?? null;
  }, [pickerSlotId, state.slots]);

  const showOpenShifts =
    selectedStatus === "all" || selectedStatus === "open";
  const showAssignedBoard =
    selectedStatus === "all" || selectedStatus === "assigned";

  const showUnassignDropHint = activeDragType === "slot-card";
  const canUnassignDrop = activeDragType === "slot-card";

  const openShiftsPanelContent = (
    <OpenShiftsPanelContent
      showOpenShifts={showOpenShifts}
      unassignedSlots={unassignedSlots}
      dayLabelMap={dayLabelMap}
      canUnassignDrop={canUnassignDrop}
      showUnassignDropHint={showUnassignDropHint}
    />
  );

  function handleDragStart(event: DragStartEvent) {
    const data = event.active.data.current as BoardDragData | undefined;
    if (!data) return;
    setActiveDragDayKey(data.dayKey ?? null);
    setActiveDragType(data.type);
  }

  function handleDragCancel(_event: DragCancelEvent) {
    setActiveDragDayKey(null);
    setActiveDragType(null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const activeData = event.active.data.current as BoardDragData | undefined;
    const overData = event.over?.data.current as BoardDropData | undefined;

    setActiveDragDayKey(null);
    setActiveDragType(null);

    if (!activeData || !overData) return;

    if (activeData.type === "unassigned-slot" && overData.type === "board-cell") {
      if (activeData.dayKey !== overData.targetDayKey) return;
      onManualAssign(activeData.slotId, overData.targetWorkerId ?? null);
      return;
    }

    if (activeData.type === "slot-card" && overData.type === "open-shifts-dropzone") {
      onManualAssign(activeData.slotId, null);
      return;
    }

    if (activeData.type === "slot-card" && overData.type === "board-cell") {
      if (activeData.dayKey !== overData.targetDayKey) return;

      onBoardMoveOrSwap(
        activeData.slotId,
        overData.targetWorkerId,
        overData.targetDayKey
      );
    }
  }

  return (
    <DndContext
      onDragStart={handleDragStart}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
    >
      <div className="space-y-3 relative">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/20 px-3 py-2 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {visibleWorkers.length} workers • {days.length} days
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            {weekRangeLabel && (
              <span className="font-medium text-slate-600 dark:text-slate-300">
                {weekRangeLabel}
              </span>
            )}
            <span>
              Assigned Slots: {totalAssigned} • Open Shifts: {unassignedSlots.length}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/10 px-3 py-2 text-xs text-slate-500">
          Drag and drop shifts within the same day.
        </div>

        {!openShiftsPortalTargetId && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/30 p-3">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              Open Shifts
            </div>
            {openShiftsPanelContent}
          </div>
        )}

        {showAssignedBoard ? (
          <div className="overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <div
              className="min-w-[1180px] grid"
              style={{
                gridTemplateColumns: `240px repeat(${days.length}, minmax(140px, 1fr))`,
              }}
            >
              <div className="sticky left-0 z-20 bg-white dark:bg-slate-950 border-b border-r border-slate-200 dark:border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Worker
              </div>

              {days.map((day) => (
                <div
                  key={day.key}
                  className="border-b border-r border-slate-200 dark:border-slate-800 px-3 py-3 text-center bg-white dark:bg-slate-950"
                >
                  <div className="text-sm font-semibold">{day.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {day.dateLabel || "—"}
                  </div>
                </div>
              ))}

              {visibleWorkers.map((worker) => (
                <React.Fragment key={worker.id}>
                  <div className="sticky left-0 z-10 bg-white dark:bg-slate-950 border-b border-r border-slate-200 dark:border-slate-800 px-4 py-3">
                    <div className="text-sm font-semibold truncate">
                      {getWorkerLabel(worker)}
                    </div>
                    <div className="text-xs text-slate-500 mt-1 truncate">
                      {worker.id} • {formatHoursLabel(workerHoursMap.get(worker.id) ?? 0)} assigned
                    </div>
                  </div>

                  {days.map((day) => {
                    const cellSlots = getCellAssignments(assignedSlots, worker.id, day.key);
                    const canDrop =
                      activeDragDayKey === null ||
                      activeDragDayKey === day.key;

                    return (
                      <DroppableBoardCell
                        key={`${worker.id}-${day.key}`}
                        workerId={worker.id}
                        dayKey={day.key}
                        canDrop={canDrop}
                        isDropHintVisible={activeDragDayKey === day.key}
                      >
                        {cellSlots.length ? (
                          <div className="flex flex-col gap-1.5">
                            {cellSlots.map((slot) => (
                              <DraggableAssignmentCard
                                key={slot.id}
                                slot={slot}
                                onEdit={(slotId) => setPickerSlotId(slotId)}
                              />
                            ))}
                          </div>
                        ) : null}
                      </DroppableBoardCell>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        ) : null}

        {pickerSlot ? (
          <div className="absolute inset-0 z-30 bg-black/30 flex items-center justify-center p-4">
            <div className="w-full max-w-[760px]">
              <WorkerPicker
                slot={pickerSlot}
                workers={state.workers}
                outlets={state.outlets}
                policy={policy}
                slots={state.slots}
                onClose={() => setPickerSlotId(null)}
                onAssign={(workerId) => {
                  onManualAssign(pickerSlot.id, workerId ?? null);
                  setPickerSlotId(null);
                }}
                onUnassign={() => {
                  onManualAssign(pickerSlot.id, null);
                  setPickerSlotId(null);
                }}
              />
            </div>
          </div>
        ) : null}
      </div>

      {openShiftsPortalNode
        ? createPortal(openShiftsPanelContent, openShiftsPortalNode)
        : null}
    </DndContext>
  );
}