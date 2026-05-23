/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/domain/shiftAction/shiftActionState.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralized Shift Action UI state resolver.

   Responsible for:
   - resolving worker display fallback
   - resolving timeline state machine
   - resolving title / description from normalized dispatch state
   - keeping UI components free from business status branching

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-23
   - ADD: worker identity fallback resolver
   - ADD: normalized timeline state machine
   - ADD: state-based title / description resolver
   - FIX: support display_only dispatch state
   - FIX: support already_notified dispatch state
   - FIX: align title / description / timeline with ShiftActionDispatchState union
   - KEEP: existing WorkerPicker compatibility behavior unchanged
   - RESULT: domain state layer now fully supports current WorkerPicker dispatch states

   CHAIN FLOW
   ----------------------------------------------------------------------
   WorkerPicker
   → getShiftActionViewModel()
   → deriveShiftActionDispatchState()
   → resolveWorkerSummary()
   → resolveShiftActionTitle()
   → resolveShiftActionDescription()
   → resolveTimelineState()
   ====================================================================== */

import type {
    ShiftActionDispatchState,
    ShiftActionTimelineStep,
    ShiftActionWorkerSummary,
} from "./shiftActionTypes";

function readString(record: Record<string, unknown>, keys: string[]): string {
    for (const key of keys) {
        const value = record[key];
        if (typeof value === "string" && value.trim()) {
            return value.trim();
        }
    }

    return "";
}

function asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === "object"
        ? (value as Record<string, unknown>)
        : {};
}

export function resolveWorkerSummary(args: {
    slot?: unknown;
    currentWorker?: {
        id?: string | null;
        worker_id?: string | null;
        workerId?: string | null;
        name?: string | null;
        worker_name?: string | null;
        workerName?: string | null;
        phone?: string | null;
        worker_phone?: string | null;
        workerPhone?: string | null;
    } | null;
}): ShiftActionWorkerSummary {
    const record = asRecord(args.slot);
    const worker = args.currentWorker ?? null;

    const id =
        worker?.id ??
        worker?.worker_id ??
        worker?.workerId ??
        readString(record, ["worker_id", "workerId", "assigned_worker_id"]) ??
        null;

    const name =
        worker?.name ??
        worker?.worker_name ??
        worker?.workerName ??
        readString(record, [
            "worker_name",
            "workerName",
            "assigned_worker_name",
        ]) ??
        "Unassigned worker";

    const phone =
        worker?.phone ??
        worker?.worker_phone ??
        worker?.workerPhone ??
        readString(record, ["worker_phone", "workerPhone", "phone"]) ??
        null;

    return {
        id: id || null,
        name,
        phone: phone || null,
        hasWorker: Boolean(id || name !== "Unassigned worker"),
    };
}

export function resolveShiftActionTitle(
    state: ShiftActionDispatchState,
    displayOnly: boolean
): string {
    if (displayOnly || state === "display_only") return "Display-only shift";

    switch (state) {
        case "already_notified":
            return "Already notified";
        case "accepted":
            return "Worker confirmed";
        case "rejected":
            return "Worker rejected";
        case "manual_review":
            return "Review required";
        case "blocked":
            return "Blocked";
        case "failed":
            return "Send failed";
        case "timeout":
            return "Reply timed out";
        case "expired":
            return "Shift expired";
        case "pending":
            return "Waiting for worker response";
        case "retrying":
            return "Retrying notification";
        case "sendable":
            return "Ready to send";
        case "not_sent":
            return "Not sent";
        default:
            return "Status unknown";
    }
}

export function resolveShiftActionDescription(
    state: ShiftActionDispatchState,
    displayOnly: boolean
): string {
    if (displayOnly || state === "display_only") {
        return "This shift is shown for schedule context only and does not require worker action.";
    }

    switch (state) {
        case "already_notified":
            return "This shift has already been notified to the worker.";
        case "accepted":
            return "The worker has confirmed this shift.";
        case "rejected":
            return "The worker rejected this shift. Supervisor follow-up may be required.";
        case "manual_review":
            return "This shift requires supervisor review before the next action.";
        case "blocked":
            return "This shift cannot be sent until the blocking issue is resolved.";
        case "failed":
            return "The last notification attempt failed.";
        case "timeout":
            return "The worker did not respond within the expected window.";
        case "expired":
            return "This shift is already expired.";
        case "pending":
            return "Notification has been sent and is waiting for worker response.";
        case "retrying":
            return "A resend or retry flow is in progress.";
        case "sendable":
            return "This shift is ready for notification.";
        case "not_sent":
            return "This shift has not been sent to the worker.";
        default:
            return "No reliable dispatch state was found for this shift.";
    }
}

export function resolveTimelineState(args: {
    dispatchState: ShiftActionDispatchState;
    displayOnly: boolean;
    hasWorker: boolean;
}): ShiftActionTimelineStep[] {
    if (args.displayOnly || args.dispatchState === "display_only") {
        return [
            {
                key: "planned",
                label: "Planned",
                description: "Shift exists in the schedule.",
                state: "done",
            },
            {
                key: "display_only",
                label: "Display only",
                description: "No worker response is required.",
                state: "muted",
            },
        ];
    }

    const assignedState = args.hasWorker ? "done" : "active";

    const sentState =
        args.dispatchState === "already_notified" ||
        args.dispatchState === "pending" ||
        args.dispatchState === "retrying" ||
        args.dispatchState === "accepted" ||
        args.dispatchState === "rejected" ||
        args.dispatchState === "manual_review" ||
        args.dispatchState === "timeout"
            ? "done"
            : args.dispatchState === "failed" ||
                args.dispatchState === "blocked"
              ? "error"
              : "pending";

    const responseState =
        args.dispatchState === "accepted"
            ? "done"
            : args.dispatchState === "rejected" ||
                args.dispatchState === "manual_review" ||
                args.dispatchState === "timeout"
              ? "error"
              : args.dispatchState === "pending" ||
                  args.dispatchState === "retrying"
                ? "active"
                : args.dispatchState === "already_notified"
                  ? "active"
                  : "pending";

    return [
        {
            key: "assigned",
            label: "Assigned",
            description: "Worker is assigned to this shift.",
            state: assignedState,
        },
        {
            key: "sent",
            label: "Notified",
            description: "Schedule notification has been sent.",
            state: sentState,
        },
        {
            key: "response",
            label: "Worker response",
            description: "Worker response is captured by dispatch status.",
            state: responseState,
        },
    ];
}