/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/domain/shiftAction/shiftActionViewModel.ts

   PURPOSE
   ----------------------------------------------------------------------
   Aggregate Shift Action domain rules and state into a UI-ready view model.

   Responsible for:
   - combining normalized dispatch state
   - combining display-only logic
   - combining worker summary
   - combining timeline state
   - combining action permissions
   - providing one stable object for WorkerPicker / Drawer UI

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-23
   - ADD: unified Shift Action view model builder
   - ADD: ControlTower-style domain boundary for Scheduler
   - ADD: WorkerPicker compatibility mapping (non-breaking)
   - FIX: mirror WorkerPicker deriveShiftActionUiState priority 1:1
   - FIX: preserve original WorkerPicker permission behavior
   - FIX: preserve override mode assignment behavior
   - KEEP: existing WorkerPicker props contract unchanged
   - RESULT: old UI can slowly migrate by importing this function

   CHAIN FLOW
   ----------------------------------------------------------------------
   SchedulerWeeklyBoardGrid
   → SchedulerDrawer
   → WorkerPicker
   → getShiftActionViewModel()
   → shiftActionState.ts
   → shiftActionRules.ts
   → render UI
   ====================================================================== */

import {
  deriveShiftActionDispatchState,
  hasShiftAction,
  resolveActionPermissions,
  resolveShiftActionTone,
} from "./shiftActionRules";
import {
  resolveShiftActionDescription,
  resolveShiftActionTitle,
  resolveTimelineState,
  resolveWorkerSummary,
} from "./shiftActionState";
import type {
  ShiftActionViewModel,
  ShiftActionViewModelInput,
} from "./shiftActionTypes";

export function getShiftActionViewModel(
  input: ShiftActionViewModelInput
): ShiftActionViewModel {
  const dispatchState = deriveShiftActionDispatchState({
    slot: input.slot,
    outlet: input.outlet,
    displayOnlyShift: input.displayOnlyShift,
    currentDispatchState: input.currentDispatchState,
    allowedActions: input.allowedActions,
  });

  const displayOnly =
    input.displayOnlyShift === true || dispatchState === "display_only";

  const resolvedWorker = resolveWorkerSummary({
    slot: input.slot,
    currentWorker: input.currentWorker,
  });

  const worker = {
    ...resolvedWorker,
    id: resolvedWorker.id ?? input.currentWorkerId ?? null,
    name:
      input.currentWorkerName && input.currentWorkerName !== "—"
        ? input.currentWorkerName
        : resolvedWorker.name,
    phone: resolvedWorker.phone ?? input.currentWorkerPhone ?? null,
    hasWorker:
      resolvedWorker.hasWorker ||
      Boolean(input.currentWorkerId) ||
      Boolean(input.currentWorkerName && input.currentWorkerName !== "—"),
  };

  const hasCurrentWorker = Boolean(input.currentWorker);
  const hasResolvedWorker = input.currentWorkerName
    ? input.currentWorkerName !== "—"
    : worker.hasWorker;

  const tone = resolveShiftActionTone(dispatchState, displayOnly);

  const permissions = resolveActionPermissions({
    dispatchState,
    displayOnly,
    allowedActions: input.allowedActions,
    hasWorker: worker.hasWorker,
    hasCurrentWorker,
  });

  const timeline = resolveTimelineState({
    dispatchState,
    displayOnly,
    hasWorker: hasResolvedWorker,
  });

  const isOverrideMode = Boolean(input.isOverrideMode);

  const canSendCurrentAssignment =
    !displayOnly && hasShiftAction(input.allowedActions, "notify");

  const canSupervisorResolve =
    hasCurrentWorker && !displayOnly && dispatchState !== "accepted";

  const canAcceptCurrentAssignment =
    hasCurrentWorker &&
    !displayOnly &&
    (hasShiftAction(input.allowedActions, "accept") || canSupervisorResolve);

  const canRejectCurrentAssignment =
    hasCurrentWorker &&
    !displayOnly &&
    (hasShiftAction(input.allowedActions, "reject") || canSupervisorResolve);

  const isAssignmentLocked = (() => {
    if (displayOnly) return true;
    if (isOverrideMode) return false;
    if (!input.allowedActions || input.allowedActions.length === 0) return true;
    if (dispatchState === "accepted") return true;
    return false;
  })();

  const canAssign = !isAssignmentLocked;

  return {
    dispatchState,
    displayOnly,
    tone,
    title: resolveShiftActionTitle(dispatchState, displayOnly),
    description: resolveShiftActionDescription(dispatchState, displayOnly),
    worker,
    timeline,
    permissions,

    hasResolvedWorker,
    canSendCurrentAssignment,
    canSupervisorResolve,
    canAcceptCurrentAssignment,
    canRejectCurrentAssignment,
    isAssignmentLocked,
    canAssign,
  };
}