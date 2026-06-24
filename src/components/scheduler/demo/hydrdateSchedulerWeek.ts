/* ======================================================================
   src/components/scheduler/demo/hydrdateSchedulerWeek.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler week hydration helpers.

   This file supports:
   - demo week hydration for existing demo workflow
   - real master-data hydration for real tenant workspace migration
   - master worker field carry-forward into scheduler state workers
   - preservation of worker phone / worker_type / preferred_locations
     for downstream filtering, eligibility, and WhatsApp notification flow

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-10
   - ADD: file header and explicit CHANGELOG
   - KEEP: existing hydrateSchedulerWeek() demo behavior
   - ADD: hydrateSchedulerWeekFromMasterData() for real tenant workspace preparation
   - ADD: real master data → SchedulerState mapping helpers
   - KEEP: additive MVP-safe structure, no demo behavior removed

   2026-03-12
   - FIX: preserve worker phone from master data into scheduler state workers
   - FIX: preserve worker_type on scheduler state workers for workspace filters
   - FIX: preserve preferred_locations on scheduler state workers for outlet/location matching
   - KEEP: existing demo hydration behavior unchanged

   2026-03-14
   - FIX: align with strict numeric DayOfWeek type (0..6)
   - FIX: removed invalid string return "unknown" from day-of-week helper
   - FIX: invalid date now safely defaults to 0 (Monday) to avoid build failure
   - KEEP: all exported functions and hydration flow unchanged

   2026-03-19
   - ADD: demo hydration now supports dynamic scheduleDate week generation
   - KEEP: real tenant hydration behavior unchanged
   ====================================================================== */

import type {
  SchedulerPolicy,
  SchedulerState,
  DayOfWeek,
  WorkerType,
  Skill,
  Outlet,
  Worker,
} from "../types";
import {
  outlets,
  workers,
  policy,
  DEMO_WEEK,
  getDemoWeekFromAnchor,
} from "./schedulerDemoData";

export type SchedulerMasterRestaurant = {
  restaurant_id: string;
  name: string;
  location: string;
  priority: string;
  active: boolean;
};

export type SchedulerMasterWorker = {
  worker_id: string;
  name: string;
  worker_type: string;
  skills: string[];
  preferred_locations: string[];
  phone: string;
  active: boolean;

  worker_code?: string;
  workerCode?: string;
  employment_type?: string;
  employmentType?: string;
  assignment_mode?: string;
  assignmentMode?: string;
  employer?: string;
  permit_type?: string;
  permitType?: string;
  address?: string;
  school?: string;
  referral?: string;
  preferred_language?: string;
  preferredLanguage?: string;
};
export type SchedulerMasterAvailability = {
  worker_id: string;
  date: string;
  available: boolean;
  preferred_shift: string;
};

export type SchedulerMasterShiftRequirement = {
  restaurant_id: string;
  date: string;
  shift: string;
  required_workers: number;
  required_skill: string;
};

export type SchedulerMasterPayload = {
  restaurants: SchedulerMasterRestaurant[];
  workers: SchedulerMasterWorker[];
  availability: SchedulerMasterAvailability[];
  shift_requirements: SchedulerMasterShiftRequirement[];
};

function toMondayIndexedDayOfWeek(dateText: string): DayOfWeek {
  const d = new Date(`${dateText}T00:00:00`);

  if (Number.isNaN(d.getTime())) return 0;

  const jsDay = d.getDay();
  const mondayIndexed = (jsDay + 6) % 7;
  return mondayIndexed as DayOfWeek;
}

function toWorkerType(value: string): WorkerType {
  const v = value.trim().toLowerCase();
  if (v === "full_time") return "full_time";
  if (v === "part_time") return "part_time";
  return value.trim();
}

function buildWeekLabel(scheduleDate: string): string {
  return scheduleDate ? `Schedule ${scheduleDate}` : "Schedule Week";
}

function buildDefaultPolicy(): SchedulerPolicy {
  return {
    min_rest_hours_between_shifts: 8,
    max_consecutive_days: 6,
    enforce_trained_outlet: false,
    enforce_banned_outlet: true,
    enforce_halal_rule: false,
    enforce_student_cap: false,
    fairness_weight: 0.5,
    distance_weight: 0.3,
    discipline_weight: 0.2,
  };
}

function mapRestaurantsToOutlets(
  restaurants: SchedulerMasterRestaurant[],
): Outlet[] {
  return restaurants.map((item) => ({
    id: item.restaurant_id,
    name: item.name,
    address: item.location || "",
    postal: "",
    zone: item.location || "",
    halal_site: false,
  }));
}

function mapWorkersToSchedulerWorkers(
  masterWorkers: SchedulerMasterWorker[],
): Worker[] {
  return masterWorkers.map((item) => {
    const employmentType = toWorkerType(
      item.employment_type || item.employmentType || item.worker_type,
    );

    return {
      id: item.worker_id,
      type: employmentType,

      worker_type: employmentType,
      employment_type: employmentType,
      employmentType,

      worker_code: item.worker_code ?? item.workerCode,

      name: item.name,
      phone: item.phone,

      assignment_mode: item.assignment_mode ?? item.assignmentMode ?? "",
      assignmentMode: item.assignmentMode ?? item.assignment_mode ?? "",
      employer: item.employer ?? "",
      permit_type: item.permit_type ?? item.permitType ?? "",
      permitType: item.permitType ?? item.permit_type ?? "",
      address: item.address ?? "",
      school: item.school ?? "",
      referral: item.referral ?? "",
      preferred_language: item.preferred_language ?? item.preferredLanguage,
      preferredLanguage: item.preferredLanguage ?? item.preferred_language,

      preferred_locations: Array.isArray(item.preferred_locations)
        ? item.preferred_locations
        : [],

      trained_outlets: Array.isArray(
        (item as SchedulerMasterWorker & { trained_outlets?: string[] })
          .trained_outlets,
      )
        ? (item as SchedulerMasterWorker & { trained_outlets?: string[] })
            .trained_outlets!
        : Array.isArray(item.preferred_locations)
          ? item.preferred_locations
          : [],

      home_postal: "",
      home_zone:
        Array.isArray(item.preferred_locations) &&
        item.preferred_locations.length > 0
          ? item.preferred_locations[0]
          : "",

      max_weekly_hours:
        item.worker_type.trim().toLowerCase() === "part_time" ? 44 : 72,

      skills: (Array.isArray(item.skills) ? item.skills : []) as Skill[],
      banned_outlets: [],
      discipline_score: 100,
      constraints_nlp: [],
      availability: [],
      halal_only: false,
      primary_outlet_id: undefined,
      floating: true,
      hourly_rate: undefined,
      visa_type: "None",
      ft_off_days: [],
      monthly_salary: undefined,
    };
  }) as Worker[];
}

export function hydrateSchedulerWeek(scheduleDate?: string): SchedulerState {
  const resolvedWeek =
    typeof scheduleDate === "string" && scheduleDate.trim()
      ? getDemoWeekFromAnchor(scheduleDate.trim())
      : DEMO_WEEK;

  return {
    week: resolvedWeek,
    outlets,
    workers,
    policy,
    slots: [],
    insights: null,
    assignedHoursByWorker: {},
  };
}

export function hydrateSchedulerWeekFromMasterData(
  master: SchedulerMasterPayload,
  scheduleDate: string,
): SchedulerState {
  const safeRestaurants = Array.isArray(master.restaurants)
    ? master.restaurants
    : [];
  const safeWorkers = Array.isArray(master.workers) ? master.workers : [];

  return {
    week: {
      label: buildWeekLabel(scheduleDate),
      week_start: scheduleDate || "",
      week_end: scheduleDate || "",
    },
    outlets: mapRestaurantsToOutlets(safeRestaurants),
    workers: mapWorkersToSchedulerWorkers(safeWorkers),
    policy: buildDefaultPolicy(),
    slots: [],
    insights: null,
    assignedHoursByWorker: {},
  };
}

export function deriveDayOfWeekFromDate(dateText: string): DayOfWeek {
  return toMondayIndexedDayOfWeek(dateText);
}
