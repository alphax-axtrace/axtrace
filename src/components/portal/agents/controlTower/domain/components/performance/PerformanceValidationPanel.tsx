"use client";

import { useMemo, useState } from "react";
import type {
  ControlTowerDomain,
  MoPerformanceRiskRow,
} from "@/lib/controlTower/types";
import { axPanelClass } from "@/components/shared/ui/axResponsive";
import type { PlantFilter } from "../PlantFilterTabs";
import { PlantFilterTabs } from "../PlantFilterTabs";
import { usePerformanceValidationData } from "../../../hooks/usePerformanceValidationData";
import { usePerformanceTrace } from "../../../hooks/usePerformanceTrace";
import { PerformanceOverviewCards } from "./PerformanceOverviewCards";
import { MoPerformanceRiskTable } from "./MoPerformanceRiskTable";
import { MobilePerformanceCards } from "./MobilePerformanceCards";
import { PerformanceTracePanel } from "./PerformanceTracePanel";

type Props = {
  tenantId: string;
  domain?: ControlTowerDomain;
  plantFilter: PlantFilter;
  onPlantFilterChange: (value: PlantFilter) => void;
  t: (key: string) => string;
};

export function PerformanceValidationPanel({
  tenantId,
  domain = "mes",
  plantFilter,
  onPlantFilterChange,
  t,
}: Props) {
  const [selectedRow, setSelectedRow] = useState<MoPerformanceRiskRow | null>(
    null,
  );

  const { overview, risk, loading, error, lastRefreshed, refresh } =
    usePerformanceValidationData({
      tenantId,
      domain,
      plantFilter,
    });

  const {
    trace,
    loading: traceLoading,
    error: traceError,
    loadTrace,
    clear,
  } = usePerformanceTrace({
    tenantId,
    domain,
  });

  const overviewRow = overview?.items[0] ?? null;
  const riskRows = risk?.items ?? [];

  const plantOptions = useMemo(() => {
    const plants = new Set<string>();

    for (const row of riskRows) {
      if (row.plant) plants.add(row.plant);
    }

    for (const row of overview?.items ?? []) {
      if (row.plant) plants.add(row.plant);
    }

    return [
      {
        value: "all",
        label: t("controlTower.plantFilterAll"),
      },
      ...Array.from(plants)
        .sort()
        .map((plant) => ({
          value: plant,
          label: plant,
        })),
    ];
  }, [overview?.items, riskRows, t]);

  function handleSelect(row: MoPerformanceRiskRow) {
    setSelectedRow(row);
    void loadTrace({
      moCode: row.moCode,
      plantId: row.plant,
    });
  }

  function handleClearSelected() {
    setSelectedRow(null);
    clear();
  }

  return (
    <div className="space-y-3">
      <section className={`${axPanelClass} p-3 sm:p-4`}>
        <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-amber-700">
              {t("controlTower.performance.reviewRequired")}
            </div>

            <h2 className="mt-3 text-[20px] font-black text-slate-950">
              {t("controlTower.performance.performanceValidation")}
            </h2>

            <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600">
              {t("controlTower.performance.systemDefaultMappingDescription")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PlantFilterTabs
              value={plantFilter}
              onChange={onPlantFilterChange}
              plants={plantOptions}
              t={t}
            />

            <button
              type="button"
              onClick={refresh}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              {t("controlTower.performance.refreshPerformance")}
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-500 md:grid-cols-3">
          <div>
            {t("controlTower.lastRefresh")}:{" "}
            <span className="font-bold text-slate-800">
              {lastRefreshed ?? "-"}
            </span>
          </div>
          <div>
            {t("controlTower.performance.mappingStatus")}:{" "}
            <span className="font-bold text-amber-700">
              {overviewRow?.mappingStatus ||
                t("controlTower.performance.reviewRequired")}
            </span>
          </div>
          <div>{t("controlTower.performance.notOfficialOee")}</div>
        </div>
      </section>

      {loading ? (
        <div className="p-4 text-sm text-slate-500">
          {t("controlTower.loading")}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {!loading && !error ? (
        <>
          <PerformanceOverviewCards overview={overviewRow} t={t} />
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_800px] xl:items-start">
            <div className="min-w-0">
              <section className={`${axPanelClass} p-3 sm:p-4`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[16px] font-black text-slate-950">
                    {t("controlTower.performance.moRiskTable")}
                  </h2>
                  <div className="text-xs font-semibold text-slate-500">
                    {riskRows.length.toLocaleString()}{" "}
                    {t("controlTower.performance.mo")}
                  </div>
                </div>

                {riskRows.length === 0 ? (
                  <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-sm text-slate-500">
                    {t("controlTower.performance.noPerformanceData")}
                  </div>
                ) : (
                  <>
                    <MobilePerformanceCards
                      rows={riskRows}
                      selectedMoCode={selectedRow?.moCode ?? null}
                      onSelect={handleSelect}
                      t={t}
                    />

                    <div className="mt-3">
                      <MoPerformanceRiskTable
                        rows={riskRows}
                        selectedMoCode={selectedRow?.moCode ?? null}
                        onSelect={handleSelect}
                        t={t}
                      />
                    </div>
                  </>
                )}
              </section>
            </div>

            <aside className="hidden min-w-0 xl:block">
              <PerformanceTracePanel
                trace={trace}
                loading={traceLoading}
                error={traceError}
                selectedMoCode={selectedRow?.moCode ?? null}
                onClearSelected={handleClearSelected}
                t={t}
              />
            </aside>
          </div>
        </>
      ) : null}
    </div>
  );
}
