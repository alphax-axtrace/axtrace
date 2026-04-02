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
   - ✅ REMOVE: center board-local filter bar UI
   - ✅ REMOVE: board-owned filter state for Worker Type, Zone, Outlet, and Status
   - ✅ ADD: receive filter values from parent workspace via props
   - ✅ KEEP: existing filtering behavior for workers, assigned slots, unassigned slots, and Open Shifts
   - ✅ KEEP: drag/drop, WorkerPicker, and portal-based Open Shifts rendering unchanged
   - ✅ FIX: Zone filter no longer hides worker rows
   - ✅ UPDATE: Zone now filters schedule slots only (assigned + unassigned)
   - ✅ KEEP: Worker Type remains worker-row filter
   - ✅ KEEP: Outlet and Status behavior unchanged
   - ✅ ADD: Open Shifts now groups unassigned slots by weekday for faster planner scanning
   - ✅ ADD: Open Shift cards now support click-to-assign via existing WorkerPicker flow
   - ✅ UPDATE: Open Shifts cards now show clearer outlet / time / shift metadata
   - ✅ KEEP: drag-to-assign and portal-based rendering unchanged
   - ✅ ADD: support external highlighted day focus from workspace
   - ✅ ADD: open shift Assign action can now notify parent workspace for board day highlighting
   - ✅ UPDATE: weekday header and board cells show focused day styling when applicable
   - ✅ ADD: auto-scroll board horizontally to focused day column when highlightedDayKey changes
   - ✅ ADD: stable header refs for weekday columns
   - ✅ KEEP: existing highlight, drag/drop, and picker flows unchanged
   - ✅ ADD: focusedSlotId support from workspace for inline board assignment
   - ✅ ADD: same-day eligible worker cells now show inline "+" action
   - ✅ ADD: focused day cells can show inline add action even when not empty
   - ✅ KEEP: existing drag/drop, and open-shift portal behavior unchanged
   - ✅ FIX: yellow focused-day column now renders one inline "+" per eligible open slot
   - ✅ FIX: empty focused-day cells can show multiple "+" actions when multiple open slots are available
   - ✅ KEEP: existing assignment cards remain visible above inline "+" actions

   2026-03-12
   - ✅ ADD: frontend Open Shifts aggregation by day + outlet + time + shift
   - ✅ ADD: aggregated Open Shift card now shows assigned / required summary
   - ✅ ADD: fully assigned shift requirements are now hidden from Open Shifts
   - ✅ KEEP: click-to-assign and drag-to-assign by using first open slot in each aggregated group
   - ✅ ADD: worker/day cell capacity model with MAX_HOURS_PER_DAY = 8
   - ✅ ADD: per-cell assigned hour calculation and remaining capacity logic
   - ✅ FIX: each worker/day cell now shows only one yellow "+" action
   - ✅ ADD: cell-level eligible open shift chooser for manual assignment
   - ✅ UPDATE: empty eligible cells now show one full yellow add box
   - ✅ KEEP: existing drag/drop, aggregation, and WorkerPicker flows unchanged

   2026-03-16
   - ✅ ADD: local SchedulerSearchBar component for consistent planner search UI
   - ✅ UPDATE: unify Add Shift and Open Shifts search layout
   - ✅ FIX: remove incorrect absolute Reset positioning in Open Shifts search
   - ✅ ADD: collapsible weekday sections in Open Shifts panel
   - ✅ KEEP: existing search, assign, and drag-to-assign behavior unchanged

   2026-03-19
   - ✅ REFACTOR: move Open Shift priority classification and ranking to shared openShiftPriority module
   - ✅ KEEP: existing board aggregation, sorting, and rendering behavior unchanged
   - ✅ FIX: align desktop Open Shifts priority logic with shared scheduler-wide rules
   - ✅ REFACTOR: reuse shared Open Shift priority badge helpers in CellEligibleShiftChooser
   - ✅ UPDATE: align inline add-shift chooser priority badge UI with shared Open Shifts presentation
   - ✅ KEEP: existing chooser search, pagination, and assign behavior unchanged
   - ✅ UPDATE: pass additive isPastDay context into shared Open Shift priority helper
   - ✅ FIX: past-day open shifts can now resolve to expired priority in board aggregation and chooser flows
   - ✅ REFACTOR: move SchedulerSearchBar into shared ui component
   - ✅ UPDATE: reuse shared SchedulerSearchBar across board and add-shift chooser flows
   - ✅ KEEP: existing search behavior and layout unchanged
   - ✅ UPDATE: replace assigned-slot edit flow now uses shared SchedulerDrawer instead of centered modal
   - ✅ UPDATE: align replace flow presentation with workspace assign drawer pattern
   - ✅ KEEP: existing WorkerPicker replace mode and manual assign/unassign behavior unchanged

   2026-03-20
   - ✅ UPDATE: align inline add-shift entry with shared scheduler assignment visual language
   - ✅ UPDATE: reduce heavy amber CTA styling for board cell add action
   - ✅ KEEP: existing inline add behavior and eligibility flow unchanged
   - ✅ ADD: Phase 6 governance wiring for replace-drawer manual assignment flow
   - ✅ ADD: Phase 6 governance wiring for open-shift drawer assignment flow
   - ✅ ADD: Phase 6 governance wiring for drag-to-assign open shift flow
   - ✅ ADD: governance review entry for assigned-slot drag move / swap flow
   - ✅ ADD: preserve manual validation result in board-level assign handling
   - ✅ ADD: centralized override confirmation message builder for governed assignment actions
   - ✅ ADD: governance event logging for override review classification
   - ✅ KEEP: existing open-shift assignment behavior unchanged when override is accepted
   - ✅ KEEP: aligned and low-risk manual assignments remain instant-apply
   - ✅ ADD: override confirmation gating for medium and high risk replace/open-shift governed assignments
   - ✅ KEEP: cancelled override confirmation prevents governed assignment from applying

   2026-03-23
   - ✅ ADD: board-level confirm modal for governed actions
   - ✅ UPDATE: unify replace / open shift / drag assign / drag swap governance confirmation flow
   - ✅ REMOVE: browser-native confirm usage from governed board actions
   - ✅ ADD: deferred confirm action model for governed execution
   - ✅ ADD: cancellation logging for modal-dismissed override reviews
   - ✅ ADD: governance status tracking for review_open / confirmed / cancelled
   - ✅ UPDATE: governance modal now shows recommended worker when available

   2026-03-25
   - ✅ FIX: worker display now shows worker_id on first line and person name on second line
   - ✅ FIX: removed setState-in-effect page reset and replaced with derived page logic
   - ✅ FIX: wrapped droppable ref setter in callback ref to avoid ref access warning
   - ✅ KEEP: drag/drop, governance, pagination, and assignment logic unchanged

   2026-03-26
   - ✅ ADD: main-screen week range trigger in board header
   - ✅ UPDATE: reduce week selection friction by allowing parent week picker to open from main screen
   - ✅ KEEP: existing sidebar / parent week selection logic unchanged
   - ✅ ADD: total hours per day

   2026-03-27 (full t() patch)
   - ✅ ADD: useI18n wiring across SchedulerWeeklyBoard and board subcomponents
   - ✅ REPLACE: visible hardcoded scheduler UI strings with scheduler/common dictionary lookups
   - ✅ KEEP: all scheduling, drag/drop, governance, pagination, and assignment logic unchanged

   2026-04-02
   - ✅ FIX: dedupe merged quick-add slots by slot id to avoid duplicate React keys
   - ✅ IMPROVE: compact quick add modal with mode, outlet select, time select and clearer validation
   - ✅ KEEP: quick add save stays API-first via scheduler workspace api helper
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
import { quickAddSchedulerApi } from "../workspace/api/schedulerWorkspaceApi";
import {
  QUICK_ADD_TIME_OPTIONS,
  addHoursToTimeOption,
  formatTimeOptionLabel,
  getEndTimeOptionsAfter,
} from "../workspace/utils/quickAddTime";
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

type BoardDay = {
  key: string;
  label: string;
  raw: DayOfWeek;
  sortValue: number;
  dateLabel: string;
};

const MAX_HOURS_PER_DAY = 12;

function createEmptyQuickCreateDraft() {
  return {
    mode: "shift" as "shift" | "off" | "discipline_issue",
    locationId: "",
    startTime: "",
    endTime: "",
    remarks: "",
  };
}

function isPastSchedulerDay(dayKey: string, weekStartIso: string): boolean {
  const base = parseIsoDateAsUtc(weekStartIso);
  if (!base) return false;

  const targetDate = addDaysUtc(base, Number(dayKey));

  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  );

  return targetDate < todayUtc;
}

type CellAssignTarget = {
  workerId: string;
  dayKey: string;
};

function isUnassignedSlot(slot: JobSlot): boolean {
  const raw = (slot as unknown as Record<string, unknown>)["status"];
  const status = String(raw ?? "").toUpperCase();
  return !status || status === "UNASSIGNED" || status === "OPEN";
}

function getString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function getStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

function getSlotStatus(slot: JobSlot): string {
  const raw = (slot as unknown as Record<string, unknown>)["status"];
  return String(raw ?? "").toUpperCase();
}

function isAssignedSlot(slot: JobSlot): boolean {
  const status = getSlotStatus(slot);
  return status === "ASSIGNED" || status === "OFF";
}

function isTodayBoardDay(day: BoardDay, weekStartIso: string): boolean {
  const weekStart = parseIsoDateAsUtc(weekStartIso);
  if (!weekStart) return false;

  const targetDate = addDaysUtc(weekStart, Number(day.raw));

  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  );

  return targetDate.getTime() === todayUtc.getTime();
}

function formatTimeRange(slot: JobSlot): string {
  const start = getString((slot as unknown as Record<string, unknown>)["start"]);
  const end = getString((slot as unknown as Record<string, unknown>)["end"]);

  if (start && end) return `${start} - ${end}`;
  if (start) return start;

  const shift = getString((slot as unknown as Record<string, unknown>)["shift"]);
  return shift || "Shift";
}

function formatDurationHours(slot: JobSlot): string {
  const hours = getSlotDurationHours(slot);
  if (!hours) return "";

  const rounded = Math.round(hours * 10) / 10;

  if (Number.isInteger(rounded)) {
    return `${rounded}hrs`;
  }

  return `${rounded.toFixed(1)}hrs`;
}

function getSlotRemarks(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["remarks"]) ||
    getString(record["remark"]) ||
    getString(record["notes"]) ||
    ""
  );
}

function getShiftLabel(slot: JobSlot): string {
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

function getWorkerDisplayLabel(
  worker: SchedulerState["workers"][number]
): string {
  return getString(worker.id).trim() || "-";
}

function getWorkerPersonName(
  worker: SchedulerState["workers"][number]
): string {
  const record = worker as unknown as Record<string, unknown>;

  return (
    getString(record["worker_person_name"]) ||
    getString(record["name"]) ||
    getString(worker.name) ||
    "-"
  ).trim();
}

function getWorkerLabel(worker: SchedulerState["workers"][number]): string {
  return getWorkerDisplayLabel(worker);
}

function getWorkerType(worker: SchedulerState["workers"][number]): string {
  const record = worker as unknown as Record<string, unknown>;
  return getString(record["worker_type"]) || getString(record["type"]) || "";
}

function getWorkerLocationPreferences(
  worker: SchedulerState["workers"][number]
): string[] {
  const record = worker as unknown as Record<string, unknown>;
  return [
    ...getStringArray(record["preferred_locations"]),
    ...getStringArray(record["zones"]),
    ...getStringArray(record["zone"]),
    ...getStringArray(record["preferred_outlets"]),
  ]
    .map((v) => v.trim())
    .filter(Boolean);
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

function workerAllowsSlotLocation(
  worker: SchedulerState["workers"][number],
  slot: JobSlot,
  outlets: SchedulerState["outlets"]
): boolean {
  const preferences = getWorkerLocationPreferences(worker).map((v) =>
    v.toLowerCase()
  );
  if (!preferences.length) return true;

  const outletTokens = getOutletLocationTokensBySlot(slot, outlets).map((v) =>
    v.toLowerCase()
  );

  return outletTokens.some((token) => preferences.includes(token));
}

function sortAssignedSlots(slots: JobSlot[]): JobSlot[] {
  if (slots.length <= 1) return slots;

  const next = [...slots];

  next.sort((a, b) => {
    const aStart = getString((a as unknown as Record<string, unknown>)["start"]);
    const bStart = getString((b as unknown as Record<string, unknown>)["start"]);
    return aStart.localeCompare(bStart) || a.id.localeCompare(b.id);
  });

  return next;
}

function sortSlotsWithinDay(slots: JobSlot[]): JobSlot[] {
  const next = [...slots];

  next.sort((a, b) => {
    const aStart = getString((a as unknown as Record<string, unknown>)["start"]);
    const bStart = getString((b as unknown as Record<string, unknown>)["start"]);

    const timeCompare = aStart.localeCompare(bStart);
    if (timeCompare !== 0) return timeCompare;

    const outletCompare = getOutletLabel(a).localeCompare(getOutletLabel(b));
    if (outletCompare !== 0) return outletCompare;

    return a.id.localeCompare(b.id);
  });

  return next;
}

function buildOpenShiftAggregateKey(slot: JobSlot): string {
  return [
    String(slot.dow),
    getOutletLabel(slot),
    getString((slot as unknown as Record<string, unknown>)["start"]),
    getString((slot as unknown as Record<string, unknown>)["end"]),
    getShiftLabel(slot),
  ].join("||");
}

function buildAggregatedOpenShiftGroups(args: {
  visibleAssignedSlots: JobSlot[];
  visibleUnassignedSlots: JobSlot[];
  days: BoardDay[];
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

function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const aStartMin = parseHourMinutes(aStart);
  const aEndMin = parseHourMinutes(aEnd);
  const bStartMin = parseHourMinutes(bStart);
  const bEndMin = parseHourMinutes(bEnd);

  if (
    aStartMin === null ||
    aEndMin === null ||
    bStartMin === null ||
    bEndMin === null
  ) {
    return false;
  }

  return aStartMin < bEndMin && bStartMin < aEndMin;
}

function slotConflictsWithAssignedSlot(
  candidateSlot: JobSlot,
  assignedSlot: JobSlot
): boolean {
  const candidateRecord = candidateSlot as unknown as Record<string, unknown>;
  const assignedRecord = assignedSlot as unknown as Record<string, unknown>;

  const candidateStart = getString(candidateRecord["start"]);
  const candidateEnd = getString(candidateRecord["end"]);
  const assignedStart = getString(assignedRecord["start"]);
  const assignedEnd = getString(assignedRecord["end"]);

  return rangesOverlap(candidateStart, candidateEnd, assignedStart, assignedEnd);
}

function canAssignWorkerToSlot(args: {
  worker: SchedulerState["workers"][number];
  dayKey: string;
  candidateSlot: JobSlot;
  assignedSlots: JobSlot[];
  outlets: SchedulerState["outlets"];
  maxHoursPerDay: number;
}): boolean {
  const { worker, dayKey, candidateSlot, assignedSlots, outlets, maxHoursPerDay } =
    args;

  if (!isUnassignedSlot(candidateSlot)) return false;
  if (String(candidateSlot.dow) !== dayKey) return false;
  if (!workerAllowsSlotLocation(worker, candidateSlot, outlets)) return false;

  let assignedHours = 0;

  for (const slot of assignedSlots) {
    if (!isAssignedSlot(slot)) continue;
    if (getWorkerId(slot) !== worker.id) continue;
    if (String(slot.dow) !== dayKey) continue;

    assignedHours += getSlotDurationHours(slot);
  }

  const candidateHours = getSlotDurationHours(candidateSlot);
  const remainingHours = maxHoursPerDay - assignedHours;

  if (candidateHours <= 0) return false;
  if (candidateHours > remainingHours) return false;

  for (const slot of assignedSlots) {
    if (!isAssignedSlot(slot)) continue;
    if (getWorkerId(slot) !== worker.id) continue;
    if (String(slot.dow) !== dayKey) continue;
    if (slot.id === candidateSlot.id) continue;

    if (slotConflictsWithAssignedSlot(candidateSlot, slot)) {
      return false;
    }
  }

  return true;
}

function getEligibleOpenSlotsForWorkerDay(args: {
  worker: SchedulerState["workers"][number];
  dayKey: string;
  unassignedSlots: JobSlot[];
  assignedSlots: JobSlot[];
  outlets: SchedulerState["outlets"];
  maxHoursPerDay: number;
}): JobSlot[] {
  const { worker, dayKey, unassignedSlots, assignedSlots, outlets, maxHoursPerDay } =
    args;

  return unassignedSlots
    .filter((slot) => String(slot.dow) === dayKey)
    .filter((slot) =>
      canAssignWorkerToSlot({
        worker,
        dayKey,
        candidateSlot: slot,
        assignedSlots,
        outlets,
        maxHoursPerDay,
      })
    );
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

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(monthIndex) ||
    !Number.isFinite(day)
  ) {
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

function buildPaginationItems(
  currentPage: number,
  totalPages: number
): Array<number | "..."> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, "...", totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [
      1,
      "...",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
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
  onEdit: (slotId: string) => void;
}) {
  const { slot, onEdit } = props;
  const { t } = useI18n();

  const workerId = getWorkerId(slot);
  const dayKey = String(slot.dow);
  const remarks = getSlotRemarks(slot);
  const outletLabel = getOutletLabel(slot);

  const isOff =
    getSlotStatus(slot) === "OFF" ||
    outletLabel.toUpperCase() === "OFF" ||
    getShiftLabel(slot).toUpperCase() === "OFF";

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
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0) rotate(${
          isDragging ? 1 : 0
        }deg)`,
      }
    : undefined;

  const duration = getSlotDurationHours(slot);
  const progressWidth = `${Math.min(100, (duration / 12) * 100)}%`;

  const accentClass = isOff
    ? "bg-slate-300 dark:bg-slate-700"
    : duration >= 8
      ? "bg-emerald-500"
      : "bg-blue-500";

  const progressClass = isOff
    ? "bg-slate-300 dark:bg-slate-700"
    : duration >= 8
      ? "bg-emerald-400"
      : "bg-blue-400";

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
        "group w-full rounded-2xl border relative overflow-hidden",
        isOff
          ? "border-slate-200 bg-slate-50/95 dark:border-slate-700 dark:bg-slate-900/60"
          : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-950/90",
        "backdrop-blur-sm",
        "px-3 py-2",
        "shadow-[0_4px_14px_rgba(15,23,42,0.08)]",
        "hover:shadow-[0_10px_24px_rgba(15,23,42,0.12)] hover:-translate-y-[1px]",
        "transition-all duration-200",
        isDragging ? "opacity-75 shadow-xl z-10 scale-[1.01]" : "",
      ].join(" ")}
      title={t("scheduler.boardUI.assign")}
    >
      <div className={["absolute left-0 top-0 bottom-0 w-1", accentClass].join(" ")} />

      {!isOff ? (
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-slate-200/80 to-transparent dark:via-slate-700/60 opacity-70" />
      ) : null}

      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          className="min-w-0 flex-1 text-left cursor-pointer"
          onClick={() => onEdit(slot.id)}
          title={t("scheduler.boardUI.assign")}
        >
          {isOff ? (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <span className="rounded-full bg-slate-200 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  {t("scheduler.boardUI.off")}
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  {formatDurationHours(slot)?.replace("hrs", "h")}
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold tracking-[-0.01em] text-slate-900 dark:text-slate-100">
                    {slot.start} – {slot.end}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {formatDurationHours(slot)?.replace("hrs", "h")}
                  </div>
                </div>
              </div>

              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200/90 dark:bg-slate-800 overflow-hidden">
                <div
                  className={["h-full rounded-full transition-all duration-300", progressClass].join(" ")}
                  style={{ width: progressWidth }}
                />
              </div>

              <div className="mt-2.5">
                <div className="truncate text-[12px] font-semibold text-emerald-800 dark:text-emerald-300">
                  {primaryOutlet}
                </div>
                {secondaryOutlet ? (
                  <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {secondaryOutlet}
                  </div>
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
        </button>

        <button
          type="button"
          className="shrink-0 rounded-xl border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-400 hover:text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-500 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing transition-colors"
          title={t("scheduler.boardUI.dragHint")}
          aria-label={t("scheduler.boardUI.dragHint")}
          {...attributes}
          {...listeners}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          ⋮
        </button>
      </div>
    </div>
  );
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
  // 🔥 QUICK CREATE STATE (ADD HERE)
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);

  const [quickCreateTarget, setQuickCreateTarget] = useState<{
    workerId: string;
    workerName: string;
    dateKey: string;
  } | null>(null);

const [quickCreateDraft, setQuickCreateDraft] = useState({
  mode: "shift" as "shift" | "off" | "discipline_issue",
  locationId: "",
  startTime: "",
  endTime: "",
  remarks: "",
});

  const [quickCreatedSlots, setQuickCreatedSlots] = useState<JobSlot[]>([]);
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

  const days = useMemo<BoardDay[]>(() => {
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
    const map = new Map<string, JobSlot>();

    for (const slot of state.slots) {
      map.set(slot.id, slot);
    }

    for (const slot of visibleQuickCreatedSlots) {
      map.set(slot.id, slot);
    }

    return Array.from(map.values());
  }, [state.slots, visibleQuickCreatedSlots]);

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
    return baseAssignedSlots.filter((slot) => {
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
  }, [baseAssignedSlots, selectedOutlet, selectedZone, state.outlets]);

  const assignedSlotsIndex = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const slot of assignedSlots) {
      const workerId = getWorkerId(slot);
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
      const workerId = getWorkerId(slot);
      if (!workerId || !pagedWorkerSet.has(workerId)) continue;

      const current = map.get(workerId) ?? 0;
      map.set(workerId, current + getSlotDurationHours(slot));
    }

    return map;
  }, [assignedSlots, pagedWorkers]);

  const assignedHoursByWorkerDayMap = useMemo(() => {
    const map = new Map<string, number>();

    for (const slot of assignedSlots) {
      const workerId = getWorkerId(slot);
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

    const assignedWorkerId = getWorkerId(pickerSlot);
    if (!assignedWorkerId) return null;

    return state.workers.find((worker) => worker.id === assignedWorkerId) ?? null;
  }, [pickerSlot, state.workers]);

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
  // 🔥 QUICK CREATE OPEN HANDLER (ADD HERE)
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
  // 🔥 QUICK CREATE SAVE HANDLER (ADD HERE)
  async function handleQuickCreateSave() {
    if (!quickCreateTarget) return;

    const mode = quickCreateDraft.mode;
    const locationId = quickCreateDraft.locationId.trim();
    const startTime = quickCreateDraft.startTime.trim();
    const endTime = quickCreateDraft.endTime.trim();
    const remarks = quickCreateDraft.remarks.trim();

    if (mode === "shift") {
      if (!locationId) {
        alert("Outlet is required.");
        return;
      }

      if (!startTime || !endTime) {
        alert("Start time and end time are required.");
        return;
      }
    }

    if (mode === "off") {
      if (!startTime || !endTime) {
        alert("Start time and end time are required.");
        return;
      }
    }

    if (mode === "discipline_issue") {
      if (!startTime || !endTime) {
        alert("Start time and end time are required.");
        return;
      }

      if (!remarks) {
        alert("Remarks are required for Discipline Issue.");
        return;
      }
    }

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
      const result = await quickAddSchedulerApi({
        tenant_id:
          getString((state as unknown as Record<string, unknown>)["tenant_id"]) ||
          "infinix",
        date: slotDate,
        worker_id: quickCreateTarget.workerId,
        worker_name: getWorkerPersonName(worker),
        worker_label: `${getWorkerDisplayLabel(worker)} — ${getWorkerPersonName(worker)}`,
        worker_phone: "",
        mode: isOffMode ? "off" : "shift",
        outlet_id: isOffMode
          ? undefined
          : isDisciplineIssue
            ? "DISCIPLINE_ISSUE"
            : outletRecord
              ? getString(outletRecord["id"])
              : effectiveLocationId,
        outlet_name: isOffMode
          ? undefined
          : isDisciplineIssue
            ? "DISCIPLINE ISSUE"
            : outletRecord
              ? getString(outletRecord["name"])
              : effectiveLocationId,
        start: startTime,
        end: endTime,
        remarks,
      });

      if (!result.ok || !result.item) {
        console.error("[scheduler][quick-add] failed", result);
        alert(
          typeof result.reason === "string" && result.reason.trim()
            ? result.reason
            : "Quick add failed. Check browser network and API response."
        );
        return;
      }

      const newSlot = {
        id: result.item.id,
        slot_id: result.item.slot_id,
        date: result.item.date,
        dow: result.item.dow as DayOfWeek,
        start: result.item.start,
        end: result.item.end,
        shift: result.item.shift,
        status: result.item.status.toUpperCase(),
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
      setQuickCreateDraft({
        mode: "shift",
        locationId: "",
        startTime: "",
        endTime: "",
        remarks: "",
      });
    } catch (error) {
      console.error("[scheduler][quick-add] request error", error);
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
      alert("Select a start time first.");
      return;
    }

    const suggestedEndTime = addHoursToTimeOption(
      quickCreateDraft.startTime,
      durationHours
    );

    if (!suggestedEndTime) {
      alert("No valid end time found for this duration.");
      return;
    }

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
      { id: "OFF", name: "OFF" },
      { id: "DISCIPLINE_ISSUE", name: "DISCIPLINE ISSUE" },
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
  }, [state.outlets]);

  return (
    <>
    <DndContext
      onDragStart={handleDragStart}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
    >
      <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
        <div className="shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/20 px-3 py-3 flex flex-col gap-3">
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
                </div>
              </div>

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
            </div>

            <SchedulerSearchBar
              value={boardWorkerSearch || ""}
              onChange={(value) => setBoardWorkerSearch?.(value)}
              onReset={() => setBoardWorkerSearch?.("")}
              placeholder={t("scheduler.filters.searchWorker")}
              wrapperClassName="w-full max-w-md"
            />
          </div>
        </div>

        {!openShiftsPortalTargetId && (
          <div className="flex flex-1 min-h-0 flex-col border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/30 p-3">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              {t("scheduler.boardUI.openShifts")}
            </div>
            {openShiftsPanelContent}
          </div>
        )}

        {showAssignedBoard ? (
          <div className="flex flex-1 min-h-0 flex-col overflow-hidden h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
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
                    <div className="sticky left-0 top-0 z-40 bg-white dark:bg-slate-950 border-b border-r border-slate-200 dark:border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 shadow-sm">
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
                            "sticky top-0 z-30 border-b-2 border-r border-slate-200 dark:border-slate-800 px-3 py-3 text-center backdrop-blur-sm shadow-sm transition-all duration-200 cursor-pointer select-none",
                            "bg-white/95 dark:bg-slate-950/95 hover:bg-slate-50 dark:hover:bg-slate-900/70",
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
                        <div className="sticky left-0 z-20 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border-b border-r border-slate-200 dark:border-slate-800 px-4 py-3 shadow-sm">
                          <div className="text-[12px] font-bold tracking-[-0.01em] text-slate-900 dark:text-slate-100 whitespace-normal break-words leading-4">
                            {getWorkerDisplayLabel(worker)}
                          </div>
                          <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 whitespace-normal break-words leading-4">
                            {getWorkerPersonName(worker)}
                          </div>
                          <div className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {formatHoursLabel(workerHoursMap.get(worker.id) ?? 0)}{" "}
                            {t("scheduler.boardUI.assigned").toLowerCase()}
                          </div>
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
                                      + Shift
                                    </button>
                                  </div>

                                  <div className="flex flex-col gap-1.5">
                                    {cellSlots.map((slot) => (
                                      <DraggableAssignmentCard
                                        key={slot.id}
                                        slot={slot}
                                        onEdit={(slotId) => setPickerSlotId(slotId)}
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
        ) : null}

        <SchedulerDrawer
          open={!!pickerSlot}
          title={t("scheduler.boardUI.assign")}
          subtitle={t("scheduler.boardUI.drawerSubtitle")}
          onClose={() => setPickerSlotId(null)}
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
              ? `${getWorkerLabel(cellAssignWorker)} • ${
                  dayLabelMap.get(cellAssignTarget.dayKey) || cellAssignTarget.dayKey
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
      </div>

      {openShiftsPortalTargetId
        ? (() => {
            const el =
              typeof document !== "undefined"
                ? document.getElementById(openShiftsPortalTargetId)
                : null;

            return el ? createPortal(openShiftsPanelContent, el) : null;
          })()
        : null}
    </DndContext>
{/* 🔥 QUICK CREATE MODAL (PORTAL VERSION) */}
{quickCreateOpen && quickCreateTarget
  ? createPortal(
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-3 sm:items-center"
        onClick={() => {
          setQuickCreateOpen(false);
          setQuickCreateTarget(null);
          setQuickCreateDraft(createEmptyQuickCreateDraft());
        }}
      >
        <div
          className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-800 dark:bg-slate-950"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Quick Add Shift
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {quickCreateTarget.workerName}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {quickCreateDateIso || quickCreateTarget.dateKey}
              </div>
            </div>

            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-900"
              onClick={() => {
                setQuickCreateOpen(false);
                setQuickCreateTarget(null);
                setQuickCreateDraft(createEmptyQuickCreateDraft());
              }}
            >
              ×
            </button>
          </div>

          <div className="mt-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Type *
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: "shift", label: "Shift" },
                { key: "off", label: "OFF" },
                { key: "discipline_issue", label: "Discipline Issue" },
              ].map((item) => {
                const active = quickCreateDraft.mode === item.key;

                return (
                  <button
                    key={item.key}
                    type="button"
                    className={[
                      "rounded-2xl border px-3 py-2 text-sm font-semibold transition-colors",
                      active
                        ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900",
                    ].join(" ")}
                    onClick={() =>
                      setQuickCreateDraft((current) => ({
                        ...current,
                        mode: item.key as "shift" | "off" | "discipline_issue",
                        locationId:
                          item.key === "off"
                            ? "OFF"
                            : item.key === "discipline_issue"
                              ? "DISCIPLINE_ISSUE"
                              : current.locationId === "OFF" ||
                                  current.locationId === "DISCIPLINE_ISSUE"
                                ? ""
                                : current.locationId,
                      }))
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {quickCreateDraft.mode !== "off" ? (
            <div className="mt-4">
              <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Outlet {quickCreateDraft.mode === "shift" ? "*" : ""}
              </label>
              <select
                className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                value={quickCreateDraft.locationId}
                onChange={(e) =>
                  setQuickCreateDraft((current) => ({
                    ...current,
                    locationId: e.target.value,
                  }))
                }
              >
                <option value="">
                  {quickCreateDraft.mode === "discipline_issue"
                    ? "Select issue type"
                    : "Select outlet"}
                </option>
                {quickCreateOutletOptions
                  .filter((item) =>
                    quickCreateDraft.mode === "discipline_issue"
                      ? item.id === "DISCIPLINE_ISSUE"
                      : item.id !== "DISCIPLINE_ISSUE"
                  )
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name || item.id}
                    </option>
                  ))}
              </select>
            </div>
          ) : null}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Start time *
              </label>
              <select
                className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                value={quickCreateDraft.startTime}
                onChange={(e) => {
                  const nextStartTime = e.target.value;

                  setQuickCreateDraft((current) => {
                    const nextValidOptions = getEndTimeOptionsAfter(nextStartTime);

                    const shouldResetEndTime =
                      !!current.endTime &&
                      !nextValidOptions.includes(current.endTime);

                    return {
                      ...current,
                      startTime: nextStartTime,
                      endTime: shouldResetEndTime ? "" : current.endTime,
                    };
                  });
                }}
              >
                <option value="">Select start time</option>
                {QUICK_ADD_TIME_OPTIONS.map((time) => (
                  <option key={time} value={time}>
                    {formatTimeOptionLabel(time)}
                  </option>
                ))}
              </select>
<div className="mt-2 flex flex-wrap gap-2">
  {[
    { label: "+7.5h", hours: 7.5 },
    { label: "+9h", hours: 9 },
    { label: "+12h", hours: 12 },
  ].map((preset) => (
    <button
      key={preset.label}
      type="button"
      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      onClick={() => applyQuickAddDuration(preset.hours)}
    >
      {preset.label}
    </button>
  ))}
</div>
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                End time *
              </label>
              <select
                className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                value={quickCreateDraft.endTime}
                onChange={(e) =>
                  setQuickCreateDraft((current) => ({
                    ...current,
                    endTime: e.target.value,
                  }))
                }
              >
                <option value="">Select end time</option>
                {quickAddEndTimeOptions.map((time) => (
                  <option key={time} value={time}>
                    {formatTimeOptionLabel(time)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Remarks {quickCreateDraft.mode === "discipline_issue" ? "*" : ""}
            </label>
            <textarea
              rows={3}
              placeholder={
                quickCreateDraft.mode === "discipline_issue"
                  ? "Required for discipline issue"
                  : "Optional notes"
              }
              className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              value={quickCreateDraft.remarks}
              onChange={(e) =>
                setQuickCreateDraft((current) => ({
                  ...current,
                  remarks: e.target.value,
                }))
              }
            />
          </div>

          <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
            Required: type, start time, end time
            {quickCreateDraft.mode === "shift" ? ", outlet" : ""}
            {quickCreateDraft.mode === "discipline_issue" ? ", remarks" : ""}
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
              onClick={() => {
                setQuickCreateOpen(false);
                setQuickCreateTarget(null);
                setQuickCreateDraft(createEmptyQuickCreateDraft());
              }}
            >
              Cancel
            </button>

            <button
              type="button"
              className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              onClick={handleQuickCreateSave}
            >
              Save
            </button>
          </div>
        </div>
      </div>,
      document.body
    )
  : null}
  </>
);
}