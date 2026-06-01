"use client";

import AxFilterPanel, {
  type AxFilterOption,
} from "@/components/shared/ui/AxFilterPanel";

import {
  FINANCE_STATUS_OPTIONS,
  formatFinanceRaw,
} from "../selectors";

type Props = {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;

  statusFilter: string;
  onStatusFilterChange: (value: string) => void;

  stageFilter: string;
  onStageFilterChange: (value: string) => void;

  currencyFilter: string;
  onCurrencyFilterChange: (value: string) => void;

  stageOptions: string[];
  currencyOptions: string[];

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
  stageOptions,
  currencyOptions,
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
      ]}
    />
  );
}