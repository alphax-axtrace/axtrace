"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type {
  PayrollCycle,
  PayrollCycleId,
  PayrollPayTypeFilter,
  PayrollStatusFilter,
} from "@/lib/payroll/types";

type Props = {
  cycles: PayrollCycle[];
  selectedCycleId: PayrollCycleId | null;
  statusFilter: PayrollStatusFilter;
  payTypeFilter: PayrollPayTypeFilter;
  searchQuery: string;
  loading: boolean;
  exporting: boolean;
  onSelectCycle: (cycleId: PayrollCycleId) => void;
  onCreateCycle: (input: { startDate: string; endDate: string }) => Promise<void>;
  onGenerateSnapshot: () => Promise<void>;
  onValidate: () => Promise<void>;
  onGeneratePreview: (mode: "draft" | "strict") => Promise<void>;
  onExportExcel: () => Promise<void>;
  onStatusFilterChange: (filter: PayrollStatusFilter) => void;
  onPayTypeFilterChange: (filter: PayrollPayTypeFilter) => void;
  onSearchQueryChange: (query: string) => void;
};

export function PayrollCycleToolbar(props: Props) {
  const { t } = useI18n();
  const [startDate, setStartDate] = useState("2026-07-16");
  const [endDate, setEndDate] = useState("2026-08-15");

  return (
    <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[220px] flex-col gap-1 text-xs font-semibold text-slate-500">
          {t("payroll.cycle.title")}
          <select
            value={props.selectedCycleId ?? ""}
            onChange={(event) => props.onSelectCycle(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900"
          >
            <option value="">{t("payroll.cycle.noCycle")}</option>
            {props.cycles.map((cycle) => (
              <option key={cycle.payrollCycleId} value={cycle.payrollCycleId}>
                {cycle.startDate} → {cycle.endDate}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
          {t("payroll.cycle.startDate")}
          <input
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
          {t("payroll.cycle.endDate")}
          <input
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </label>

        <button
          type="button"
          onClick={() => void props.onCreateCycle({ startDate, endDate })}
          disabled={props.loading}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold hover:bg-slate-50 disabled:opacity-50"
        >
          {t("payroll.actions.createCycle")}
        </button>

        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
          {t("payroll.toolbar.status")}
          <select
            value={props.statusFilter}
            onChange={(event) =>
              props.onStatusFilterChange(
                event.target.value as PayrollStatusFilter,
              )
            }
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="ALL">{t("payroll.filters.all")}</option>
            <option value="READY">{t("payroll.filters.ready")}</option>
            <option value="WARNING">{t("payroll.filters.warning")}</option>
            <option value="BLOCKED">{t("payroll.filters.blocked")}</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
          {t("payroll.toolbar.payType")}
          <select
            value={props.payTypeFilter}
            onChange={(event) =>
              props.onPayTypeFilterChange(
                event.target.value as PayrollPayTypeFilter,
              )
            }
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="ALL">{t("payroll.filters.all")}</option>
            <option value="MONTHLY">{t("payroll.filters.monthly")}</option>
            <option value="HOURLY">{t("payroll.filters.hourly")}</option>
            <option value="DAILY">{t("payroll.filters.daily")}</option>
          </select>
        </label>

        <input
          value={props.searchQuery}
          onChange={(event) => props.onSearchQueryChange(event.target.value)}
          placeholder={t("payroll.toolbar.search")}
          className="min-w-[260px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />

        <button
          type="button"
          onClick={() => void props.onGenerateSnapshot()}
          disabled={props.loading}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold hover:bg-slate-50 disabled:opacity-50"
        >
          {t("payroll.actions.generateSnapshot")}
        </button>

        <button
          type="button"
          onClick={() => void props.onValidate()}
          disabled={props.loading}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold hover:bg-slate-50 disabled:opacity-50"
        >
          {t("payroll.actions.validate")}
        </button>

        <button
          type="button"
          onClick={() => void props.onGeneratePreview("draft")}
          disabled={props.loading}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {t("payroll.actions.generatePreview")}
        </button>

        <button
          type="button"
          onClick={() => void props.onExportExcel()}
          disabled={props.loading || props.exporting}
          className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
        >
          {props.exporting
            ? t("payroll.state.exporting")
            : t("payroll.actions.exportExcel")}
        </button>
      </div>
    </div>
  );
}