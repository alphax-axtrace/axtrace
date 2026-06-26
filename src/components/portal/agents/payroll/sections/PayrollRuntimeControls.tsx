"use client";

import { useState } from "react";

import AxFilterPanel, {
  type AxFilterOption,
} from "@/components/shared/ui/AxFilterPanel";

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
  t: (key: string) => string;
};

export function PayrollRuntimeControls(props: Props) {
  const [startDate, setStartDate] = useState("2026-07-16");
  const [endDate, setEndDate] = useState("2026-08-15");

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
    <div className="space-y-3">
      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-[220px] flex-col gap-1 text-xs font-semibold text-slate-500">
            {props.t("payroll.cycle.title")}
            <select
              value={props.selectedCycleId ?? ""}
              onChange={(event) => props.onSelectCycle(event.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900"
            >
              <option value="">{props.t("payroll.cycle.noCycle")}</option>

              {props.cycles.map((cycle) => (
                <option
                  key={cycle.payrollCycleId}
                  value={cycle.payrollCycleId}
                >
                  {cycle.startDate} → {cycle.endDate}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
            {props.t("payroll.cycle.startDate")}
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
            {props.t("payroll.cycle.endDate")}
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
            {props.t("payroll.actions.createCycle")}
          </button>

          <button
            type="button"
            onClick={() => void props.onGenerateSnapshot()}
            disabled={props.loading}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold hover:bg-slate-50 disabled:opacity-50"
          >
            {props.t("payroll.actions.generateSnapshot")}
          </button>

          <button
            type="button"
            onClick={() => void props.onValidate()}
            disabled={props.loading}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold hover:bg-slate-50 disabled:opacity-50"
          >
            {props.t("payroll.actions.validate")}
          </button>

          <button
            type="button"
            onClick={() => void props.onGeneratePreview("draft")}
            disabled={props.loading}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {props.t("payroll.actions.generatePreview")}
          </button>

          <button
            type="button"
            onClick={() => void props.onExportExcel()}
            disabled={props.loading || props.exporting}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            {props.exporting
              ? props.t("payroll.state.exporting")
              : props.t("payroll.actions.exportExcel")}
          </button>
        </div>
      </div>

      <AxFilterPanel
        searchValue={props.searchQuery}
        onSearchChange={props.onSearchQueryChange}
        searchPlaceholder={props.t("payroll.toolbar.search")}
        selects={[
          {
            key: "status",
            value: props.statusFilter,
            onChange: (value) =>
              props.onStatusFilterChange(value as PayrollStatusFilter),
            options: statusOptions,
            ariaLabel: props.t("payroll.toolbar.status"),
          },
          {
            key: "payType",
            value: props.payTypeFilter,
            onChange: (value) =>
              props.onPayTypeFilterChange(value as PayrollPayTypeFilter),
            options: payTypeOptions,
            ariaLabel: props.t("payroll.toolbar.payType"),
          },
        ]}
      />
    </div>
  );
}