/* ======================================================================
   src/components/scheduler/workspace/sections/buildWeeklyBoardView.ts

   PURPOSE
   ----------------------------------------------------------------------
   Normalize board data into worker/day lookup map without relying on
   non-contract JobSlot dot-properties.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: worker/day slot lookup builder
   - FIX: resolve worker id from raw record fields instead of slot.worker_id
   ====================================================================== */

import type { JobSlot } from "../../types";
import { getString, getWorkerId } from "../utils/weeklyBoardHelpers";

function getSlotWorkerId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["assigned_worker_id"]).trim() ||
    getString(record["worker_id"]).trim() ||
    getWorkerId(slot) ||
    ""
  );
}

export function buildWeeklyBoardView({
  slots,
}: {
  slots: JobSlot[];
}) {
  const map = new Map<string, JobSlot[]>();

  for (const slot of slots) {
    const workerId = getSlotWorkerId(slot);
    const dayKey = String(slot.dow);
    const key = `${workerId}_${dayKey}`;
    const current = map.get(key) ?? [];
    current.push(slot);
    map.set(key, current);
  }

  return {
    getSlots(workerId: string, dayKey: string) {
      return map.get(`${workerId}_${dayKey}`) ?? [];
    },
  };
}
