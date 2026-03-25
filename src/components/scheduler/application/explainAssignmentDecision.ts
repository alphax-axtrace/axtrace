/* ======================================================================
   src/components/scheduler/application/explainAssignmentDecision.ts

   PURPOSE
   ----------------------------------------------------------------------
   Application-level explanation helper for assigned worker decisions.

   This helper does NOT change engine behavior.
   It explains why a worker was selected using the same decision inputs
   already used by the scheduler engine.

   PHASE
   ----------------------------------------------------------------------
   Phase 3 — Validation & Decision Confidence

   SAFE DESIGN
   ----------------------------------------------------------------------
   - no engine rewrite
   - no scoring change
   - additive helper only
   - explanation derived from existing deterministic logic
   ====================================================================== */

import type {
    JobSlot,
    Outlet,
    SchedulerPolicy,
    Worker,
} from "../types";

import { durationHours } from "../engine/utils";
import {
    buildWorkerAvailabilityByDow,
    buildWorkerLastAssignmentMap,
    evaluateCandidateForSlot,
    resolveSchedulerMaxDailyHours,
    type WorkerDateHoursMap,
    type WorkerDateIntervalsMap,
} from "../engine/assignSchedulerV1";

export type AssignmentExplanation = {
    workerId: string;
    score: number;
    confidenceLabel: "high" | "medium" | "low";
    reasons: string[];
    summaryText: string;
};

function buildWorkerDateHoursMap(
    workers: Worker[],
    slots: JobSlot[]
): WorkerDateHoursMap {
    const result: WorkerDateHoursMap = {};

    for (const worker of workers) {
        result[worker.id] = {};
    }

    for (const slot of slots) {
        if (slot.status !== "ASSIGNED") continue;
        if (!slot.assigned_worker_id) continue;

        const workerId = slot.assigned_worker_id;
        const date = slot.date;
        const hours = durationHours(slot.start, slot.end);

        if (!result[workerId]) {
            result[workerId] = {};
        }

        result[workerId][date] = (result[workerId][date] ?? 0) + hours;
    }

    return result;
}

function buildWorkerDateIntervalsMap(
    workers: Worker[],
    slots: JobSlot[]
): WorkerDateIntervalsMap {
    const result: WorkerDateIntervalsMap = {};

    for (const worker of workers) {
        result[worker.id] = {};
    }

    for (const slot of slots) {
        if (slot.status !== "ASSIGNED") continue;
        if (!slot.assigned_worker_id) continue;

        const workerId = slot.assigned_worker_id;
        const date = slot.date;

        if (!result[workerId]) {
            result[workerId] = {};
        }

        if (!result[workerId][date]) {
            result[workerId][date] = [];
        }

        result[workerId][date].push({
            start: slot.start,
            end: slot.end,
            slotId: slot.id,
        });
    }

    return result;
}

function getPreviousDate(dateStr: string): string {
    const d = new Date(`${dateStr}T00:00:00`);
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
}

function normalizeWorkerType(type: unknown): string {
    if (typeof type !== "string") return "";

    return type
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
}

function isFullTime(type: unknown): boolean {
    const normalized = normalizeWorkerType(type);
    return normalized === "full_time" || normalized === "ft";
}

function isPartTime(type: unknown): boolean {
    const normalized = normalizeWorkerType(type);
    return normalized === "part_time" || normalized === "pt";
}

export function explainAssignmentDecision(args: {
    slot: JobSlot;
    chosenWorker: Worker;
    workers: Worker[];
    slots: JobSlot[];
    outlet: Outlet;
    policy: SchedulerPolicy;
    maxDailyHours?: number;
}): AssignmentExplanation {
    const {
        slot,
        chosenWorker,
        workers,
        slots,
        outlet,
        policy,
        maxDailyHours,
    } = args;

    const assignedHoursByWorkerByDate = buildWorkerDateHoursMap(workers, slots);
    const assignedIntervalsByWorkerByDate = buildWorkerDateIntervalsMap(
        workers,
        slots
    );
    const availabilityByWorkerAndDow = buildWorkerAvailabilityByDow(workers);

    const slotsForLastAssignment =
        slot.status === "ASSIGNED" && slot.assigned_worker_id
            ? slots.filter((s) => s.id !== slot.id)
            : slots;

    const workerLastAssignmentMap =
        buildWorkerLastAssignmentMap(slotsForLastAssignment);

    const assignedHours = slots
        .filter((s) => s.status === "ASSIGNED" && s.assigned_worker_id === chosenWorker.id)
        .reduce((sum, s) => {
            if (
                slot.status === "ASSIGNED" &&
                slot.assigned_worker_id === chosenWorker.id &&
                s.id === slot.id
            ) {
                return sum;
            }
            return sum + durationHours(s.start, s.end);
        }, 0);

    const evaluation = evaluateCandidateForSlot({
        slot,
        outlet,
        worker: chosenWorker,
        policy,
        assignedHours,
        assignedHoursByWorkerByDate,
        assignedIntervalsByWorkerByDate,
        availabilityByWorkerAndDow,
        maxDailyHours: resolveSchedulerMaxDailyHours({
            maxDailyHours,
        }),
        workerLastAssignmentMap,
        excludeCurrentSlotForSameWorker: true,
    });

    const reasons: string[] = [];

    const workerType =
        (chosenWorker as any).type ??
        (chosenWorker as any).worker_type ??
        (chosenWorker as any).employment_type ??
        "";

    if (
        isFullTime(workerType) &&
        chosenWorker.primary_outlet_id === slot.outlet_id
    ) {
        reasons.push("Primary outlet match");
    } else if (isFullTime(workerType) && chosenWorker.floating) {
        reasons.push("Floating full-timer");
    } else if (isPartTime(workerType)) {
        reasons.push("Part-time candidate");
    }

    const previousDate = getPreviousDate(slot.date);
    const lastAssignment = workerLastAssignmentMap[chosenWorker.id];

    if (lastAssignment?.date === previousDate) {
        reasons.push("Worked previous day");

        if (lastAssignment.outlet_id === slot.outlet_id) {
            reasons.push("Previous-day same outlet continuity");
        }
    }

    const assignedToday =
        (assignedHoursByWorkerByDate[chosenWorker.id]?.[slot.date] ?? 0) -
        (slot.status === "ASSIGNED" && slot.assigned_worker_id === chosenWorker.id
            ? durationHours(slot.start, slot.end)
            : 0);

    if (assignedToday > 0) {
        reasons.push("Same-day bundling");
    }

    const trainedOutlets = Array.isArray(chosenWorker.trained_outlets)
        ? chosenWorker.trained_outlets
        : [];

    if (trainedOutlets.includes(slot.outlet_id)) {
        reasons.push("Trained for outlet");
    }

    if (chosenWorker.home_zone && outlet.zone && chosenWorker.home_zone === outlet.zone) {
        reasons.push("Near outlet");
    }

    const maxWeeklyHours =
        typeof chosenWorker.max_weekly_hours === "number" &&
            Number.isFinite(chosenWorker.max_weekly_hours)
            ? chosenWorker.max_weekly_hours
            : 40;

    const fairnessRatio =
        assignedHours / Math.max(1, maxWeeklyHours);

    if (fairnessRatio <= 0.4) {
        reasons.push("Fair workload");
    }

    if (chosenWorker.discipline_score >= 0.85) {
        reasons.push("Strong discipline");
    }

    if (evaluation.ok) {
        reasons.push("Eligible under current rules");
    }

    const uniqueReasons = Array.from(new Set(reasons)).slice(0, 5);

    /*
      MVP confidence heuristic for UI explanation only.
      This does not affect engine scoring or assignment behavior.
    */
    let confidenceLabel: "high" | "medium" | "low" = "low";

    if (evaluation.score >= 2.2) {
        confidenceLabel = "high";
    } else if (evaluation.score >= 1.4) {
        confidenceLabel = "medium";
    }

    const summaryText =
        uniqueReasons.length > 0
            ? `${chosenWorker.name} was selected due to: ${uniqueReasons.join(", ")}.`
            : `${chosenWorker.name} was selected as the best eligible worker under current rules.`;

    return {
        workerId: chosenWorker.id,
        score: evaluation.score,
        confidenceLabel,
        reasons: uniqueReasons,
        summaryText,
    };
}