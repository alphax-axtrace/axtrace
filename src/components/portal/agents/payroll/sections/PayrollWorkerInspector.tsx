"use client";

import AxCollapsibleSection from "@/components/shared/ui/AxCollapsibleSection";
import AxIndeterminateProgress from "@/components/shared/ui/AxIndeterminateProgress";
import {
  formatWorkingPackage,
  getValidationIssueContent,
} from "@/lib/payroll/formatters";

import type {
  PayrollPreviewRow,
  PayrollValidationIssue,
} from "@/lib/payroll/types";

import {
  formatPayrollAmount,
  formatPayrollRaw,
  getPayrollStatusClass,
} from "../selectors";

type Props = {
  row: PayrollPreviewRow | null;
  validationIssues: PayrollValidationIssue[];
  loading: boolean;
  t: (key: string) => string;
};

function InfoBlock({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </div>
      <div className="mt-1 break-words text-sm font-medium text-slate-800">
        {value || "-"}
      </div>
    </div>
  );
}

export default function PayrollWorkerInspector({
  row,
  validationIssues,
  loading,
  t,
}: Props) {
  if (loading) {
    return (
      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-4 text-sm text-slate-500 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        {t("common.loading")}
      </div>
    );
  }

  if (!row) {
    return (
      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-4 text-sm text-slate-500 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        {t("payroll.drawer.noWorker")}
      </div>
    );
  }

  return (
    <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.05)] lg:min-h-0 lg:overflow-y-auto">
      <div className="border-b border-slate-100 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-500">
              {row.workerId}
            </div>
            <div className="mt-1 text-lg font-bold text-slate-950">
              {row.workerName || "-"}
            </div>
            <div className="mt-2 text-sm font-semibold text-slate-700">
              {formatPayrollAmount(row.netPay)}
            </div>
          </div>

          <span
            className={[
              "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1",
              getPayrollStatusClass(row.status),
            ].join(" ")}
          >
            {formatPayrollRaw(row.status)}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* {loading ? (
          <AxIndeterminateProgress label={t("common.loading")} />
        ) : null} */}

        <AxCollapsibleSection
          title={t("payroll.drawer.overview")}
          defaultOpen
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <InfoBlock
              label={t("payroll.table.payrollPackage")}
              value={formatWorkingPackage(row.payrollPackage, t)}
            />
            <InfoBlock label={t("payroll.table.payType")} value={row.payType} />
            <InfoBlock
              label={t("payroll.table.grossPay")}
              value={formatPayrollAmount(row.grossPay)}
            />
            <InfoBlock
              label={t("payroll.table.netPay")}
              value={formatPayrollAmount(row.netPay)}
            />
          </div>
        </AxCollapsibleSection>

        <AxCollapsibleSection
          title={t("payroll.attendance.title")}
          defaultOpen
        >
          <div className="grid gap-2 sm:grid-cols-3">
            <InfoBlock
              label={t("payroll.attendance.scheduledWorkingDays")}
              value={String(row.scheduledWorkingDays)}
            />
            <InfoBlock
              label={t("payroll.table.workedDays")}
              value={String(row.workedDays)}
            />
            <InfoBlock
              label={t("payroll.table.workedHours")}
              value={String(row.workedHours)}
            />
            <InfoBlock
              label={t("payroll.attendance.weeklyOffDays")}
              value={String(row.weeklyOffDaysCount)}
            />
            <InfoBlock
              label={t("payroll.attendance.noPayLeaveDays")}
              value={String(row.noPayLeaveDaysCount)}
            />
            <InfoBlock
              label={t("payroll.attendance.annualLeaveDays")}
              value={String(row.annualLeaveDaysCount)}
            />
            <InfoBlock
              label={t("payroll.attendance.medicalLeaveDays")}
              value={String(row.medicalLeaveDaysCount)}
            />
            <InfoBlock
              label={t("payroll.attendance.publicHolidayPaidDays")}
              value={String(row.publicHolidayPaidDaysCount)}
            />
            <InfoBlock
              label={t("payroll.attendance.unknownAttendanceDays")}
              value={String(row.unknownAttendanceDaysCount)}
            />
          </div>
        </AxCollapsibleSection>

        <AxCollapsibleSection
          title={t("payroll.validation.issues")}
          badge={validationIssues.length}
          defaultOpen
        >
          {validationIssues.length === 0 ? (
            <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
              {t("payroll.filters.ready")}
            </div>
          ) : (
            <div className="space-y-2">
              {validationIssues.map((issue) => {
                const content = getValidationIssueContent(issue.issueType || issue.message);

                return (
                  <div
                    key={`${issue.workerId}-${issue.issueType}-${issue.message}`}
                    className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm"
                  >
                    <div className="font-bold text-amber-900">
                      ⚠ {t(content.titleKey)}
                    </div>

                    <div className="mt-1 text-amber-700">
                      {t(content.descriptionKey)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </AxCollapsibleSection>
      </div>
    </div>
  );
}