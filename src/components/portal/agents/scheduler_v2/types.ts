/* ======================================================================
   src/components/portal/agents/scheduler_v2/types.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared Scheduler v2 UI contract types for MVP 1.

   Defines backend-ready slot_id identity without starting backend
   integration.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-06
   - ADD: Scheduler v2 UI contract types
   - ADD: Shift.slot_id as required identity
   - ADD: Worker, WorkerRow, CalendarDay, OpenShift types
   - ADD: SchedulerV2ShiftTemplate for week-aware mock shift generation
   ====================================================================== */

export type SchedulerV2ShiftStatus =
  | "open"
  | "pending"
  | "accepted"
  | "no_response"
  | "conflict"
  | "on_leave";

export type SchedulerV2DayKey =
  | "Mon"
  | "Tue"
  | "Wed"
  | "Thu"
  | "Fri"
  | "Sat"
  | "Sun";

export type SchedulerV2WorkerStatus =
  | "available"
  | "no_response_risk"
  | "on_leave";

export type SchedulerV2Worker = {
  id: string;
  name: string;
  role: string;
  workerType: "Full-time" | "Part-time";
  status: SchedulerV2WorkerStatus;
  avatar: string;
};

export type SchedulerV2Shift = {
  slot_id: string;
  workerId: string;
  workerName: string;
  day: SchedulerV2DayKey;
  date: string;
  dateLabel: string;
  startTime: string;
  endTime: string;
  outlet: string;
  role: string;
  status: SchedulerV2ShiftStatus;
  attempts: number;
  lastSent?: string;
};

export type SchedulerV2ShiftTemplate = {
  workerId: string;
  workerName: string;
  dayOffset: number;
  startTime: string;
  endTime: string;
  outlet: string;
  role: string;
  status: SchedulerV2ShiftStatus;
  attempts: number;
  lastSent?: string;
  ordinal: number;
};

export type SchedulerV2OpenShift = {
  slot_id: string;
  date: string;
  time: string;
  outlet: string;
  role: string;
};

export type SchedulerV2WorkerRow = SchedulerV2Worker & {
  shiftsByDay: Record<SchedulerV2DayKey, SchedulerV2Shift[]>;
};

export type SchedulerV2CalendarDay = {
  key: SchedulerV2DayKey;
  date: string;
  dateLabel: string;
};