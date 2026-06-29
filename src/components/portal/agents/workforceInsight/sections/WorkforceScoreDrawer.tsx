"use client";

import { useMemo } from "react";

import AxCollapsibleSection from "@/components/shared/ui/AxCollapsibleSection";
import AxDrawer from "@/components/shared/ui/AxDrawer";
import { useI18n } from "@/i18n/LanguageProvider";
import type { WorkerDetail } from "@/lib/workforceInsight/types";
import { formatDisplayDate } from "@/lib/utils/dateDisplay";
import AxCopyButton from "@/components/shared/ui/AxCopyButton";

type TFunction = (
  key: string,
  vars?: Record<string, string | number>,
) => string;

type WorkforceScoreDrawerProps = {
  detail: WorkerDetail;
  onClose: () => void;
};

type DrawerContentProps = {
  detail: WorkerDetail;
  totalHours: number;
  totalShifts: number;
  statusTone: string;
  statusLabel: string;
  starCount: number;
  t: TFunction;
  lang: string;
};

function getStatusTone(score: number): string {
  if (score >= 75) return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (score >= 60) return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-rose-200 bg-rose-50 text-rose-700";
}

function getStatusLabel(score: number, t: TFunction): string {
  if (score >= 75) return t("workforceInsight.drawer.statusStable");
  if (score >= 60) return t("workforceInsight.drawer.statusWatch");
  return t("workforceInsight.drawer.statusAttention");
}

function getShiftStatusTone(status: string): string {
  const normalized = status.toLowerCase();

  if (normalized === "assigned") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (normalized === "discipline_issue") {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }

  if (normalized === "off") {
    return "border-slate-200 bg-slate-50 text-slate-700";
  }

  return "border-gray-200 bg-gray-50 text-gray-700";
}

function getStarCount(score: number): number {
  return Math.max(1, Math.min(5, Math.round(score / 20)));
}

function formatHours(value: number): number {
  return Number(value.toFixed(1));
}

export default function WorkforceScoreDrawer({
  detail,
  onClose,
}: WorkforceScoreDrawerProps) {
  const { t, lang } = useI18n();

  const totalHours = useMemo(
    () => detail.shifts.reduce((sum, shift) => sum + shift.durationHours, 0),
    [detail.shifts],
  );

  const totalShifts = detail.shifts.length;
  const statusTone = getStatusTone(detail.operationalScore);
  const statusLabel = getStatusLabel(detail.operationalScore, t);
  const starCount = getStarCount(detail.operationalScore);

  const contentProps: DrawerContentProps = {
    detail,
    totalHours,
    totalShifts,
    statusTone,
    statusLabel,
    starCount,
    t,
    lang,
  };

  return (
    <AxDrawer
      open
      title={t("workforceInsight.drawer.workerDetail")}
      subtitle={detail.workerName || detail.workerId}
      onClose={onClose}
      closeLabel={t("common.close")}
      drawerClassName="sm:max-h-none sm:w-[640px] sm:max-w-[640px]"
    >
      <DrawerContent {...contentProps} />
    </AxDrawer>
  );
}

function DrawerContent({
  detail,
  totalHours,
  totalShifts,
  statusTone,
  statusLabel,
  starCount,
  t,
  lang,
}: DrawerContentProps) {
  const disciplineShifts = detail.shifts.filter(
    (shift) => shift.isDisciplineIssue,
  );

  return (
    <div className="space-y-4">
      <WorkerHeader
        detail={detail}
        totalHours={totalHours}
        totalShifts={totalShifts}
        statusTone={statusTone}
        statusLabel={statusLabel}
        starCount={starCount}
        t={t}
      />

      {detail.disciplinePenalty > 0 || disciplineShifts.length > 0 ? (
        <DisciplineAlert
          detail={detail}
          disciplineCount={disciplineShifts.length}
          t={t}
        />
      ) : null}

      <AxCollapsibleSection
        title={t("workforceInsight.drawer.traceTitle")}
        badge={detail.shifts.length}
        defaultOpen
      >
        <ShiftTrace detail={detail} lang={lang} />
      </AxCollapsibleSection>

      <AxCollapsibleSection
        title={t("workforceInsight.drawer.scoreBreakdownTitle")}
        defaultOpen={false}
      >
        <ScoreBreakdown detail={detail} t={t} />
      </AxCollapsibleSection>

      <AxCollapsibleSection
        title={t("workforceInsight.drawer.howScoringWorksTitle")}
        defaultOpen={false}
      >
        <ScoringFormula t={t} />
      </AxCollapsibleSection>
    </div>
  );
}

type WorkerHeaderProps = {
  detail: WorkerDetail;
  totalHours: number;
  totalShifts: number;
  statusTone: string;
  statusLabel: string;
  starCount: number;
  t: TFunction;
};

async function copyWorkerId(workerId: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(workerId);
  } catch (error) {
    console.error("Failed to copy worker ID", error);
  }
}

function WorkerHeader({
  detail,
  totalHours,
  totalShifts,
  statusTone,
  statusLabel,
  starCount,
  t,
}: WorkerHeaderProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3.5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
            {t("workforceInsight.drawer.workerDetail")}
          </div>

          <h2 className="mt-2 truncate text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
            {detail.workerName || detail.workerId}
          </h2>

          <div className="mt-1 flex min-w-0 items-center gap-1 text-sm leading-5 text-slate-500">
            <span className="truncate">{detail.workerId}</span>

            <AxCopyButton text={detail.workerId} size="xs" />
          </div>

          <div className="mt-3 flex items-center gap-2">
            <div className="text-base leading-none text-amber-500">
              {"★".repeat(starCount)}
              <span className="text-slate-300">
                {"★".repeat(5 - starCount)}
              </span>
            </div>

            <div className="text-sm font-medium text-slate-900">
              {detail.operationalScore}
            </div>
          </div>
        </div>

        <div
          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${statusTone}`}
        >
          {statusLabel}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <ScoreChip
          label={t("workforceInsight.drawer.totalHours")}
          value={formatHours(totalHours)}
        />
        <ScoreChip
          label={t("workforceInsight.drawer.totalShifts")}
          value={totalShifts}
        />
        <ScoreChip
          label={t("workforceInsight.drawer.finalScore")}
          value={detail.operationalScore}
          tone={statusTone}
        />
      </div>
    </section>
  );
}

function ScoreChip({
  label,
  value,
  tone = "border-slate-200 bg-slate-50 text-slate-700",
}: {
  label: string;
  value: number;
  tone?: string;
}) {
  return (
    <div className={`rounded-2xl border px-3 py-2 ${tone}`}>
      <div className="text-[10px] font-medium uppercase tracking-wide opacity-80 sm:text-[11px]">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold leading-none">{value}</div>
    </div>
  );
}

function DisciplineAlert({
  detail,
  disciplineCount,
  t,
}: {
  detail: WorkerDetail;
  disciplineCount: number;
  t: TFunction;
}) {
  return (
    <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
            ⚠ {t("workforceInsight.drawer.disciplineAlertTitle")}
          </div>

          <div className="mt-1 text-xs leading-5 text-rose-600">
            {t("workforceInsight.drawer.disciplineAlertSubtitle")}
          </div>
        </div>

        <div className="text-right">
          <div className="text-[11px] uppercase tracking-wide text-rose-500">
            {t("workforceInsight.drawer.impact")}
          </div>
          <div className="text-xl font-semibold text-rose-700">
            -{detail.disciplinePenalty}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="rounded-full border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700">
          {disciplineCount} {t("workforceInsight.drawer.traceCountSuffix")}
        </span>
      </div>

      <div className="mt-3 text-sm leading-5 text-rose-800">
        {t("workforceInsight.drawer.disciplineAlertHint")}
      </div>
    </section>
  );
}

function ScoreBreakdown({ detail, t }: { detail: WorkerDetail; t: TFunction }) {
  return (
    <div className="space-y-3">
      <ScoreRow
        label={t("workforceInsight.drawer.productivity")}
        value={detail.productivityScore}
        description={t("workforceInsight.drawer.productivityHint")}
      />
      <ScoreRow
        label={t("workforceInsight.drawer.utilization")}
        value={detail.utilizationScore}
        description={t("workforceInsight.drawer.utilizationHint")}
      />
      <ScoreRow
        label={t("workforceInsight.drawer.stability")}
        value={detail.stabilityScore}
        description={t("workforceInsight.drawer.stabilityHint")}
      />
      <ScoreRow
        label={t("workforceInsight.drawer.disciplinePenalty")}
        value={-detail.disciplinePenalty}
        description={t("workforceInsight.drawer.disciplinePenaltyHint")}
      />
    </div>
  );
}

function ScoreRow({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm font-medium text-slate-900">{label}</div>
          <div className="mt-1 text-xs leading-5 text-slate-500">
            {description}
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="text-xl font-semibold tracking-tight text-slate-900">
            {value}
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoringFormula({ t }: { t: TFunction }) {
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {t("workforceInsight.drawer.formulaTitle")}
        </div>
        <div className="mt-2 text-sm font-medium leading-5 text-slate-900">
          {t("workforceInsight.drawer.productivity")} +{" "}
          {t("workforceInsight.drawer.utilization")} +{" "}
          {t("workforceInsight.drawer.stability")} -{" "}
          {t("workforceInsight.drawer.disciplinePenalty")}
        </div>
      </div>

      <div className="space-y-2 text-sm leading-6 text-slate-600">
        <FormulaLine
          label={t("workforceInsight.drawer.productivity")}
          value={t("workforceInsight.drawer.howScoringWorksProductivity")}
        />
        <FormulaLine
          label={t("workforceInsight.drawer.utilization")}
          value={t("workforceInsight.drawer.howScoringWorksUtilization")}
        />
        <FormulaLine
          label={t("workforceInsight.drawer.stability")}
          value={t("workforceInsight.drawer.howScoringWorksStability")}
        />
        <FormulaLine
          label={t("workforceInsight.drawer.disciplinePenalty")}
          value={t("workforceInsight.drawer.howScoringWorksDiscipline")}
        />
      </div>
    </div>
  );
}

function FormulaLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="font-medium text-slate-900">{label}:</span> {value}
    </div>
  );
}

function ShiftTrace({ detail, lang }: { detail: WorkerDetail; lang: string }) {
  const sortedShifts = [...detail.shifts].sort((a, b) => {
    const priorityA = a.isDisciplineIssue ? 0 : a.isOff ? 1 : 2;
    const priorityB = b.isDisciplineIssue ? 0 : b.isOff ? 1 : 2;

    if (priorityA !== priorityB) {
      return priorityA - priorityB;
    }

    const dateCompare = b.date.localeCompare(a.date);

    if (dateCompare !== 0) {
      return dateCompare;
    }

    return b.start.localeCompare(a.start);
  });

  return (
    <div className="space-y-2.5">
      {sortedShifts.map((shift, index) => (
        <ShiftCard
          key={`${shift.workerId}-${shift.date}-${shift.start}-${index}`}
          shift={shift}
          lang={lang}
        />
      ))}
    </div>
  );
}

function ShiftCard({
  shift,
  lang,
}: {
  shift: WorkerDetail["shifts"][number];
  lang: string;
}) {
  const isIssue = shift.isDisciplineIssue;
  const statusLabel = shift.status.replace(/_/g, " ");

  return (
    <div
      className={[
        "rounded-2xl border p-3 shadow-sm",
        isIssue ? "border-rose-200 bg-rose-50" : "border-slate-200 bg-white",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-950">
            {formatDisplayDate(shift.date, lang)}
          </div>

          <div className="mt-1 text-sm text-slate-700">
            {shift.start} → {shift.end}
            <span className="ml-2 font-semibold">
              {shift.durationHours.toFixed(1)}h
            </span>
          </div>
        </div>

        <div
          className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${getShiftStatusTone(
            shift.status,
          )}`}
        >
          {statusLabel}
        </div>
      </div>

      <div className="mt-2 text-sm leading-5 text-slate-700">
        {shift.outletName || shift.outletId}
      </div>

      {shift.remarks ? (
        <div className="mt-3 rounded-xl border border-rose-200 bg-white px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-rose-500">
            Reason
          </div>
          <div className="mt-1 text-xs leading-5 text-rose-700">
            {shift.remarks}
          </div>
        </div>
      ) : null}
    </div>
  );
}
