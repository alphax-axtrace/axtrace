/* ======================================================================
   src/components/scheduler/workspace/sections/weeklyBoardDispatch.ts

   PURPOSE
   ----------------------------------------------------------------------
   Board-local dispatch view helpers for SchedulerWeeklyBoard.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - EXTRACT: move getSlotDispatchViewFromBoard and drawer subtitle helper
   - KEEP: raw field normalization and buildSlotDispatchView contract unchanged

   2026-04-12
   - FIX: align board dispatch mapping with dispatchClient as single contract adapter
   - ADD: assignment.status fallback so reassigned ASSIGNED slots with cleared
          dispatch fields resolve to sendable instead of unknown
   - REMOVE: dependency on dispatchMappers.buildSlotDispatchView for board view mapping

   2026-04-13
   - HARDEN: derive board dispatch state strictly from assignment.status + dispatch_status
   - REMOVE: rejected/legacy lifecycle residue from board subtitle mapping
   - ALIGN: keep board display contract consistent with hardened dispatchClient
   
   2026-04-13 (PHASE 2 — ATTEMPT MODEL INTRODUCTION)

  - ADD: extract attempt_count from slot record
  - ADD: extract latest_attempt_no from slot record
  - ADD: deriveAttemptAwareDisplayState()
    → pending + attempt_count > 1 => retrying
  - CHANGE: display_state now attempt-aware (retrying supported)
  - CHANGE: return attempt_count and latest_attempt_no in dispatch view
  - UPDATE: drawer subtitle mapping
    → ADD: retrying = "Retrying notification"
  - KEEP: normalizeItemDisplayState as base source of truth
  - KEEP: allowed_actions and blocked_reason contract unchanged
  - ALIGN: board dispatch view remains adapter layer only

  2026-05-08
  - ADD: runtime_state-first projection mapping
  - KEEP: legacy assignment.status fallback behavior unchanged
  - ALIGN: frontend board runtime adapter with backend /results truth
  - RESULT: manual_review runtime state can propagate safely to UI
   ====================================================================== */

import type { JobSlot } from "../../types";
import {
  buildAllowedActions,
  buildBlockedReason,
  normalizeItemDisplayState,
} from "../dispatch/dispatchClient";
import type {
  FrontendDispatchDisplayState,
  FrontendSlotDispatchView,
} from "../dispatch/dispatchTypes";
import { getString } from "../utils/weeklyBoardHelpers";

export function getSlotDispatchViewFromBoard(
  slot: JobSlot
): FrontendSlotDispatchView {
  const record = slot as unknown as Record<string, unknown>;

  const rawDispatchStatus =
    getString(record["dispatch_status"]) ||
    getString(record["whatsapp_status"]) ||
    undefined;

  /* ADDITIVE: backend runtime projection truth */
  const rawRuntimeState =
    getString(record["runtime_state"]) || undefined;

  const rawAssignmentStatus =
    rawRuntimeState ||
    getString(record["status"]) ||
    getString(record["assignment_status"]) ||
    undefined;

  const baseState = normalizeItemDisplayState(
    rawDispatchStatus,
    undefined,
    rawAssignmentStatus
  );

  const attemptCount =
    typeof record["attempt_count"] === "number"
      ? (record["attempt_count"] as number)
      : undefined;

  const latestAttemptNo =
    typeof record["latest_attempt_no"] === "number"
      ? (record["latest_attempt_no"] as number)
      : undefined;

  const displayState = deriveAttemptAwareDisplayState(
    baseState,
    attemptCount
  );

  const allowedActions = buildAllowedActions(
    displayState,
    rawAssignmentStatus,
    rawDispatchStatus
  );

  return {
    slot_id: slot.id,
    display_state: displayState,

    attempt_count: attemptCount,
    latest_attempt_no: latestAttemptNo,

    blocked_reason: buildBlockedReason(
      displayState,
      rawAssignmentStatus,
      rawDispatchStatus
    ),
    allowed_actions: allowedActions,
  };
}

function deriveAttemptAwareDisplayState(
  state: FrontendDispatchDisplayState,
  attemptCount?: number
): FrontendDispatchDisplayState {
  if (state === "pending" && (attemptCount ?? 0) > 1) {
    return "retrying";
  }
  return state;
}

export function getDispatchDrawerSubtitle(
  displayState: FrontendDispatchDisplayState
): string {
  switch (displayState) {
    case "sendable":
      return "Ready";
    case "pending":
      return "Pending confirmation";
    case "accepted":
      return "Confirmed";
    case "retrying":
      return "Retrying notification";
    case "manual_review":
      return "Needs supervisor follow-up";
    default:
      return "";
  }
}