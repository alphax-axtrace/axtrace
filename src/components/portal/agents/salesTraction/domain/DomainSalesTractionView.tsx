"use client";

import { useMemo, useState } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import { useSalesTractionData } from "../hooks/useSalesTractionData";

import SalesTractionCompanyDetails from "../sections/SalesTractionCompanyDetails";
import SalesTractionMovementFeed from "../sections/SalesTractionMovementFeed";
import SalesTractionRuntimeControls from "../sections/SalesTractionRuntimeControls";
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

const [selectedItemId, setSelectedItemId] =
  useState<string | null>(null);

const [detailsOpen, setDetailsOpen] =
  useState(false);

const selectedItem = useMemo(() => {
  if (data.items.length === 0) {
    return null;
  }

  if (!selectedItemId) {
    return data.items[0];
  }

  return (
    data.items.find(
      (item) => item.id === selectedItemId,
    ) ?? data.items[0]
  );
}, [data.items, selectedItemId]);
const handleMove = (
  id: string,
  action: Parameters<typeof moveConversation>[0]["action"],
) => {
  setSelectedItemId(id);

  moveConversation({
    id,
    action,
  });
};
  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-[#f6f8fc] text-[#0f172a]">
      <SalesTractionRuntimeControls
        t={t}
        selectedScopeId={selectedScopeId}
        onSelectedScopeIdChange={setSelectedScopeId}
        scopeOptions={data.scopes}
        loading={loading}
        onRefresh={refresh}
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
        pulse={data.pulse}
        selectedPulseFilter={selectedPulseFilter}
        onPulseFilterChange={setSelectedPulseFilter}
        totalCount={data.items.length}
        lastAction={lastAction}
        error={error}
      />

      <div className="mx-auto min-h-0 w-full max-w-none flex-1 px-2 pb-3 pt-3 sm:px-3 lg:px-4">
        {loading ? (
          <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white px-5 py-10 text-center text-[14px] font-medium text-[#64748b] shadow-[0_18px_40px_rgba(15,23,42,0.04)]">
            {t("salesTraction.loadingAccounts")}
          </div>
        ) : (
          <section className="grid h-full min-h-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_260px_340px]">
            <div className="min-h-0 min-w-0">
              <SalesTractionMovementFeed
                items={data.items}
                t={t}
                selectedScopeId={selectedScopeId}
                onSelectedScopeIdChange={setSelectedScopeId}
                scopeOptions={data.scopes}
                loading={loading}
                onRefresh={refresh}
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
                onSelect={(id: string) => {
                  setSelectedItemId(id);
                  setDetailsOpen(true);
                }}
                onMove={handleMove}
              />

              {loadingMore ? (
                <div className="mt-4 rounded-full bg-white px-4 py-3 text-center text-[12px] font-semibold text-[#64748b] shadow-sm">
                  {t("salesTraction.loading")}
                </div>
              ) : null}
            </div>

            <div className="hidden min-w-0 lg:block">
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

            <div className="hidden min-w-0 lg:block">
              <SalesTractionCompanyDetails
                item={selectedItem}
                t={t}
                open={detailsOpen}
                onClose={() => setDetailsOpen(false)}
                onMove={(id, action) =>
                  moveConversation({
                    id,
                    action,
                  })
                }
              />
            </div>
          </section>
        )}
      </div>

      <div className="lg:hidden">
        <SalesTractionCompanyDetails
          item={selectedItem}
          t={t}
          open={detailsOpen}
          onClose={() => setDetailsOpen(false)}
          onMove={(id, action) =>
            moveConversation({
              id,
              action,
            })
          }
        />
      </div>
    </div>
  );
}