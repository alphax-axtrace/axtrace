"use client";

import { useState } from "react";
import { Download } from "lucide-react";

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
    <div className="space-y-3">
      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white px-8 py-4 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center gap-y-4">
          <div className="w-[330px] pr-4 text-xs font-semibold text-slate-500">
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

          <div className="ml-auto flex items-center pl-6">
            <button
              type="button"
              onClick={() => void props.onExportExcel()}
              disabled={props.loading || props.exporting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {props.exporting
                ? props.t("payroll.state.exporting")
                : props.t("payroll.actions.exportExcel")}
            </button>
          </div>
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