/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/utils/notifyHelper.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared notify helper for Scheduler worker-level dispatch flows.

   This helper centralizes:
   - OFF detection
   - dispatch/runtime status normalization
   - worker-week notify summary status
   - sendable slot filtering
   - resend detection
   - not-sent day labels
   - 7-day worker notify slot normalization
   - No Shift placeholder slot generation

   Used by:
   - SchedulerSingleNotifyConfirmModal
   - SchedulerWeeklyBoardGrid
   - QuickLoadRoot

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - Shared logic only
   - UI agnostic
   - no backend call
   - no mutation
   - no tenant-specific hardcoding
   - keeps Grid and QuickLoad behavior aligned
   - OFF slots do not affect dispatch status summary

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-30
   - ADD: shared notify helper for worker weekly notify modal logic
   - ADD: OFF-slot detection helper
   - ADD: runtime dispatch status normalization
   - ADD: worker-week summary status resolver
   - ADD: sendable slot resolver
   - ADD: resend-context resolver
   - ADD: not-sent day label builder
   - RESULT: QuickLoad and Grid can share one notify status model
   
   2026-05-31
   - ADD: centralize worker-week notify status, sendable slot, and resend calculation into shared notify helper
   - ADD: support normalized 7-day worker schedule projection with OFF and No Shift handling
   - FIX: OFF and No Shift entries no longer affect accepted / pending / sendable worker-week status evaluation
   - RESULT: SchedulerWeeklyBoardGrid, QuickLoadRoot, and SchedulerSingleNotifyConfirmModal now share the same notify behavior and status semantics
   ====================================================================== */

import type { JobSlot } from "../../types";

export type NotifyRuntimeStatus =
    | "SENDABLE"
    | "PENDING"
    | "ACCEPTED"
    | "MANUAL_REVIEW"
    | "REJECTED"
    | "NON_SENDABLE";

export type NotifyRuntimeStatusConfig = {
    shortLabel: string;
    fullLabel: string;
    className: string;
};

export const NOTIFY_RUNTIME_STATUS_CONFIG: Record<
    NotifyRuntimeStatus,
    NotifyRuntimeStatusConfig
> = {
    SENDABLE: {
        shortLabel: "Ready",
        fullLabel: "Ready",
        className:
            "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900",
    },
    PENDING: {
        shortLabel: "Pending",
        fullLabel: "Pending",
        className:
            "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900",
    },
    ACCEPTED: {
        shortLabel: "Confirmed",
        fullLabel: "Confirmed",
        className:
            "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900",
    },
    MANUAL_REVIEW: {
        shortLabel: "Review",
        fullLabel: "Needs Review",
        className:
            "bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:border-orange-900",
    },
    REJECTED: {
        shortLabel: "Rejected",
        fullLabel: "Rejected",
        className:
            "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-900",
    },
    NON_SENDABLE: {
        shortLabel: "Not sendable",
        fullLabel: "Not sendable",
        className:
            "bg-slate-50 text-slate-500 border border-slate-200 dark:bg-slate-900/40 dark:text-slate-400 dark:border-slate-800",
    },
};

function getString(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
}

function getSlotRecord(slot: JobSlot): Record<string, unknown> {
    return slot as unknown as Record<string, unknown>;
}

export function addDaysToNotifyIsoDate(date: string, days: number): string {
    const parsedDate = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
        return date;
    }

    parsedDate.setDate(parsedDate.getDate() + days);

    return parsedDate.toISOString().slice(0, 10);
}

export function getNotifySlotDate(slot: JobSlot): string {
    const record = getSlotRecord(slot);

    return (
        getString(record["date"]) ||
        getString(record["shift_date"]) ||
        ""
    );
}

export function isNotifyNoShiftSlot(
    slot: JobSlot | null | undefined
): boolean {
    if (!slot) return false;

    const record = getSlotRecord(slot);

    const status = getString(record["status"]).toUpperCase();
    const shift = getString(record["shift"]).toUpperCase();
    const outletId = getString(record["outlet_id"]).toUpperCase();
    const outletName = getString(record["outlet_name"]).toUpperCase();

    return (
        status === "NO_SHIFT" ||
        shift === "NO_SHIFT" ||
        outletId === "NO_SHIFT" ||
        outletName === "NO SHIFT"
    );
}

export function buildNotifyNoShiftSlot(input: {
    workerId: string;
    workerName: string;
    date: string;
}): JobSlot {
    return {
        id: `NO_SHIFT#${input.workerId}#${input.date}`,
        date: input.date,
        shift_date: input.date,
        dow: "",
        shift: "NO_SHIFT",
        status: "NO_SHIFT",

        outlet_id: "NO_SHIFT",
        outlet_name: "No Shift",

        assigned_worker_id: input.workerId,
        assigned_worker_name: input.workerName,
        worker_id: input.workerId,
        worker_name: input.workerName,

        dispatch_status: "not_applicable",
        runtime_status: "not_applicable",
        worker_response: undefined,
        response_status: undefined,
        whatsapp_status: undefined,

        remarks: "No Shift",
    } as unknown as JobSlot;
}

export function buildSevenDayNotifySlots(input: {
    weekStartDate: string;
    workerId: string;
    workerName: string;
    slots: JobSlot[];
}): JobSlot[] {
    const slotsByDate = new Map<string, JobSlot[]>();

    for (const slot of input.slots) {
        const date = getNotifySlotDate(slot);
        if (!date) continue;

        const current = slotsByDate.get(date) ?? [];
        current.push(slot);
        slotsByDate.set(date, current);
    }

    const output: JobSlot[] = [];

    for (let index = 0; index < 7; index += 1) {
        const date = addDaysToNotifyIsoDate(input.weekStartDate, index);
        const daySlots = slotsByDate.get(date) ?? [];

        if (daySlots.length > 0) {
            output.push(...daySlots);
            continue;
        }

        output.push(
            buildNotifyNoShiftSlot({
                workerId: input.workerId,
                workerName: input.workerName,
                date,
            })
        );
    }

    return output;
}

export function isNotifyOffSlot(slot: JobSlot | null | undefined): boolean {
    if (!slot) return false;

    const record = getSlotRecord(slot);

    const status = getString(record["status"]).toUpperCase();
    const shift = getString(record["shift"]).toUpperCase();
    const outletId = getString(record["outlet_id"]).toUpperCase();
    const outletName = getString(record["outlet_name"]).toUpperCase();

    return (
        status === "OFF" ||
        shift === "OFF" ||
        outletId === "OFF" ||
        outletName === "OFF"
    );
}

export function getNotifySlotRuntimeStatus(
    slot: JobSlot | null | undefined
): NotifyRuntimeStatus {
    if (!slot) return "NON_SENDABLE";

    if (isNotifyNoShiftSlot(slot)) {
        return "NON_SENDABLE";
    }

    const record = getSlotRecord(slot);

    const rawStatus = (
        getString(record["runtime_status"]) ||
        getString(record["dispatch_status"]) ||
        getString(record["worker_response"]) ||
        getString(record["response_status"]) ||
        getString(record["whatsapp_status"]) ||
        ""
    )
        .trim()
        .toLowerCase();

    if (
        rawStatus === "accepted" ||
        rawStatus === "confirmed" ||
        rawStatus === "complete" ||
        rawStatus === "completed"
    ) {
        return "ACCEPTED";
    }

    if (
        rawStatus === "pending" ||
        rawStatus === "sent" ||
        rawStatus === "retrying"
    ) {
        return "PENDING";
    }

    if (
        rawStatus === "manual_review" ||
        rawStatus === "manual-review" ||
        rawStatus === "needs_review" ||
        rawStatus === "need_review" ||
        rawStatus === "review" ||
        rawStatus === "request_changes" ||
        rawStatus === "changes_requested"
    ) {
        return "MANUAL_REVIEW";
    }

    if (
        rawStatus === "rejected" ||
        rawStatus === "declined" ||
        rawStatus === "timeout" ||
        rawStatus === "expired"
    ) {
        return "REJECTED";
    }

    if (
        rawStatus === "not_sent" ||
        rawStatus === "ready" ||
        rawStatus === "sendable" ||
        rawStatus === ""
    ) {
        return isNotifyOffSlot(slot) ? "NON_SENDABLE" : "SENDABLE";
    }

    return isNotifyOffSlot(slot) ? "NON_SENDABLE" : "SENDABLE";
}

export function getNotifyDispatchableSlots(slots: JobSlot[]): JobSlot[] {
    return slots.filter(
        (slot) =>
            !isNotifyOffSlot(slot) &&
            !isNotifyNoShiftSlot(slot)
    );
}

export function resolveWorkerWeekNotifyRuntimeStatus(
    slots: JobSlot[]
): NotifyRuntimeStatus {
    const dispatchableSlots = getNotifyDispatchableSlots(slots);

    if (!dispatchableSlots.length) {
        return "NON_SENDABLE";
    }

    const statuses = dispatchableSlots.map((slot) =>
        getNotifySlotRuntimeStatus(slot)
    );

    if (statuses.some((status) => status === "REJECTED")) {
        return "REJECTED";
    }

    if (statuses.some((status) => status === "MANUAL_REVIEW")) {
        return "MANUAL_REVIEW";
    }

    if (statuses.some((status) => status === "PENDING")) {
        return "PENDING";
    }

    if (statuses.every((status) => status === "ACCEPTED")) {
        return "ACCEPTED";
    }

    return "SENDABLE";
}

export function resolveNotifySendableSlots(slots: JobSlot[]): JobSlot[] {
    return getNotifyDispatchableSlots(slots).filter((slot) => {
        const status = getNotifySlotRuntimeStatus(slot);
        return status === "SENDABLE";
    });
}

export function resolveNotifyIsResend(slots: JobSlot[]): boolean {
    return getNotifyDispatchableSlots(slots).some(
        (slot) => getNotifySlotRuntimeStatus(slot) === "ACCEPTED"
    );
}

export function buildNotifyNotSentDayLabels(slots: JobSlot[]): string[] {
    return getNotifyDispatchableSlots(slots)
        .filter((slot) => getNotifySlotRuntimeStatus(slot) === "SENDABLE")
        .map((slot) => {
            const record = getSlotRecord(slot);

            const date =
                getString(record["date"]) ||
                getString(record["shift_date"]) ||
                "";

            const day =
                getString(record["day"]) ||
                getString(record["weekday"]) ||
                getString(record["dow"]) ||
                "";

            if (date && day) {
                return `${date} (${day})`;
            }

            return date || day || getString(record["id"]) || "Unknown day";
        });
}

export function buildWorkerWeekNotifySummary(slots: JobSlot[]): {
    status: NotifyRuntimeStatus;
    statusConfig: NotifyRuntimeStatusConfig;
    dispatchableSlots: JobSlot[];
    sendableSlots: JobSlot[];
    isResend: boolean;
    notSentDayLabels: string[];
} {
    const dispatchableSlots = getNotifyDispatchableSlots(slots);
    const sendableSlots = resolveNotifySendableSlots(slots);
    const status = resolveWorkerWeekNotifyRuntimeStatus(slots);

    return {
        status,
        statusConfig: NOTIFY_RUNTIME_STATUS_CONFIG[status],
        dispatchableSlots,
        sendableSlots,
        isResend: resolveNotifyIsResend(slots),
        notSentDayLabels: buildNotifyNotSentDayLabels(slots),
    };
}