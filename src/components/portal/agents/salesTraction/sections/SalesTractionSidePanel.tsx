/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionSidePanel.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-11
   - ADD: Sales Traction compact side panel
   - ADD: tiny movement pulse, due-now, revive, Monday review
   - KEEP: secondary visibility only, no dashboard-first layout
   - KEEP: strict typing
   - KEEP: no any
   ====================================================================== */

import {
  getDormantItems,
  getDueItems,
} from "../selectors";

import type {
  MovementAction,
  MovementPulse,
  SalesTractionItem,
} from "../types";

type SalesTractionSidePanelProps = {
  items: SalesTractionItem[];

  pulse: MovementPulse;

  t: (key: string) => string;

  onMove: (
    id: string,
    action: MovementAction,
  ) => void;
};

export default function SalesTractionSidePanel({
  items,
  pulse,
  t,
  onMove,
}: SalesTractionSidePanelProps) {
  const dueItems = getDueItems(items);
  const dormantItems = getDormantItems(items);

  return (
    <aside className="space-y-3">
      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="text-[14px] font-semibold text-[#0f172a]">
          {t("salesTraction.movementPulse")}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-[14px] bg-emerald-50 p-2 text-center">
            <div className="text-[18px] font-bold text-emerald-600">
              {pulse.active}
            </div>
            <div className="text-[10px] font-medium text-emerald-700">
              {t("salesTraction.active")}
            </div>
          </div>

          <div className="rounded-[14px] bg-amber-50 p-2 text-center">
            <div className="text-[18px] font-bold text-amber-500">
              {pulse.slowing}
            </div>
            <div className="text-[10px] font-medium text-amber-700">
              {t("salesTraction.slowing")}
            </div>
          </div>

          <div className="rounded-[14px] bg-red-50 p-2 text-center">
            <div className="text-[18px] font-bold text-red-600">
              {pulse.dormant}
            </div>
            <div className="text-[10px] font-medium text-red-700">
              {t("salesTraction.dormant")}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="text-[14px] font-semibold text-[#0f172a]">
          {t("salesTraction.dueNow")}
        </div>
        <div className="mt-1 text-[12px] text-[#64748b]">
          {t("salesTraction.dueNowSubtitle")}
        </div>

        <div className="mt-3 space-y-2">
          {dueItems.length === 0 ? (
            <div className="rounded-[14px] bg-[#f8fafc] p-3 text-[12px] text-[#64748b]">
              {t("salesTraction.noDueNow")}
            </div>
          ) : (
            dueItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onMove(item.id, "follow_up")
                }
                className="w-full rounded-[14px] border border-amber-100 bg-amber-50 p-3 text-left transition hover:border-amber-300"
              >
                <div className="truncate text-[13px] font-semibold text-[#0f172a]">
                  {item.company}
                </div>
                <div className="mt-1 line-clamp-2 text-[12px] text-amber-700">
                  {item.suggestedNextMove}
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="text-[14px] font-semibold text-[#0f172a]">
          {t("salesTraction.revive")}
        </div>
        <div className="mt-1 text-[12px] text-[#64748b]">
          {t("salesTraction.reviveSubtitle")}
        </div>

        <div className="mt-3 space-y-2">
          {dormantItems.length === 0 ? (
            <div className="rounded-[14px] bg-[#f8fafc] p-3 text-[12px] text-[#64748b]">
              {t("salesTraction.noDormant")}
            </div>
          ) : (
            dormantItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onMove(item.id, "revive")
                }
                className="w-full rounded-[14px] border border-purple-100 bg-purple-50 p-3 text-left transition hover:border-purple-300"
              >
                <div className="truncate text-[13px] font-semibold text-[#0f172a]">
                  {item.company}
                </div>
                <div className="mt-1 text-[12px] text-purple-700">
                  {item.daysSinceMovement}{" "}
                  {t("salesTraction.daysWithoutMovement")}
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="text-[14px] font-semibold text-[#0f172a]">
          {t("salesTraction.mondayReview")}
        </div>
        <div className="mt-1 text-[12px] text-[#64748b]">
          {t("salesTraction.mondayReviewTime")}
        </div>

        <div className="mt-3 space-y-2 text-[12px] text-[#334155]">
          <div className="rounded-[14px] bg-[#f8fafc] p-3">
            {t("salesTraction.mondayReviewPulse")}
          </div>
          <div className="rounded-[14px] bg-[#f8fafc] p-3">
            {t("salesTraction.mondayReviewMovement")}
          </div>
          <div className="rounded-[14px] bg-[#f8fafc] p-3">
            {t("salesTraction.mondayReviewRnd")}
          </div>
        </div>
      </section>
    </aside>
  );
}