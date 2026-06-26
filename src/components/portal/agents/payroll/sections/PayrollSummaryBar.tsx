"use client";

import { useI18n } from "@/i18n/LanguageProvider";
import type { PayrollValidationSummary } from "@/lib/payroll/types";

type Props = {
  summary: PayrollValidationSummary | null;
};

export function PayrollSummaryBar({ summary }: Props) {
  const { t } = useI18n();

  if (!summary) {
    return (
      <div className="rounded-[20px] border border-dashed border-slate-300 bg-white px-4 py-3 text-sm text-slate-500">
        {t("payroll.summary.noSummary")}
      </div>
    );
  }

  const readyCount = Math.max(summary.snapshotCount - summary.blockerCount, 0);
  const readiness =
    summary.snapshotCount > 0
      ? Math.round((readyCount / summary.snapshotCount) * 100)
      : 0;

  return (
    <div className="flex flex-wrap gap-3 rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm">
      <span className="font-bold text-emerald-700">
        {readyCount} {t("payroll.summary.ready")}
      </span>
      <span className="font-bold text-amber-700">
        {summary.issueCount} {t("payroll.summary.warning")}
      </span>
      <span className="font-bold text-rose-700">
        {summary.blockerCount} {t("payroll.summary.blocked")}
      </span>
      <span className="font-bold text-slate-700">
        {readiness}% {t("payroll.summary.readiness")}
      </span>
    </div>
  );
}