/* ======================================================================
   src/components/agents/scheduler/demo/schedulerDemoData.ts
   --------------------------------------------------------------
   CHANGELOG

   2026-03-05
   - strict typing (OutletId, Skill, DayOfWeek)
   - compatible with scheduler types.ts
   - deterministic demo dataset
   - ready for AxTrace Scheduler Agent MVP

   2026-03-14
   - FIX: TypeScript widening issue where `dow` became `string | number`
   - Explicit numeric casting inside flatMap to satisfy strict TS
   - Prevent Amplify build failure in Next.js production build

   2026-03-19
   - ADD: dynamic demo week helpers for current week and next week
   - KEEP: existing outlets / workers / contract requirements unchanged
   ====================================================================== */

import type {
  ContractRequirement,
  DemoWeek,
  Outlet,
  SchedulerPolicy,
  Worker,
  DayOfWeek,
  OutletId,
  Skill,
} from "../types";

/* =========================================================
   DEMO WEEK HELPERS
========================================================= */

function parseIsoDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function getMonday(date: Date): Date {
  const day = date.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return addDays(date, diffToMonday);
}

function getIsoWeekLabel(date: Date): string {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);

  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const firstDayNr = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNr + 3);

  const weekNo =
    1 + Math.round((target.getTime() - firstThursday.getTime()) / 604800000);

  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function getDemoWeekFromAnchor(anchorDate: string): DemoWeek {
  const base = parseIsoDate(anchorDate);
  const monday = getMonday(base);
  const sunday = addDays(monday, 6);

  return {
    label: getIsoWeekLabel(monday),
    week_start: formatIsoDate(monday),
    week_end: formatIsoDate(sunday),
  };
}

/* =========================================================
   DEMO WEEK
========================================================= */

export const DEMO_WEEK: DemoWeek = getDemoWeekFromAnchor("2026-03-19");
export const DEMO_WEEK_THIS_WEEK: DemoWeek = getDemoWeekFromAnchor("2026-03-19");
export const DEMO_WEEK_NEXT_WEEK: DemoWeek = getDemoWeekFromAnchor("2026-03-26");

/* =========================================================
   OUTLETS
========================================================= */

export const outlets: Outlet[] = [
  {
    id: "OUTLET_A",
    name: "AxTrace Ramen — Tampines",
    address: "Tampines Ave, Singapore",
    postal: "529510",
    zone: "E",
    halal_site: false,
  },
  {
    id: "OUTLET_B",
    name: "AxTrace Grill — Jurong",
    address: "Jurong West, Singapore",
    postal: "648210",
    zone: "W",
    halal_site: true,
  },
  {
    id: "OUTLET_C",
    name: "AxTrace Cafe — Tanjong Pagar",
    address: "Tanjong Pagar Rd, Singapore",
    postal: "088448",
    zone: "C",
    halal_site: false,
  },
];

/* =========================================================
   CONTRACT REQUIREMENTS
========================================================= */

const DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];

function req(
  outlet_id: OutletId,
  dow: DayOfWeek,
  shift: "MORNING" | "NIGHT",
  start: string,
  end: string,
  required_headcount: number,
  required_skills: Skill[]
): ContractRequirement {
  return {
    outlet_id,
    dow,
    shift,
    start,
    end,
    required_headcount,
    required_skills,
  };
}

export const contract_requirements: ContractRequirement[] = [
  ...DAYS.flatMap((dowRaw) => {
    const dow = Number(dowRaw) as DayOfWeek;

    return [
      req(
        "OUTLET_A",
        dow,
        "MORNING",
        "11:00",
        "15:00",
        dow >= 5 ? 5 : 4,
        ["Crew", "Kitchen"]
      ),
      req(
        "OUTLET_A",
        dow,
        "NIGHT",
        "17:00",
        "22:00",
        dow >= 5 ? 6 : 5,
        ["Crew", "Cashier"]
      ),
    ];
  }),

  ...DAYS.flatMap((dowRaw) => {
    const dow = Number(dowRaw) as DayOfWeek;

    return [
      req(
        "OUTLET_B",
        dow,
        "MORNING",
        "11:00",
        "15:00",
        3,
        ["Crew", "Kitchen"]
      ),
      req(
        "OUTLET_B",
        dow,
        "NIGHT",
        "17:00",
        "22:00",
        dow >= 5 ? 5 : 4,
        ["Crew", "Supervisor"]
      ),
    ];
  }),

  ...DAYS.flatMap((dowRaw) => {
    const dow = Number(dowRaw) as DayOfWeek;

    return [
      req(
        "OUTLET_C",
        dow,
        "MORNING",
        "11:30",
        "15:30",
        3,
        ["Crew"]
      ),
      req(
        "OUTLET_C",
        dow,
        "NIGHT",
        "17:30",
        "22:30",
        dow >= 5 ? 4 : 3,
        ["Crew", "Cashier"]
      ),
    ];
  }),
];

/* =========================================================
   SCHEDULER POLICY
========================================================= */

export const policy: SchedulerPolicy = {
  min_rest_hours_between_shifts: 8,
  max_consecutive_days: 6,

  enforce_trained_outlet: true,
  enforce_banned_outlet: true,
  enforce_halal_rule: true,
  enforce_student_cap: true,

  fairness_weight: 0.55,
  distance_weight: 0.25,
  discipline_weight: 0.20,
};

/* =========================================================
   AVAILABILITY HELPER
========================================================= */

const day = (dow: DayOfWeek, start: string, end: string) => ({
  dow,
  start,
  end,
});

/* =========================================================
   WORKERS
========================================================= */

export const workers: Worker[] = [
  {
    id: "FT001",
    type: "FULL_TIME",
    name: "Ahmad (FT)",
    home_postal: "640112",
    home_zone: "W",
    monthly_salary: 2600,
    primary_outlet_id: "OUTLET_B",
    floating: false,
    max_weekly_hours: 44,
    skills: ["SeniorCrew", "Kitchen"],
    trained_outlets: ["OUTLET_B", "OUTLET_A"],
    banned_outlets: [],
    halal_only: true,
    discipline_score: 0.92,
    constraints_nlp: [
      "Primary at Jurong outlet",
      "Halal kitchen preferred",
      "Cannot work past 22:30 on weekdays",
    ],
    availability: [
      day(0, "10:30", "22:00"),
      day(1, "10:30", "22:00"),
      day(2, "10:30", "22:00"),
      day(3, "10:30", "22:00"),
      day(4, "10:30", "22:00"),
      day(5, "10:30", "22:30"),
      day(6, "10:30", "22:30"),
    ],
    ft_off_days: [2],
  },

  {
    id: "FT002",
    type: "FULL_TIME",
    name: "Mei Ling (FT)",
    home_postal: "520201",
    home_zone: "E",
    monthly_salary: 2500,
    primary_outlet_id: "OUTLET_A",
    floating: false,
    max_weekly_hours: 44,
    skills: ["Supervisor", "Cashier"],
    trained_outlets: ["OUTLET_A", "OUTLET_C"],
    banned_outlets: ["OUTLET_B"],
    discipline_score: 0.95,
    constraints_nlp: [
      "Cannot be assigned to Jurong outlet",
      "Prefer cashier role",
      "Fixed off day Thursday",
    ],
    availability: [
      day(0, "10:30", "22:30"),
      day(1, "10:30", "22:30"),
      day(2, "10:30", "22:30"),
      day(4, "10:30", "22:30"),
      day(5, "10:30", "22:30"),
      day(6, "10:30", "22:30"),
    ],
    ft_off_days: [3],
  },

  {
    id: "PT101",
    type: "PART_TIME",
    name: "Alicia (PT Student)",
    home_postal: "520901",
    home_zone: "E",
    hourly_rate: 8,
    visa_type: "StudentPass",
    max_weekly_hours: 16,
    skills: ["Crew", "Cashier"],
    trained_outlets: ["OUTLET_A", "OUTLET_C"],
    banned_outlets: ["OUTLET_B"],
    discipline_score: 0.86,
    constraints_nlp: [
      "Student visa max 16 hours",
      "School Mon/Wed daytime",
      "Cannot go Jurong",
    ],
    availability: [
      day(0, "17:00", "22:30"),
      day(2, "17:00", "22:30"),
      day(4, "17:00", "22:30"),
      day(5, "11:00", "22:30"),
    ],
  },
];