/* ======================================================================
   src/lib/workforceInsight/compute/buildWorkerTraceDetail.ts

   PURPOSE
   ----------------------------------------------------------------------
   Build traceable worker detail for Workforce Insight drawer.

   RULES
   ----------------------------------------------------------------------
   - Productive score uses only productive shifts
   - Discipline penalty uses discipline_issue events
   - Returned shifts include all worker records for traceability

   ====================================================================== */

import type { ShiftRecord, WorkerDetail } from "../types";
import { calculateOperationalScore } from "./calculateScore";

export function buildWorkerTraceDetail(
  workerId: string,
  shifts: ShiftRecord[]
): WorkerDetail {
  const workerShifts = shifts
    .filter((shift) => shift.workerId === workerId)
    .sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);

      if (dateCompare !== 0) {
        return dateCompare;
      }

      return a.start.localeCompare(b.start);
    });

  if (workerShifts.length === 0) {
    return {
      workerId,
      workerLabel: workerId,
      workerName: "",
      productivityScore: 0,
      utilizationScore: 0,
      stabilityScore: 0,
      disciplinePenalty: 0,
      operationalScore: 0,
      shifts: [],
    };
  }

  const firstShift = workerShifts[0];
  const score = calculateOperationalScore(workerShifts);

  return {
    workerId,
    workerLabel: firstShift.workerLabel,
    workerName: firstShift.workerName,
    productivityScore: score.productivity,
    utilizationScore: score.utilization,
    stabilityScore: score.stability,
    disciplinePenalty: score.penalty,
    operationalScore: score.score,
    shifts: workerShifts,
  };
}