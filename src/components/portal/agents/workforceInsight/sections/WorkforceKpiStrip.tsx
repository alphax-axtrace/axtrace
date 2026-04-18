/* ======================================================================
   WorkforceKpiStrip.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-17
   - REFINE: compress mobile KPI cards for faster above-the-fold scanning
   - REFINE: reduce card height, icon size, and hint spacing on small screens
   - REFINE: keep desktop single-row KPI strip with better density
   - KEEP: existing i18n keys, danger tone behavior, and data contract unchanged

   2026-04-17
   - REFINE: improve KPI hierarchy for mobile and desktop readability
   - REFINE: tighten card height, spacing, and icon treatment
   - REFINE: improve value prominence without increasing visual noise
   - KEEP: existing i18n keys, danger tone behavior, and data contract unchanged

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
    <>
      {/* MOBILE */}
      <div className="space-y-2 lg:hidden">
        <div className="grid grid-cols-2 gap-2">
          <KpiCard
            icon={<Users size={12} />}
            label={t("workforceInsight.kpi.workers")}
            value={overview.totalWorkers}
          />

          <KpiCard
            icon={<Clock size={12} />}
            label={t("workforceInsight.kpi.hours")}
            value={overview.totalHours.toFixed(1)}
            suffix="h"
          />
        </div>

        <div className="flex items-center justify-between px-1 py-1 text-[11px]">
          <InlineStat
            label={t("workforceInsight.kpi.shifts")}
            value={overview.totalShifts}
          />
          <InlineStat
            label={t("workforceInsight.kpi.avgHours")}
            value={`${overview.avgHoursPerShift.toFixed(2)}h`}
          />
          <InlineStat
            label={t("workforceInsight.kpi.discipline")}
            value={overview.disciplineEvents}
            danger={overview.disciplineEvents > 0}
          />
        </div>
      </div>

      {/* DESKTOP */}
      <div className="hidden lg:grid lg:grid-cols-5 lg:gap-3">
        <KpiCard
          icon={<Users size={12} />}
          label={t("workforceInsight.kpi.workers")}
          value={overview.totalWorkers}
          hint={t("workforceInsight.kpi.workersHint")}
        />

        <KpiCard
          icon={<Clock size={12} />}
          label={t("workforceInsight.kpi.hours")}
          value={overview.totalHours.toFixed(1)}
          suffix="h"
          hint={t("workforceInsight.kpi.hoursHint")}
        />

        <KpiCard
          icon={<CalendarDays size={12} />}
          label={t("workforceInsight.kpi.shifts")}
          value={overview.totalShifts}
          hint={t("workforceInsight.kpi.shiftsHint")}
        />

        <KpiCard
          icon={<BarChart3 size={12} />}
          label={t("workforceInsight.kpi.avgHours")}
          value={overview.avgHoursPerShift.toFixed(2)}
          suffix="h"
          hint={t("workforceInsight.kpi.avgHoursHint")}
        />

        <KpiCard
          icon={<AlertTriangle size={12} />}
          label={t("workforceInsight.kpi.discipline")}
          value={overview.disciplineEvents}
          hint={t("workforceInsight.kpi.disciplineHint")}
          tone={overview.disciplineEvents > 0 ? "danger" : "neutral"}
        />
      </div>
    </>    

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

function InlineStat({
  label,
  value,
  danger = false,
}: {
  label: string;
  value: number | string;
  danger?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center text-center gap-0.5">
      <div
        className={`text-[13px] font-semibold leading-none ${
          danger ? "text-rose-600" : "text-slate-900"
        }`}
      >
        {value}
      </div>
      <div className="mt-1 text-[10px] leading-3 text-slate-500">
        {label}
      </div>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  hint,
  suffix,
  tone = "neutral",
}: KpiCardProps) {
  const isDanger = tone === "danger";

  const cardClass = isDanger
    ? "border-rose-200 bg-rose-50/90"
    : "border-slate-200 bg-white";

  const iconWrapClass = isDanger
    ? "bg-rose-100 text-rose-600"
    : "bg-slate-100 text-slate-600";

  const valueClass = isDanger ? "text-rose-700" : "text-slate-900";
  const labelClass = isDanger ? "text-rose-700/90" : "text-slate-700";
  const hintClass = isDanger ? "text-rose-500/80" : "text-slate-400";

  return (
    <div
      className={[
        "rounded-lg border shadow-sm transition",
        "px-2 py-1 sm:px-2.5 sm:py-2 lg:px-3 lg:py-2.5",
        "min-h-[52px] sm:min-h-[70px] lg:min-h-[82px]",
        "hover:shadow-md",
        cardClass,
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md sm:h-6 sm:w-6 ${iconWrapClass}`}
        >
          {icon}
        </div>

        {isDanger ? (
          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500 animate-pulse" />
        ) : null}
      </div>

      <div className="mt-1 flex items-end gap-1">
        <div
          className={`text-[16px] font-semibold leading-none sm:text-[24px] lg:text-[28px] ${valueClass}`}
        >
          {value}
        </div>

        {suffix ? (
          <div className="pb-0.5 text-[10px] font-medium leading-none text-slate-400 sm:text-[11px]">
            {suffix}
          </div>
        ) : null}
      </div>

<div
  className={`mt-0.5 text-[10px] font-medium leading-4 sm:mt-1 sm:text-[12px] ${labelClass}`}
>
        {label}
      </div>

{hint ? (
  <div
    className={`mt-0.5 hidden line-clamp-1 text-[10px] leading-3.5 sm:block ${hintClass}`}
  >
    {hint}
  </div>
) : null}
    </div>
  );
}