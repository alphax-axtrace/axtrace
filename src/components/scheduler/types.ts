/* ======================================================================
   src/components/scheduler/types.ts
   --------------------------------------------------------------
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - Introduced DayOfWeek type (0..6)
   - Removed duplicate weekday unions
   - Strict types for scheduler engine
   - Compatible with demoData.ts dataset
   - No `any`

   2026-03-10
   - UPDATE: preserve demo enum types while supporting real AxTrace scheduler values
   - ADD: DemoOutletId / DemoZone / DemoShift / DemoSkill explicit demo types
   - UPDATE: OutletId / Zone / Skill / shift-compatible fields now accept demo values and real string values
   - UPDATE: WorkerType supports both demo uppercase and real lowercase values
   - KEEP: existing SchedulerState / JobSlot structure for MVP-safe additive migration

   2026-03-14
   - FIX: DayOfWeek reverted to strict numeric union (0..6)
   - FIX: prevents TypeScript comparison errors such as `dow >= 5`
   - NOTE: if real backend weekday strings are needed later, map them before entering scheduler domain types

   2026-05-08
  - ADD: MANUAL_REVIEW JobSlot status for Pilot runtime lifecycle
  - ADD: runtime_state optional projection field
  - ADD: requires_supervisor_followup optional runtime metadata
  - KEEP: existing ASSIGNED/UNASSIGNED/OPEN contract unchanged
  - ALIGN: frontend slot typing with backend /results projection truth
   ====================================================================== */

/* =========================================================
   CORE ENUM TYPES
========================================================= */

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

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
  dow: DayOfWeek; // 0=Mon ... 6=Sun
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

  monthly_salary?: number;
  primary_outlet_id?: OutletId;
  floating?: boolean;

  hourly_rate?: number;
  visa_type?: "StudentPass" | "LTVP" | "WorkPermit" | "None" | string;

  max_weekly_hours: number;

  skills: Skill[];

  trained_outlets: OutletId[];
  banned_outlets: OutletId[];

  halal_only?: boolean;

  discipline_score: number;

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

  week_start: string;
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
  date: string;

  shift: ShiftValue;

  start: string;
  end: string;

  required_skills?: Skill[];

  assigned_worker_id?: string;
  assigned_worker_label?: string;

  status:
  | "ASSIGNED"
  | "UNASSIGNED"
  | "OPEN"
  // ADDITIVE: Pilot runtime supervisor follow-up state
  | "MANUAL_REVIEW";

  runtime_state?: string;

  requires_supervisor_followup?: boolean;

  source_pk?: string;
  source_sk?: string;

  dispatch_status?: string;
  worker_response?: string;
  response_status?: string;
  whatsapp_status?: string;

  // 🔥 timestamps
  dispatch_responded_at?: string;
  notify_sent_at?: string;
  updated_at?: string;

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

  confidence: number;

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

  assignedHoursByWorker: Record<string, number>;
};