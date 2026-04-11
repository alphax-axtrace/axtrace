/* ======================================================================
   src/components/portal/agents/roomControl/RoomControlHQView.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Main Room Control HQ view for AxTrace workspace.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - REFINE: improve layout hierarchy to better match Room Control mockup
   - FIX: correct PriorityActions section import path
   - KEEP: existing VM contract unchanged
   - KEEP: existing section composition unchanged
   - KEEP: no business logic change

   2026-04-11 (compact wow refine)
   - REFINE: reduce overall dashboard height for near no-scroll desktop layout
   - REFINE: promote floor plan as the hero
   - REFINE: tighten section spacing and right-rail density
   - KEEP: same data flow and section components

   2026-04-11 (single-monitor refine)
   - REFINE: reduce outer padding and section gaps
   - ADD: sticky right rail on desktop
   - REFINE: slightly narrower right rail for better monitor fit
   - KEEP: no business logic change
   ====================================================================== */

import { useRoomControlVM } from "@/lib/agents/demo/useRoomControlVM";
import { RoomControlFloorPlanSection } from "./sections/RoomControlFloorPlanSection";
import { RoomControlInvoiceModesSection } from "./sections/RoomControlInvoiceModesSection";
import { RoomControlKpiStrip } from "./sections/RoomControlKpiStrip";
import { RoomControlLiveActivitySection } from "./sections/RoomControlLiveActivitySection";
import { RoomControlPriorityActionsSection } from "./sections/RoomControlPriorityActionsSection";

export function RoomControlHQView() {
  const vm = useRoomControlVM();

  return (
    <div className="mx-auto w-full max-w-[1500px] px-3 py-3 lg:px-4 lg:py-3">
      <div className="space-y-3">
        <RoomControlKpiStrip kpis={vm.kpis} />

        <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-[minmax(0,1.95fr)_350px]">
          <div>
            <RoomControlFloorPlanSection rooms={vm.rooms} />
            <RoomControlInvoiceModesSection modes={vm.invoiceModes} />
          </div>

          <div className="space-y-3 xl:sticky xl:top-4 xl:self-start">
            <RoomControlPriorityActionsSection actions={vm.actions} />
            <RoomControlLiveActivitySection items={vm.activity} />
            
          </div>
        </div>
      </div>
    </div>
  );
}