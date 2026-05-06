/* ======================================================================
   src/components/portal/agents/scheduler_v2/types.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared Scheduler v2 UI contract types for MVP 1.

   Aligns frontend mock contract with current DynamoDB master data shape:
   - WORKER
   - LOCATION
   - WORKER_LOCATION
   - WORKER_POSITION
   - POSITION_MASTER
   - SHIFT_REQUIREMENT

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-06
   - ADD: master data audit contract types
   - ADD: worker-location eligibility
   - ADD: worker-position eligibility
   - ADD: position master
   - ADD: shift requirement contract
   - KEEP: slot_id as shift identity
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

export type SchedulerV2EmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "temporary";

export type SchedulerV2WorkerMaster = {
  worker_id: string;
  worker_code: string;
  worker_person_name: string;
  employer: string;
  employment_type: SchedulerV2EmploymentType;
  permit_type: string;
  active: boolean;
  phone: string;
  preferred_language: string;
  status: SchedulerV2WorkerStatus;
  avatar: string;
  is_schedulable: boolean;
};

export type SchedulerV2LocationMaster = {
  location_id: string;
  location_label: string;
  location_name_raw: string;
  tenant_id: string;
  country_code: string;
  time_zone: string;
  record_status: "ACTIVE" | "INACTIVE";
  postal_district_code: string;
  postal_district_label: string;
  search_aliases: string[];
};

export type SchedulerV2WorkerLocation = {
  worker_id: string;
  location_id: string;
  active: boolean;
};

export type SchedulerV2WorkerPosition = {
  worker_id: string;
  position_id: string;
  active: boolean;
};

export type SchedulerV2PositionMaster = {
  position_id: string;
  position_label: string;
  active: boolean;
};

export type SchedulerV2ShiftRequirement = {
  requirement_id: string;
  location_id: string;
  position_id: string;
  dayOffset: number;
  startTime: string;
  endTime: string;
  requiredCount: number;
  ordinal: number;
};

export type SchedulerV2Worker = SchedulerV2WorkerMaster & {
  location_ids: string[];
  position_ids: string[];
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
  location_id: string;
  location_label: string;
  time_zone: string;
  position_id: string;
  position_label: string;
  status: SchedulerV2ShiftStatus;
  attempts: number;
  lastSent?: string;
};

export type SchedulerV2ShiftTemplate = {
  workerId: string;
  workerName: string;
  requirement_id: string;
  dayOffset: number;
  startTime: string;
  endTime: string;
  location_id: string;
  position_id: string;
  status: SchedulerV2ShiftStatus;
  attempts: number;
  lastSent?: string;
  ordinal: number;
};

export type SchedulerV2OpenShift = {
  slot_id: string;
  requirement_id: string;
  date: string;
  time: string;
  location_id: string;
  location_label: string;
  time_zone: string;
  position_id: string;
  position_label: string;
};

export type SchedulerV2WorkerRow = SchedulerV2Worker & {
  shiftsByDay: Record<SchedulerV2DayKey, SchedulerV2Shift[]>;
};

export type SchedulerV2CalendarDay = {
  key: SchedulerV2DayKey;
  date: string;
  dateLabel: string;
};