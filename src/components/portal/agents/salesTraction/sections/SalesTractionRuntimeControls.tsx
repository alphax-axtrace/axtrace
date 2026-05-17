"use client";

/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionRuntimeControls.tsx

   PURPOSE

   Sticky operational runtime controls for Sales Traction.

   RESPONSIBILITIES

   - scope selector
   - refresh
   - search
   - movement pulse
   - industry filter
   - building filter
   - focus filter

   IMPORTANT

   Mobile-first.
   Operational-first.
   Compact sticky controls only.

   DO NOT render movement cards here.
   ====================================================================== */
import type { MovementPulseFilter } from "../types";
type FilterOption = {
  value: string;
  label: string;
};

type ScopeOption = {
  id: string;
  label: string;
};

type PulseData = {
  active: number;
  slowing: number;
  dormant: number;
};

type SalesTractionRuntimeControlsProps = {
  t: (
    key: string,
    vars?: Record<string, string | number>,
  ) => string;

  selectedScopeId: string;
  onSelectedScopeIdChange: (
    value: string,
  ) => void;
  scopeOptions: ScopeOption[];

  loading: boolean;
  onRefresh: () => void;

  searchQuery: string;
  onSearchQueryChange: (
    value: string,
  ) => void;

  industryFilter: string;
  onIndustryFilterChange: (
    value: string,
  ) => void;
  industryOptions: FilterOption[];

  buildingFilter: string;
  onBuildingFilterChange: (
    value: string,
  ) => void;
  buildingOptions: FilterOption[];

  focusFilter: string;
  onFocusFilterChange: (
    value: string,
  ) => void;
  focusOptions: FilterOption[];

  pulse: PulseData;

selectedPulseFilter: MovementPulseFilter;
onPulseFilterChange: (value: MovementPulseFilter) => void;

  totalCount: number;

  lastAction?: string | null;
  error?: string | null;
};

export default function SalesTractionRuntimeControls({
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

  pulse,

  selectedPulseFilter,
  onPulseFilterChange,

  totalCount,

  lastAction,
  error,
}: SalesTractionRuntimeControlsProps) {
  return (
    <div className="sticky top-0 z-30 block shrink-0 border-b border-slate-200/70 bg-[#f6f8fc]/95 px-2 pb-2 pt-2 backdrop-blur sm:px-3 lg:hidden">
      <div className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white px-3 py-2 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        {/* Scope + Refresh */}
        <div className="flex items-center gap-2">
          <select
            value={selectedScopeId}
            onChange={(event) =>
              onSelectedScopeIdChange(
                event.target.value,
              )
            }
            className="h-9 min-w-0 flex-1 rounded-full border border-[rgba(148,163,184,0.32)] bg-white px-3 text-[12px] font-semibold text-[#0f172a] shadow-sm outline-none transition hover:border-[#2563eb]"
          >
            {scopeOptions.map((scope) => (
              <option
                key={scope.id}
                value={scope.id}
              >
                {scope.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="h-9 shrink-0 rounded-full border border-[rgba(148,163,184,0.28)] bg-white px-4 text-[12px] font-semibold text-[#0f172a] shadow-sm transition hover:border-[#2563eb] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? t(
                  "salesTraction.refreshing",
                )
              : t(
                  "salesTraction.refresh",
                )}
          </button>
        </div>

        {/* Search */}
        <div className="mt-2 relative">
          <input
            value={searchQuery}
            onChange={(event) =>
              onSearchQueryChange(
                event.target.value,
              )
            }
            placeholder={t(
              "salesTraction.searchPlaceholder",
            )}
            className="h-10 w-full rounded-[14px] border border-[#dbe3ef] bg-[#f8fafc] pl-4 pr-11 text-[13px] font-semibold text-[#0f172a] outline-none transition placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:bg-white"
          />

          {searchQuery ? (
            <button
              type="button"
              onClick={() =>
                onSearchQueryChange("")
              }
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[15px] font-bold text-[#64748b] transition hover:bg-[#e2e8f0] hover:text-[#0f172a]"
            >
              ×
            </button>
          ) : null}
        </div>

        {/* Pulse */}
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() =>
              onPulseFilterChange("all")
            }
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm ${
              selectedPulseFilter ===
              "all"
                ? "bg-[#0f172a] text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {t("salesTraction.pulseAll")} {totalCount}
          </button>

          <button
            type="button"
            onClick={() =>
              onPulseFilterChange(
                "active",
              )
            }
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm ${
              selectedPulseFilter ===
              "active"
                ? "bg-emerald-600 text-white"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {t("salesTraction.pulseActive")} {pulse.active}
          </button>

          <button
            type="button"
            onClick={() =>
              onPulseFilterChange(
                "slowing",
              )
            }
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm ${
              selectedPulseFilter ===
              "slowing"
                ? "bg-amber-500 text-white"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {t("salesTraction.pulseSlowing")} {pulse.slowing}
          </button>

          <button
            type="button"
            onClick={() =>
              onPulseFilterChange(
                "dormant",
              )
            }
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm ${
              selectedPulseFilter ===
              "dormant"
                ? "bg-slate-700 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {t("salesTraction.pulseDormant")} {pulse.dormant}
          </button>
        </div>

        {/* Filters */}
        <div className="mt-2 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
          <select
            value={industryFilter}
            onChange={(event) =>
              onIndustryFilterChange(
                event.target.value,
              )
            }
            className="h-9 min-w-[150px] flex-1 rounded-full border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white sm:min-w-0"
          >
            {industryOptions.map(
              (option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ),
            )}
          </select>

          <select
            value={buildingFilter}
            onChange={(event) =>
              onBuildingFilterChange(
                event.target.value,
              )
            }
            className="h-9 min-w-[145px] flex-1 rounded-full border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white sm:min-w-0"
          >
            {buildingOptions.map(
              (option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ),
            )}
          </select>

          <select
            value={focusFilter}
            onChange={(event) =>
              onFocusFilterChange(
                event.target.value,
              )
            }
            className="h-9 min-w-[135px] flex-1 rounded-full border border-[#dbe3ef] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0f172a] outline-none focus:border-[#2563eb] focus:bg-white sm:min-w-0"
          >
            {focusOptions.map(
              (option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ),
            )}
          </select>
        </div>

        {/* Success */}
        {lastAction ? (
          <div className="mt-2 rounded-[14px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700">
            {lastAction}
          </div>
        ) : null}

        {/* Error */}
        {error ? (
          <div className="mt-2 rounded-[14px] border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
            {error}
          </div>
        ) : null}
      </div>
    </div>
  );
}