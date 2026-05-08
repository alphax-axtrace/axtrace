/* ======================================================================
   src/lib/scheduler_v2/compute/calculateScore.ts
   ====================================================================== */

import type { ShiftRecord } from "../types";

export function calculateOperationalScore(shifts: ShiftRecord[]) {
  const productiveShifts = shifts.filter((shift) => shift.isProductive);
  const productiveHours = productiveShifts.reduce(
    (sum, shift) => sum + shift.durationHours,
    0,
  );
  const productiveShiftCount = productiveShifts.length;
  const disciplineCount = shifts.filter(
    (shift) => shift.isDisciplineIssue,
  ).length;

  const outletCount = new Set(
    productiveShifts.map((shift) => shift.outletId).filter(Boolean),
  ).size;

  const productivity = Math.min(50, productiveHours);
  const utilization = Math.min(25, productiveShiftCount * 2);
  const stability = Math.max(0, 15 - Math.max(0, outletCount - 1) * 2);
  const penalty = disciplineCount * 5;

  const score = Math.max(0, productivity + utilization + stability - penalty);

  return {
    score,
    productivity,
    utilization,
    stability,
    penalty,
  };
}