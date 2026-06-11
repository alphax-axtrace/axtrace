"use client";

import type { PerformanceTraceResponse } from "@/lib/controlTower/types";
import { axPanelClass } from "@/components/shared/ui/axResponsive";
import { useMemo } from "react";

import { performanceTraceToOeeRows } from "../oee/adapters";
import { OeeWorkCenterTable } from "../oee/OeeWorkCenterTable";
import { OeeMobileWorkCenterCards } from "../oee/OeeMobileWorkCenterCards";

type Props = {
  trace: PerformanceTraceResponse | null;
  loading: boolean;
  error: string | null;
  selectedMoCode: string | null;
  onClearSelected: () => void;
  t: (key: string) => string;
};

export function PerformanceTracePanel({
  trace,
  loading,
  error,
  selectedMoCode,
  onClearSelected,
  t,
}: Props) {
  const rows = useMemo(() => {
    return performanceTraceToOeeRows(trace?.items ?? [], t);
  }, [trace, t]);

  const first = rows[0] ?? null;

  return (
    <section className={`${axPanelClass} p-3 sm:p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-black text-slate-950">
            {t("controlTower.performance.performanceTrace")}
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            {selectedMoCode
              ? `${t("controlTower.performance.mo")}: ${selectedMoCode}`
              : t("controlTower.performance.noPerformanceData")}
          </p>
        </div>

        {selectedMoCode ? (
          <button
            type="button"
            onClick={onClearSelected}
            className="rounded-xl border px-3 py-2 text-xs font-semibold"
          >
            {t("controlTower.clearFilters")}
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="mt-4 text-sm text-slate-500">
          {t("controlTower.loading")}
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {!loading && !error && selectedMoCode && rows.length === 0 ? (
        <div className="mt-4 text-sm text-slate-500">
          {t("controlTower.performance.noPerformanceData")}
        </div>
      ) : null}

      {first ? (
        <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
          <div className="rounded-xl bg-white p-2">
            <div className="text-xs text-slate-400">
              {t("controlTower.performance.actualOutput")}
            </div>
            <div className="font-bold">{first.metrics?.[0]?.value}</div>
          </div>

          <div className="rounded-xl bg-white p-2">
            <div className="text-xs text-slate-400">
              {t("controlTower.performance.runtimeHours")}
            </div>
            <div className="font-bold">{first.metrics?.[1]?.value}</div>
          </div>
        </div>
      ) : null}

      {rows.length > 0 ? (
        <>
          <div className="mt-3 md:hidden">
            <OeeMobileWorkCenterCards
              rows={rows}
              selectedId={null}
              selectedChildId={null}
              onSelectWorkCenter={() => {}}
              onSelectChild={() => {}}
            />
          </div>

          <div className="mt-3 hidden md:block">
            <OeeWorkCenterTable
              rows={rows}
              selectedId={null}
              selectedChildId={null}
              onSelectWorkCenter={() => {}}
              onSelectChild={() => {}}
              t={t}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}
