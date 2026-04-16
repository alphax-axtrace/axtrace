/* ======================================================================
src/lib/workforceInsight/compute/buildOverview.ts

## PURPOSE

Build top-level Workforce Overview (KPI + worker ranking input)

## DATA ASSUMPTION

Input MUST be normalized ShiftRecord[] from normalizeShift()

## BUSINESS RULES (based on Infinix payload)

* Productive = status === "assigned"
* OFF = excluded from hours/shifts
* DISCIPLINE_ISSUE = event only (penalty later)
* STANDBY = treated as productive (assigned)

## OUTPUT

WorkforceOverview:

* totalWorkers
* totalHours
* totalShifts
* avgHoursPerShift
* disciplineEvents
* workers (from buildWorkerRanking)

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
