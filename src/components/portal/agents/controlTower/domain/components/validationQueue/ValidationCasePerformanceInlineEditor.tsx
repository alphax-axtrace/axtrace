"use client";

import { useMemo, useState } from "react";

import type { ValidationCase } from "@/lib/controlTower/types";

import {
  calculatePerformancePreview,
  findRelatedPerformanceCases,
  readPerformanceEvidence,
  type PerformanceApplyScope,
} from "../../utils/validationCasePerformance";

type Props = {
  cases: ValidationCase[];
  selectedCase: ValidationCase;
  saving: boolean;
  t: (key: string) => string;
  onApply: (
    relatedCases: ValidationCase[],
    standardUph: number,
    scope: PerformanceApplyScope,
  ) => Promise<void>;
};

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString() : "0";
}

function formatPct(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "-";
  }

  return `${value.toFixed(2)}%`;
}

export function ValidationCasePerformanceInlineEditor({
  cases,
  selectedCase,
  saving,
  t,
  onApply,
}: Props) {
  const evidence = useMemo(
    () => readPerformanceEvidence(selectedCase),
    [selectedCase],
  );

  const [scope, setScope] = useState<PerformanceApplyScope>("group");
  const [uphInput, setUphInput] = useState(
    evidence.standardUph > 0 ? String(evidence.standardUph) : "",
  );

  const standardUph = Number(uphInput);

  const isValidUph = Number.isFinite(standardUph) && standardUph > 0;

  const relatedCases = useMemo(
    () => findRelatedPerformanceCases(cases, selectedCase, scope),
    [cases, scope, selectedCase],
  );

  const preview = useMemo(
    () =>
      calculatePerformancePreview(
        evidence.actualOutputQty,
        evidence.runtimeHours,
        isValidUph ? standardUph : 0,
      ),
    [evidence.actualOutputQty, evidence.runtimeHours, isValidUph, standardUph],
  );

  return (
    <div className="border-t border-slate-200 bg-blue-50/40 px-4 py-4">
      <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
              {t("controlTower.validationQueue.performance.inlineFix")}
            </div>

            <div className="mt-1 text-sm font-bold text-slate-950">
              {evidence.productName || evidence.productCode || "-"}
            </div>

            <div className="mt-1 text-xs text-slate-500">
              {t("controlTower.validationQueue.fields.mo")}:{" "}
              {evidence.moCode || "-"} ·{" "}
              {t("controlTower.validationQueue.fields.workCenter")}:{" "}
              {evidence.workCenterCode || "-"} ·{" "}
              {t("controlTower.validationQueue.fields.process")}:{" "}
              {evidence.processCode || "-"}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <div className="text-slate-500">
                {t("controlTower.validationQueue.fields.output")}
              </div>
              <div className="mt-1 font-bold text-slate-900">
                {formatNumber(evidence.actualOutputQty)}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <div className="text-slate-500">
                {t("controlTower.validationQueue.fields.runtime")}
              </div>
              <div className="mt-1 font-bold text-slate-900">
                {formatNumber(evidence.runtimeHours)}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 px-3 py-2">
              <div className="text-slate-500">
                {t(
                  "controlTower.validationQueue.performance.previewPerformance",
                )}
              </div>
              <div className="mt-1 font-bold text-slate-900">
                {formatPct(preview.performancePct)}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-[180px_minmax(0,1fr)_160px] lg:items-end">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600">
              {t("controlTower.validationQueue.fields.uph")}
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={uphInput}
              onChange={(event) => {
                setUphInput(event.target.value);
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-blue-400"
              placeholder={t(
                "controlTower.validationQueue.performance.enterUph",
              )}
            />
          </label>

          <div>
            <div className="text-xs font-semibold text-slate-600">
              {t("controlTower.validationQueue.performance.applyScope")}
            </div>

            <div className="mt-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setScope("group");
                }}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                  scope === "group"
                    ? "border-blue-300 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {t("controlTower.validationQueue.performance.scopeGroup")}
              </button>

              <button
                type="button"
                onClick={() => {
                  setScope("mo");
                }}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                  scope === "mo"
                    ? "border-blue-300 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {t("controlTower.validationQueue.performance.scopeMo")}
              </button>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              {t("controlTower.validationQueue.performance.affectedCases")}:{" "}
              {relatedCases.length}
            </p>
          </div>

          <button
            type="button"
            disabled={!isValidUph || saving || relatedCases.length === 0}
            onClick={() => {
              void onApply(relatedCases, standardUph, scope);
            }}
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {saving
              ? t("common.saving")
              : t("controlTower.validationQueue.performance.apply")}
          </button>
        </div>
      </div>
    </div>
  );
}
