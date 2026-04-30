"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type {
  ControlTowerDomain,
  ControlTowerResponse,
  MesOverviewResponse,
  MesTraceResponse,
} from "@/lib/controlTower/types";
import { useControlTowerData } from "../hooks/useControlTowerData";
import {
  PlantFilterTabs,
  type PlantFilter,
} from "./components/PlantFilterTabs";
import { ActionCards } from "./components/ActionCards";
import {
  TracePanel,
  type SelectedWorkCenter,
} from "./components/TracePanel";
import { WorkCenterRiskTable } from "./components/WorkCenterRiskTable";
import { MobileWorkCenterCards } from "./components/MobileWorkCenterCards";
import { ExecutiveSummaryBar } from "./components/ExecutiveSummaryBar";

type Props = {
  tenantId: string;
  domain?: ControlTowerDomain;
};

type TraceApiResponse = {
  ok: boolean;
  data?: MesTraceResponse;
  error?: string;
};

function isMesOverview(data: ControlTowerResponse): data is MesOverviewResponse {
  return data.domain === "mes" && data.action === "overview";
}

function isMesTrace(data: unknown): data is MesTraceResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as MesTraceResponse).domain === "mes" &&
    (data as MesTraceResponse).action === "trace"
  );
}

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString() : "0";
}

export function DomainControlTowerView({
  tenantId,
  domain = "mes",
}: Props) {
  const { t } = useI18n();

  const { data, loading, error, lastRefreshed, refresh } =
    useControlTowerData({ tenantId, domain });

  const [plantFilter, setPlantFilter] = useState<PlantFilter>("all");
  const [selected, setSelected] = useState<SelectedWorkCenter | null>(null);
  const [hasAutoSelected, setHasAutoSelected] = useState(false);
  const [traceData, setTraceData] = useState<MesTraceResponse | null>(null);
  const [traceLoading, setTraceLoading] = useState(false);
  const [traceError, setTraceError] = useState<string | null>(null);

  const sortedWorkCenters = useMemo(() => {
    if (!data || !isMesOverview(data)) return [];

    return [...data.workCenters]
      .filter((row) => plantFilter === "all" || row.plantId === plantFilter)
      .sort((a, b) => b.ngRatePct - a.ngRatePct);
  }, [data, plantFilter]);

const filteredActions = useMemo(() => {
  if (!data || !isMesOverview(data)) return [];

  return data.actions.filter(
    (action) => plantFilter === "all" || action.plantId === plantFilter
  );
}, [data, plantFilter]);

const filteredKpis = useMemo(() => {
  if (!data || !isMesOverview(data)) return null;

  if (plantFilter === "all") return data.kpis;

  const plantKpis = data.kpisByPlant[plantFilter];

  const latestFromWorkCenters =
    data.workCenters
      .filter((row) => row.plantId === plantFilter)
      .map((row) => row.latestReportTime)
      .filter(Boolean)
      .sort()
      .at(-1) ?? "";

  return {
    activePlants: plantKpis?.activePlants ?? 0,
    reportCount: plantKpis?.reportCount ?? 0,
    outputQty: plantKpis?.outputQty ?? 0,
    okQty: plantKpis?.okQty ?? 0,
    ngQty: plantKpis?.ngQty ?? 0,
    qualityRatePct: plantKpis?.qualityRatePct ?? 0,
    latestReportTime: plantKpis?.latestReportTime || latestFromWorkCenters,
  };
}, [data, plantFilter]);

useEffect(() => {
  if (hasAutoSelected) return;
  if (sortedWorkCenters.length === 0) return;

  const first = sortedWorkCenters[0];

  setSelected({
    plantId: first.plantId,
    workCenterCode: first.workCenterCode,
  });

  setHasAutoSelected(true);
}, [sortedWorkCenters, hasAutoSelected]);

  useEffect(() => {
    if (!selected) return;

    const selectedWorkCenter = selected;
    let cancelled = false;

    async function loadTrace() {
      try {
        setTraceLoading(true);
        setTraceError(null);

        const res = await fetch("/api/control-tower/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tenantId,
            domain,
            action: "trace",
            filters: {
              plantId: selectedWorkCenter.plantId,
              workCenterCode: selectedWorkCenter.workCenterCode,
            },
          }),
        });

        const json = (await res.json()) as TraceApiResponse;

        if (!json.ok || !json.data || !isMesTrace(json.data)) {
          throw new Error(json.error || "trace_fetch_failed");
        }

        if (!cancelled) {
          setTraceData(json.data);
        }
      } catch (err) {
        if (!cancelled) {
          setTraceError(err instanceof Error ? err.message : "trace_error");
          setTraceData(null);
        }
      } finally {
        if (!cancelled) {
          setTraceLoading(false);
        }
      }
    }

    loadTrace();

    return () => {
      cancelled = true;
    };
  }, [selected, tenantId, domain]);

  if (loading) {
    return (
      <div className="p-4 text-sm text-slate-500">
        {t("controlTower.loading")}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-red-600">
        {t("controlTower.error")}: {error}
      </div>
    );
  }

  if (!data || !isMesOverview(data)) {
    return (
      <div className="p-4 text-sm text-slate-500">
        {t("controlTower.empty")}
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 w-full overflow-auto bg-gradient-to-br from-[#f8fbff] via-[#f3f7ff] to-[#eef4ff] text-[#0f172a]">
      <div className="mx-auto w-full max-w-[1920px] px-2 pb-3 pt-2 sm:px-3 md:px-4 xl:px-5">
        <div className="space-y-3 md:space-y-4">
          <section className="rounded-[16px] border border-[rgba(148,163,184,0.12)] bg-white/95 px-3 py-2 shadow-sm">
<ExecutiveSummaryBar
  plantFilter={plantFilter}
  kpis={filteredKpis}
  workCenters={sortedWorkCenters}
  lastRefreshed={lastRefreshed}
  t={t}
  onRefresh={refresh}
/>

<div className="mt-3 grid grid-cols-1 gap-2 text-[12px] text-slate-600 sm:grid-cols-2 xl:grid-cols-4">
  <InfoLine
    label="Data Coverage"
    value={`${filteredKpis?.reportCount ?? data.freshness.reportCount} MES reports`}
  />

  <InfoLine
    label="Latest MES Report"
    value={
      filteredKpis?.latestReportTime ||
      sortedWorkCenters
        .map((row) => row.latestReportTime)
        .filter(Boolean)
        .sort()
        .at(-1) ||
      data.freshness.latestReportTime ||
      "-"
    }
  />

  <InfoLine
    label="Selected Plant"
    value={plantFilter === "all" ? "All Plants" : plantFilter}
  />

  <InfoLine
    label="Last Refresh"
    value={lastRefreshed ?? "-"}
  />
</div>
          </section>

          <section className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            <KpiCard
              label={t("controlTower.kpi.activePlants")}
              value={String(filteredKpis?.activePlants ?? 0)}
            />
            <KpiCard
              label={t("controlTower.kpi.reportCount")}
              value={formatNumber(filteredKpis?.reportCount ?? 0)}
            />
            <KpiCard
              label={t("controlTower.kpi.qualityRate")}
              value={`${filteredKpis?.qualityRatePct.toFixed(2)}%`}
            />
            <KpiCard
              label={t("controlTower.kpi.latestReportTime")}
              value={filteredKpis?.latestReportTime || "-"}
              compact
            />
          </section>

          <section className="rounded-[16px] border border-[rgba(148,163,184,0.12)] bg-white/95 px-3 py-2 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[16px] font-bold">
                {t("controlTower.actions.title")}
              </h2>

<PlantFilterTabs
  value={plantFilter}
  onChange={setPlantFilter}
  t={t}
/>
            </div>

<ActionCards actions={filteredActions} t={t} />
          </section>

          <section className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(460px,0.85fr)]">
            <div className="rounded-[20px] border border-[rgba(148,163,184,0.14)] bg-white/95 p-3 shadow-[0_12px_28px_rgba(15,23,42,0.06)] sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[16px] font-bold">
                  {t("controlTower.table.title")}
                </h2>
                <PlantFilterTabs
                  value={plantFilter}
                  onChange={setPlantFilter}
                  t={t}
                />
              </div>

<MobileWorkCenterCards
  rows={sortedWorkCenters}
  selected={selected}
  traceData={traceData}
  traceLoading={traceLoading}
  traceError={traceError}
  onSelect={setSelected}
  t={t}
/>

<WorkCenterRiskTable
  rows={sortedWorkCenters}
  selected={selected}
  onSelect={setSelected}
  t={t}
/>
            </div>

<div className="hidden md:block">
  <TracePanel
    traceData={traceData}
    traceLoading={traceLoading}
    traceError={traceError}
    selected={selected}
    onClearSelected={() => setSelected(null)}
    t={t}
  />
</div>
          </section>
        </div>
      </div>
    </div>
  );
}


function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      {label}: <span className="font-semibold text-slate-900">{value}</span>
    </div>
  );
}

function KpiCard({
  label,
  value,
  compact = false,
}: {
  label: string;
  value: string;
  compact?: boolean;
}) {
  return (
    <div className="rounded-[14px] border border-[rgba(148,163,184,0.12)] bg-white/95 px-3 py-2 shadow-sm">
      <div className="text-[11px] text-slate-500 sm:text-xs">{label}</div>
      <div
        className={
          compact
? "mt-0.5 text-[12px] font-bold sm:text-[13px]"
: "mt-0.5 text-lg font-bold sm:text-xl"
        }
      >
        {value}
      </div>
    </div>
  );
}
