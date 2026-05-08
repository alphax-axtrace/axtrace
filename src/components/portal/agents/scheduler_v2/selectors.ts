/* ======================================================================
   src/components/portal/agents/scheduler_v2/selectors.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler v2 projection helpers.

   Keeps data derivation, filtering, mapping, and formatting out of the UI
   component.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-06
   - ADD: worker projection from master + eligibility records
   - ADD: week day builder
   - ADD: shift projection from shift templates
   - ADD: open shift projection from shift requirements
   - ADD: filtering helpers
   - ADD: summary helper
   - ADD: slot_id builder
   ====================================================================== */

import dayjs from "dayjs";

import {
  SCHEDULER_V2_DAY_KEYS,
  SCHEDULER_V2_LOCATION_MASTERS,
  SCHEDULER_V2_POSITION_MASTERS,
  SCHEDULER_V2_SHIFT_REQUIREMENTS,
  SCHEDULER_V2_SHIFT_TEMPLATES,
  SCHEDULER_V2_WORKER_LOCATIONS,
  SCHEDULER_V2_WORKER_MASTERS,
  SCHEDULER_V2_WORKER_POSITIONS,
} from "./demo/schedulerV2DemoData";

import type {
  SchedulerV2CalendarDay,
  SchedulerV2DayKey,
  SchedulerV2LocationMaster,
  SchedulerV2OpenShift,
  SchedulerV2PositionMaster,
  SchedulerV2Shift,
  SchedulerV2ShiftStatus,
  SchedulerV2ShiftTemplate,
  SchedulerV2Worker,
  SchedulerV2WorkerRow,
} from "./types";

export type SchedulerV2Summary = {
  open: number;
  pending: number;
  accepted: number;
  noResponse: number;
  conflict: number;
};

export type SchedulerV2FilterInput = {
  selectedLocationId: string;
  selectedPositionId: string;
};

export function getSchedulerV2DayKeys(): SchedulerV2DayKey[] {
  return SCHEDULER_V2_DAY_KEYS;
}

export function getSchedulerV2ActiveLocations(): SchedulerV2LocationMaster[] {
  return SCHEDULER_V2_LOCATION_MASTERS.filter(
    (location) => location.record_status === "ACTIVE"
  );
}

export function getSchedulerV2AssignablePositions(): SchedulerV2PositionMaster[] {
  return SCHEDULER_V2_POSITION_MASTERS.filter(
    (position) => position.active && position.position_id !== "SUPERVISOR"
  );
}

export function buildSchedulerV2Workers(): SchedulerV2Worker[] {
  return SCHEDULER_V2_WORKER_MASTERS.map((worker) => {
    const locationIds = SCHEDULER_V2_WORKER_LOCATIONS.filter(
      (record) => record.active && record.worker_id === worker.worker_id
    ).map((record) => record.location_id);

    const positionIds = SCHEDULER_V2_WORKER_POSITIONS.filter(
      (record) => record.active && record.worker_id === worker.worker_id
    ).map((record) => record.position_id);

    return {
      ...worker,
      location_ids: locationIds,
      position_ids: positionIds,
    };
  });
}

export function getSchedulerV2SchedulableWorkers(): SchedulerV2Worker[] {
  return buildSchedulerV2Workers().filter(
    (worker) => worker.active && worker.is_schedulable
  );
}

export function buildSchedulerV2WeekDays(startDate: string): SchedulerV2CalendarDay[] {
  return SCHEDULER_V2_DAY_KEYS.map((key, index) => {
    const date = dayjs(startDate).add(index, "day");

    return {
      key,
      date: date.format("YYYY-MM-DD"),
      dateLabel: date.format("MMM D"),
    };
  });
}

export function buildSchedulerV2Shifts(startDate: string): SchedulerV2Shift[] {
  return SCHEDULER_V2_SHIFT_TEMPLATES.map((template) =>
    buildShiftFromTemplate(template, startDate)
  );
}

export function getSchedulerV2VisibleShifts({
  shifts,
  selectedLocationId,
  selectedPositionId,
}: SchedulerV2FilterInput & {
  shifts: SchedulerV2Shift[];
}): SchedulerV2Shift[] {
  return shifts.filter((shift) => {
    const locationMatches =
      selectedLocationId === "all" || shift.location_id === selectedLocationId;

    const positionMatches =
      selectedPositionId === "all" || shift.position_id === selectedPositionId;

    return locationMatches && positionMatches;
  });
}

export function buildSchedulerV2OpenShifts(startDate: string): SchedulerV2OpenShift[] {
  return SCHEDULER_V2_SHIFT_REQUIREMENTS.map((requirement) => {
    const location = getSchedulerV2LocationById(requirement.location_id);
    const position = getSchedulerV2PositionById(requirement.position_id);
    const date = dayjs(startDate).add(requirement.dayOffset, "day");

    return {
      slot_id: buildSchedulerV2SlotId({
        locationId: location.location_id,
        date: date.format("YYYY-MM-DD"),
        startTime: requirement.startTime,
        endTime: requirement.endTime,
        ordinal: requirement.ordinal,
        prefix: "OPEN_SLOT",
      }),
      requirement_id: requirement.requirement_id,
      date: date.format("ddd, MMM D"),
      time: `${requirement.startTime} – ${requirement.endTime}`,
      location_id: location.location_id,
      location_label: location.location_label,
      time_zone: location.time_zone,
      position_id: position.position_id,
      position_label: position.position_label,
    };
  });
}

export function getSchedulerV2VisibleOpenShifts({
  openShifts,
  visibleShifts,
  selectedLocationId,
  selectedPositionId,
}: SchedulerV2FilterInput & {
  openShifts: SchedulerV2OpenShift[];
  visibleShifts: SchedulerV2Shift[];
}): SchedulerV2OpenShift[] {
  const assignedEquivalentSlotIds = new Set(
    visibleShifts.map((shift) =>
      shift.slot_id.replace(/^SLOT__/, "OPEN_SLOT__")
    )
  );

  return openShifts.filter((shift) => {
    const locationMatches =
      selectedLocationId === "all" || shift.location_id === selectedLocationId;

    const positionMatches =
      selectedPositionId === "all" || shift.position_id === selectedPositionId;

    return (
      locationMatches &&
      positionMatches &&
      !assignedEquivalentSlotIds.has(shift.slot_id)
    );
  });
}

export function buildSchedulerV2WorkerRows({
  workers,
  visibleShifts,
}: {
  workers: SchedulerV2Worker[];
  visibleShifts: SchedulerV2Shift[];
}): SchedulerV2WorkerRow[] {
  return workers.map((worker) => ({
    ...worker,
    shiftsByDay: SCHEDULER_V2_DAY_KEYS.reduce<
      Record<SchedulerV2DayKey, SchedulerV2Shift[]>
    >(
      (acc, dayKey) => {
        acc[dayKey] = visibleShifts.filter(
          (shift) => shift.workerId === worker.worker_id && shift.day === dayKey
        );

        return acc;
      },
      { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] }
    ),
  }));
}

export function getSchedulerV2FilteredWorkerRows({
  activeLocations,
  workerRows,
  workerSearch,
  selectedLocationId,
  selectedPositionId,
}: SchedulerV2FilterInput & {
  activeLocations: SchedulerV2LocationMaster[];
  workerRows: SchedulerV2WorkerRow[];
  workerSearch: string;
}): SchedulerV2WorkerRow[] {
  const q = workerSearch.trim().toLowerCase();

  const rowsWithVisibleWork = workerRows.filter((worker) => {
    const hasVisibleShift = SCHEDULER_V2_DAY_KEYS.some(
      (dayKey) => worker.shiftsByDay[dayKey].length > 0
    );

    const locationMatches =
      selectedLocationId === "all" || worker.location_ids.includes(selectedLocationId);

    const positionMatches =
      selectedPositionId === "all" || worker.position_ids.includes(selectedPositionId);

    return hasVisibleShift || (locationMatches && positionMatches);
  });

  if (!q) {
    return rowsWithVisibleWork;
  }

  return rowsWithVisibleWork.filter((worker) => {
    const workerMatch =
      worker.worker_person_name.toLowerCase().includes(q) ||
      worker.worker_id.toLowerCase().includes(q) ||
      worker.worker_code.toLowerCase().includes(q) ||
      worker.employment_type.toLowerCase().includes(q) ||
      worker.permit_type.toLowerCase().includes(q) ||
      worker.employer.toLowerCase().includes(q) ||
      worker.position_ids.some((positionId) =>
        positionId.toLowerCase().includes(q)
      );

    const shiftMatch = SCHEDULER_V2_DAY_KEYS.some((dayKey) =>
      worker.shiftsByDay[dayKey].some(
        (shift) =>
          shift.location_label.toLowerCase().includes(q) ||
          shift.position_label.toLowerCase().includes(q) ||
          shift.status.toLowerCase().includes(q)
      )
    );

    const locationMatch = activeLocations.some(
      (location) =>
        location.location_label.toLowerCase().includes(q) ||
        location.search_aliases.some((alias) => alias.toLowerCase().includes(q))
    );

    return workerMatch || shiftMatch || locationMatch;
  });
}

export function getSchedulerV2Summary({
  openShifts,
  visibleShifts,
}: {
  openShifts: SchedulerV2OpenShift[];
  visibleShifts: SchedulerV2Shift[];
}): SchedulerV2Summary {
  return {
    open: openShifts.length,
    pending: visibleShifts.filter((shift) => shift.status === "pending").length,
    accepted: visibleShifts.filter((shift) => shift.status === "accepted").length,
    noResponse: visibleShifts.filter((shift) => shift.status === "no_response")
      .length,
    conflict: visibleShifts.filter((shift) => shift.status === "conflict").length,
  };
}

export function getSchedulerV2WeekRange(date: dayjs.Dayjs): {
  startDate: string;
  endDate: string;
} {
  const monday = date.day(1);
  const sunday = monday.add(6, "day");

  return {
    startDate: monday.format("YYYY-MM-DD"),
    endDate: sunday.format("YYYY-MM-DD"),
  };
}

export function getSchedulerV2LocationById(
  locationId: string
): SchedulerV2LocationMaster {
  return (
    SCHEDULER_V2_LOCATION_MASTERS.find(
      (location) => location.location_id === locationId
    ) ?? SCHEDULER_V2_LOCATION_MASTERS[0]
  );
}

export function getSchedulerV2PositionById(
  positionId: string
): SchedulerV2PositionMaster {
  return (
    SCHEDULER_V2_POSITION_MASTERS.find(
      (position) => position.position_id === positionId
    ) ?? SCHEDULER_V2_POSITION_MASTERS[0]
  );
}

export function getSchedulerV2PositionLabel(positionId: string): string {
  return getSchedulerV2PositionById(positionId).position_label;
}

export function formatSchedulerV2EmploymentType(employmentType: string): string {
  return employmentType.replace("_", " ");
}

export function getSchedulerV2ShiftStatusClass(status: SchedulerV2ShiftStatus): string {
  switch (status) {
    case "accepted":
      return "border-emerald-200 bg-emerald-50 text-emerald-900";
    case "pending":
      return "border-yellow-200 bg-yellow-50 text-yellow-900";
    case "no_response":
      return "border-rose-300 bg-rose-50 text-rose-900";
    case "conflict":
      return "border-red-300 bg-red-50 text-red-900";
    case "on_leave":
      return "border-violet-200 bg-violet-50 text-violet-900";
    case "open":
      return "border-blue-200 bg-blue-50 text-blue-900";
    default:
      return "border-slate-200 bg-slate-50 text-slate-700";
  }
}

export function formatSchedulerV2ShiftStatus(status: SchedulerV2ShiftStatus): string {
  switch (status) {
    case "accepted":
      return "Accepted";
    case "pending":
      return "Pending";
    case "no_response":
      return "No Response";
    case "conflict":
      return "Conflict";
    case "on_leave":
      return "On Leave";
    case "open":
      return "Open";
    default:
      return status;
  }
}

function buildShiftFromTemplate(
  template: SchedulerV2ShiftTemplate,
  startDate: string
): SchedulerV2Shift {
  const location = getSchedulerV2LocationById(template.location_id);
  const position = getSchedulerV2PositionById(template.position_id);
  const shiftDate = dayjs(startDate).add(template.dayOffset, "day");
  const day = SCHEDULER_V2_DAY_KEYS[template.dayOffset] ?? "Mon";

  return {
    slot_id: buildSchedulerV2SlotId({
      locationId: location.location_id,
      date: shiftDate.format("YYYY-MM-DD"),
      startTime: template.startTime,
      endTime: template.endTime,
      ordinal: template.ordinal,
    }),
    workerId: template.workerId,
    workerName: template.workerName,
    day,
    date: shiftDate.format("YYYY-MM-DD"),
    dateLabel: shiftDate.format("MMM D, YYYY"),
    startTime: template.startTime,
    endTime: template.endTime,
    location_id: location.location_id,
    location_label: location.location_label,
    time_zone: location.time_zone,
    position_id: position.position_id,
    position_label: position.position_label,
    status: template.status,
    attempts: template.attempts,
    lastSent: template.lastSent,
  };
}

function buildSchedulerV2SlotId({
  locationId,
  date,
  startTime,
  endTime,
  ordinal,
  prefix = "SLOT",
}: {
  locationId: string;
  date: string;
  startTime: string;
  endTime: string;
  ordinal: number;
  prefix?: "SLOT" | "OPEN_SLOT";
}): string {
  const startKey = startTime.replace(":", "");
  const endKey = endTime.replace(":", "");
  const ordinalKey = String(ordinal).padStart(3, "0");

  return `${prefix}__${locationId}__${date}__${startKey}_${endKey}__${ordinalKey}`;
}