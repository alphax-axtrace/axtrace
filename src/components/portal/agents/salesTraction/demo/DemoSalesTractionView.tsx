"use client";

/* ======================================================================
   src/components/portal/agents/salesTraction/demo/DemoSalesTractionView.tsx
   ====================================================================== */

import { useI18n } from "@/i18n/LanguageProvider";

import { useDemoSalesTractionData } from "./useDemoSalesTractionData";

import SalesTractionMovementFeed from "../sections/SalesTractionMovementFeed";
import SalesTractionSidePanel from "../sections/SalesTractionSidePanel";

import type {
  MovementAction,
  SalesTractionScope,
} from "../types";

export default function DemoSalesTractionView() {
  const { t } = useI18n();

  const {
    data,
    lastAction,
    selectedScopeId,
    setSelectedScopeId,
    selectedPulseFilter,
    setSelectedPulseFilter,
    moveConversation,
  } = useDemoSalesTractionData();

  return (
    <div className="h-full min-h-0 w-full overflow-auto bg-[#f6f8fc] text-[#0f172a]">
      <div className="mx-auto w-full max-w-[1600px] px-2 pb-4 pt-2 sm:px-3 md:px-4 xl:px-5">
        <header className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#2563eb]">
              {t("salesTraction.breadcrumb")}
            </div>

            <h1 className="mt-1 text-[24px] font-bold tracking-tight text-[#0f172a] sm:text-[30px]">
              {t("salesTraction.title")}
            </h1>

            <p className="mt-1 text-[13px] text-[#64748b] sm:text-[14px]">
              {t("salesTraction.subtitle")}
            </p>
          </div>

          <div className="shrink-0">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#64748b]">
              {t("salesTraction.scope")}
            </label>

            <select
              value={selectedScopeId}
              onChange={(event) =>
                setSelectedScopeId(event.target.value)
              }
              className="h-9 min-w-[190px] rounded-full border border-[rgba(148,163,184,0.32)] bg-white px-3 text-[13px] font-semibold text-[#0f172a] shadow-sm outline-none transition hover:border-[#2563eb]"
            >
              {data.scopes.map(
                (
                  scope: SalesTractionScope,
                ) => (
                  <option
                    key={scope.id}
                    value={scope.id}
                  >
                    {scope.label}
                  </option>
                ),
              )}
            </select>
          </div>
        </header>

        {lastAction ? (
          <div className="mb-3 rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800 shadow-[0_8px_18px_rgba(15,23,42,0.035)]">
            {lastAction}
          </div>
        ) : null}

<section className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
  <div className="min-w-0 xl:order-2">
    <SalesTractionSidePanel
      items={data.items}
      pulse={data.pulse}
      selectedPulseFilter={selectedPulseFilter}
      t={t}
      onPulseFilterChange={setSelectedPulseFilter}
      onMove={(
        id: string,
        action: MovementAction,
      ) =>
        moveConversation({
          id,
          action,
        })
      }
    />
  </div>

  <div className="min-w-0 xl:order-1">
<SalesTractionMovementFeed
  items={data.items}
  t={t}
  selectedScopeId={selectedScopeId}
  onSelectedScopeIdChange={setSelectedScopeId}
  scopeOptions={data.scopes}
  loading={false}
  onRefresh={() => {}}
  searchQuery=""
  onSearchQueryChange={() => {}}
  industryFilter="all"
  onIndustryFilterChange={() => {}}
  industryOptions={[
    {
      value: "all",
      label: t("salesTraction.allIndustries"),
    },
  ]}
  buildingFilter="all"
  onBuildingFilterChange={() => {}}
  buildingOptions={[
    {
      value: "all",
      label: t("salesTraction.allBuildings"),
    },
  ]}
  focusFilter="all"
  onFocusFilterChange={() => {}}
  focusOptions={[
    {
      value: "all",
      label: t("salesTraction.allFocus"),
    },
  ]}
  onSelect={() => {}}
  onMove={(id, action) =>
    moveConversation({
      id,
      action,
    })
  }
/>
  </div>
</section>
      </div>
    </div>
  );
}