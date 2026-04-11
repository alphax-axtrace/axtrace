/* ======================================================================
   src/components/scheduler/application/evaluateManualSlotCandidates.ts

   PURPOSE
   ----------------------------------------------------------------------
   Application-level orchestration helper for manual slot candidate
   evaluation in Scheduler MVP.

   This file centralizes manual candidate computation so UI components
   do not directly own the primary evaluation flow.

   Responsibilities:
   - accept lightweight WorkerPicker inputs
   - build UI-facing slot indexes for WorkerPicker display
   - adapt UI inputs into engine-compatible shapes
   - orchestrate shared engine-based candidate evaluation
   - return best match / eligible / blocked candidate groups

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-20
   - ADD: application-level manual slot candidate evaluation entry
   - ADD: UI-facing slot index builder for WorkerPicker display metadata
   - MOVE: manual candidate evaluation to shared engine helper bridge
   - UPDATE: manual best-match / eligible / blocked now use engine scoring
   - FIX: accept lightweight outlet input from WorkerPicker instead of full Outlet
   - NO BREAKING CHANGE: application bridge only

   2026-04-11
   - UPDATE:normalize slot.outlet_id matching
   - ADD: fallback matching via outlet name
   - FIX: empty drawer issue for pending/rejected slots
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

/* =========================================================
   REGION 1 — UI INPUT TYPES
   These are the lightweight shapes passed in from WorkerPicker.
========================================================= */

export type ManualCandidateOutlet = {
    id: string;
    name: string;
    zone?: string;
    halal_site?: boolean;
};

export type ManualCandidatePolicy = Pick<
    SchedulerPolicy,
    | "enforce_banned_outlet"
    | "enforce_trained_outlet"
    | "enforce_halal_rule"
    | "enforce_student_cap"
    | "fairness_weight"
    | "distance_weight"
    | "discipline_weight"
    | "min_rest_hours_between_shifts"
    | "max_consecutive_days"
> & {
    max_daily_hours?: number;
};

/* =========================================================
   REGION 2 — UI-FACING RESULT TYPES
   These are for WorkerPicker rendering only.
========================================================= */

export type WorkerSlotIndex = {
    assignedHoursByWorkerDate: Map<string, number>;
    assignedHoursByWorkerWeek: Map<string, number>;
    assignedSlotsByWorkerDate: Map<string, JobSlot[]>;
};

export type ManualCandidateRow = {
    w: Worker;
    ok: boolean;
    reasons: string[];
    recommendedReasons: string[];
    score: number;
    assignedHours: number;
};

export type ManualCandidateEvaluationResult = {
    outlet: ManualCandidateOutlet | null;
    slotIndex: WorkerSlotIndex;
    computedRows: ManualCandidateRow[];
    eligible: ManualCandidateRow[];
    blocked: Array<{
        w: Worker;
        reasons: string[];
    }>;
    bestMatch: ManualCandidateRow | null;
    otherEligible: ManualCandidateRow[];
    blockedSummary: Array<{
        label: string;
        count: number;
    }>;
};

/* =========================================================
   REGION 3 — UI DISPLAY INDEX HELPERS
   Used by WorkerPicker display metadata only.
========================================================= */

export function buildWorkerSlotIndex(slots: JobSlot[]): WorkerSlotIndex {
    const assignedHoursByWorkerDate = new Map<string, number>();
    const assignedHoursByWorkerWeek = new Map<string, number>();
    const assignedSlotsByWorkerDate = new Map<string, JobSlot[]>();

    for (const slot of slots) {
        if (slot.status !== "ASSIGNED") continue;
        if (!slot.assigned_worker_id) continue;

        const workerId = slot.assigned_worker_id;
        const dateKey = `${workerId}__${slot.date}`;
        const duration = durationHours(slot.start, slot.end);

        assignedHoursByWorkerDate.set(
            dateKey,
            (assignedHoursByWorkerDate.get(dateKey) ?? 0) + duration
        );

        assignedHoursByWorkerWeek.set(
            workerId,
            (assignedHoursByWorkerWeek.get(workerId) ?? 0) + duration
        );

        const existing = assignedSlotsByWorkerDate.get(dateKey) ?? [];
        existing.push(slot);
        assignedSlotsByWorkerDate.set(dateKey, existing);
    }

    return {
        assignedHoursByWorkerDate,
        assignedHoursByWorkerWeek,
        assignedSlotsByWorkerDate,
    };
}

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

/* =========================================================
   REGION 4 — ENGINE BRIDGE ADAPTERS
   Convert lightweight UI input into engine-compatible shapes.
========================================================= */

function toSchedulerPolicyForManual(
    policy: ManualCandidatePolicy
): SchedulerPolicy {
    return {
        enforce_banned_outlet: policy.enforce_banned_outlet,
        enforce_trained_outlet: policy.enforce_trained_outlet,
        enforce_halal_rule: policy.enforce_halal_rule,
        enforce_student_cap: policy.enforce_student_cap,
        fairness_weight: policy.fairness_weight,
        distance_weight: policy.distance_weight,
        discipline_weight: policy.discipline_weight,
        min_rest_hours_between_shifts: policy.min_rest_hours_between_shifts,
        max_consecutive_days: policy.max_consecutive_days,
    };
}

function toOutletDomainShape(outlet: ManualCandidateOutlet): Outlet {
    return {
        id: outlet.id,
        name: outlet.name,
        zone: outlet.zone ?? "",
        halal_site: outlet.halal_site ?? false,
        address: "",
        postal: "",
    };
}

/* =========================================================
   REGION 5 — UI EXPLANATION HELPERS
   These are for recommendation / blocked summaries shown in UI.
========================================================= */

export function getWhyRecommended(args: {
    worker: Worker;
    slot: JobSlot;
    outlet: ManualCandidateOutlet;
    slotIndex: WorkerSlotIndex;
}): string[] {
    const { worker, slot, outlet, slotIndex } = args;
    const reasons: string[] = [];

    if (Array.isArray(slot.required_skills) && slot.required_skills.length > 0) {
        const hasRequiredSkill = slot.required_skills.some((skill) =>
            worker.skills.includes(skill)
        );

        if (hasRequiredSkill) {
            reasons.push("Has required skill");
        }
    }

    const trainedOutlets = Array.isArray(worker.trained_outlets)
        ? worker.trained_outlets
        : [];

    if (trainedOutlets.includes(slot.outlet_id)) {
        reasons.push("Trained for outlet");
    }

    if (worker.home_zone && outlet.zone && worker.home_zone === outlet.zone) {
        reasons.push("Near outlet (same zone)");
    }

    reasons.push("Available for this shift");

    const weeklyAssignedHours =
        (slotIndex.assignedHoursByWorkerWeek.get(worker.id) ?? 0) -
        (slot.assigned_worker_id === worker.id && slot.status === "ASSIGNED"
            ? durationHours(slot.start, slot.end)
            : 0);

    if (weeklyAssignedHours <= worker.max_weekly_hours * 0.4) {
        reasons.push("Low assigned hours");
    }

    return Array.from(new Set(reasons)).slice(0, 3);
}

export function getBlockedReasonSummary(
    blocked: Array<{ reasons: string[] }>
): Array<{ label: string; count: number }> {
    const counts = new Map<string, number>();

    blocked.forEach((item) => {
        item.reasons.forEach((reason) => {
            counts.set(reason, (counts.get(reason) ?? 0) + 1);
        });
    });

    return Array.from(counts.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count);
}

/* =========================================================
   REGION 6 — MAIN APPLICATION ORCHESTRATION
   Main entry for WorkerPicker manual candidate evaluation.
========================================================= */

export function evaluateManualSlotCandidates(args: {
    slot: JobSlot;
    workers: Worker[];
    outlets: ManualCandidateOutlet[];
    policy: ManualCandidatePolicy;
    slots: JobSlot[];
    searchText?: string;
}): ManualCandidateEvaluationResult {
    const { slot, workers, outlets, policy, slots, searchText = "" } = args;

    const slotOutletId = String(slot.outlet_id ?? "").toLowerCase();

    const outlet =
        outlets.find(
            (o) => String(o.id ?? "").toLowerCase() === slotOutletId
        ) ??
        outlets.find((o) =>
            slotOutletId.includes(String(o.name ?? "").toLowerCase())
        ) ??
        null;
    const slotIndex = buildWorkerSlotIndex(slots);

    if (!outlet) {
        return {
            outlet: null,
            slotIndex,
            computedRows: [],
            eligible: [],
            blocked: [],
            bestMatch: null,
            otherEligible: [],
            blockedSummary: [],
        };
    }

    const needle = searchText.trim().toLowerCase();

    const filtered =
        needle.length === 0
            ? workers
            : workers.filter((w) => {
                const searchable = [
                    w.id,
                    w.name,
                    (w as Worker & { employer?: string }).employer ?? "",
                    (w as Worker & { permit_type?: string }).permit_type ?? "",
                    (w as Worker & { payment_type?: string }).payment_type ?? "",
                    w.home_zone ??
                    (w as Worker & { preferred_zone?: string }).preferred_zone ??
                    "",
                    (w as Worker & { remarks?: string }).remarks ?? "",
                ]
                    .join(" ")
                    .toLowerCase();

                return searchable.includes(needle);
            });

    const currentAssignedWorkerId =
        slot.status === "ASSIGNED" && slot.assigned_worker_id
            ? slot.assigned_worker_id
            : null;

    const candidateWorkers = currentAssignedWorkerId
        ? filtered.filter((w) => w.id !== currentAssignedWorkerId)
        : filtered;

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

    const schedulerPolicy = toSchedulerPolicyForManual(policy);
    const outletForEngine = toOutletDomainShape(outlet);
    const maxDailyHours = resolveSchedulerMaxDailyHours({
        maxDailyHours: policy.max_daily_hours,
    });

    const computedRows: ManualCandidateRow[] = candidateWorkers.map((w) => {
        const baseAssignedHours = slotIndex.assignedHoursByWorkerWeek.get(w.id) ?? 0;

        const adjustedAssignedHours =
            slot.status === "ASSIGNED" && slot.assigned_worker_id === w.id
                ? baseAssignedHours - durationHours(slot.start, slot.end)
                : baseAssignedHours;

        const evaluation = evaluateCandidateForSlot({
            slot,
            outlet: outletForEngine,
            worker: w,
            policy: schedulerPolicy,
            assignedHours: adjustedAssignedHours,
            assignedHoursByWorkerByDate,
            assignedIntervalsByWorkerByDate,
            availabilityByWorkerAndDow,
            maxDailyHours,
            workerLastAssignmentMap,
            excludeCurrentSlotForSameWorker: true,
        });

        const recommendedReasons = evaluation.ok
            ? getWhyRecommended({
                worker: w,
                slot,
                outlet,
                slotIndex,
            })
            : [];

        return {
            w,
            ok: evaluation.ok,
            reasons: evaluation.reasons,
            recommendedReasons,
            score: evaluation.score,
            assignedHours: evaluation.assignedHours,
        };
    });

    const eligible = [...computedRows]
        .filter((r) => r.ok)
        .sort(
            (a, b) =>
                b.score - a.score ||
                a.assignedHours - b.assignedHours ||
                a.w.id.localeCompare(b.w.id)
        );

    const blocked = computedRows
        .filter((r) => !r.ok)
        .map((r) => ({
            w: r.w,
            reasons: r.reasons,
        }));

    const bestMatch = eligible[0] ?? null;
    const otherEligible = eligible.slice(1);
    const blockedSummary = getBlockedReasonSummary(blocked).slice(0, 4);

    return {
        outlet,
        slotIndex,
        computedRows,
        eligible,
        blocked,
        bestMatch,
        otherEligible,
        blockedSummary,
    };
}