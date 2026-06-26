"use client";

import type { PayrollExportRecord } from "@/lib/payroll/types";

import { formatPayrollAmount } from "../selectors";

type Props = {
    records: PayrollExportRecord[];
    loading: boolean;
    t: (key: string) => string;
};

export function PayrollExportHistory({
    records,
    loading,
    t,
}: Props) {

    return (
        <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
                <div className="text-sm font-bold text-slate-900">
                    {t("payroll.export.history")}
                </div>

                {loading ? (
                    <div className="text-xs font-semibold text-slate-400">
                        {t("payroll.state.loading")}
                    </div>
                ) : null}
            </div>

            {records.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
                    <div className="font-bold text-slate-700">
                        {t("payroll.export.noHistory")}
                    </div>
                    <div>{t("payroll.export.noHistoryDescription")}</div>
                </div>
            ) : (
                <div className="space-y-2">
                    {records.map((record) => (
                        <div
                            key={`${record.createdAt}-${record.filename}`}
                            className="rounded-xl border border-slate-100 p-3 text-sm"
                        >
                            <div className="font-bold text-slate-900">
                                {record.filename}
                            </div>
                            <div className="mt-1 text-xs text-slate-500">
                                {record.createdAt} • {record.createdBy} • {record.status}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
                                <span>
                                    {t("payroll.export.workerCount")}: {record.workerCount}
                                </span>
                                <span>
                                    {t("payroll.export.readyCount")}: {record.readyCount}
                                </span>
                                <span>
                                    {t("payroll.export.warningCount")}: {record.warningCount}
                                </span>
                                <span>
                                    {t("payroll.export.blockedCount")}: {record.blockedCount}
                                </span>
                                <span>
                                    {t("payroll.export.netTotal")}:{" "}
                                    {formatPayrollAmount(record.netTotal)}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}