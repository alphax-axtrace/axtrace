/* ======================================================================
src/lib/scheduler_v2/compute/buildOverview.ts

## PURPOSE

Backend logic container for:
    future scheduler_v2 system
    currently acts as cloned template of workforce_insight


CHANGELOG
----------------------------------------------------------------------
2026-05-05
- ADD: scheduler_v2 backend folder (cloned from workforce_insight)
- KEEP: no logic changes (strict template replication)
- KEEP: no data source changes
- NOTE: placeholder for future system decoupling   
====================================================================== */

import { buildWorkerRanking } from "./buildWorkerRanking";
import type { ShiftRecord, WorkforceOverview } from "../types";

export function buildOverview(shifts: ShiftRecord[]): WorkforceOverview {
// Safe guard
if (!Array.isArray(shifts) || shifts.length === 0) {
return {
totalWorkers: 0,
totalHours: 0,
totalShifts: 0,
avgHoursPerShift: 0,
disciplineEvents: 0,
workers: [],
};
}

// 1. Productive shifts only
const productiveShifts = shifts.filter((s) => s.isProductive);

// 2. Aggregate totals
let totalHours = 0;

for (const s of productiveShifts) {
totalHours += s.durationHours;
}

const totalShifts = productiveShifts.length;

const avgHoursPerShift =
totalShifts > 0 ? totalHours / totalShifts : 0;

// 3. Discipline events (ALL shifts, not just productive)
let disciplineEvents = 0;

for (const s of shifts) {
if (s.isDisciplineIssue) {
disciplineEvents += 1;
}
}

// 4. Worker ranking (delegated)
const workers = buildWorkerRanking(shifts);

return {
totalWorkers: workers.length,
totalHours,
totalShifts,
avgHoursPerShift,
disciplineEvents,
workers,
};
}
