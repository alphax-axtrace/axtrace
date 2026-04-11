/* ======================================================================
   src/components/portal/agents/roomControl/floorplan/RoomControlFloorLegend.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Simple legend for Room Control floor plan.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: floor plan legend
   - KEEP: strict typing
   - KEEP: no any
   ====================================================================== */

export function RoomControlFloorLegend() {
  return (
    <div className="mt-4 flex flex-wrap gap-4 text-sm text-neutral-600">
      <div className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-full bg-emerald-500" />
        <span>Available</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-full bg-amber-500" />
        <span>Reserved</span>
      </div>

      <div className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-full bg-rose-500" />
        <span>Occupied</span>
      </div>
    </div>
  );
}