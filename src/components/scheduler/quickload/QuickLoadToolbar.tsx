"use client";

/* ======================================================================
   src/components/scheduler/quickload/QuickLoadToolbar.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Filter and control toolbar for QuickLoad scheduler workspace.

   This component provides:
   - worker multi-select filter
   - outlet multi-select filter
   - date range / week controls
   - scheduling view configuration inputs

   Intended usage:
   - QuickLoadRoot filter panel
   - worker-centric scheduling workflows
   - fast filtering for large workforce datasets

   DESIGN NOTES
   ----------------------------------------------------------------------
   - dropdown menus are locally managed (no global state)
   - allows multiple filters to remain open simultaneously
   - dropdown layering controlled locally (no modal interference)
   - avoids forcing close behavior to preserve user flexibility

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-20
   - ADD: initial QuickLoadToolbar with worker and outlet filters
   - ADD: multi-select dropdown support
   - ADD: integration with QuickLoadRoot filter state

   2026-05-27
   - FIX: correct dropdown stacking context (z-index normalization)
   - FIX: ensure dropdown renders above board but below modal layer
   - KEEP: support multiple dropdowns open simultaneously
   - KEEP: no forced close or mutual exclusion behavior
   - RESULT: stable filter UX without interfering with modal overlays

   2026-06-02
   - Reused existing Runtime MultiSelectDropdown component for Plan Board.
   - Enabled worker and outlet multi-select filtering consistency across Runtime and Plan views.
   - Preserved built-in search, clear selection, and multi-select behavior.
   - Kept implementation additive with no impact to Runtime workflows.
   ====================================================================== */

import { useMemo, useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Search, X, ClipboardCopy } from "lucide-react";
import SchedulerDateRangePicker from "@/components/scheduler/ui/SchedulerDateRangePicker";
import AxCalendar from "@/components/shared/ui/AxCalendar";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  addDaysIsoDate,
  getWeekEndDate,
  normalizeToSchedulerWeekStart,
} from "./quickLoadDateUtils";
import type {
  QuickLoadEmploymentFilter,
  QuickLoadFilters,
  QuickLoadOutletGroup,
  QuickLoadWorker,
} from "./types";
import { buildQuickLoadWorkerDisplayLabel } from "./quickLoadWorkerDisplayConfig";
import {
  getQuickLoadPayRateOptions,
  type QuickLoadPayRateOption,
} from "./quickLoadPayRateConfig";
import { AxTagInput } from "@/components/shared/ui/AxTagInput";
import {
  AxPinnedMultiSelectFilter,
  type AxPinnedMultiSelectOption,
} from "@/components/shared/ui/AxPinnedMultiSelectFilter";

type QuickLoadOption = {
  id: string;
  name: string;

  searchText?: string;

  employmentType?: string;
  assignmentMode?: string;
  permitType?: string;

  school?: string;
  employer?: string;
  address?: string;

  skills?: string[];
  preferredLocations?: string[];
};

type QuickLoadToolbarVariant = "runtime" | "plan";

type QuickLoadToolbarProps = {
  variant?: QuickLoadToolbarVariant;

  filters?: QuickLoadFilters;
  workers?: QuickLoadOption[];
  outlets?: QuickLoadOption[];
  outletGroups?: QuickLoadOutletGroup[];
  onChange?: (next: QuickLoadFilters) => void;

  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;

  searchValue?: string;
  onSearchChange?: (value: string) => void;
  onSearchReset?: () => void;

  showRemarks?: boolean;
  onToggleShowRemarks?: () => void;

  onCopyPreviousWeekAll?: () => void;
  copyPreviousWeekAllLoading?: boolean;
  copyPreviousWeekAllDisabled?: boolean;
  tenantId?: string;
  remarkOptions?: { value: string; label: string }[];
};

type MultiSelectDropdownProps = {
  label: string;
  allLabel: string;
  selectedIds: string[];
  options: Array<QuickLoadOption | QuickLoadWorker>;
  onChange: (nextIds: string[]) => void;
  tenantId?: string;
};

function normalizeWorkerSortValue(value?: string): string {
  return (value ?? "").trim().toUpperCase();
}

function compareRequiredLast(aValue?: string, bValue?: string): number {
  const a = normalizeWorkerSortValue(aValue);
  const b = normalizeWorkerSortValue(bValue);

  if (a && !b) return -1;
  if (!a && b) return 1;
  if (!a && !b) return 0;

  return a.localeCompare(b);
}

function sortQuickLoadOptions(
  options: Array<QuickLoadOption | QuickLoadWorker>,
  selectedIds: string[],
): Array<QuickLoadOption | QuickLoadWorker> {
  return [...options].sort((a, b) => {
    const aSelected =
      !selectedIds.includes("all") && selectedIds.includes(a.id);

    const bSelected =
      !selectedIds.includes("all") && selectedIds.includes(b.id);

    if (aSelected && !bSelected) return -1;
    if (!aSelected && bSelected) return 1;

    const employerCompare = compareRequiredLast(a.employer, b.employer);
    if (employerCompare !== 0) return employerCompare;

    const employmentCompare = compareRequiredLast(
      a.employmentType,
      b.employmentType,
    );
    if (employmentCompare !== 0) return employmentCompare;

    const assignmentCompare = compareRequiredLast(
      a.assignmentMode,
      b.assignmentMode,
    );
    if (assignmentCompare !== 0) return assignmentCompare;

    const permitCompare = compareRequiredLast(a.permitType, b.permitType);
    if (permitCompare !== 0) return permitCompare;

    return compareRequiredLast(a.name, b.name);
  });
}

function toPinnedMultiSelectOptions(
  options: Array<QuickLoadOption | QuickLoadWorker>,
  tenantId: string,
): AxPinnedMultiSelectOption[] {
  return options.map((option) => ({
    id: option.id,
    label: buildQuickLoadWorkerDisplayLabel(
      option as QuickLoadWorker,
      tenantId,
    ),
    searchText: option.searchText || option.name,
  }));
}

function WorkerPinnedMultiSelectDropdown({
  label,
  allLabel,
  selectedIds,
  options,
  tenantId = "default",
  onChange,
}: MultiSelectDropdownProps) {
  const { t } = useI18n();

  const sortedOptions = useMemo(() => {
    return sortQuickLoadOptions(options, selectedIds);
  }, [options, selectedIds]);

  const pinnedOptions = useMemo(() => {
    return toPinnedMultiSelectOptions(sortedOptions, tenantId);
  }, [sortedOptions, tenantId]);

  return (
    <AxPinnedMultiSelectFilter
      label={label}
      allLabel={allLabel}
      selectedIds={selectedIds}
      options={pinnedOptions}
      onChange={onChange}
      searchPlaceholder={t("scheduler.quickload.searchPlaceholder")}
      selectedLabel={t("scheduler.quickload.selected")}
      availableLabel={t("common.available")}
      clearLabel={t("scheduler.quickload.clear")}
      dropdownClassName="w-[500px] sm:w-[500px]"
    />
  );
}

function MultiSelectDropdown({
  label,
  allLabel,
  selectedIds,
  options,
  tenantId = "default",
  onChange,
}: MultiSelectDropdownProps) {
  const { t } = useI18n();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const containerRef = useRef<HTMLDivElement | null>(null);

  // outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();

    return [...options]
      .filter((option) => {
        const selected =
          !selectedIds.includes("all") && selectedIds.includes(option.id);

        if (selected) {
          return true;
        }

        if (!q) {
          return true;
        }

        const searchableText = (option.searchText || option.name).toLowerCase();

        return searchableText.includes(q);
      })
      .sort((a, b) => {
        const aSelected =
          !selectedIds.includes("all") && selectedIds.includes(a.id);

        const bSelected =
          !selectedIds.includes("all") && selectedIds.includes(b.id);

        if (aSelected && !bSelected) {
          return -1;
        }

        if (!aSelected && bSelected) {
          return 1;
        }

        const employerCompare = compareRequiredLast(a.employer, b.employer);
        if (employerCompare !== 0) return employerCompare;

        const employmentCompare = compareRequiredLast(
          a.employmentType,
          b.employmentType,
        );
        if (employmentCompare !== 0) return employmentCompare;

        const assignmentCompare = compareRequiredLast(
          a.assignmentMode,
          b.assignmentMode,
        );
        if (assignmentCompare !== 0) return assignmentCompare;

        const permitCompare = compareRequiredLast(a.permitType, b.permitType);
        if (permitCompare !== 0) return permitCompare;

        return compareRequiredLast(a.name, b.name);
      });
  }, [options, query, selectedIds]);

  function toggleId(id: string): void {
    if (id === "all") {
      onChange(["all"]);
      return;
    }

    const current = selectedIds.includes("all") ? [] : selectedIds;

    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];

    onChange(next.length === 0 ? ["all"] : next);
  }

  function clearAll(): void {
    onChange(["all"]);
  }

  const summary = useMemo(() => {
    if (selectedIds.includes("all")) return allLabel;
    if (selectedIds.length === 1) {
      return options.find((o) => o.id === selectedIds[0])?.name || allLabel;
    }
    return `${selectedIds.length} ${t("scheduler.quickload.selected")}`;
  }, [selectedIds, options, allLabel, t]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-full min-w-[160px] items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto sm:min-w-[190px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <span className="truncate">
          <span className="text-slate-400">{label}: </span>
          {summary}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-9 z-[60] w-[500px] rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-950">
          {/* HEADER */}
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {label}
            </span>

            {!selectedIds.includes("all") && (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs text-blue-600 hover:underline"
              >
                {t("scheduler.quickload.clear")}
              </button>
            )}
          </div>

          {/* SEARCH */}
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("scheduler.quickload.searchPlaceholder")}
            className="mb-2 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          />

          {/* OPTIONS */}
          <div className="max-h-[240px] overflow-auto">
            <button
              type="button"
              onClick={() => toggleId("all")}
              className="flex w-full items-center justify-between px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              {allLabel}
              {selectedIds.includes("all") && "✓"}
            </button>

            {filteredOptions.map((option) => {
              const selected =
                !selectedIds.includes("all") && selectedIds.includes(option.id);

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => toggleId(option.id)}
                  className="flex w-full items-center justify-between px-2 py-1 text-xs hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  <span
                    className="min-w-0 flex-1 truncate text-left"
                    title={option.id}
                  >
                    {buildQuickLoadWorkerDisplayLabel(
                      option as QuickLoadWorker,
                      tenantId,
                    )}
                  </span>
                  {selected && "✓"}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
const USE_AX_CALENDAR = true;
export function QuickLoadToolbar({
  variant = "runtime",
  tenantId = "default",
  filters,
  workers = [],
  outlets = [],
  remarkOptions = [],
  onChange,

  startDate,
  endDate,
  onDateRangeChange,

  searchValue,
  onSearchChange,
  onSearchReset,

  showRemarks,
  onToggleShowRemarks,

  onCopyPreviousWeekAll,
  copyPreviousWeekAllLoading = false,
  copyPreviousWeekAllDisabled = false,
}: QuickLoadToolbarProps) {
  const { t } = useI18n();
  const payRateOptions = useMemo<QuickLoadPayRateOption[]>(() => {
    return getQuickLoadPayRateOptions(tenantId);
  }, [tenantId]);
  const resolvedStartDate =
    startDate ??
    filters?.weekStartDate ??
    normalizeToSchedulerWeekStart(new Date().toISOString().slice(0, 10));

  const weekStartDate = normalizeToSchedulerWeekStart(resolvedStartDate);
  const weekEndDate = endDate ?? getWeekEndDate(weekStartDate);

  const isMonthMode = filters?.periodMode === "month";
  const isCustomMode = filters?.periodMode === "custom";
  const monthStartDate =
    filters && isMonthMode
      ? `${filters.year}-${String(filters.month).padStart(2, "0")}-01`
      : weekStartDate;

  const monthEndDate =
    filters && isMonthMode
      ? [
          filters.year,
          String(filters.month).padStart(2, "0"),
          String(new Date(filters.year, filters.month, 0).getDate()).padStart(
            2,
            "0",
          ),
        ].join("-")
      : weekEndDate;

  const pickerStartDate = isCustomMode
    ? (filters?.customStartDate ?? weekStartDate)
    : isMonthMode
      ? monthStartDate
      : weekStartDate;

  const pickerEndDate = isCustomMode
    ? (filters?.customEndDate ??
      getWeekEndDate(filters?.customStartDate ?? weekStartDate))
    : isMonthMode
      ? monthEndDate
      : weekEndDate;

  function updateFilter(patch: Partial<QuickLoadFilters>): void {
    if (!filters || !onChange) return;

    onChange({
      ...filters,
      ...patch,
    });
  }

  function isFullMonthRange(startDate: string, endDate: string): boolean {
    const year = Number(startDate.slice(0, 4));
    const month = Number(startDate.slice(5, 7));
    const day = Number(startDate.slice(8, 10));

    if (
      !Number.isFinite(year) ||
      !Number.isFinite(month) ||
      !Number.isFinite(day)
    ) {
      return false;
    }

    if (day !== 1) {
      return false;
    }

    const expectedEnd = [
      year,
      String(month).padStart(2, "0"),
      String(new Date(year, month, 0).getDate()).padStart(2, "0"),
    ].join("-");

    return endDate === expectedEnd;
  }

  function changeDateRange(nextStartDate: string, nextEndDate: string): void {
    if (!filters) {
      onDateRangeChange?.(nextStartDate, nextEndDate);
      return;
    }

    if (filters.periodMode === "custom") {
      updateFilter({
        customStartDate: nextStartDate,
        customEndDate: nextEndDate,
      });

      onDateRangeChange?.(nextStartDate, nextEndDate);

      return;
    }

    if (isFullMonthRange(nextStartDate, nextEndDate)) {
      updateFilter({
        periodMode: "month",
        weekStartDate: nextStartDate,
        year: Number(nextStartDate.slice(0, 4)),
        month: Number(nextStartDate.slice(5, 7)),
      });

      onDateRangeChange?.(nextStartDate, nextEndDate);

      return;
    }

    const normalizedStartDate = normalizeToSchedulerWeekStart(nextStartDate);

    const normalizedEndDate = getWeekEndDate(normalizedStartDate);

    updateFilter({
      periodMode: "week",
      weekStartDate: normalizedStartDate,
    });

    onDateRangeChange?.(normalizedStartDate, normalizedEndDate);
  }

  function changeWeek(nextStartDate: string): void {
    const normalizedStartDate = normalizeToSchedulerWeekStart(nextStartDate);
    const normalizedEndDate = getWeekEndDate(normalizedStartDate);

    updateFilter({
      periodMode: "week",
      weekStartDate: normalizedStartDate,
    });

    onDateRangeChange?.(normalizedStartDate, normalizedEndDate);
  }

  function moveWeek(days: number): void {
    changeWeek(addDaysIsoDate(weekStartDate, days));
  }

  return (
    <div className="flex w-full flex-col gap-2 lg:flex-row lg:items-center">
      <div className="flex w-full flex-wrap items-center gap-2 lg:flex-1">
        <button
          type="button"
          onClick={() => moveWeek(-7)}
          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          ‹
        </button>

        {USE_AX_CALENDAR ? (
          <AxCalendar
            mode={
              filters?.periodMode === "month"
                ? "month"
                : filters?.periodMode === "custom"
                  ? "custom"
                  : "week"
            }
            value={{
              startDate: pickerStartDate,
              endDate: pickerEndDate,
            }}
            variant="default"
            presetMode="all"
            onModeChange={(nextMode) => {
              if (!filters) return;

              if (nextMode === "custom") {
                updateFilter({
                  periodMode: "custom",
                  customStartDate: filters.customStartDate ?? weekStartDate,
                  customEndDate: filters.customEndDate ?? weekEndDate,
                });

                return;
              }

              updateFilter({
                periodMode: nextMode,
              });
            }}
            onChange={changeDateRange}
          />
        ) : (
          <SchedulerDateRangePicker
            startDate={pickerStartDate}
            endDate={pickerEndDate}
            presetMode="all"
            variant="default"
            selectionMode={filters?.periodMode === "month" ? "month" : "week"}
            onChange={changeDateRange}
          />
        )}
        <button
          type="button"
          onClick={() => moveWeek(7)}
          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          ›
        </button>

        {variant === "plan" && onSearchChange && searchValue !== undefined && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={searchValue ?? ""}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search worker / outlet / ID..."
              className="h-8 w-full min-w-[180px] rounded-md border border-slate-200 bg-white pl-7 pr-7 text-xs font-semibold text-slate-700 outline-none hover:bg-slate-50 focus:border-blue-300 sm:w-[220px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            />

            {!!searchValue && onSearchReset && (
              <button
                type="button"
                onClick={onSearchReset}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {filters && (
          <>
            <WorkerPinnedMultiSelectDropdown
              label={t("scheduler.quickload.workers")}
              allLabel={t("scheduler.quickload.allWorkers")}
              selectedIds={filters.workerIds}
              options={workers}
              tenantId={tenantId}
              onChange={(workerIds) => updateFilter({ workerIds })}
            />

            <MultiSelectDropdown
              label={t("scheduler.quickload.outlets")}
              allLabel={t("scheduler.quickload.allOutlets")}
              selectedIds={filters.outletIds}
              options={outlets}
              tenantId={tenantId}
              onChange={(outletIds) => updateFilter({ outletIds })}
            />
            <select
              value={filters.payRateFilter ?? "all"}
              onChange={(event) =>
                updateFilter({
                  payRateFilter: event.target.value,
                })
              }
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">{t("scheduler.quickload.payRateAll")}</option>

              {payRateOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {t("scheduler.quickload.payRateFilter")}: {option.label}
                </option>
              ))}
            </select>
            <ToggleChip
              label={t("scheduler.quickload.availability")}
              checked={filters.showAvailability ?? false}
              onChange={(showAvailability) =>
                updateFilter({ showAvailability })
              }
            />

            {variant === "runtime" && (
              <>
                <ToggleChip
                  label={t("scheduler.quickload.misc")}
                  checked={filters.workerIds.includes("MISC_CREW")}
                  onChange={(checked) => {
                    updateFilter({
                      workerIds: checked ? ["MISC_CREW"] : ["all"],
                    });
                  }}
                />

                <select
                  value={filters.employmentFilter ?? "all"}
                  onChange={(event) =>
                    updateFilter({
                      employmentFilter: event.target
                        .value as QuickLoadEmploymentFilter,
                    })
                  }
                  className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="all">
                    {t("scheduler.quickload.employmentAll")}
                  </option>
                  <option value="full_time">
                    {t("scheduler.quickload.employmentFullTime")}
                  </option>
                  <option value="part_time">
                    {t("scheduler.quickload.employmentPartTime")}
                  </option>
                </select>

                <select
                  value={filters.responseFilter ?? "all"}
                  onChange={(event) =>
                    updateFilter({
                      responseFilter: event.target.value as
                        | "all"
                        | "responded"
                        | "no_response",
                    })
                  }
                  className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="all">
                    {t("scheduler.quickload.responseAll")}
                  </option>
                  <option value="responded">
                    {t("scheduler.quickload.responseResponded")}
                  </option>
                  <option value="no_response">
                    {t("scheduler.quickload.responseNoResponse")}
                  </option>
                </select>
                <div className="min-w-[220px]">
                  <AxTagInput
                    value={
                      filters.remarksFilter
                        ? filters.remarksFilter
                            .split(",")
                            .map((item) => item.trim())
                            .filter(Boolean)
                        : []
                    }
                    options={remarkOptions}
                    placeholder={t("scheduler.quickload.remarksSearch")}
                    addLabel={t("common.add")}
                    allowCustom
                    hideOptionValue
                    dropdownPlacement="bottom"
                    dropdownClassName="max-h-72"
                    density="inline"
                    onChange={(nextValue) =>
                      updateFilter({
                        remarksFilter: nextValue.join(", "),
                      })
                    }
                  />
                </div>
              </>
            )}
          </>
        )}

        {variant === "plan" && onToggleShowRemarks && (
          <ToggleChip
            label="Show Remarks"
            checked={showRemarks ?? false}
            onChange={onToggleShowRemarks}
          />
        )}
      </div>

      {variant === "plan" && onCopyPreviousWeekAll && (
        <div className="flex w-full justify-end lg:ml-auto lg:w-auto lg:shrink-0">
          <button
            type="button"
            onClick={onCopyPreviousWeekAll}
            disabled={copyPreviousWeekAllDisabled}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            {copyPreviousWeekAllLoading ? "Copying..." : "Copy Prev Week"}
          </button>
        </div>
      )}
    </div>
  );
}

function ToggleChip({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex h-8 cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-3.5 w-3.5 rounded border-slate-300"
      />
      <span>{label}</span>
    </label>
  );
}
function GroupedOutletDropdown({
  label,
  allLabel,
  selectedIds,
  outlets,
  outletGroups,
  onChange,
}: {
  label: string;
  allLabel: string;
  selectedIds: string[];
  outlets: QuickLoadOption[];
  outletGroups: QuickLoadOutletGroup[];
  onChange: (nextIds: string[]) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const outletById = useMemo(
    () => new Map(outlets.map((outlet) => [outlet.id, outlet])),
    [outlets],
  );

  const summary = selectedIds.includes("all")
    ? allLabel
    : `${selectedIds.length} ${t("scheduler.quickload.selected")}`;

  function normalize(nextIds: string[]): string[] {
    const cleanIds = Array.from(new Set(nextIds.filter(Boolean)));
    return cleanIds.length === 0 ? ["all"] : cleanIds;
  }

  function toggleIds(ids: string[]): void {
    const current = selectedIds.includes("all") ? [] : selectedIds;
    const allSelected = ids.every((id) => current.includes(id));

    const next = allSelected
      ? current.filter((id) => !ids.includes(id))
      : [...current, ...ids];

    onChange(normalize(next));
  }

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return outletGroups;

    return outletGroups
      .map((group) => ({
        ...group,
        brands: group.brands
          .map((brand) => ({
            ...brand,
            outletIds: brand.outletIds.filter((outletId) => {
              const outletName = outletById.get(outletId)?.name || "";
              return (
                group.company.toLowerCase().includes(q) ||
                brand.brand.toLowerCase().includes(q) ||
                outletName.toLowerCase().includes(q)
              );
            }),
          }))
          .filter((brand) => brand.outletIds.length > 0),
      }))
      .filter((group) => group.brands.length > 0);
  }, [query, outletGroups, outletById]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-8 w-full min-w-[180px] items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto sm:min-w-[220px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <span className="truncate">
          <span className="text-slate-400">{label}: </span>
          {summary}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute left-0 top-9 z-[80] w-[360px] rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-950">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {label}
            </span>
            {!selectedIds.includes("all") && (
              <button
                type="button"
                onClick={() => onChange(["all"])}
                className="text-xs text-blue-600 hover:underline"
              >
                {t("scheduler.quickload.clear")}
              </button>
            )}
          </div>

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("scheduler.quickload.searchPlaceholder")}
            className="mb-2 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          />

          <div className="max-h-[280px] overflow-auto">
            <button
              type="button"
              onClick={() => onChange(["all"])}
              className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              <span>{allLabel}</span>
              {selectedIds.includes("all") && <Check className="h-3.5 w-3.5" />}
            </button>

            {filteredGroups.map((group) => {
              const companyOutletIds = group.brands.flatMap(
                (brand) => brand.outletIds,
              );

              return (
                <div key={group.company} className="mt-2">
                  <button
                    type="button"
                    onClick={() => toggleIds(companyOutletIds)}
                    className="flex w-full items-center justify-between rounded-md bg-slate-50 px-2 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <span>
                      {group.company} ({companyOutletIds.length})
                    </span>
                  </button>

                  {group.brands.map((brand) => (
                    <div
                      key={`${group.company}-${brand.brand}`}
                      className="mt-1"
                    >
                      <button
                        type="button"
                        onClick={() => toggleIds(brand.outletIds)}
                        className="flex w-full items-center justify-between rounded-md px-4 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"
                      >
                        <span>
                          {brand.brand} ({brand.outletIds.length})
                        </span>
                      </button>

                      {brand.outletIds.map((outletId) => {
                        const outlet = outletById.get(outletId);
                        if (!outlet) return null;

                        const selected =
                          !selectedIds.includes("all") &&
                          selectedIds.includes(outletId);

                        return (
                          <button
                            key={outletId}
                            type="button"
                            onClick={() => toggleIds([outletId])}
                            className="flex w-full items-center justify-between rounded-md px-6 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900"
                          >
                            <span className="truncate">{outlet.name}</span>
                            {selected && <Check className="h-3.5 w-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
