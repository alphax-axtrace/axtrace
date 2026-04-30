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

  const [selected, setSelected] = useState<SelectedWorkCenter | null>(null);
  const [traceData, setTraceData] = useState<MesTraceResponse | null>(null);
  const [traceLoading, setTraceLoading] = useState(false);
  const [traceError, setTraceError] = useState<string | null>(null);

  const sortedWorkCenters = useMemo(() => {
    if (!data || !isMesOverview(data)) return [];
    return [...data.workCenters].sort((a, b) => b.ngRatePct - a.ngRatePct);
  }, [data]);
useEffect(() => {
  if (selected) return;
  if (sortedWorkCenters.length === 0) return;

  const first = sortedWorkCenters[0];

  setSelected({
    plantId: first.plantId,
    workCenterCode: first.workCenterCode,
  });
}, [sortedWorkCenters, selected]);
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
    return <div className="p-3 sm:p-4 text-sm text-slate-500">{t("controlTower.loading")}</div>;
  }

  if (error) {
    return (
      <div className="p-3 sm:p-4 text-sm text-red-600">
        {t("controlTower.error")}: {error}
      </div>
    );
  }

  if (!data || !isMesOverview(data)) {
    return <div className="p-3 sm:p-4 text-sm text-slate-500">{t("controlTower.empty")}</div>;
  }

  return (
    <div className="h-full min-h-0 w-full overflow-auto bg-gradient-to-br from-[#f8fbff] via-[#f3f7ff] to-[#eef4ff] text-[#0f172a]">
      <div className="mx-auto w-full max-w-[1920px] px-2 pb-3 pt-2 sm:px-3 md:px-4 xl:px-5">
        <div className="space-y-4">
          <section className="rounded-[18px] border border-[rgba(148,163,184,0.14)] bg-white p-3 sm:p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[18px] font-semibold">{t("controlTower.title")}</h1>
                <p className="text-xs text-slate-500">
                  {t("controlTower.traceableOperationsLayer")}
                </p>
              </div>

              <button
                type="button"
                onClick={refresh}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("controlTower.refresh")}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 md:grid-cols-4">
              <div>
                {t("controlTower.freshness.status")}:{" "}
                <span className="font-medium text-slate-900">{data.freshness.status}</span>
              </div>
              <div>
                {t("controlTower.freshness.coverage")}:{" "}
                <span className="font-medium text-slate-900">
                  {data.freshness.coverageStart || "-"} → {data.freshness.coverageEnd || "-"}
                </span>
              </div>
              <div>
                {t("controlTower.freshness.latest")}:{" "}
                <span className="font-medium text-slate-900">
                  {data.freshness.latest || "-"}
                </span>
              </div>
              <div>
                {t("controlTower.freshness.lastRefreshed")}:{" "}
                <span className="font-medium text-slate-900">
                  {lastRefreshed ?? data.freshness.lastRefreshed}
                </span>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            <KpiCard label={t("controlTower.kpi.activePlants")} value={String(data.kpis.activePlants)} />
            <KpiCard label={t("controlTower.kpi.reportCount")} value={formatNumber(data.kpis.reportCount)} />
            <KpiCard label={t("controlTower.kpi.qualityRate")} value={`${data.kpis.qualityRatePct.toFixed(2)}%`} />
            <KpiCard label={t("controlTower.kpi.latestReportTime")} value={data.kpis.latestReportTime || "-"} compact />
          </section>

          <section className="rounded-[18px] border border-[rgba(148,163,184,0.14)] bg-white p-3 sm:p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
            <h2 className="text-[16px] font-semibold">{t("controlTower.actions.title")}</h2>

            <div className="mt-3 flex gap-3 overflow-x-auto pb-1 xl:grid xl:grid-cols-3 xl:overflow-visible">
              {data.actions.slice(0, 3).map((action) => (
                <div
                  key={`${action.plantId}_${action.workCenterCode}`}
                  className="min-w-[280px] rounded-2xl border border-slate-100 bg-slate-50 p-3 xl:min-w-0"
                >
<div className="text-sm font-semibold">
  {t("controlTower.actionInvestigateNgSpike")} {action.plantId}{" "}
  {action.workCenterCode}
</div>
                  <div className="mt-2 text-xs text-slate-600">
{t("controlTower.actions.owner")}:{" "}
{t("controlTower.actionOwnerShiftSupervisor")} ({action.plantId})
                  </div>
                  <div className="text-xs text-slate-600">
                    {t("controlTower.actions.evidence")}: {action.evidence}
                  </div>
                  <div className="text-xs text-slate-600">
                    {t("controlTower.actions.impact")}: {action.impact}
                  </div>
                  <div className="text-xs text-slate-600">
{t("controlTower.actions.nextStep")}:{" "}
{t("controlTower.actionNextStepProcessDeviation")}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(460px,0.85fr)]">
            <div className="rounded-[18px] border border-[rgba(148,163,184,0.14)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
              <h2 className="text-[16px] font-semibold">{t("controlTower.table.title")}</h2>
<div className="mt-3 space-y-2 md:hidden">
  {sortedWorkCenters.slice(0, 8).map((row) => {
    const isSelected =
      selected?.plantId === row.plantId &&
      selected?.workCenterCode === row.workCenterCode;

    return (
      <button
        key={`${row.plantId}_${row.workCenterCode}_mobile`}
        type="button"
        onClick={() =>
          setSelected({
            plantId: row.plantId,
            workCenterCode: row.workCenterCode,
          })
        }
        className={`w-full rounded-2xl border p-3 text-left ${
          isSelected ? "border-blue-200 bg-blue-50" : "border-slate-100 bg-slate-50"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-900">
              {row.plantId} · {row.workCenterCode}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {row.workCenterName ?? "-"}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-slate-900">
              {row.ngRatePct.toFixed(2)}%
            </div>
            <div className="text-[10px] text-slate-500">NG</div>
          </div>
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-slate-500">
          <span>{formatNumber(row.outputQty)}</span>
          <span>{row.latestReportTime || "-"}</span>
        </div>
      </button>
    );
  })}
</div>
              <div className="mt-3 hidden overflow-auto md:block">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">{t("controlTower.table.plant")}</th>
                      <th className="py-2 pr-3">{t("controlTower.table.workCenter")}</th>
                      <th className="py-2 pr-3">{t("controlTower.table.output")}</th>
                      <th className="py-2 pr-3">{t("controlTower.table.ngRate")}</th>
                      <th className="py-2 pr-3">{t("controlTower.table.latest")}</th>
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
                          onClick={() =>
                            setSelected({
                              plantId: row.plantId,
                              workCenterCode: row.workCenterCode,
                            })
                          }
className={`cursor-pointer border-t border-slate-100 transition hover:bg-blue-50/70 ${
  isSelected ? "bg-blue-50 shadow-[inset_4px_0_0_#2563eb]" : ""
}`}
                        >
                          <td className="py-2 pr-3 font-medium">{row.plantId}</td>
                          <td className="py-2 pr-3">
                            <div className="font-medium">{row.workCenterCode}</div>
                            <div className="text-slate-500">{row.workCenterName ?? "-"}</div>
                          </td>
                          <td className="py-2 pr-3">{formatNumber(row.outputQty)}</td>
<td className="py-2 pr-3 font-semibold">
  <span
    className={
      row.ngRatePct >= 1
        ? "rounded-full bg-red-50 px-2 py-1 text-red-700"
        : row.ngRatePct >= 0.05
        ? "rounded-full bg-amber-50 px-2 py-1 text-amber-700"
        : "rounded-full bg-slate-50 px-2 py-1 text-slate-600"
    }
  >
    {row.ngRatePct.toFixed(2)}%
  </span>
</td>
                          <td className="py-2 pr-3">{row.latestReportTime || "-"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-[18px] border border-[rgba(148,163,184,0.14)] bg-white p-3 sm:p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
              <h2 className="text-[16px] font-semibold">{t("controlTower.trace.title")}</h2>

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
                    <div className="font-semibold text-slate-900">
                      {traceData.trace.plantId} / {traceData.trace.workCenterCode}
                    </div>
<div className="mt-1">
  {traceData.trace.rows.length} {t("controlTower.traceSummary")}{" "}
  {new Set(traceData.trace.rows.map((r) => r.processName).filter(Boolean)).size}{" "}
  {t("controlTower.traceSummaryProcesses")}{" "}
  {traceData.trace.rows.reduce((sum, r) => sum + r.ngQty, 0)}.
</div>
                  </div>

                  <div className="max-h-[520px] space-y-2 overflow-auto pr-1">
{traceData.trace.rows.slice(0, 50).map((row, index) => (
  <div
    key={`${row.reportId}_${row.reportDate}_${row.processName}_${row.personName ?? ""}_${index}`}
                        className="rounded-2xl border border-slate-100 bg-white p-3 text-xs shadow-sm hover:border-blue-200 hover:bg-blue-50/30"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-semibold">{row.reportId}</div>
                          <div className="text-slate-500">{row.reportDate}</div>
                        </div>

                        <div className="mt-2 grid grid-cols-2 gap-2 text-slate-600">
                          <div>
                            {t("controlTower.trace.process")}:{" "}
                            <span className="font-medium text-slate-900">
                              {row.processName || "-"}
                            </span>
                          </div>
                          <div>
                            {t("controlTower.trace.operator")}:{" "}
                            <span className="font-medium text-slate-900">
                              {row.personName || "-"}
                            </span>
                          </div>
                          <div>
                            {t("controlTower.trace.okQty")}:{" "}
                            <span className="font-medium text-slate-900">
                              {formatNumber(row.okQty)}
                            </span>
                          </div>
                          <div>
                            {t("controlTower.trace.ngQty")}:{" "}
                            <span className="font-medium text-slate-900">
<span className={row.ngQty > 0 ? "font-bold text-red-600" : "font-medium text-slate-900"}>
  {formatNumber(row.ngQty)}
</span>
                            </span>
                          </div>
                          <div className="col-span-2">
                            {t("controlTower.trace.status")}:{" "}
                            <span className="font-medium text-slate-900">
                              {row.status || "-"}
                            </span>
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
          </section>
        </div>
      </div>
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
    <div className="rounded-[16px] border border-[rgba(148,163,184,0.14)] bg-white p-3 shadow-[0_8px_18px_rgba(15,23,42,0.045)] sm:rounded-[18px] sm:p-4">
      <div className="text-[11px] text-slate-500 sm:text-xs">{label}</div>
      <div
        className={
          compact
            ? "mt-1 text-[13px] font-semibold sm:text-sm"
            : "mt-1 text-xl font-semibold sm:text-2xl"
        }
      >
        {value}
      </div>
    </div>
  );
}