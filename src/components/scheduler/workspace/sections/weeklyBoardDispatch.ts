/* ======================================================================
   src/components/scheduler/workspace/sections/weeklyBoardDispatch.ts

   PURPOSE
   ----------------------------------------------------------------------
   Extracted board-local dispatch view helpers from SchedulerWeeklyBoard.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - EXTRACT: move getSlotDispatchViewFromBoard and drawer subtitle helper
   - KEEP: raw field normalization and buildSlotDispatchView contract unchanged
   ====================================================================== */

import type { JobSlot } from "../../types";
import { buildSlotDispatchView } from "../dispatch/dispatchMappers";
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
    getString(record["whatsapp_status"]) ||
    undefined;

  const rawResponseStatus =
    getString(record["response_status"]) ||
    getString(record["whatsapp_status"]) ||
    undefined;

  const rawSkipReason = getString(record["skip_reason"]) || undefined;

  return buildSlotDispatchView({
    slot_id: slot.id,
    raw_dispatch_status: rawDispatchStatus,
    raw_worker_response: rawWorkerResponse,
    raw_response_status: rawResponseStatus,
    raw_skip_reason: rawSkipReason,
  });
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