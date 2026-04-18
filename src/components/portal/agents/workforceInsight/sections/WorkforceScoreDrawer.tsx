"use client";

import { useMemo } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { WorkerDetail } from "@/lib/workforceInsight/types";

function getStatusTone(score: number): string {
  if (score >= 75) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (score >= 60) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  return "border-rose-200 bg-rose-50 text-rose-700";
}

function getStatusLabel(score: number, t: (key: string) => string): string {
  if (score >= 75) {
    return t("workforceInsight.drawer.statusStable");
  }

  if (score >= 60) {
    return t("workforceInsight.drawer.statusWatch");
  }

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

type ScoreChipProps = {
  label: string;
  value: number;
  tone?: string;
};

function ScoreChip({
  label,
  value,
  tone = "border-slate-200 bg-slate-50 text-slate-700",
}: ScoreChipProps) {
  return (
    <div className={`rounded-2xl border px-3 py-2 ${tone}`}>
      <div className="text-[11px] font-medium uppercase tracking-wide opacity-80">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold leading-none">{value}</div>
    </div>
  );
}

type ScoreRowProps = {
  label: string;
  value: number;
  description: string;
};

function ScoreRow({
  label,
  value,
  description,
}: ScoreRowProps) {
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm font-medium text-gray-900">{label}</div>
          <div className="mt-1 text-xs leading-5 text-gray-500">
            {description}
          </div>
        </div>

        <div className="text-right">
          <div className="text-xl font-semibold tracking-tight text-gray-900">
            {value}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WorkforceScoreDrawer({
  detail,
  onClose,
}: {
  detail: WorkerDetail;
  onClose: () => void;
}) {
  const { t } = useI18n();

  const totalHours = useMemo(
    () => detail.shifts.reduce((sum, shift) => sum + shift.durationHours, 0),
    [detail.shifts]
  );

  const totalShifts = detail.shifts.length;
  const statusTone = getStatusTone(detail.operationalScore);
  const statusLabel = getStatusLabel(detail.operationalScore, t);
  const starCount = getStarCount(detail.operationalScore);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/20 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="h-full w-[460px] overflow-auto border-l bg-gradient-to-b from-white to-slate-50 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6">
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">
                {t("workforceInsight.drawer.workerDetail")}
              </div>

              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-gray-950">
                {detail.workerName || detail.workerId}
              </h2>

              <div className="mt-1 text-sm text-gray-500">
                {detail.workerLabel}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <div className="text-lg leading-none text-amber-500">
                  {"★".repeat(starCount)}
                  <span className="text-slate-300">
                    {"★".repeat(5 - starCount)}
                  </span>
                </div>
                <div className="text-sm font-medium text-gray-900">
                  {detail.operationalScore}
                </div>
              </div>
            </div>

            <div
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusTone}`}
            >
              {statusLabel}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <ScoreChip
              label={t("workforceInsight.drawer.totalHours")}
              value={Number(totalHours.toFixed(1))}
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
        </div>
{detail.disciplinePenalty > 0 && (
  <div className="mb-6 rounded-3xl border border-rose-200 bg-rose-50 p-5 shadow-sm">
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
          ⚠ {t("workforceInsight.drawer.disciplineAlertTitle") || "Discipline issue detected"}
        </div>

        <div className="mt-1 text-xs text-rose-600">
          {t("workforceInsight.drawer.disciplineAlertSubtitle") || "This affects operational score and worker reliability"}
        </div>
      </div>

      <div className="text-right">
        <div className="text-[11px] uppercase tracking-wide text-rose-500">
          Impact
        </div>
        <div className="text-xl font-semibold text-rose-700">
          -{detail.disciplinePenalty}
        </div>
      </div>
    </div>

    <div className="mt-4 text-sm text-rose-800">
      {t("workforceInsight.drawer.disciplineAlertHint") || "Review attendance pattern and follow up if repeated"}
    </div>
  </div>
)}
        <div className="mb-6 rounded-3xl border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-gray-900">
                {t("workforceInsight.drawer.scoreBreakdownTitle")}
              </div>
              <div className="mt-1 text-xs leading-5 text-gray-500">
                {t("workforceInsight.drawer.scoreBreakdownSubtitle")}
              </div>
            </div>

            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wide text-gray-400">
                {t("workforceInsight.drawer.finalScore")}
              </div>
              <div className="text-2xl font-semibold tracking-tight text-gray-950">
                {detail.operationalScore}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3">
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
        </div>

        <div className="mb-6 rounded-3xl border bg-white p-5 shadow-sm">
          <div className="text-sm font-semibold text-gray-900">
            {t("workforceInsight.drawer.howScoringWorksTitle")}
          </div>

          <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t("workforceInsight.drawer.formulaTitle")}
            </div>
            <div className="mt-2 text-sm font-medium text-slate-900">
              {t("workforceInsight.drawer.productivity")} +{" "}
              {t("workforceInsight.drawer.utilization")} +{" "}
              {t("workforceInsight.drawer.stability")} -{" "}
              {t("workforceInsight.drawer.disciplinePenalty")}
            </div>
          </div>

          <div className="mt-4 space-y-2 text-sm leading-6 text-gray-600">
            <div>
              <span className="font-medium text-gray-900">
                {t("workforceInsight.drawer.productivity")}:
              </span>{" "}
              {t("workforceInsight.drawer.howScoringWorksProductivity")}
            </div>

            <div>
              <span className="font-medium text-gray-900">
                {t("workforceInsight.drawer.utilization")}:
              </span>{" "}
              {t("workforceInsight.drawer.howScoringWorksUtilization")}
            </div>

            <div>
              <span className="font-medium text-gray-900">
                {t("workforceInsight.drawer.stability")}:
              </span>{" "}
              {t("workforceInsight.drawer.howScoringWorksStability")}
            </div>

            <div>
              <span className="font-medium text-gray-900">
                {t("workforceInsight.drawer.disciplinePenalty")}:
              </span>{" "}
              {t("workforceInsight.drawer.howScoringWorksDiscipline")}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <div className="text-base font-semibold text-gray-950">
              {t("workforceInsight.drawer.traceTitle")}
            </div>

            <div className="text-xs text-gray-500">
              {detail.shifts.length} {t("workforceInsight.drawer.traceCountSuffix")}
            </div>
          </div>

          <div className="space-y-3">
            {detail.shifts.map((shift, index) => (
              <div
                key={`${shift.workerId}-${shift.date}-${shift.start}-${index}`}
                className="rounded-2xl border bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">
                      {shift.date}
                    </div>

                    <div className="mt-1 text-sm text-gray-700">
                      {shift.start} → {shift.end} ({shift.durationHours.toFixed(1)}h)
                    </div>

                    <div className="mt-2 text-sm text-gray-600">
                      {shift.outletName || shift.outletId}
                    </div>
                  </div>

                  <div
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${getShiftStatusTone(
                      shift.status
                    )}`}
                  >
                    {shift.status}
                  </div>
                </div>

                {shift.remarks ? (
                  <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {shift.remarks}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}