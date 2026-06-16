"use client";

import AxFilterPanel, {
  type AxFilterOption,
} from "@/components/shared/ui/AxFilterPanel";

import { FINANCE_STATUS_OPTIONS, formatFinanceRaw } from "../selectors";
import {
  FINANCE_SORT_OPTIONS,
  type FinanceSortMode,
} from "../utils/financeSort";

type Props = {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;

  statusFilter: string;
  onStatusFilterChange: (value: string) => void;

  stageFilter: string;
  onStageFilterChange: (value: string) => void;

  currencyFilter: string;
  onCurrencyFilterChange: (value: string) => void;

  entityFilter: string;
  onEntityFilterChange: (value: string) => void;

  departmentFilter: string;
  onDepartmentFilterChange: (value: string) => void;

  sortMode: FinanceSortMode;
  onSortModeChange: (value: FinanceSortMode) => void;

  stageOptions: string[];
  currencyOptions: string[];
  entityOptions: string[];
  departmentOptions: string[];

  t: (key: string) => string;
};

function translateOrRaw(
  key: string,
  fallback: string,
  t: (key: string) => string,
): string {
  const translated = t(key);

  if (!translated || translated === key) {
    return fallback;
  }

  return translated;
}

export default function FinanceRuntimeControls({
  searchQuery,
  onSearchQueryChange,
  statusFilter,
  onStatusFilterChange,
  stageFilter,
  onStageFilterChange,
  currencyFilter,
  onCurrencyFilterChange,
  entityFilter,
  onEntityFilterChange,
  departmentFilter,
  onDepartmentFilterChange,
  sortMode,
  onSortModeChange,
  stageOptions,
  currencyOptions,
  entityOptions,
  departmentOptions,
  t,
}: Props) {
  const statusOptions: AxFilterOption[] = [
    {
      value: "all",
      label: t("finance.filters.allStatuses"),
    },
    ...FINANCE_STATUS_OPTIONS.map((status) => ({
      value: status,
      label: translateOrRaw(
        `finance.status.${status}`,
        formatFinanceRaw(status),
        t,
      ),
    })),
  ];

  const resolvedStageOptions: AxFilterOption[] = [
    {
      value: "all",
      label: t("finance.filters.allStages"),
    },
    ...stageOptions.map((stage) => ({
      value: stage,
      label: formatFinanceRaw(stage),
    })),
  ];

  const resolvedCurrencyOptions: AxFilterOption[] = [
    {
      value: "all",
      label: t("finance.filters.allCurrencies"),
    },
    ...currencyOptions.map((currency) => ({
      value: currency,
      label: currency,
    })),
  ];

  const resolvedEntityOptions: AxFilterOption[] = [
    {
      value: "all",
      label: t("finance.filters.allEntities"),
    },
    ...entityOptions.map((entity) => ({
      value: entity,
      label: entity,
    })),
  ];

  const resolvedDepartmentOptions: AxFilterOption[] = [
    {
      value: "all",
      label: t("finance.filters.allDepartments"),
    },
    ...departmentOptions.map((department) => ({
      value: department,
      label: department,
    })),
  ];

  const sortOptions: AxFilterOption[] = FINANCE_SORT_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  return (
    <AxFilterPanel
      searchValue={searchQuery}
      onSearchChange={onSearchQueryChange}
      searchPlaceholder={t("finance.searchPlaceholder")}
      selects={[
        {
          key: "status",
          value: statusFilter,
          onChange: onStatusFilterChange,
          options: statusOptions,
          ariaLabel: t("finance.filters.allStatuses"),
        },
        {
          key: "stage",
          value: stageFilter,
          onChange: onStageFilterChange,
          options: resolvedStageOptions,
          ariaLabel: t("finance.filters.allStages"),
        },
        {
          key: "currency",
          value: currencyFilter,
          onChange: onCurrencyFilterChange,
          options: resolvedCurrencyOptions,
          ariaLabel: t("finance.filters.allCurrencies"),
        },
        {
          key: "entity",
          value: entityFilter,
          onChange: onEntityFilterChange,
          options: resolvedEntityOptions,
          ariaLabel: t("finance.filters.allEntities"),
        },
        {
          key: "department",
          value: departmentFilter,
          onChange: onDepartmentFilterChange,
          options: resolvedDepartmentOptions,
          ariaLabel: t("finance.filters.allDepartments"),
        },
        {
          key: "sort",
          value: sortMode,
          onChange: (value) => onSortModeChange(value as FinanceSortMode),
          options: sortOptions,
          ariaLabel: t("common.sortBy"),
        },
      ]}
    />
  );
}
