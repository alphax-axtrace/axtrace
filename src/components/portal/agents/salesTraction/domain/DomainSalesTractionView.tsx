"use client";

/* ======================================================================
   src/components/portal/agents/salesTraction/domain/DomainSalesTractionView.tsx
   ====================================================================== */

import { useI18n } from "@/i18n/LanguageProvider";

import { useSalesTractionData } from "../hooks/useSalesTractionData";

import SalesTractionMovementFeed from "../sections/SalesTractionMovementFeed";
import SalesTractionSidePanel from "../sections/SalesTractionSidePanel";

export default function DomainSalesTractionView() {
  const { t } = useI18n();

const {
  data,
  lastAction,
  selectedScopeId,
  setSelectedScopeId,
  selectedPulseFilter,
  setSelectedPulseFilter,

  searchQuery,
  setSearchQuery,

  industryFilter,
  setIndustryFilter,
  industryOptions,

  buildingFilter,
  setBuildingFilter,
  buildingOptions,

  focusFilter,
  setFocusFilter,
  focusOptions,

  moveConversation,
  loading,
  loadingMore,
  error,
  refresh,
} = useSalesTractionData();

  return (
    <div className="h-full min-h-0 w-full overflow-auto bg-[#f6f8fc] text-[#0f172a]">
      <div className="mx-auto w-full max-w-none px-2 pb-3 pt-2 sm:px-3 xl:px-4">
        <header className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">


          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            <div className="shrink-0">


              <select
                value={selectedScopeId}
                onChange={(event) =>
                  setSelectedScopeId(event.target.value)
                }
                className="h-9 min-w-[190px] rounded-full border border-[rgba(148,163,184,0.32)] bg-white px-3 text-[13px] font-semibold text-[#0f172a] shadow-sm outline-none transition hover:border-[#2563eb]"
              >
                {data.scopes.map(
                  (scope: { id: string; label: string }) => (
                    <option key={scope.id} value={scope.id}>
                      {scope.label}
                    </option>
                  ),
                )}
              </select>
            </div>

            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="h-9 rounded-full border border-[rgba(148,163,184,0.28)] bg-white px-4 text-[12px] font-semibold text-[#0f172a] shadow-sm transition hover:border-[#2563eb] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? t("salesTraction.refreshing")
                : t("salesTraction.refresh")}
            </button>
          </div>
        </header>

        {lastAction ? (
          <div className="mb-3 rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800 shadow-[0_8px_18px_rgba(15,23,42,0.035)]">
            {lastAction}
          </div>
        ) : null}

        {error ? (
          <div className="mb-3 rounded-[18px] border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700 shadow-[0_8px_18px_rgba(15,23,42,0.035)]">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white px-5 py-10 text-center text-[14px] font-medium text-[#64748b] shadow-[0_18px_40px_rgba(15,23,42,0.04)]">
            {t("salesTraction.loadingAccounts")}
          </div>
        ) : (
          <>
<section className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_260px]">
  <div className="min-w-0">
<SalesTractionMovementFeed
  items={data.items}
  t={t}
  searchQuery={searchQuery}
  onSearchQueryChange={setSearchQuery}
  industryFilter={industryFilter}
  onIndustryFilterChange={setIndustryFilter}
  industryOptions={industryOptions}
  buildingFilter={buildingFilter}
  onBuildingFilterChange={setBuildingFilter}
  buildingOptions={buildingOptions}
  focusFilter={focusFilter}
  onFocusFilterChange={setFocusFilter}
  focusOptions={focusOptions}
onMove={(id, action) =>
  moveConversation({
    id,
    action,
  })
}
/>
  </div>

  <div className="hidden min-w-0 xl:block">
    <SalesTractionSidePanel
      items={data.items}
      pulse={data.pulse}
      selectedPulseFilter={selectedPulseFilter}
      t={t}
      onPulseFilterChange={setSelectedPulseFilter}
      onMove={(id, action) =>
        moveConversation({
          id,
          action,
        })
      }
    />
  </div>
</section>

{loadingMore ? (
  <div className="mt-4 rounded-full bg-white px-4 py-3 text-center text-[12px] font-semibold text-[#64748b] shadow-sm">
    {t("salesTraction.loading")}
  </div>
) : null}
          </>
        )}
      </div>
    </div>
  );
}