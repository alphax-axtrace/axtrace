/* ======================================================================
   src/components/scheduler/demo/schedulerMasterDemoData.ts

   PURPOSE
   ----------------------------------------------------------------------
   Randomized demo master data for Scheduler MVP.

   Generates:
   - restaurants
   - workers
   - availability
   - shift_requirements

   Designed to:
   - maximize candidate overlap
   - support WorkerPicker switching
   - reduce false "no safe candidate" outcomes in demo
   - simulate realistic but planner-friendly scheduling scenarios

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - multi-skill workers
   - multi-location workers
   - high overlap for candidates
   - shorter demo shifts to avoid immediate daily-cap blocking
   - trained_outlets aligned with preferred_locations for policy validation
   - deterministic structure, random content

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ✅ ADD: random demo master data generator
   - ✅ ADD: high overlap workers
   - ✅ UPDATE: shift durations reduced for better candidate availability
   - ✅ UPDATE: workers now prefer 2-3 outlets to reduce outlet blocking
   - ✅ UPDATE: workers now have 2-3 skills to reduce skill blocking
   - ✅ FIX: add trained_outlets for engine/policy compatibility
   ====================================================================== */

export type SchedulerRestaurant = {
  restaurant_id: string;
  name: string;
  location: string;
  priority: string;
  active: boolean;
};

export type SchedulerWorker = {
  worker_id: string;
  name: string;
  worker_type: string;
  skills: string[];
  preferred_locations: string[];
  trained_outlets: string[];
  phone: string;
  active: boolean;
  worker_display_label: string;
};

export type SchedulerShiftRequirement = {
  restaurant_id: string;
  date: string;
  shift: string;
  required_workers: number;
  required_skill: string;
};

export type SchedulerAvailability = {
  worker_id: string;
  date: string;
  available: boolean;
  preferred_shift: string;
};

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[rand(0, arr.length - 1)];
}

function pickMultiple<T>(arr: T[], count: number): T[] {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

const names = [
  "Alex Tan",
  "Ben Lim",
  "Chloe Ng",
  "Daniel Koh",
  "Ethan Ong",
  "Fiona Lee",
  "Grace Tan",
  "Henry Lim",
  "Ivy Ng",
  "Jason Koh",
  "Kevin Ong",
  "Linda Lee",
  "Marcus Tan",
  "Nicole Lim",
  "Oscar Ng",
  "Paula Teo",
  "Quentin Goh",
  "Rachel Sim",
];

const skillsPool = ["service", "cashier", "kitchen", "prep"];
const shiftsPool = ["09:00-13:00", "13:00-17:00", "17:00-22:00"];

const restaurants: SchedulerRestaurant[] = [
  {
    restaurant_id: "R1",
    name: "Orchard Central",
    location: "SG",
    priority: "HIGH",
    active: true,
  },
  {
    restaurant_id: "R2",
    name: "Tampines Mall",
    location: "SG",
    priority: "MEDIUM",
    active: true,
  },
  {
    restaurant_id: "R3",
    name: "Bugis Junction",
    location: "SG",
    priority: "HIGH",
    active: true,
  },
];

const restaurantIds = restaurants.map((r) => r.restaurant_id);

const workers: SchedulerWorker[] = names.map((name, i) => {
  const id = `W${String(i + 1).padStart(3, "0")}`;
  const skills = pickMultiple(skillsPool, rand(2, 3));
  const preferred_locations = pickMultiple(
    restaurantIds,
    rand(2, restaurantIds.length)
  );
  const worker_type = Math.random() > 0.45 ? "full_time" : "part_time";

  return {
    worker_id: id,
    name,
    worker_type,
    skills,
    preferred_locations,
    trained_outlets: [...preferred_locations],
    phone: `9000${rand(1000, 9999)}`,
    active: true,
    worker_display_label: [
      name.toUpperCase(),
      worker_type.toUpperCase(),
      skills.join("/").toUpperCase(),
      preferred_locations.join(","),
    ].join(" - "),
  };
});

const date = "2026-03-23";

const shift_requirements: SchedulerShiftRequirement[] = [];

for (const r of restaurants) {
  for (const shift of shiftsPool) {
    shift_requirements.push({
      restaurant_id: r.restaurant_id,
      date,
      shift,
      required_workers: rand(1, 2),
      required_skill: pick(skillsPool),
    });
  }
}

const availability: SchedulerAvailability[] = workers.map((w) => ({
  worker_id: w.worker_id,
  date,
  available: true,
  preferred_shift: pick(shiftsPool),
}));

export const schedulerMasterDemoData = {
  restaurants,
  workers,
  availability,
  shift_requirements,
};