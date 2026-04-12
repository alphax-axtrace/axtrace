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

  const rawWorkerResponse =
    getString(record["worker_response"]) ||
    getString(record["response_status"]) ||
    undefined;

  const rawAssignmentStatus =
    getString(record["status"]) ||
    getString(record["assignment_status"]) ||
    undefined;

  const rawSkipReason = getString(record["skip_reason"]) || undefined;

  const displayState = normalizeItemDisplayState(
    rawDispatchStatus,
    rawWorkerResponse,
    rawAssignmentStatus
  );

  return {
    slot_id: slot.id,
    display_state: displayState,
    blocked_reason: buildBlockedReason(displayState, rawSkipReason),
    allowed_actions: buildAllowedActions(displayState),
  };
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
    case "rejected":
      return "Rejected";
    case "skipped":
      return "Skipped";
    case "ignored":
      return "Ignored";
    case "already_dispatched":
      return "Already dispatched";
    default:
      return "";
  }
}