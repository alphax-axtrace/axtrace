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

import { TracePanel } from "./components/TracePanel";
import { PerformanceTracePanel } from "./components/performance/PerformanceTracePanel";
import { AvailabilityTracePanel } from "./components/availabililty/AvailabilityTracePanel";
import { usePerformanceTrace } from "../hooks/usePerformanceTrace";
import { useAvailabilityValidationData } from "../hooks/useAvailabilityValidationData";
import { useAvailabilityTrace } from "../hooks/useAvailabilityTrace";
import {
  ExecutiveSummaryBar,
  type OeeLens,
} from "./components/ExecutiveSummaryBar";
import { OeeTraceFilters } from "./components/oee/OeeTraceFilters";
import { ValidationCaseQueuePanel } from "./components/validationQueue/ValidationCaseQueuePanel";
import {
  availabilityWorkCentersToOeeRows,
  performanceWorkCentersToOeeRows,
  qualityWorkCentersToOeeRows,
} from "./components/oee/adapters";
import { OeeWorkCenterTable } from "./components/oee/OeeWorkCenterTable";
import { OeeMobileWorkCenterCards } from "./components/oee/OeeMobileWorkCenterCards";
import { usePerformanceValidationData } from "../hooks/usePerformanceValidationData";
import { OeeValidationGuideCard } from "./components/oee/OeeValidationGuideCard";
type Props = {
  tenantId: string;
  domain?: ControlTowerDomain;
};

type SelectedOeeRow = {
  plantId: string;
  workCenterCode: string;
  mitemCode?: string;
  mitemName?: string;
};

type TraceApiResponse = {
  ok: boolean;
  data?: MesTraceResponse;
  error?: string;
};

function isMesOverview(
  data: ControlTowerResponse | null,
): data is MesOverviewResponse {
  return !!data && data.domain === "mes" && data.action === "overview";
}

function isQualityWorkCenter(
  data: ControlTowerResponse | null,
): data is Extract<
  ControlTowerResponse,
  {
    domain: "quality_work_center";
    action: "quality_work_center";
  }
> {
  return (
    data !== null &&
    data.domain === "quality_work_center" &&
    data.action === "quality_work_center"
  );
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

export function DomainControlTowerView({ tenantId, domain = "mes" }: Props) {
  const { t } = useI18n();

  const [plantFilter, setPlantFilter] = useState<PlantFilter>("all");
  const [oeeLens, setOeeLens] = useState<OeeLens>("quality");

  const dataDomain: ControlTowerDomain =
    oeeLens === "quality" ? "quality_work_center" : domain;

  const { data, loading, error, lastRefreshed, refresh } = useControlTowerData({
    tenantId,
    domain: dataDomain,
  });
  const [selected, setSelected] = useState<SelectedOeeRow | null>(null);
  const [traceDateFrom, setTraceDateFrom] = useState("");
  const [traceDateTo, setTraceDateTo] = useState("");
  const [tracePoSearch, setTracePoSearch] = useState("");
  const [hasAutoSelected, setHasAutoSelected] = useState(false);
  const [traceData, setTraceData] = useState<MesTraceResponse | null>(null);
  const [traceLoading, setTraceLoading] = useState(false);
  const [traceError, setTraceError] = useState<string | null>(null);
  const {
    overview: performanceOverview,
    workCenters: performanceWorkCenters,
    risk: performanceRisk,
    loading: performanceLoading,
    error: performanceError,
    lastRefreshed: performanceLastRefreshed,
    refresh: refreshPerformance,
  } = usePerformanceValidationData({
    tenantId,
    domain,
    plantFilter,
  });
  const {
    trace: performanceTrace,
    loading: performanceTraceLoading,
    error: performanceTraceError,
    loadTrace: loadPerformanceTrace,
    clear: clearPerformanceTrace,
  } = usePerformanceTrace({
    tenantId,
    domain,
  });

  const {
    workCenters: availabilityWorkCenters,
    loading: availabilityLoading,
    error: availabilityError,
    lastRefreshed: availabilityLastRefreshed,
    refresh: refreshAvailability,
  } = useAvailabilityValidationData({
    tenantId,
    domain: "availability",
    plantFilter,
  });

  const {
    trace: availabilityTrace,
    loading: availabilityTraceLoading,
    error: availabilityTraceError,
    loadTrace: loadAvailabilityTrace,
    clear: clearAvailabilityTrace,
  } = useAvailabilityTrace({
    tenantId,
    domain: "availability",
  });

  const sortedWorkCenters = useMemo(() => {
    if (!data) return [];

    if (!isMesOverview(data)) {
      return [];
    }

    return [...data.workCenters]
      .filter((row) => plantFilter === "all" || row.plantId === plantFilter)
      .sort((a, b) => b.ngRatePct - a.ngRatePct);
  }, [data, plantFilter]);

  const oeeWorkCenterRows =
    oeeLens === "performance"
      ? performanceWorkCentersToOeeRows(performanceWorkCenters?.items ?? [], t)
      : oeeLens === "availability"
        ? availabilityWorkCentersToOeeRows(
            availabilityWorkCenters?.items ?? [],
            t,
          )
        : oeeLens === "quality"
          ? isQualityWorkCenter(data)
            ? qualityWorkCentersToOeeRows(data.items ?? [], t)
            : []
          : [];

  const filteredKpis = useMemo(() => {
    if (!data) return null;

    if (isQualityWorkCenter(data)) return null;

    if (!isMesOverview(data)) return null;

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
    if (!data) return;
    if (!isMesOverview(data)) return;
    if (hasAutoSelected) return;
    if (sortedWorkCenters.length === 0) return;

    const first = sortedWorkCenters[0];

    setSelected({
      plantId: first.plantId,
      workCenterCode: first.workCenterCode,
    });

    setHasAutoSelected(true);
  }, [data, sortedWorkCenters, hasAutoSelected]);

  useEffect(() => {
    if (oeeLens !== "quality") return;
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
            domain: dataDomain,
            action: "trace",
            filters: {
              plantId: selectedWorkCenter.plantId,
              workCenterCode: selectedWorkCenter.workCenterCode,
              mitemCode: selectedWorkCenter.mitemCode,
              dateFrom: traceDateFrom || undefined,
              dateTo: traceDateTo || undefined,
              moCode: tracePoSearch.trim() || undefined,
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
  }, [
    oeeLens,
    selected,
    traceDateFrom,
    traceDateTo,
    tracePoSearch,
    tenantId,
    dataDomain,
  ]);

  useEffect(() => {
    if (oeeLens !== "performance") return;

    if (!selected) {
      clearPerformanceTrace();
      return;
    }

    void loadPerformanceTrace({
      plantId: selected.plantId,
      workCenterCode: selected.workCenterCode,
      dateFrom: traceDateFrom || undefined,
      dateTo: traceDateTo || undefined,
      moCode: tracePoSearch.trim() || undefined,
    });
  }, [
    oeeLens,
    selected,
    traceDateFrom,
    traceDateTo,
    tracePoSearch,
    loadPerformanceTrace,
    clearPerformanceTrace,
  ]);

  useEffect(() => {
    if (oeeLens !== "availability") return;

    if (!selected) {
      clearAvailabilityTrace();
      return;
    }

    void loadAvailabilityTrace({
      plantId: selected.plantId,
      workCenterCode: selected.workCenterCode,
      dateFrom: traceDateFrom || undefined,
      dateTo: traceDateTo || undefined,
      moCode: tracePoSearch.trim() || undefined,
    });
  }, [
    oeeLens,
    selected,
    traceDateFrom,
    traceDateTo,
    tracePoSearch,
    loadAvailabilityTrace,
    clearAvailabilityTrace,
  ]);

  const isLoading =
    oeeLens === "performance"
      ? performanceLoading
      : oeeLens === "availability"
        ? availabilityLoading
        : loading;

  const hasRows =
    oeeLens === "performance"
      ? (performanceWorkCenters?.items.length ?? 0) > 0
      : oeeLens === "availability"
        ? (availabilityWorkCenters?.items.length ?? 0) > 0
        : oeeLens === "quality"
          ? oeeWorkCenterRows.length > 0
          : !!data;

  if (isLoading) {
    return (
      <div className="p-4 text-sm text-slate-500">
        {t("controlTower.loading")}
      </div>
    );
  }

  const currentError =
    oeeLens === "performance"
      ? performanceError
      : oeeLens === "availability"
        ? availabilityError
        : error;

  if (currentError) {
    return (
      <div className="p-4 text-sm text-red-600">
        {t("controlTower.error")}: {currentError}
      </div>
    );
  }

  if (!hasRows) {
    return (
      <div className="p-4 text-sm text-slate-500">
        {t("controlTower.empty")}
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 w-full overflow-auto bg-gradient-to-br from-[#f8fbff] via-[#f3f7ff] to-[#eef4ff] text-[#0f172a]">
      <div className="mx-auto w-full max-w-[1920px] px-2 pb-2 pt-2 sm:px-3 md:px-4 xl:px-5">
        <div className="space-y-3">
          <section className="space-y-2">
            <ExecutiveSummaryBar
              plantFilter={plantFilter}
              kpis={filteredKpis}
              workCenters={sortedWorkCenters}
              performanceOverview={performanceOverview ?? undefined}
              performanceRiskRows={performanceRisk?.items ?? []}
              lastRefreshed={
                oeeLens === "performance"
                  ? performanceLastRefreshed
                  : oeeLens === "availability"
                    ? availabilityLastRefreshed
                    : lastRefreshed
              }
              oeeLens={oeeLens}
              onOeeLensChange={setOeeLens}
              t={t}
              onRefresh={
                oeeLens === "performance"
                  ? refreshPerformance
                  : oeeLens === "availability"
                    ? refreshAvailability
                    : refresh
              }
            />

            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-100 bg-white/80 px-3 py-2 text-[10px] leading-4 text-slate-600 shadow-sm sm:grid-cols-2 sm:text-[12px] xl:grid-cols-4">
              <InfoLine
                label={t("controlTower.dataCoverage")}
                value={`${formatNumber(
                  filteredKpis?.reportCount ??
                    (isMesOverview(data) ? data.freshness.reportCount : 0),
                )} ${t("controlTower.mesReports")}`}
              />

              <InfoLine
                label={t("controlTower.latestMesReport")}
                value={
                  filteredKpis?.latestReportTime ||
                  sortedWorkCenters
                    .map((row) => row.latestReportTime)
                    .filter(Boolean)
                    .sort()
                    .at(-1) ||
                  (isMesOverview(data)
                    ? data.freshness.latestReportTime
                    : "-") ||
                  "-"
                }
              />

              <InfoLine
                label={t("controlTower.selectedPlant")}
                value={
                  plantFilter === "all"
                    ? t("controlTower.plantFilterAll")
                    : plantFilter
                }
              />

              <InfoLine
                label={t("controlTower.lastRefresh")}
                value={lastRefreshed ?? "-"}
              />
            </div>
          </section>

          {oeeLens === "quality" ||
          oeeLens === "performance" ||
          oeeLens === "availability" ? (
            <>
              <section className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_800px] xl:items-start">
                <div className="rounded-[20px] border border-[rgba(148,163,184,0.14)] bg-white/95 p-3 shadow-[0_12px_28px_rgba(15,23,42,0.06)] sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-[16px] font-bold">
                      {oeeLens === "performance"
                        ? t("controlTower.performance.performanceByWorkCenter")
                        : oeeLens === "quality"
                          ? t("controlTower.table.title")
                          : t(
                              "controlTower.availability.availabilityByWorkCenter",
                            )}
                    </h2>
                    <PlantFilterTabs
                      value={plantFilter}
                      onChange={setPlantFilter}
                      t={t}
                    />
                  </div>

                  <OeeMobileWorkCenterCards
                    rows={oeeWorkCenterRows}
                    selectedId={
                      selected
                        ? `${selected.plantId}_${selected.workCenterCode}`
                        : null
                    }
                    selectedChildId={
                      selected?.mitemCode
                        ? `${selected.plantId}_${selected.workCenterCode}_${selected.mitemCode}`
                        : null
                    }
                    onSelectWorkCenter={(row) =>
                      setSelected({
                        plantId: row.plantId,
                        workCenterCode: row.workCenterCode,
                      })
                    }
                    onSelectChild={(row, child) =>
                      setSelected({
                        plantId: row.plantId,
                        workCenterCode: row.workCenterCode,
                        mitemCode: child.source?.mitemCode,
                        mitemName: child.sublabel,
                      })
                    }
                  />

                  <div className="min-w-0">
                    <OeeWorkCenterTable
                      rows={oeeWorkCenterRows}
                      selectedId={
                        selected
                          ? `${selected.plantId}_${selected.workCenterCode}`
                          : null
                      }
                      selectedChildId={
                        selected?.mitemCode
                          ? `${selected.plantId}_${selected.workCenterCode}_${selected.mitemCode}`
                          : null
                      }
                      onSelectWorkCenter={(row) =>
                        setSelected({
                          plantId: row.plantId,
                          workCenterCode: row.workCenterCode,
                        })
                      }
                      onSelectChild={(row, child) =>
                        setSelected({
                          plantId: row.plantId,
                          workCenterCode: row.workCenterCode,
                          mitemCode: child.source?.mitemCode,
                          mitemName: child.sublabel,
                        })
                      }
                      t={t}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <OeeTraceFilters
                    dateFrom={traceDateFrom}
                    dateTo={traceDateTo}
                    searchValue={tracePoSearch}
                    searchLabel={
                      oeeLens === "performance"
                        ? t("controlTower.poSearch")
                        : t("controlTower.poSearch")
                    }
                    searchPlaceholder={
                      oeeLens === "performance"
                        ? t("controlTower.poSearch")
                        : t("controlTower.poSearch")
                    }
                    onDateFromChange={setTraceDateFrom}
                    onDateToChange={setTraceDateTo}
                    onSearchValueChange={setTracePoSearch}
                    onClear={() => {
                      setTraceDateFrom("");
                      setTraceDateTo("");
                      setTracePoSearch("");
                    }}
                    helpAction={
                      oeeLens === "quality" ? (
                        <OeeValidationGuideCard
                          buttonLabel={t("controlTower.qualityValidationGuide")}
                          title={t("controlTower.qualityValidationGuide")}
                          closeLabel={t("common.close")}
                          steps={[
                            {
                              title: t(
                                "controlTower.qualityValidationStep1Title",
                              ),
                              description: t(
                                "controlTower.qualityValidationStep1Description",
                              ),
                            },
                            {
                              title: t(
                                "controlTower.qualityValidationStep2Title",
                              ),
                              description: t(
                                "controlTower.qualityValidationStep2Description",
                              ),
                            },
                            {
                              title: t(
                                "controlTower.qualityValidationStep3Title",
                              ),
                              description: t(
                                "controlTower.qualityValidationStep3Description",
                              ),
                            },
                            {
                              title: t(
                                "controlTower.qualityValidationStep4Title",
                              ),
                              description: t(
                                "controlTower.qualityValidationStep4Description",
                              ),
                            },
                            {
                              title: t(
                                "controlTower.qualityValidationStep5Title",
                              ),
                              description: t(
                                "controlTower.qualityValidationStep5Description",
                              ),
                            },
                          ]}
                          footerTitle={t("controlTower.qualityFormulaTitle")}
                          footerDescription={t(
                            "controlTower.qualityFormulaDescription",
                          )}
                        />
                      ) : oeeLens === "performance" ? (
                        <OeeValidationGuideCard
                          buttonLabel={t(
                            "controlTower.performanceValidationGuide",
                          )}
                          title={t("controlTower.performanceValidationGuide")}
                          closeLabel={t("common.close")}
                          steps={[
                            {
                              title: t(
                                "controlTower.performanceValidationStep1Title",
                              ),
                              description: t(
                                "controlTower.performanceValidationStep1Description",
                              ),
                            },
                            {
                              title: t(
                                "controlTower.performanceValidationStep2Title",
                              ),
                              description: t(
                                "controlTower.performanceValidationStep2Description",
                              ),
                            },
                            {
                              title: t(
                                "controlTower.performanceValidationStep3Title",
                              ),
                              description: t(
                                "controlTower.performanceValidationStep3Description",
                              ),
                            },
                            {
                              title: t(
                                "controlTower.performanceValidationStep4Title",
                              ),
                              description: t(
                                "controlTower.performanceValidationStep4Description",
                              ),
                            },
                            {
                              title: t(
                                "controlTower.performanceValidationStep5Title",
                              ),
                              description: t(
                                "controlTower.performanceValidationStep5Description",
                              ),
                            },
                          ]}
                          footerTitle={t(
                            "controlTower.performanceFormulaTitle",
                          )}
                          footerDescription={t(
                            "controlTower.performanceFormulaDescription",
                          )}
                        />
                      ) : null
                    }
                    t={t}
                  />

                  {oeeLens === "performance" ? (
                    <PerformanceTracePanel
                      trace={performanceTrace}
                      loading={performanceTraceLoading}
                      error={performanceTraceError}
                      selectedMoCode={selected?.workCenterCode ?? null}
                      onClearSelected={() => {
                        setSelected(null);
                        clearPerformanceTrace();
                      }}
                      t={t}
                    />
                  ) : oeeLens === "availability" ? (
                    <AvailabilityTracePanel
                      trace={availabilityTrace}
                      loading={availabilityTraceLoading}
                      error={availabilityTraceError}
                      selectedWorkCenterCode={selected?.workCenterCode ?? null}
                      onClearSelected={() => {
                        setSelected(null);
                        clearAvailabilityTrace();
                      }}
                      t={t}
                    />
                  ) : (
                    <TracePanel
                      traceData={traceData}
                      traceLoading={traceLoading}
                      traceError={traceError}
                      selected={selected}
                      traceDateFrom={traceDateFrom}
                      traceDateTo={traceDateTo}
                      tracePoSearch={tracePoSearch}
                      onClearSelected={() => setSelected(null)}
                      t={t}
                    />
                  )}
                </div>
              </section>
            </>
          ) : null}

          {oeeLens === "validation" ? (
            <ValidationCaseQueuePanel tenantId={tenantId} />
          ) : null}

          {oeeLens === "fullOee" ? <OeeReadinessPanel t={t} /> : null}
        </div>
      </div>
    </div>
  );
}
function OeeReadinessPanel({ t }: { t: (key: string) => string }) {
  const readiness = [
    {
      component: t("controlTower.mvp2.quality"),
      status: t("controlTower.mvp2.ready"),
      confidence: t("controlTower.mvp2.high"),
      detail: t("controlTower.mvp2.qualityDetail"),
      tone: "from-emerald-50 to-white border-emerald-100 text-emerald-700",
    },
    {
      component: t("controlTower.mvp2.availability"),
      status: t("controlTower.mvp2.partial"),
      confidence: t("controlTower.mvp2.medium"),
      detail: t("controlTower.mvp2.availabilityDetail"),
      tone: "from-blue-50 to-white border-blue-100 text-blue-700",
    },
    {
      component: t("controlTower.mvp2.performance"),
      status: t("controlTower.mvp2.missing"),
      confidence: t("controlTower.mvp2.low"),
      detail: t("controlTower.mvp2.performanceDetail"),
      tone: "from-violet-50 to-white border-violet-100 text-violet-700",
    },
    {
      component: t("controlTower.mvp2.fullOee"),
      status: t("controlTower.mvp2.notReady"),
      confidence: t("controlTower.mvp2.blocked"),
      detail: t("controlTower.mvp2.fullOeeDetail"),
      tone: "from-amber-50 to-white border-amber-100 text-amber-700",
    },
  ];

  const insights = [
    t("controlTower.mvp2.insight1"),
    t("controlTower.mvp2.insight2"),
    t("controlTower.mvp2.insight3"),
  ];

  return (
    <section className="relative overflow-hidden rounded-[26px] border border-amber-200/80 bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.22),transparent_34%),linear-gradient(135deg,#ffffff_0%,#fffaf0_42%,#f8fbff_100%)] p-4 shadow-[0_22px_60px_rgba(15,23,42,0.10)]">
      <div className="pointer-events-none absolute right-[-80px] top-[-90px] h-56 w-56 rounded-full bg-amber-300/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-[-100px] left-[35%] h-56 w-56 rounded-full bg-blue-300/20 blur-3xl" />

      <div className="relative flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="inline-flex rounded-full border border-amber-200 bg-white/80 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-700 shadow-sm">
            {t("controlTower.mvp2.eyebrow")}
          </div>

          <h2 className="mt-3 text-[22px] font-black leading-tight tracking-tight text-slate-950 sm:text-[28px]">
            {t("controlTower.mvp2.title")}
          </h2>

          <p className="mt-2 max-w-4xl text-[13px] leading-6 text-slate-600">
            {t("controlTower.mvp2.subtitle")}
          </p>
        </div>

        <div className="shrink-0 rounded-[22px] border border-amber-200 bg-white/90 px-5 py-4 shadow-[0_18px_36px_rgba(245,158,11,0.14)]">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
            {t("controlTower.mvp2.fullOeeStatus")}
          </div>
          <div className="mt-2 text-[20px] font-black text-amber-700">
            {t("controlTower.mvp2.notTrustworthy")}
          </div>
        </div>
      </div>

      <div className="relative mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {readiness.map((item) => (
          <div
            key={item.component}
            className={`rounded-[22px] border bg-gradient-to-br p-4 shadow-[0_14px_30px_rgba(15,23,42,0.07)] ${item.tone}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-[13px] font-black text-slate-950">
                {item.component}
              </div>
              <span className="rounded-full bg-white/90 px-2 py-1 text-[10px] font-black shadow-sm">
                {item.confidence}
              </span>
            </div>

            <div className="mt-3 text-[22px] font-black leading-none text-slate-950">
              {item.status}
            </div>

            <p className="mt-3 line-clamp-3 text-[11px] leading-5 text-slate-600">
              {item.detail}
            </p>
          </div>
        ))}
      </div>

      <div className="relative mt-4 grid grid-cols-1 gap-2 xl:grid-cols-3">
        {insights.map((insight) => (
          <div
            key={insight}
            className="rounded-full border border-amber-200/80 bg-white/80 px-4 py-2 text-center text-[12px] font-bold text-slate-700 shadow-sm"
          >
            {insight}
          </div>
        ))}
      </div>
    </section>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      {label}: <span className="font-semibold text-slate-900">{value}</span>
    </div>
  );
}
