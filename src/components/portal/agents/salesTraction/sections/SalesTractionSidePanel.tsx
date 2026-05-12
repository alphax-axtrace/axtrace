/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionSidePanel.tsx
   ====================================================================== */

import {
  getDormantItems,
  getDueItems,
} from "../selectors";

import type {
  MovementAction,
  MovementPulse,
  MovementPulseFilter,
  SalesTractionItem,
} from "../types";

type SalesTractionSidePanelProps = {
  items: SalesTractionItem[];
  pulse: MovementPulse;
  selectedPulseFilter: MovementPulseFilter;
  t: (key: string) => string;
  onPulseFilterChange: (filter: MovementPulseFilter) => void;
  onMove: (id: string, action: MovementAction) => void;
};

type PulseCardProps = {
  active: boolean;
  count: number;
  label: string;
  className: string;
  countClassName: string;
  labelClassName: string;
  onClick: () => void;
};

function PulseCard({
  active,
  count,
  label,
  className,
  countClassName,
  labelClassName,
  onClick,
}: PulseCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "rounded-[14px] p-2 text-center transition",
        "hover:scale-[1.02] hover:shadow-sm",
        active
          ? "ring-2 ring-[#2563eb] ring-offset-2"
          : "ring-1 ring-transparent",
        className,
      ].join(" ")}
    >
      <div className={`text-[18px] font-bold ${countClassName}`}>
        {count}
      </div>
      <div className={`text-[10px] font-medium ${labelClassName}`}>
        {label}
      </div>
    </button>
  );
}

export default function SalesTractionSidePanel({
  items,
  pulse,
  selectedPulseFilter,
  t,
  onPulseFilterChange,
  onMove,
}: SalesTractionSidePanelProps) {
  const dueItems = getDueItems(items);
  const dormantItems = getDormantItems(items);

  function togglePulseFilter(filter: MovementPulseFilter): void {
    onPulseFilterChange(
      selectedPulseFilter === filter ? "all" : filter,
    );
  }

  return (
    <aside className="space-y-3">
      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[14px] font-semibold text-[#0f172a]">
            {t("salesTraction.movementPulse")}
          </div>

          {selectedPulseFilter !== "all" ? (
            <button
              type="button"
              onClick={() => onPulseFilterChange("all")}
              className="rounded-full bg-[#f1f5f9] px-2 py-1 text-[10px] font-semibold text-[#475569] transition hover:bg-[#e2e8f0]"
            >
              {t("salesTraction.clear")}
            </button>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <PulseCard
            active={selectedPulseFilter === "active"}
            count={pulse.active}
            label={t("salesTraction.active")}
            className="bg-emerald-50"
            countClassName="text-emerald-600"
            labelClassName="text-emerald-700"
            onClick={() => togglePulseFilter("active")}
          />

          <PulseCard
            active={selectedPulseFilter === "slowing"}
            count={pulse.slowing}
            label={t("salesTraction.slowing")}
            className="bg-amber-50"
            countClassName="text-amber-500"
            labelClassName="text-amber-700"
            onClick={() => togglePulseFilter("slowing")}
          />

          <PulseCard
            active={selectedPulseFilter === "dormant"}
            count={pulse.dormant}
            label={t("salesTraction.dormant")}
            className="bg-red-50"
            countClassName="text-red-600"
            labelClassName="text-red-700"
            onClick={() => togglePulseFilter("dormant")}
          />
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
                onClick={() => onMove(item.id, "follow_up")}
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
                onClick={() => onMove(item.id, "revive")}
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