/* ======================================================================
   src/components/portal/agents/roomControl/sections/RoomControlFloorPlanSection.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Floor plan section for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: floor plan section
   - KEEP: strict typing
   - KEEP: no any

   2026-04-11 (layout refine)
   - REFINE: increase visual weight of floor plan panel
   - REFINE: align container styling closer to Room Control mockup
   - KEEP: existing props and floor plan composition unchanged
   - KEEP: no business logic change

   2026-04-11 (single-monitor refine)
   - REFINE: reduce header height and wrapper padding further
   - REFINE: compress legend spacing
   - KEEP: same floor plan and legend composition
   ====================================================================== */

import { RoomControlFloorLegend } from "../floorplan/RoomControlFloorLegend";
import { RoomControlFloorPlan } from "../floorplan/RoomControlFloorPlan";
import type { RoomItem } from "../types";

type RoomControlFloorPlanSectionProps = {
  rooms: RoomItem[];
};

export function RoomControlFloorPlanSection({
  rooms,
}: RoomControlFloorPlanSectionProps) {
  return (
    <section className="overflow-hidden rounded-[26px] border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="border-b border-neutral-200 px-4 py-3 lg:px-5">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-neutral-900">
          Floor Plan
        </h2>
      </div>

      <div className="px-3 pb-3 pt-3 lg:px-4 lg:pb-4 lg:pt-4">
        <RoomControlFloorPlan rooms={rooms} />

        <div className="mt-2 border-t border-neutral-200 pt-2">
          <RoomControlFloorLegend />
        </div>
      </div>
    </section>
  );
}