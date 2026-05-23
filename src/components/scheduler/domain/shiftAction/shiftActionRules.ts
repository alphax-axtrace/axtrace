/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/domain/shiftAction/shiftActionRules.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralized Shift Action rules.

   Responsible for:
   - resolving display-only shifts such as OFF / STANDBY
   - normalizing raw backend dispatch state into Scheduler UI state
   - resolving supervisor action permission rules
   - keeping WorkerPicker render-only over time

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-23
   - ADD: config-driven display-only shift matcher
   - ADD: normalized dispatch state resolver
   - ADD: supervisor action permission resolver
   - FIX: mirror WorkerPicker deriveShiftActionUiState priority 1:1
   - FIX: support display_only and already_notified states
   - KEEP: backend allowed_actions contract supported
   - RESULT: no new status logic needs to be hardcoded inside WorkerPicker

   CHAIN FLOW
   ----------------------------------------------------------------------
   WorkerPicker
   → getShiftActionViewModel()
   → deriveShiftActionDispatchState()
   → normalizeShiftActionDispatchState()
   → isDisplayOnlyShift()
   ====================================================================== */

import type {
    ShiftActionDispatchState,
    ShiftActionPermission,
    ShiftActionTone,
    ShiftActionViewModelInput,
} from "./shiftActionTypes";

type AllowedActionInput = NonNullable<ShiftActionViewModelInput["allowedActions"]>;

function asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function normalizeText(value: unknown): string {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function normalizeAllowedActions(actions?: AllowedActionInput): string[] {
    return (actions ?? [])
        .map((action) => {
            if (typeof action === "string") return action;
            return action.type ?? action.action ?? action.key ?? "";
        })
        .map(normalizeText)
        .filter(Boolean);
}

export function hasShiftAction(
    actions: ShiftActionViewModelInput["allowedActions"],
    action: string
): boolean {
    return normalizeAllowedActions(actions).includes(normalizeText(action));
}

export function isDisplayOnlyShift(args: {
    slot?: unknown;
    outlet?: { id?: string; name?: string } | null;
}): boolean {
    const record = asRecord(args.slot);

    const valuesToCheck = [
        args.outlet?.id,
        args.outlet?.name,

        record["outlet_id"],
        record["outlet"],
        record["outlet_name"],
        record["outletName"],

        record["restaurant_id"],
        record["restaurant_name"],
        record["restaurantName"],
        record["shift"],

        record["role"],
        record["shift_type"],
        record["shiftType"],
        record["runtime_state"],
        record["status"],
    ].map(normalizeText);

    return valuesToCheck.some(
        (value) =>
            value === "off" ||
            value === "off day" ||
            value === "off_day" ||
            value.includes("#off#") ||
            value.endsWith("#off") ||
            value.includes("__off__") ||
            value === "standby" ||
            value.includes("standby") ||
            value === "discipline issue" ||
            value === "discipline_issue" ||
            value.includes("discipline")
    );
}

export function normalizeShiftActionDispatchState(
    value: unknown
): ShiftActionDispatchState {
    switch (normalizeText(value)) {
        case "display_only":
            return "display_only";
        case "already_notified":
        case "already_dispatched":
        case "already_sent":
            return "already_notified";
        case "not_sent":
        case "not-sent":
        case "unsent":
            return "not_sent";
        case "sendable":
        case "ready":
        case "scheduled":
            return "sendable";
        case "pending":
        case "awaiting_reply":
        case "awaiting-reply":
            return "pending";
        case "retrying":
        case "retry":
            return "retrying";
        case "accepted":
        case "confirmed":
            return "accepted";
        case "rejected":
        case "declined":
            return "rejected";
        case "manual_review":
        case "manual-review":
        case "needs_review":
        case "review":
        case "changes":
        case "change_requested":
            return "manual_review";
        case "blocked":
        case "invalid":
        case "invalid_phone":
            return "blocked";
        case "failed":
        case "error":
            return "failed";
        case "timeout":
        case "timed_out":
        case "expired_reply":
            return "timeout";
        case "expired":
            return "expired";
        case "unknown":
        default:
            return "unknown";
    }
}

function getSlotWorkerOutcomeState(slot?: unknown): "rejected" | null {
    const record = asRecord(slot);

    const possibleOutcomeValues = [
        record["runtime_state"],
        record["status"],
        record["assignment_status"],
        record["response_status"],
        record["worker_response"],
    ].map(normalizeText);

    return possibleOutcomeValues.includes("rejected") ? "rejected" : null;
}

export function deriveShiftActionDispatchState(args: {
    slot?: unknown;
    outlet?: { id?: string; name?: string } | null;
    displayOnlyShift?: boolean;
    currentDispatchState?: ShiftActionDispatchState | string | null;
    adapterDisplayState?: unknown;
    allowedActions?: ShiftActionViewModelInput["allowedActions"];
}): ShiftActionDispatchState {
    if (
        args.displayOnlyShift === true ||
        isDisplayOnlyShift({ slot: args.slot, outlet: args.outlet })
    ) {
        return "display_only";
    }

    const explicitState = normalizeShiftActionDispatchState(args.currentDispatchState);
    if (explicitState !== "unknown") return explicitState;

    const adapterState = normalizeShiftActionDispatchState(args.adapterDisplayState);
    if (adapterState !== "unknown") return adapterState;

    if (hasShiftAction(args.allowedActions, "notify")) {
        return "sendable";
    }

    const slotWorkerOutcomeState = getSlotWorkerOutcomeState(args.slot);
    if (slotWorkerOutcomeState) return slotWorkerOutcomeState;

    return "unknown";
}

export function resolveShiftActionTone(
    state: ShiftActionDispatchState,
    displayOnly: boolean
): ShiftActionTone {
    if (displayOnly || state === "display_only") return "muted";

    switch (state) {
        case "accepted":
            return "success";
        case "rejected":
        case "failed":
        case "blocked":
        case "expired":
            return "danger";
        case "manual_review":
        case "timeout":
            return "warning";
        case "pending":
        case "retrying":
            return "info";
        case "already_notified":
        case "sendable":
        case "not_sent":
            return "neutral";
        default:
            return "muted";
    }
}

export function resolveActionPermissions(args: {
    dispatchState: ShiftActionDispatchState;
    displayOnly: boolean;
    allowedActions?: ShiftActionViewModelInput["allowedActions"];
    hasWorker: boolean;
    hasCurrentWorker?: boolean;
}): ShiftActionPermission {
    const displayOnly = args.displayOnly || args.dispatchState === "display_only";
    const hasCurrentWorker = args.hasCurrentWorker ?? args.hasWorker;

    if (displayOnly) {
        return {
            canAccept: false,
            canReject: false,
            canReplace: false,
            canRemove: false,
            disabledReason: "Display-only shift",
        };
    }

    const canSupervisorResolve =
        hasCurrentWorker && args.dispatchState !== "accepted";

    return {
        canAccept:
            hasCurrentWorker &&
            (hasShiftAction(args.allowedActions, "accept") || canSupervisorResolve),
        canReject:
            hasCurrentWorker &&
            (hasShiftAction(args.allowedActions, "reject") || canSupervisorResolve),
        canReplace: hasCurrentWorker,
        canRemove: hasCurrentWorker,
        disabledReason: null,
    };
}