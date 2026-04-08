/* ======================================================================
   src/components/scheduler/workspace/utils/slotDisplay.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared slot display helpers for consistent slot rendering across:
   - SchedulerWeeklyBoard
   - SchedulerSingleNotifyConfirmModal

   ====================================================================== */

import type { JobSlot } from "@/components/scheduler/types";
import { getOutletLabel } from "./weeklyBoardHelpers";
import { formatTimeOptionLabel } from "./quickAddTime";

export function getSlotDisplay(slot: JobSlot): {
  outletLabel: string;
  timeLabel: string;
} {
  const outletLabel = getOutletLabel(slot);

  const start = typeof slot.start === "string" ? slot.start : "";
  const end = typeof slot.end === "string" ? slot.end : "";

  let timeLabel = "-";

  if (start && end) {
    try {
      timeLabel = `${formatTimeOptionLabel(start)} – ${formatTimeOptionLabel(end)}`;
    } catch {
      timeLabel = `${start} – ${end}`;
    }
  }

  return {
    outletLabel,
    timeLabel,
  };
}