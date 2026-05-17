/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionMovementFeed.tsx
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

  t: (
    key: string,
    vars?: Record<string, string | number>,
  ) => string;
selectedScopeId: string;
onSelectedScopeIdChange: (
  value: string,
) => void;

scopeOptions: {
  id: string;
  label: string;
}[];

loading: boolean;
onRefresh: () => void;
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
  onSelect: (id: string) => void;
};


export default function SalesTractionMovementFeed({
  items,
  t,
  selectedScopeId,
  onSelectedScopeIdChange,
  scopeOptions,
  loading,
  onRefresh,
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
  onSelect,
}: SalesTractionMovementFeedProps) {
  return (
    <section className="space-y-3">
      <div className="hidden rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white px-3 py-3 shadow-[0_8px_18px_rgba(15,23,42,0.045)] sm:px-4 lg:block">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-[#0f172a] sm:text-[16px]">
            {t("salesTraction.movementFeed")}
          </div>

          <div className="mt-0.5 text-[12px] text-[#64748b] sm:text-[13px]">
            {t("salesTraction.movementFeedSubtitle")}
          </div>
        </div>
<div className="mt-3 grid grid-cols-[minmax(0,1fr)_220px_auto] gap-2">
  <div className="relative min-w-0">
    <input
      value={searchQuery}
      onChange={(event) => onSearchQueryChange(event.target.value)}
      placeholder={t("salesTraction.searchPlaceholder")}
      className="h-10 w-full rounded-[14px] border border-[#dbe3ef] bg-[#f8fafc] pl-4 pr-11 text-[13px] font-semibold text-[#0f172a] outline-none transition placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:bg-white"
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

  <select
    value={selectedScopeId}
    onChange={(event) => onSelectedScopeIdChange(event.target.value)}
    className="h-10 min-w-0 rounded-[14px] border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[13px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white"
  >
    {scopeOptions.map((scope) => (
      <option key={scope.id} value={scope.id}>
        {scope.label}
      </option>
    ))}
  </select>

  <button
    type="button"
    onClick={onRefresh}
    disabled={loading}
    className="h-10 shrink-0 rounded-full border border-[#dbe3ef] bg-white px-4 text-[12px] font-semibold text-[#0f172a] shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
  >
    {loading
      ? t("salesTraction.refreshing")
      : t("salesTraction.refresh")}
  </button>
</div>

<div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
  <select
    value={industryFilter}
    onChange={(event) => onIndustryFilterChange(event.target.value)}
    className="h-10 min-w-0 rounded-[12px] border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[13px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white"
  >
    {industryOptions.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>

  <select
    value={buildingFilter}
    onChange={(event) => onBuildingFilterChange(event.target.value)}
    className="h-10 min-w-0 rounded-[12px] border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[13px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white"
  >
    {buildingOptions.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>

  <select
    value={focusFilter}
    onChange={(event) => onFocusFilterChange(event.target.value)}
    className="h-10 min-w-0 rounded-[12px] border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[13px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white"
  >
    {focusOptions.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>

  <div className="flex h-10 items-center rounded-full bg-[#f1f5f9] px-3 text-[11px] font-semibold text-[#475569]">
    {items.length} {t("salesTraction.conversations")}
  </div>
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
  onSelect={onSelect}
/>
        ))
      )}
    </section>
  );
}