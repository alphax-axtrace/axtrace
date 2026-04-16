/* ======================================================================
   WorkforceKpiStrip.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - REFINE: make KPI strip responsive for mobile / tablet / desktop
   - REFINE: reduce card height and vertical spacing while keeping detail hints
   - REFINE: improve number readability and card density for above-the-fold fit
   - KEEP: existing i18n keys, danger tone behavior, and data contract unchanged
   ====================================================================== */

"use client";

import type { ReactNode } from "react";
import type { WorkforceOverview } from "@/lib/workforceInsight/types";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  Users,
  Clock,
  CalendarDays,
  BarChart3,
  AlertTriangle,
} from "lucide-react";

export default function WorkforceKpiStrip({
  overview,
}: {
  overview: WorkforceOverview;
}) {
  const { t } = useI18n();

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 xl:grid-cols-5">
      <KpiCard
        icon={<Users size={14} />}
        label={t("workforceInsight.kpi.workers")}
        value={overview.totalWorkers}
        hint={t("workforceInsight.kpi.workersHint")}
      />

      <KpiCard
        icon={<Clock size={14} />}
        label={t("workforceInsight.kpi.hours")}
        value={overview.totalHours.toFixed(1)}
        suffix="h"
        hint={t("workforceInsight.kpi.hoursHint")}
      />

      <KpiCard
        icon={<CalendarDays size={14} />}
        label={t("workforceInsight.kpi.shifts")}
        value={overview.totalShifts}
        hint={t("workforceInsight.kpi.shiftsHint")}
      />

      <KpiCard
        icon={<BarChart3 size={14} />}
        label={t("workforceInsight.kpi.avgHours")}
        value={overview.avgHoursPerShift.toFixed(2)}
        suffix="h"
        hint={t("workforceInsight.kpi.avgHoursHint")}
      />

      <KpiCard
        icon={<AlertTriangle size={14} />}
        label={t("workforceInsight.kpi.discipline")}
        value={overview.disciplineEvents}
        hint={t("workforceInsight.kpi.disciplineHint")}
        tone={overview.disciplineEvents > 0 ? "danger" : "neutral"}
      />
    </div>
  );
}

type KpiCardProps = {
  icon: ReactNode;
  label: string;
  value: number | string;
  hint?: string;
  suffix?: string;
  tone?: "neutral" | "danger";
};

function KpiCard({
  icon,
  label,
  value,
  hint,
  suffix,
  tone = "neutral",
}: KpiCardProps) {
  const cardClass =
    tone === "danger"
      ? "border-rose-200 bg-rose-50"
      : "border-slate-200 bg-white";

  const iconWrapClass =
    tone === "danger"
      ? "bg-rose-100 text-rose-600"
      : "bg-slate-100 text-slate-600";

  const valueClass = tone === "danger" ? "text-rose-700" : "text-slate-900";

  return (
    <div
className={[
  "rounded-xl border shadow-sm transition hover:shadow-md",
  "px-3 py-2 sm:px-3 sm:py-2.5",
  "min-h-[76px] sm:min-h-[82px] lg:min-h-[76px]",
  cardClass,
].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconWrapClass}`}
        >
          {icon}
        </div>

        {tone === "danger" ? (
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500 animate-pulse" />
        ) : null}
      </div>

<div className="mt-2 flex items-end gap-1">
  <div className={`text-[28px] font-semibold leading-none sm:text-[30px] ${valueClass}`}>
          {value}
        </div>

        {suffix ? (
          <div className="pb-0.5 text-[11px] font-medium leading-none text-slate-400 sm:text-xs">
            {suffix}
          </div>
        ) : null}
      </div>

      <div className="mt-0.5 text-[13px] font-medium leading-4 text-slate-700 sm:text-sm">
        {label}
      </div>

      {hint ? (
        <div className="mt-0.5 line-clamp-1 text-[10px] leading-3.5 text-slate-400 sm:text-[11px]">
          {hint}
        </div>
      ) : null}
    </div>
  );
}