/* ======================================================================
   src/components/portal/agents/roomControl/floorplan/RoomControlFloorLegend.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Polished legend for Room Control floor plan.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: floor plan legend
   - KEEP: strict typing
   - KEEP: no any

   2026-04-12
   - FIX: remove hardcoded English labels (i18n leak)
   - REFINE: upgrade visual treatment for premium legend styling
   - KEEP: simple rendering contract
   ====================================================================== */

"use client";

import { useI18n } from "@/i18n/LanguageProvider";

type LegendItem = {
  key: string;
  label: string;
  dotClassName: string;
  ringClassName: string;
};

export function RoomControlFloorLegend() {
  const { t } = useI18n();

  const items: LegendItem[] = [
    {
      key: "available",
      label: t("roomControl.legend.available"),
      dotClassName: "bg-emerald-500",
      ringClassName: "ring-emerald-200/80",
    },
    {
      key: "reserved",
      label: t("roomControl.legend.reserved"),
      dotClassName: "bg-amber-500",
      ringClassName: "ring-amber-200/80",
    },
    {
      key: "occupied",
      label: t("roomControl.legend.occupied"),
      dotClassName: "bg-rose-500",
      ringClassName: "ring-rose-200/80",
    },
  ];

  return (
    <div className="mt-4 flex flex-wrap gap-2 sm:gap-3">
      {items.map((item) => (
        <div
          key={item.key}
          className="inline-flex items-center gap-2 rounded-full border border-black/5 bg-white/85 px-3 py-1.5 text-sm text-neutral-700 shadow-sm backdrop-blur-sm"
        >
          <span
            className={[
              "relative inline-flex h-3.5 w-3.5 rounded-full ring-4",
              item.dotClassName,
              item.ringClassName,
            ].join(" ")}
            aria-hidden="true"
          />
          <span className="font-medium">{item.label}</span>
        </div>
      ))}
    </div>
  );
}