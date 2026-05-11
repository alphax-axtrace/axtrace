/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionMovementFeed.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-11
   - ADD: Sales Traction movement feed section
   - KEEP: movement-first runtime UX
   - KEEP: strict typing
   - KEEP: no any
   ====================================================================== */

import SalesTractionMovementCard from "./SalesTractionMovementCard";

import type {
  MovementAction,
  SalesTractionItem,
} from "../types";

type SalesTractionMovementFeedProps = {
  items: SalesTractionItem[];

  t: (key: string) => string;

  onMove: (
    id: string,
    action: MovementAction,
  ) => void;
};

export default function SalesTractionMovementFeed({
  items,
  t,
  onMove,
}: SalesTractionMovementFeedProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white px-4 py-3 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-[#0f172a] sm:text-[16px]">
            {t("salesTraction.movementFeed")}
          </div>

          <div className="mt-0.5 text-[12px] text-[#64748b] sm:text-[13px]">
            {t("salesTraction.movementFeedSubtitle")}
          </div>
        </div>

        <div className="shrink-0 rounded-full bg-[#f1f5f9] px-3 py-1 text-[11px] font-semibold text-[#475569]">
          {items.length}{" "}
          {t("salesTraction.conversations")}
        </div>
      </div>

      {items.map((item) => (
        <SalesTractionMovementCard
          key={item.id}
          item={item}
          t={t}
          onMove={onMove}
        />
      ))}
    </section>
  );
}