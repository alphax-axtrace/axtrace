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

type Props = {
  tenantId: string;
  domain?: ControlTowerDomain;
};

type SelectedWorkCenter = {
  plantId: string;
  workCenterCode: string;
};

type PlantFilter = "all" | "ATS" | "AOT";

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

function displayStatus(value: string, t: (key: string) => string): string {
  if (value === "complete") return t("controlTower.statusComplete");
  if (value === "partial") return t("controlTower.statusPartial");
  if (value === "delayed") return t("controlTower.statusDelayed");
  if (value === "reported") return t("controlTower.statusReported");
  return value || "-";
}

function ngRateClass(value: number): string {
  if (value >= 1) return "bg-red-50 text-red-700";
  if (value >= 0.05) return "bg-amber-50 text-amber-700";
  return "bg-slate-50 text-slate-600";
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
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-[20px] font-bold leading-tight sm:text-[22px]">
                  {t("controlTower.title")}
                </h1>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  {t("controlTower.traceableOperationsLayer")}
                </p>
              </div>

              <button
                type="button"
                onClick={refresh}
                className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
              >
                {t("controlTower.refresh")}
              </button>
            </div>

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

            <div className="mt-3 flex gap-3 overflow-x-auto pb-1 xl:grid xl:grid-cols-3 xl:overflow-visible">
              {filteredActions.slice(0, 3).map((action, index) => (
                <div
                  key={`${action.plantId}_${action.workCenterCode}`}
                  className="min-w-[260px] rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs xl:min-w-0"
                >
<ActionCardContent
  action={action}
  index={index}
  t={t}
/>
                </div>
              ))}
            </div>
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

<div className="mt-3 space-y-2 md:hidden">
  {sortedWorkCenters.slice(0, 10).map((row) => {
    const isSelected =
      selected?.plantId === row.plantId &&
      selected?.workCenterCode === row.workCenterCode;

    return (
      <div key={`${row.plantId}_${row.workCenterCode}_mobile_wrap`}>
        {/* CARD */}
        <button
          type="button"
onClick={() => {
  const isSame =
    selected?.plantId === row.plantId &&
    selected?.workCenterCode === row.workCenterCode;

  setSelected(
    isSame
      ? null
      : {
          plantId: row.plantId,
          workCenterCode: row.workCenterCode,
        }
  );
}}
          className={`w-full rounded-2xl border p-3 text-left shadow-sm ${
            isSelected
              ? "border-blue-200 bg-blue-50"
              : "border-slate-100 bg-white"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900">
                {row.plantId} · {row.workCenterCode}
              </div>
              <div className="mt-1 truncate text-[11px] text-slate-500">
                {row.workCenterName ?? "-"}
              </div>
            </div>

<span
  className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${ngRateClass(
    row.ngRatePct
  )}`}
>
  {row.ngRatePct.toFixed(2)}%
</span>
          </div>

          <div className="mt-3 flex justify-between text-[11px] text-slate-500">
            <span>{formatNumber(row.outputQty)}</span>
            <span>{row.latestReportTime || "-"}</span>
          </div>
        </button>

        {/* 👇 TRACE PREVIEW (ONLY WHEN SELECTED) */}
        {isSelected && (
          <div className="mt-2 rounded-2xl border border-blue-100 bg-white p-3 text-xs shadow-sm">
            <div className="font-bold text-slate-900">
              {t("controlTower.trace.title")}
            </div>

            {traceLoading ? (
              <div className="mt-2 text-slate-500">
                {t("controlTower.loading")}
              </div>
            ) : traceError ? (
              <div className="mt-2 text-red-600">
                {traceError}
              </div>
            ) : traceData ? (
              <div className="mt-2 space-y-2">
                {traceData.trace.rows.slice(0, 3).map((r, i) => (
                  <div
                    key={`${r.reportId}_${i}`}
                    className="rounded-xl bg-slate-50 p-2"
                  >
                    <div className="flex justify-between">
                      <span className="font-semibold">
                        {r.processName}
                      </span>
                      <span className="text-slate-500">
                        {r.reportDate}
                      </span>
                    </div>

                    <div className="mt-1 text-slate-600">
                      {t("controlTower.trace.operator")}: {r.personName || "-"}
                    </div>

                    <div className="mt-1 flex justify-between">
                      <span>
                        {t("controlTower.trace.okQty")}: {formatNumber(r.okQty)}
                      </span>
                      <span className="text-red-600 font-bold">
                        {t("controlTower.trace.ngQty")}: {formatNumber(r.ngQty)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 text-slate-500">
                {t("controlTower.trace.empty")}
              </div>
            )}
          </div>
        )}
      </div>
    );
  })}
</div>

              <div className="mt-3 hidden overflow-auto md:block">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">
                        {t("controlTower.table.plant")}
                      </th>
                      <th className="py-2 pr-3">
                        {t("controlTower.table.workCenter")}
                      </th>
                      <th className="py-2 pr-3">
                        {t("controlTower.table.output")}
                      </th>
                      <th className="py-2 pr-3">
                        {t("controlTower.table.ngRate")}
                      </th>
                      <th className="py-2 pr-3">
                        {t("controlTower.table.latest")}
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {sortedWorkCenters.map((row) => {
                      const isSelected =
                        selected?.plantId === row.plantId &&
                        selected?.workCenterCode === row.workCenterCode;

                      return (
                        <tr
                          key={`${row.plantId}_${row.workCenterCode}`}
onClick={() => {
  const isSame =
    selected?.plantId === row.plantId &&
    selected?.workCenterCode === row.workCenterCode;

  setSelected(
    isSame
      ? null
      : {
          plantId: row.plantId,
          workCenterCode: row.workCenterCode,
        }
  );
}}
className={`cursor-pointer border-t border-slate-100 transition ${
  isSelected ? "bg-blue-50" : "hover:bg-slate-50"
}`}
                        >
<td
  className={`py-2 pr-3 font-semibold ${
    isSelected ? "border-l-4 border-blue-600 pl-2" : "pl-3"
  }`}
>
                            {row.plantId}
                          </td>
                          <td className="py-2 pr-3">
                            <div className="font-semibold">
                              {row.workCenterCode}
                            </div>
                            <div className="text-slate-500">
                              {row.workCenterName ?? "-"}
                            </div>
                          </td>
                          <td className="py-2 pr-3">
                            {formatNumber(row.outputQty)}
                          </td>
                          <td className="py-2 pr-3 font-semibold">
                            <span
                              className={`rounded-full px-2 py-1 ${ngRateClass(
                                row.ngRatePct
                              )}`}
                            >
                              {row.ngRatePct.toFixed(2)}%
                            </span>
                          </td>
                          <td className="py-2 pr-3">
                            {row.latestReportTime || "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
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

function PlantFilterTabs({
  value,
  onChange,
  t,
}: {
  value: PlantFilter;
  onChange: (value: PlantFilter) => void;
  t: (key: string) => string;
}) {
  const tabs: PlantFilter[] = ["all", "ATS", "AOT"];

  return (
    <div className="flex rounded-full border border-slate-200 bg-white p-1 text-[11px] shadow-sm">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => onChange(tab)}
          className={`rounded-full px-3 py-1 font-semibold transition ${
            value === tab
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-500 hover:bg-slate-50"
          }`}
        >
{tab === "all"
  ? t("controlTower.plantFilterAll")
  : tab === "ATS"
  ? t("controlTower.plantFilterATS")
  : t("controlTower.plantFilterAOT")}
        </button>
      ))}
    </div>
  );
}

function TracePanel({
  traceData,
  traceLoading,
  traceError,
  selected,
  onClearSelected,
  t,
}: {
  traceData: MesTraceResponse | null;
  traceLoading: boolean;
  traceError: string | null;
  selected: SelectedWorkCenter | null;
  onClearSelected: () => void;
  t: (key: string) => string;
}) {
  return (
    <div className="rounded-[22px] border border-blue-100 bg-white/95 p-3 shadow-[0_18px_40px_rgba(30,64,175,0.10)] sm:p-4 xl:sticky xl:top-4">
      <h2 className="text-[16px] font-bold">{t("controlTower.trace.title")}</h2>

      {!selected ? (
        <div className="mt-3 text-sm text-slate-500">
          {t("controlTower.trace.empty")}
        </div>
      ) : traceLoading ? (
        <div className="mt-3 text-sm text-slate-500">
          {t("controlTower.loading")}
        </div>
      ) : traceError ? (
        <div className="mt-3 text-sm text-red-600">
          {t("controlTower.error")}: {traceError}
        </div>
      ) : traceData ? (
        <div className="mt-3 space-y-3">
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-4 text-xs text-slate-700 shadow-sm">
<div className="flex items-center justify-between">
  <div className="font-bold text-slate-900">
    {traceData.trace.plantId} / {traceData.trace.workCenterCode}
  </div>

  <button
    onClick={onClearSelected}
    className="text-xs text-blue-600 hover:underline"
  >
    {t("controlTower.close")}
  </button>
</div>
            <div className="mt-1">
              {traceData.trace.rows.length} {t("controlTower.traceSummary")}{" "}
              {
                new Set(
                  traceData.trace.rows
                    .map((row) => row.processName)
                    .filter(Boolean)
                ).size
              }{" "}
              {t("controlTower.traceSummaryProcesses")}{" "}
              {traceData.trace.rows.reduce((sum, row) => sum + row.ngQty, 0)}.
            </div>
          </div>

          <div className="max-h-[520px] space-y-2 overflow-auto pr-1">
            {traceData.trace.rows.slice(0, 50).map((row, index) => (
              <div
                key={`${row.reportId}_${row.reportDate}_${row.processName}_${
                  row.personName ?? ""
                }_${index}`}
                className="rounded-2xl border border-slate-100 bg-white p-3 text-xs shadow-sm hover:border-blue-200 hover:bg-blue-50/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold">{row.reportId}</div>
                  <div className="text-slate-500">{row.reportDate}</div>
                </div>

                <div className="mt-3 space-y-2 text-slate-600">
<div className="flex justify-between">
  <div>
    <div className="text-[11px] text-slate-400">
      {t("controlTower.trace.process")}
    </div>
    <div className="font-semibold text-slate-900">
      {row.processName || "-"}
    </div>
  </div>

  <div className="text-right">
    <div className="text-[11px] text-slate-400">
      {t("controlTower.trace.operator")}
    </div>
    <div className="font-semibold text-slate-900">
      {row.personName || "-"}
    </div>
  </div>
</div>

<div className="flex justify-between">
  <div>
    <div className="text-[11px] text-slate-400">
      {t("controlTower.trace.okQty")}
    </div>
    <div className="font-semibold text-slate-900">
      {formatNumber(row.okQty)}
    </div>
  </div>

  <div className="text-right">
    <div className="text-[11px] text-slate-400">
      {t("controlTower.trace.ngQty")}
    </div>
    <div
      className={
        row.ngQty > 0
          ? "font-bold text-red-600"
          : "font-semibold text-slate-900"
      }
    >
      {formatNumber(row.ngQty)}
    </div>
  </div>
</div>

<div>
  <div className="text-[11px] text-slate-400">
    {t("controlTower.trace.status")}
  </div>
  <div className="font-semibold text-slate-900">
    {displayStatus(row.status || "", t)}
  </div>
</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-3 text-sm text-slate-500">
          {t("controlTower.trace.empty")}
        </div>
      )}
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

function ActionCardContent({
  action,
  index,
  t,
}: {
  action: {
    plantId: string;
    workCenterCode: string;
    evidence: string;
    impact: string;
  };
  index: number;
  t: (key: string) => string;
}) {
  const [ngQtyRaw, ngRateRaw] = action.evidence.split("|");
  const ngQty = Number(ngQtyRaw || 0);
  const ngRate = Number(ngRateRaw || 0);

  return (
    <>
      <div className="text-xs font-bold text-blue-700">
        {t("controlTower.actions.priority")} {index + 1}
      </div>

      <div className="mt-1 text-sm font-bold text-slate-950">
        {action.plantId} {action.workCenterCode}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-white px-2 py-1">
          <div className="text-slate-400">{t("controlTower.actions.ngQty")}</div>
          <div className="font-bold text-red-600">{ngQty.toLocaleString()}</div>
        </div>

        <div className="rounded-xl bg-white px-2 py-1">
          <div className="text-slate-400">{t("controlTower.actions.ngRate")}</div>
          <div className="font-bold text-amber-600">{ngRate.toFixed(2)}%</div>
        </div>
      </div>

      <div className="mt-2 text-xs text-slate-600">
        {t("controlTower.actions.owner")}:{" "}
        {t("controlTower.actionOwnerShiftSupervisor")} ({action.plantId})
      </div>

      <div className="text-xs text-slate-600">
        {t("controlTower.actions.nextStep")}:{" "}
        {t("controlTower.actionNextStepProcessDeviation")}
      </div>
    </>
  );
}