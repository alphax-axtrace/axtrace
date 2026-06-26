"use client";

import { useState } from "react";
import { CalendarPlus } from "lucide-react";

import AxCalendar, {
  type AxCalendarMode,
} from "@/components/shared/ui/AxCalendar";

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
  const [calendarMode, setCalendarMode] =
    useState<AxCalendarMode>("custom");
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
      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white px-8 py-4 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        <div className="grid items-center gap-6 lg:grid-cols-[1fr_auto]">
          <div className="grid grid-cols-3 items-center">
            <div className="pr-8 text-xs font-semibold text-slate-500">
              <div className="mb-1">{props.t("payroll.cycle.title")}</div>

              <AxCalendar
                mode={calendarMode}
                value={{
                  startDate,
                  endDate,
                }}
                variant="default"
                presetMode="all"
                onModeChange={setCalendarMode}
                onChange={(nextStartDate, nextEndDate) => {
                  setStartDate(nextStartDate);
                  setEndDate(nextEndDate);
                }}
              />
            </div>

            <div className="border-l border-slate-200 pl-8 text-xs font-semibold text-slate-500">
              <div>
                {props.t("payroll.cycle.rule")}:{" "}
                <span className="font-bold text-slate-900">
                  Every 31 days (16th → 15th)
                </span>
              </div>

              <div className="mt-2">
                {props.t("payroll.cycle.currency")}:{" "}
                <span className="font-bold text-slate-900">SGD</span>
              </div>
            </div>

            <div className="border-l border-slate-200 pl-8 text-xs font-semibold text-slate-500">
              <div>{props.t("payroll.cycle.nextCycle")}</div>

              <div className="mt-2 text-sm font-bold text-slate-900">
                16 Aug 2026 → 15 Sep 2026
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end pl-8">
            <button
              type="button"
              onClick={() => void props.onCreateCycle({ startDate, endDate })}
              disabled={props.loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-blue-600 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
            >
              <CalendarPlus className="h-4 w-4" />
              {props.t("payroll.actions.createCycle")}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-3 shadow-[0_18px_40px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center gap-3">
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