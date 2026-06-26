"use client";

import { useI18n } from "@/i18n/LanguageProvider";
import type {
  PayrollPreviewRow,
  PayrollWorkerId,
} from "@/lib/payroll/types";

type Props = {
  rows: PayrollPreviewRow[];
  loading: boolean;
  onOpenWorker: (workerId: PayrollWorkerId) => void;
};

function formatMoney(value: number): string {
  return value.toLocaleString("en-SG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function PayrollPreviewTable({ rows, loading, onOpenWorker }: Props) {
  const { t } = useI18n();

  return (
    <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="text-sm font-bold text-slate-900">
          {t("payroll.preview.title")}
        </div>

        {loading ? (
          <div className="text-xs font-semibold text-slate-400">
            {t("payroll.state.loading")}
          </div>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <div className="p-8 text-center">
          <div className="text-sm font-bold text-slate-700">
            {t("payroll.preview.emptyTitle")}
          </div>
          <div className="mt-1 text-sm text-slate-500">
            {t("payroll.preview.emptyDescription")}
          </div>
        </div>
      ) : (
        <div className="overflow-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("payroll.table.worker")}</th>
                <th className="px-4 py-3">{t("payroll.table.workerId")}</th>
                <th className="px-4 py-3">
                  {t("payroll.table.payrollPackage")}
                </th>
                <th className="px-4 py-3">{t("payroll.table.payType")}</th>
                <th className="px-4 py-3">{t("payroll.table.workedHours")}</th>
                <th className="px-4 py-3">{t("payroll.table.workedDays")}</th>
                <th className="px-4 py-3">{t("payroll.table.grossPay")}</th>
                <th className="px-4 py-3">{t("payroll.table.netPay")}</th>
                <th className="px-4 py-3">{t("payroll.table.status")}</th>
                <th className="px-4 py-3">{t("payroll.table.actions")}</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row) => (
                <tr
                  key={`${row.payrollCycleId}-${row.workerId}`}
                  className="border-t border-slate-100"
                >
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {row.workerName || "-"}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{row.workerId}</td>
                  <td className="px-4 py-3">{row.payrollPackage || "-"}</td>
                  <td className="px-4 py-3">{row.payType || "-"}</td>
                  <td className="px-4 py-3">{row.workedHours}</td>
                  <td className="px-4 py-3">{row.workedDays}</td>
                  <td className="px-4 py-3">
                    SGD {formatMoney(row.grossPay)}
                  </td>
                  <td className="px-4 py-3 font-bold">
                    SGD {formatMoney(row.netPay)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-slate-200 px-2 py-1 text-xs font-bold">
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onOpenWorker(row.workerId)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-bold hover:bg-slate-50"
                    >
                      {t("payroll.table.view")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}