/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/domain/shiftAction/shiftActionTypes.ts

   PURPOSE
   ----------------------------------------------------------------------
   Domain types for Scheduler Shift Action.

   Responsible for:
   - defining stable UI-facing status types
   - defining timeline / action / worker view models
   - preventing WorkerPicker from depending on raw backend shape

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-23
   - ADD: Shift Action domain type layer
   - ADD: normalized dispatch state model
   - ADD: timeline and action permission types
   - KEEP: existing WorkerPicker props contract unchanged
   - RESULT: new Scheduler files can follow ControlTower-style domain pattern

   CHAIN FLOW
   ----------------------------------------------------------------------
   SchedulerWeeklyBoardGrid
   → SchedulerDrawer
   → WorkerPicker
   → getShiftActionViewModel()
   → shiftActionState.ts
   → shiftActionRules.ts
   → shiftActionTypes.ts
   ====================================================================== */

export type ShiftActionDispatchState =
    | "display_only"
    | "already_notified"
    | "not_sent"
    | "sendable"
    | "pending"
    | "retrying"
    | "accepted"
    | "rejected"
    | "manual_review"
    | "blocked"
    | "failed"
    | "timeout"
    | "expired"
    | "unknown";

export type ShiftActionTone =
    | "neutral"
    | "info"
    | "success"
    | "warning"
    | "danger"
    | "muted";

export type ShiftActionTimelineStepState =
    | "pending"
    | "active"
    | "done"
    | "error"
    | "muted";

export type ShiftActionTimelineStep = {
    key: string;
    label: string;
    description?: string;
    state: ShiftActionTimelineStepState;
};

export type ShiftActionWorkerSummary = {
    id: string | null;
    name: string;
    phone: string | null;
    hasWorker: boolean;
};

export type ShiftActionPermission = {
    canAccept: boolean;
    canReject: boolean;
    canReplace: boolean;
    canRemove: boolean;
    disabledReason: string | null;
};

export type ShiftActionViewModel = {
    dispatchState: ShiftActionDispatchState;
    displayOnly: boolean;
    tone: ShiftActionTone;
    title: string;
    description: string;
    worker: ShiftActionWorkerSummary;
    timeline: ShiftActionTimelineStep[];
    permissions: ShiftActionPermission;

    // ✅ NEW — compatibility with existing WorkerPicker (DO NOT REMOVE)
    hasResolvedWorker: boolean;
    canSendCurrentAssignment: boolean;
    canSupervisorResolve: boolean;
    canAcceptCurrentAssignment: boolean;
    canRejectCurrentAssignment: boolean;
    isAssignmentLocked: boolean;
    canAssign: boolean;
};

export type ShiftActionViewModelInput = {
    slot?: unknown;
    outlet?: { id?: string; name?: string } | null;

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

    allowedActions?: Array<string | { type?: string; action?: string; key?: string }>;

    isExpired?: boolean;
    isAccepted?: boolean;
    displayOnlyShift?: boolean;

    // WorkerPicker compatibility fields
    currentDispatchState?: ShiftActionDispatchState | string | null;
    currentWorkerName?: string | null;
    currentWorkerPhone?: string | null;
    currentWorkerId?: string | null;
    isOverrideMode?: boolean;

    translate?: (key: string, fallback?: string) => string;
};