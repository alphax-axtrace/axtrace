/* ======================================================================
   src/components/agents/scheduler/types.ts
   --------------------------------------------------------------
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - ✅ Introduced DayOfWeek type (0..6)
   - ✅ Removed duplicate weekday unions
   - ✅ Strict types for scheduler engine
   - ✅ Compatible with demoData.ts dataset
   - ✅ No `any`

   2026-03-10
   - ✅ UPDATE: preserve demo enum types while supporting real AxTrace scheduler values
   - ✅ ADD: DemoOutletId / DemoZone / DemoShift / DemoSkill explicit demo types
   - ✅ UPDATE: OutletId / Zone / Skill / shift-compatible fields now accept demo values and real string values
   - ✅ UPDATE: WorkerType supports both demo uppercase and real lowercase values
   - ✅ UPDATE: DayOfWeek supports numeric demo value and real string value
   - ✅ KEEP: existing SchedulerState / JobSlot structure for MVP-safe additive migration
   ====================================================================== */

/* =========================================================
   CORE ENUM TYPES
========================================================= */

export type DemoDayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type DayOfWeek = DemoDayOfWeek | string;

export type DemoWorkerType = "FULL_TIME" | "PART_TIME";
export type WorkerType =
  | DemoWorkerType
  | "full_time"
  | "part_time"
  | string;

export type DemoSkill =
  | "Crew"
  | "SeniorCrew"
  | "Supervisor"
  | "Kitchen"
  | "Cashier";
export type Skill = DemoSkill | string;

export type DemoOutletId =
  | "OUTLET_A"
  | "OUTLET_B"
  | "OUTLET_C";
export type OutletId = DemoOutletId | string;

export type DemoZone = "N" | "E" | "C" | "W";
export type Zone = DemoZone | string;

export type DemoShift = "MORNING" | "NIGHT";
export type ShiftValue = DemoShift | string;

/* =========================================================
   AVAILABILITY
========================================================= */

export type AvailabilityWindow = {
  dow: DayOfWeek; // demo: 0=Mon ... 6=Sun, real: may also be string
  start: string; // "HH:MM"
  end: string;   // "HH:MM"
};

/* =========================================================
   WORKER
========================================================= */

export type Worker = {
  id: string;
  type: WorkerType;

  name: string;

  home_postal: string;
  home_zone: Zone;

  /* ---------- FULL TIME ---------- */

  monthly_salary?: number;
  primary_outlet_id?: OutletId;
  floating?: boolean;

  /* ---------- PART TIME ---------- */

  hourly_rate?: number;
  visa_type?: "StudentPass" | "LTVP" | "WorkPermit" | "None" | string;

  /* ---------- COMMON ---------- */

  max_weekly_hours: number;

  skills: Skill[];

  trained_outlets: OutletId[];
  banned_outlets: OutletId[];

  halal_only?: boolean;

  discipline_score: number;

  /* Natural language constraints for future AI reasoning */

  constraints_nlp: string[];

  availability: AvailabilityWindow[];

  ft_off_days?: DayOfWeek[];
};

/* =========================================================
   OUTLET
========================================================= */

export type Outlet = {
  id: OutletId;

  name: string;
  address: string;

  postal: string;

  zone: Zone;

  halal_site?: boolean;
};

/* =========================================================
   CONTRACT REQUIREMENTS
========================================================= */

export type ContractRequirement = {
  outlet_id: OutletId;

  dow: DayOfWeek;

  shift: ShiftValue;

  start: string;
  end: string;

  required_headcount: number;

  required_skills?: Skill[];
};

/* =========================================================
   SCHEDULER POLICY
========================================================= */

export type SchedulerPolicy = {
  min_rest_hours_between_shifts: number;

  max_consecutive_days: number;

  enforce_trained_outlet: boolean;
  enforce_banned_outlet: boolean;
  enforce_halal_rule: boolean;
  enforce_student_cap: boolean;

  fairness_weight: number;
  distance_weight: number;
  discipline_weight: number;
};

/* =========================================================
   WEEK
========================================================= */

export type DemoWeek = {
  label: string;

  week_start: string; // YYYY-MM-DD (Mon)
  week_end: string;
};

/* =========================================================
   JOB SLOT
========================================================= */

export type JobSlot = {
  id: string;

  outlet_id: OutletId;
  outlet_name: string;

  dow: DayOfWeek;

  date: string; // YYYY-MM-DD

  shift: ShiftValue;

  start: string;
  end: string;

  required_skills?: Skill[];

  assigned_worker_id?: string;
  assigned_worker_label?: string;

  status: "ASSIGNED" | "UNASSIGNED";

  flags?: Array<{
    level: "warn" | "block";
    reason: string;
  }>;
};

/* =========================================================
   GAP
========================================================= */

export type Gap = {
  outlet_id: OutletId;

  outlet_name: string;

  dow: DayOfWeek;

  shift: ShiftValue;

  start: string;
  end: string;

  missing: number;
};

/* =========================================================
   INSIGHTS
========================================================= */

export type SchedulerInsights = {
  week_label: string;

  ft_count: number;
  pt_count: number;

  submissions: {
    received: number;
    total: number;
  };

  rules_label: string;

  confidence: number; // 0..1

  gaps: Gap[];

  conflicts: Array<{
    code: string;
    text: string;
  }>;

  fairness: {
    avg_pt_hours: number;

    top: Array<{
      worker_id: string;
      hours: number;
    }>;

    bottom: Array<{
      worker_id: string;
      hours: number;
    }>;
  };

  recommendations: Array<{
    text: string;
    impact?: string;
  }>;
};

/* =========================================================
   GLOBAL STATE
========================================================= */

export type SchedulerState = {
  week: DemoWeek;

  outlets: Outlet[];

  workers: Worker[];

  policy: SchedulerPolicy;

  slots: JobSlot[];

  insights: SchedulerInsights | null;

  /* Computed */

  assignedHoursByWorker: Record<string, number>;
};