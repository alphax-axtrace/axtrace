/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionMovementFeed.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-11
   - ADD: Sales Traction movement feed section
   - KEEP: movement-first runtime UX
   - KEEP: strict typing
   - KEEP: no any

   2026-05-16
   - ADD: mobile-safe search + clear button
   - ADD: industry / building / focus filters
   - FIX: responsive filter layout for field sales usage
   ====================================================================== */

import SalesTractionMovementCard from "./SalesTractionMovementCard";

import type {
  MovementAction,
  SalesTractionItem,
} from "../types";
type FilterOption = {
  value: string;
  label: string;
};
type SalesTractionMovementFeedProps = {
  items: SalesTractionItem[];
  t: (key: string) => string;

  searchQuery: string;
  onSearchQueryChange: (value: string) => void;

  industryFilter: string;
  onIndustryFilterChange: (value: string) => void;
  industryOptions: FilterOption[];

  buildingFilter: string;
  onBuildingFilterChange: (value: string) => void;
  buildingOptions: FilterOption[];

  focusFilter: string;
  onFocusFilterChange: (value: string) => void;
  focusOptions: FilterOption[];

  onMove: (
    id: string,
    action: MovementAction,
  ) => void;
};

export default function SalesTractionMovementFeed({
  items,
  t,
  searchQuery,
  onSearchQueryChange,
  industryFilter,
  onIndustryFilterChange,
  industryOptions,
  buildingFilter,
  onBuildingFilterChange,
  buildingOptions,
  focusFilter,
  onFocusFilterChange,
  focusOptions,
  onMove,
}: SalesTractionMovementFeedProps) {
  return (
    <section className="space-y-3">
      <div className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white px-3 py-3 shadow-[0_8px_18px_rgba(15,23,42,0.045)] sm:px-4">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-[#0f172a] sm:text-[16px]">
            {t("salesTraction.movementFeed")}
          </div>

          <div className="mt-0.5 text-[12px] text-[#64748b] sm:text-[13px]">
            {t("salesTraction.movementFeedSubtitle")}
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="relative min-w-0 flex-1">
            <input
              value={searchQuery}
              onChange={(event) =>
                onSearchQueryChange(event.target.value)
              }
              placeholder={t("salesTraction.searchPlaceholder")}
              className="h-11 w-full rounded-[14px] border border-[#dbe3ef] bg-[#f8fafc] pl-4 pr-11 text-[14px] font-semibold text-[#0f172a] outline-none transition placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:bg-white"
            />

            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchQueryChange("")}
                aria-label={t("salesTraction.clearSearch")}
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[15px] font-bold text-[#64748b] transition hover:bg-[#e2e8f0] hover:text-[#0f172a]"
              >
                ×
              </button>
            ) : null}
          </div>

          <div className="flex shrink-0 justify-end">
            <div className="rounded-full bg-[#f1f5f9] px-3 py-1 text-[11px] font-semibold text-[#475569]">
              {items.length}{" "}
              {t("salesTraction.conversations")}
            </div>
          </div>
        </div>

<div className="mt-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
  <select
    value={industryFilter}
    onChange={(event) =>
      onIndustryFilterChange(event.target.value)
    }
    className="h-9 min-w-[150px] flex-1 rounded-full border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white sm:h-10 sm:min-w-0 sm:rounded-[12px] sm:text-[13px]"
  >
{industryOptions.map((option) => (
  <option key={option.value} value={option.value}>
    {option.label}
  </option>
))}
  </select>

  <select
    value={buildingFilter}
    onChange={(event) =>
      onBuildingFilterChange(event.target.value)
    }
    className="h-9 min-w-[145px] flex-1 rounded-full border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white sm:h-10 sm:min-w-0 sm:rounded-[12px] sm:text-[13px]"
  >
{buildingOptions.map((option) => (
  <option key={option.value} value={option.value}>
    {option.label}
  </option>
))}
  </select>

  <select
    value={focusFilter}
    onChange={(event) =>
      onFocusFilterChange(event.target.value)
    }
    className="h-9 min-w-[135px] flex-1 rounded-full border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white sm:h-10 sm:min-w-0 sm:rounded-[12px] sm:text-[13px]"
  >
{focusOptions.map((option) => (
  <option key={option.value} value={option.value}>
    {option.label}
  </option>
))}
  </select>
</div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-6 text-center text-[13px] font-semibold text-[#64748b]">
          {t("salesTraction.noMatchingConversations")}
        </div>
      ) : (
        items.map((item) => (
          <SalesTractionMovementCard
            key={item.id}
            item={item}
            t={t}
            onMove={onMove}
          />
        ))
      )}
    </section>
  );
}