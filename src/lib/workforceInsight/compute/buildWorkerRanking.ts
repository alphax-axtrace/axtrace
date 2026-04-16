/* ======================================================================
   src/lib/workforceInsight/domain/buildWorkerRanking.ts

   PURPOSE
   ----------------------------------------------------------------------
   Build worker-level aggregates for Workforce Insight ranking.

   DESIGN
   ----------------------------------------------------------------------
   - Group shifts by workerId
   - Count productive hours and shifts
   - Count discipline issues
   - Preserve worker display name reliably
   - Fallback to worker label suffix when workerName is empty

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - FIX: recover worker display name from workerLabel when workerName is missing
   - KEEP: operational score calculation flow
   ====================================================================== */

import type { ShiftRecord, WorkerAggregate } from "../types";
import { calculateOperationalScore } from "./calculateScore";

function resolveWorkerName(shift?: ShiftRecord, fallbackWorkerId?: string): string {
  const workerName = (shift?.workerName ?? "").trim();
  if (workerName && workerName !== "UNKNOWN") {
    return workerName;
  }

  const workerLabel = (shift?.workerLabel ?? "").trim();
  if (workerLabel) {
    const parts = workerLabel
      .split("—")
      .map((part) => part.trim())
      .filter(Boolean);

    if (parts.length >= 2) {
      return parts.slice(1).join(" — ");
    }

    if (workerLabel !== "UNKNOWN") {
      return workerLabel;
    }
  }

  return (fallbackWorkerId ?? "UNKNOWN").trim() || "UNKNOWN";
}

export function buildWorkerRanking(shifts: ShiftRecord[]): WorkerAggregate[] {
  const byWorker = new Map<string, ShiftRecord[]>();

  for (const shift of shifts) {
    if (!shift.workerId || shift.workerId === "UNKNOWN") {
      continue;
    }

    const existing = byWorker.get(shift.workerId) ?? [];
    existing.push(shift);
    byWorker.set(shift.workerId, existing);
  }

  const workers: WorkerAggregate[] = [];

  for (const [workerId, workerShifts] of byWorker.entries()) {
    const productiveShifts = workerShifts.filter((shift) => shift.isProductive);

    const totalHours = productiveShifts.reduce(
      (sum, shift) => sum + shift.durationHours,
      0
    );

    const totalShifts = productiveShifts.length;

    const disciplineCount = workerShifts.filter(
      (shift) => shift.isDisciplineIssue
    ).length;

    const firstNamedShift =
      workerShifts.find((shift) => {
        const workerName = (shift.workerName ?? "").trim();
        return workerName.length > 0 && workerName !== "UNKNOWN";
      }) ??
      workerShifts.find((shift) => {
        const workerLabel = (shift.workerLabel ?? "").trim();
        return workerLabel.length > 0 && workerLabel !== "UNKNOWN";
      }) ??
      workerShifts[0];

    const { score } = calculateOperationalScore(workerShifts);

    workers.push({
      workerId,
      workerLabel: firstNamedShift?.workerLabel ?? workerId,
      workerName: resolveWorkerName(firstNamedShift, workerId),
      totalHours,
      totalShifts,
      disciplineCount,
      operationalScore: score,
    });
  }

  return workers.sort((a, b) => b.operationalScore - a.operationalScore);
}