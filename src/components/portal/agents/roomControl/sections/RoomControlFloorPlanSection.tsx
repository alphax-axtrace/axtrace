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

   2026-04-12 (wow section refine)
   - REFINE: upgrade floor plan shell to feel more hero-like
   - ADD: live operations chip in section header
   - REFINE: improve visual hierarchy without increasing panel weight too much
   - KEEP: same props
   - KEEP: same floor plan and legend composition

   2026-04-12 (i18n refine)
   - ADD: use LanguageProvider t() for section copy
   - KEEP: same UI layout and styling
   ====================================================================== */

"use client";

import { useI18n } from "@/i18n/LanguageProvider";
import { RoomControlFloorLegend } from "../floorplan/RoomControlFloorLegend";
import { RoomControlFloorPlan } from "../floorplan/RoomControlFloorPlan";
import type { RoomItem } from "../types";

type RoomControlFloorPlanSectionProps = {
  rooms: RoomItem[];
};

export function RoomControlFloorPlanSection({
  rooms,
}: RoomControlFloorPlanSectionProps) {
  const { t } = useI18n();

  return (
    <section className="overflow-hidden rounded-[26px] border border-neutral-200 bg-[linear-gradient(180deg,#ffffff_0%,#fcfcfd_100%)] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_24px_rgba(16,24,40,0.04)]">
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 lg:px-5">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-neutral-900">
            {t("roomControl.floorPlan.title")}
          </h2>
          <p className="mt-0.5 text-[12px] text-neutral-500">
            {t("roomControl.floorPlan.subtitle")}
          </p>
        </div>

        <div className="ml-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          {t("roomControl.floorPlan.live")}
        </div>
      </div>

      <div className="px-3 pb-3 pt-3 lg:px-4 lg:pb-4 lg:pt-4">
        <div className="rounded-[22px] border border-neutral-200 bg-[linear-gradient(180deg,#fafbfc_0%,#f8fafc_100%)] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
          <RoomControlFloorPlan rooms={rooms} />
        </div>

        <div className="mt-2 border-t border-neutral-200 pt-2">
          <RoomControlFloorLegend />
        </div>
      </div>
    </section>
  );
}