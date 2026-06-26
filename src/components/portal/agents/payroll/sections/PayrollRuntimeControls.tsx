"use client";

import { useState } from "react";
import { Download } from "lucide-react";

import AxCalendar, {
  type AxCalendarMode,
} from "@/components/shared/ui/AxCalendar";

import type { AxFilterOption } from "@/components/shared/ui/AxFilterPanel";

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
  selectedStartDate: string;
  selectedEndDate: string;
  loading: boolean;
  exporting: boolean;
  onSelectCycle: (cycleId: PayrollCycleId) => void;
  onPayrollPeriodChange: (startDate: string, endDate: string) => Promise<void>;
  onCreateCycle: (input: { startDate: string; endDate: string }) => Promise<void>;
  onGenerateSnapshot: () => Promise<void>;
  onValidate: () => Promise<void>;
  onGeneratePreview: (mode: "draft" | "strict") => Promise<void>;
  onExportExcel: () => Promise<void>;
  onStatusFilterChange: (filter: PayrollStatusFilter) => void;
  onPayTypeFilterChange: (filter: PayrollPayTypeFilter) => void;
  onSearchQueryChange: (query: string) => void;
  t: (key: string) => string;
};

export function PayrollRuntimeControls(props: Props) {
  const [calendarMode, setCalendarMode] =
    useState<AxCalendarMode>("custom");

  const statusOptions: AxFilterOption[] = [
    { value: "ALL", label: props.t("payroll.filters.all") },
    { value: "READY", label: props.t("payroll.filters.ready") },
    { value: "WARNING", label: props.t("payroll.filters.warning") },
    { value: "BLOCKED", label: props.t("payroll.filters.blocked") },
  ];

  const payTypeOptions: AxFilterOption[] = [
    { value: "ALL", label: props.t("payroll.filters.all") },
    { value: "MONTHLY", label: props.t("payroll.filters.monthly") },
    { value: "HOURLY", label: props.t("payroll.filters.hourly") },
    { value: "DAILY", label: props.t("payroll.filters.daily") },
  ];

  return (
    <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white px-6 py-4 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-[320px] text-xs font-semibold text-slate-500">
          <div className="mb-1">{props.t("payroll.cycle.title")}</div>

          <AxCalendar
            mode={calendarMode}
            value={{
              startDate: props.selectedStartDate,
              endDate: props.selectedEndDate,
            }}
            variant="default"
            presetMode="all"
            onModeChange={setCalendarMode}
            onChange={(nextStartDate, nextEndDate) => {
              void props.onPayrollPeriodChange(nextStartDate, nextEndDate);
            }}
          />
        </div>

        <div className="min-w-[280px] flex-1">
          <label className="sr-only" htmlFor="payroll-search">
            {props.t("payroll.toolbar.search")}
          </label>
          <input
            id="payroll-search"
            type="search"
            value={props.searchQuery}
            onChange={(event) => props.onSearchQueryChange(event.target.value)}
            placeholder={props.t("payroll.toolbar.search")}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
          />
        </div>

        <select
          value={props.statusFilter}
          onChange={(event) =>
            props.onStatusFilterChange(event.target.value as PayrollStatusFilter)
          }
          aria-label={props.t("payroll.toolbar.status")}
          className="h-11 w-[150px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
        >
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          value={props.payTypeFilter}
          onChange={(event) =>
            props.onPayTypeFilterChange(event.target.value as PayrollPayTypeFilter)
          }
          aria-label={props.t("payroll.toolbar.payType")}
          className="h-11 w-[150px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
        >
          {payTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => void props.onExportExcel()}
          disabled={props.loading || props.exporting}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {props.exporting
            ? props.t("payroll.state.exporting")
            : props.t("payroll.actions.exportExcel")}
        </button>
      </div>
    </div>
  );
}