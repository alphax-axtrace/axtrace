/* ======================================================================
   src/components/scheduler/application/evaluateManualSlotCandidates.ts

   PURPOSE
   ----------------------------------------------------------------------
   Application-level orchestration helper for manual slot candidate
   evaluation in Scheduler MVP.

   This file centralizes manual candidate computation so UI components
   do not directly own the primary evaluation flow.

   Responsibilities:
   - build runtime slot indexes for manual candidate evaluation
   - evaluate worker eligibility for a selected slot
   - derive recommendation reasons
   - return best match / eligible / blocked candidate groups

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-20
   - ADD: application-level manual slot candidate evaluation entry
   - ADD: shared WorkerSlotIndex builder for manual candidate checks
   - ADD: manual eligibility evaluation helper
   - ADD: best match / eligible / blocked result shaping
   - KEEP: existing WorkerPicker behavior and props contract unchanged
   - NO BREAKING CHANGE: additive orchestration extraction only

   2026-03-20
   - FIX: relax manual candidate outlet input type to lightweight UI-safe shape
   - FIX: remove unnecessary dependency on full Outlet domain model for manual picker flow
   - KEEP: existing evaluation behavior unchanged
   ====================================================================== */

import type {
    DayOfWeek,
    JobSlot,
    Worker,
} from "../types";

import { durationHours, overlaps } from "../engine/utils";

/* ----------------------------------------------------------------------
   UI-SAFE INPUT TYPE
   ----------------------------------------------------------------------
   Manual candidate evaluation only needs a lightweight subset of outlet
   fields used by WorkerPicker and eligibility checks.

   This avoids forcing UI components to construct full domain Outlet
   objects when address/postal and other fields are not required here.
   ---------------------------------------------------------------------- */
export type ManualCandidateOutlet = {
    id: string;
    name: string;
    zone?: string;
    halal_site?: boolean;
};

export type ManualCandidatePolicy = {
    enforce_banned_outlet: boolean;
    enforce_trained_outlet: boolean;
    enforce_halal_rule: boolean;
};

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

function isFullTime(type: string): boolean {
    const v = type.trim().toLowerCase();
    return v === "full_time";
}

/* ----------------------------------------------------------------------
   PHASE NOTE
   ----------------------------------------------------------------------
   This index is currently used for manual candidate evaluation flow.
   Future phases may unify manual and auto-assignment runtime indexes.
   ---------------------------------------------------------------------- */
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

function hasOverlappingAssignedSlotFromIndex(args: {
    index: WorkerSlotIndex;
    candidateWorkerId: string;
    targetSlot: JobSlot;
}): boolean {
    const { index, candidateWorkerId, targetSlot } = args;

    const dateKey = `${candidateWorkerId}__${targetSlot.date}`;
    const sameDayAssignedSlots = index.assignedSlotsByWorkerDate.get(dateKey) ?? [];

    return sameDayAssignedSlots.some((existing) => {
        if (existing.id === targetSlot.id) return false;

        return overlaps(
            existing.start,
            existing.end,
            targetSlot.start,
            targetSlot.end
        );
    });
}

function isCurrentAssignedWorker(slot: JobSlot, worker: Worker): boolean {
    return slot.assigned_worker_id === worker.id;
}

/* ----------------------------------------------------------------------
   SOURCE OF TRUTH NOTE
   ----------------------------------------------------------------------
   This manual-flow eligibility logic is temporarily centralized at the
   application layer for MVP orchestration. It mirrors existing behavior
   previously owned by WorkerPicker.

   Future phases should unify manual and auto-evaluation through shared
   domain/engine logic.
   ---------------------------------------------------------------------- */
export function evaluateManualEligibility(args: {
    slot: JobSlot;
    outlet: ManualCandidateOutlet;
    worker: Worker;
    policy: ManualCandidatePolicy;
    slotIndex: WorkerSlotIndex;
}): { ok: boolean; reasons: string[] } {
    const { slot, outlet, worker, policy, slotIndex } = args;

    const reasons: string[] = [];

    const availabilityForDay = worker.availability.filter((x) => x.dow === slot.dow);

    const canWork =
        availabilityForDay.length === 0
            ? true
            : availabilityForDay.some((x) =>
                overlaps(x.start, x.end, slot.start, slot.end)
            );

    if (isCurrentAssignedWorker(slot, worker)) {
        // reasons.push("Current assigned worker");
    }

    if (!canWork) reasons.push("Unavailable");

    if (isFullTime(worker.type)) {
        const offDays: DayOfWeek[] = worker.ft_off_days ?? [];
        if (offDays.includes(slot.dow)) reasons.push("FT off day");
    }

    if (
        policy.enforce_banned_outlet &&
        worker.banned_outlets.includes(slot.outlet_id)
    ) {
        reasons.push("Banned outlet");
    }

    if (
        policy.enforce_trained_outlet &&
        !worker.trained_outlets.includes(slot.outlet_id)
    ) {
        reasons.push("Not trained");
    }

    if (
        policy.enforce_halal_rule &&
        outlet.halal_site &&
        worker.halal_only !== true
    ) {
        reasons.push("Halal-sensitive outlet");
    }

    {
        const dateKey = `${worker.id}__${slot.date}`;
        const assignedHoursForDay =
            (slotIndex.assignedHoursByWorkerDate.get(dateKey) ?? 0) -
            (slot.assigned_worker_id === worker.id && slot.status === "ASSIGNED"
                ? durationHours(slot.start, slot.end)
                : 0);

        const shiftHours = durationHours(slot.start, slot.end);

        // MVP-safe manual evaluator fallback:
        // align closer to engine extended-hours behavior to avoid blocking all candidates.
        const maxDailyHours = 12;

        if (assignedHoursForDay + shiftHours > maxDailyHours) {
            reasons.push("Daily hours limit reached");
        }
    }

    if (
        hasOverlappingAssignedSlotFromIndex({
            index: slotIndex,
            candidateWorkerId: worker.id,
            targetSlot: slot,
        })
    ) {
        reasons.push("Already assigned to overlapping slot");
    }

    return { ok: reasons.length === 0, reasons };
}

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

    if (worker.trained_outlets.includes(slot.outlet_id)) {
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

/* ----------------------------------------------------------------------
   LAYER ROLE
   ----------------------------------------------------------------------
   Application-owned orchestration entry for manual candidate evaluation.

   Responsibilities:
   - prepare outlet and slot indexes
   - evaluate candidate rows
   - derive best match / eligible / blocked groupings
   - return UI-ready candidate result structure

   Non-responsibilities:
   - does not render UI
   - does not assign workers
   - does not replace the core auto-assignment engine
   ---------------------------------------------------------------------- */
export function evaluateManualSlotCandidates(args: {
    slot: JobSlot;
    workers: Worker[];
    outlets: ManualCandidateOutlet[];
    policy: ManualCandidatePolicy;
    slots: JobSlot[];
    searchText?: string;
}): ManualCandidateEvaluationResult {
    const { slot, workers, outlets, policy, slots, searchText = "" } = args;

    const outlet = outlets.find((o) => o.id === slot.outlet_id) ?? null;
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

    const computedRows: ManualCandidateRow[] = filtered.map((w) => {
        const check = evaluateManualEligibility({
            slot,
            outlet,
            worker: w,
            policy,
            slotIndex,
        });

        const recommendedReasons = check.ok
            ? getWhyRecommended({
                worker: w,
                slot,
                outlet,
                slotIndex,
            })
            : [];

        return {
            w,
            ...check,
            recommendedReasons,
        };
    });

    const eligible = [...computedRows]
        .filter((r) => r.ok)
        .sort((a, b) => b.w.discipline_score - a.w.discipline_score);

    const blocked = computedRows.filter((r) => !r.ok);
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