"use client";

import type {
  PayrollPreviewRow,
  PayrollWorkerId,
} from "@/lib/payroll/types";

import {
  formatPayrollAmount,
  formatPayrollRaw,
  getPayrollStatusClass,
} from "../selectors";

import { formatWorkingPackage } from "@/lib/payroll/formatters";

type Props = {
  rows: PayrollPreviewRow[];
  selectedWorkerId: PayrollWorkerId | null;
  loading: boolean;
  onSelectWorker: (workerId: PayrollWorkerId) => void;
  t: (key: string) => string;
};

function Chip({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
        className,
      ].join(" ")}
    >
      {label}
    </span>
  );
}

export default function PayrollPreviewList({
  rows,
  selectedWorkerId,
  loading,
  onSelectWorker,
  t,
}: Props) {
  return (
    <div className="flex min-h-0 flex-col rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.05)] lg:min-h-0 lg:overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <div className="text-sm font-bold">
            {t("payroll.preview.title")}
          </div>
          <div className="text-xs text-slate-500">
            {rows.length} {t("common.total")}
          </div>
        </div>
      </div>

      <div className="lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pb-8">
        {loading ? (
          <div className="p-4 text-sm text-slate-500">
            {t("common.loading")}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4 text-sm text-slate-500">
            {t("payroll.preview.emptyTitle")}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 pb-6">
            {rows.map((row) => {
              const active = row.workerId === selectedWorkerId;

              return (
                <button
                  key={`${row.payrollCycleId}-${row.workerId}`}
                  type="button"
                  onClick={() => onSelectWorker(row.workerId)}
                  className={[
                    "block w-full px-4 py-3 text-left transition",
                    active ? "bg-blue-50" : "bg-white hover:bg-slate-50",
                  ].join(" ")}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-500">
                        {row.workerId}
                      </div>
                      <div className="mt-1 line-clamp-2 break-words text-sm font-bold text-slate-900">
                        {row.workerName || "-"}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {row.workedDays} {t("payroll.table.workedDays")} ·{" "}
                        {row.workedHours} {t("payroll.table.workedHours")}
                      </div>

                      <div className="mt-1 text-xs text-slate-500">
                        {t("payroll.attendance.scheduled")}:{" "}
                        <span className="font-semibold text-slate-700">
                          {row.scheduledWorkingDays}
                        </span>{" "}
                        · {t("payroll.attendance.off")}:{" "}
                        <span className="font-semibold text-slate-700">
                          {row.weeklyOffDaysCount}
                        </span>{" "}
                        · {t("payroll.attendance.npl")}:{" "}
                        <span className="font-semibold text-rose-700">
                          {row.noPayLeaveDaysCount}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-left text-[11px] text-slate-500 sm:text-right">
                      <div className="font-bold text-slate-800">
                        {formatPayrollAmount(row.netPay)}
                      </div>
                      <div className="mt-1 text-slate-400">
                        {formatWorkingPackage(row.payrollPackage, t)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Chip
                      label={formatPayrollRaw(row.status)}
                      className={getPayrollStatusClass(row.status)}
                    />

                    {row.payType ? (
                      <Chip
                        label={formatPayrollRaw(row.payType)}
                        className="bg-slate-50 text-slate-700 ring-slate-100"
                      />
                    ) : null}

                    {row.warnings.length > 0 ? (
                      <Chip
                        label={`${row.warnings.length} ${t(
                          "payroll.table.warnings",
                        )}`}
                        className="bg-amber-50 text-amber-700 ring-amber-100"
                      />
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}