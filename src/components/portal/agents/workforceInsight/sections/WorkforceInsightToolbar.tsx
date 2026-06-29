"use client";

import AxCalendar, {
  type AxCalendarMode,
} from "@/components/shared/ui/AxCalendar";
import { AxPinnedMultiSelectFilter } from "@/components/shared/ui/AxPinnedMultiSelectFilter";
import { useI18n } from "@/i18n/LanguageProvider";
import type {
  WorkforceEmploymentFilter,
  WorkforceStatusFilter,
  WorkforceWorkerSort,
} from "@/lib/workforceInsight/types";
import type { WorkforceFilterOption } from "../hooks/useWorkforceInsightData";

type WorkforceInsightToolbarProps = {
  startDate: string;
  endDate: string;
  onDateRangeChange: (start: string, end: string) => void;

  workerIds: string[];
  onWorkerIdsChange: (value: string[]) => void;
  workerOptions: WorkforceFilterOption[];

  outletIds: string[];
  onOutletIdsChange: (value: string[]) => void;
  outletOptions: WorkforceFilterOption[];

  employmentFilter: WorkforceEmploymentFilter;
  onEmploymentFilterChange: (value: WorkforceEmploymentFilter) => void;

  statusFilter: WorkforceStatusFilter;
  onStatusFilterChange: (value: WorkforceStatusFilter) => void;

  workerSort: WorkforceWorkerSort;
  onWorkerSortChange: (value: WorkforceWorkerSort) => void;
};

export default function WorkforceInsightToolbar({
  startDate,
  endDate,
  onDateRangeChange,
  workerIds,
  onWorkerIdsChange,
  workerOptions,
  outletIds,
  onOutletIdsChange,
  outletOptions,
  employmentFilter,
  onEmploymentFilterChange,
  statusFilter,
  onStatusFilterChange,
  workerSort,
  onWorkerSortChange,
}: WorkforceInsightToolbarProps) {
  const { t } = useI18n();

  function isFullMonthRange(startDate: string, endDate: string): boolean {
    const year = Number(startDate.slice(0, 4));
    const month = Number(startDate.slice(5, 7));
    const day = Number(startDate.slice(8, 10));

    if (
      !Number.isFinite(year) ||
      !Number.isFinite(month) ||
      !Number.isFinite(day) ||
      day !== 1
    ) {
      return false;
    }

    const lastDay = new Date(year, month, 0).getDate();

    return (
      endDate ===
      `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`
    );
  }

  function resolveCalendarMode(
    startDate: string,
    endDate: string,
  ): AxCalendarMode {
    if (isFullMonthRange(startDate, endDate)) {
      return "month";
    }

    return "week";
  }
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="min-w-0 lg:w-[270px]">
          <AxCalendar
            mode={resolveCalendarMode(startDate, endDate)}
            value={{
              startDate,
              endDate,
            }}
            variant="default"
            presetMode="all"
            onChange={onDateRangeChange}
          />
        </div>

        <AxPinnedMultiSelectFilter
          label={t("workforceInsight.filters.worker")}
          allLabel={t("workforceInsight.filters.allWorkers")}
          selectedIds={workerIds}
          options={workerOptions}
          onChange={onWorkerIdsChange}
          searchPlaceholder={t("workforceInsight.filters.searchWorker")}
          selectedLabel={t("workforceInsight.filters.selected")}
          availableLabel={t("workforceInsight.filters.available")}
          clearLabel={t("common.clear")}
          dropdownClassName="w-[500px] sm:w-[500px]"
        />

        <AxPinnedMultiSelectFilter
          label={t("workforceInsight.filters.outlet")}
          allLabel={t("workforceInsight.filters.allOutlets")}
          selectedIds={outletIds}
          options={outletOptions}
          onChange={onOutletIdsChange}
          searchPlaceholder={t("workforceInsight.filters.searchOutlet")}
          selectedLabel={t("workforceInsight.filters.selected")}
          availableLabel={t("workforceInsight.filters.available")}
          clearLabel={t("common.clear")}
        />

        <select
          value={employmentFilter}
          onChange={(event) =>
            onEmploymentFilterChange(
              event.target.value as WorkforceEmploymentFilter,
            )
          }
          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="all">
            {t("workforceInsight.filters.employmentAll")}
          </option>
          <option value="full-time">
            {t("workforceInsight.filters.fullTime")}
          </option>
          <option value="part-time">
            {t("workforceInsight.filters.partTime")}
          </option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) =>
            onStatusFilterChange(event.target.value as WorkforceStatusFilter)
          }
          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="active">{t("workforceInsight.filters.active")}</option>
          <option value="inactive">
            {t("workforceInsight.filters.inactive")}
          </option>
          <option value="all">{t("workforceInsight.filters.statusAll")}</option>
        </select>

        <select
          value={workerSort}
          onChange={(event) =>
            onWorkerSortChange(event.target.value as WorkforceWorkerSort)
          }
          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="score_desc">
            {t("workforceInsight.filters.sortScoreHigh")}
          </option>
          <option value="score_asc">
            {t("workforceInsight.filters.sortScoreLow")}
          </option>
          <option value="name_asc">
            {t("workforceInsight.filters.sortNameAsc")}
          </option>
          <option value="name_desc">
            {t("workforceInsight.filters.sortNameDesc")}
          </option>
        </select>
      </div>
    </div>
  );
}
