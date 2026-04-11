/* ======================================================================
   src/components/scheduler/workspace/sections/weeklyBoardOpenShift.ts

   PURPOSE
   ----------------------------------------------------------------------
   Extracted open-shift aggregation helpers from SchedulerWeeklyBoard.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - EXTRACT: move open shift aggregation builders out of SchedulerWeeklyBoard
   - KEEP: grouping, sorting, and representative-slot logic unchanged
   ====================================================================== */

import type { JobSlot } from "../../types";
import type {
  AggregatedOpenShiftCard,
  OpenShiftGroup,
} from "../../ui/SchedulerOpenShiftsContent";
import {
  compareOpenShiftPriority,
  getOpenShiftPriority,
} from "../../ui/openShiftPriority";
import {
  buildOpenShiftAggregateKey,
  formatTimeRange,
  getOutletLabel,
  getShiftLabel,
  isAssignedSlot,
  isPastSchedulerDay,
  isUnassignedSlot,
  sortSlotsWithinDay,
  type WeeklyBoardDay,
} from "../utils/weeklyBoardHelpers";

export function buildAggregatedOpenShiftGroups(args: {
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

export function buildAggregatedOpenShiftCardsForDay(args: {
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