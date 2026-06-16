"use client";

import AxFilterPanel, {
  type AxFilterOption,
} from "@/components/shared/ui/AxFilterPanel";

import {
  SUPPORT_PRIORITY_OPTIONS,
  SUPPORT_STATUS_OPTIONS,
  SUPPORT_TYPE_OPTIONS,
  getPriorityLabelKey,
  getStatusLabelKey,
  getTypeLabelKey,
} from "../selectors";
import {
  SUPPORT_TICKET_SORT_OPTIONS,
  type SupportTicketSortMode,
} from "../utils/ticketSort";

type Props = {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;

  statusFilter: string;
  onStatusFilterChange: (value: string) => void;

  priorityFilter: string;
  onPriorityFilterChange: (value: string) => void;

  typeFilter: string;
  onTypeFilterChange: (value: string) => void;

  sortMode: SupportTicketSortMode;
  onSortModeChange: (value: SupportTicketSortMode) => void;

  t: (key: string) => string;
};

export default function SupportRuntimeControls({
  searchQuery,
  onSearchQueryChange,
  statusFilter,
  onStatusFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  typeFilter,
  onTypeFilterChange,
  sortMode,
  onSortModeChange,
  t,
}: Props) {
  const statusOptions: AxFilterOption[] = [
    {
      value: "all",
      label: t("supportHub.allStatuses"),
    },
    ...SUPPORT_STATUS_OPTIONS.map((status) => ({
      value: status,
      label: t(getStatusLabelKey(status)),
    })),
  ];

  const priorityOptions: AxFilterOption[] = [
    {
      value: "all",
      label: t("supportHub.allPriorities"),
    },
    ...SUPPORT_PRIORITY_OPTIONS.map((priority) => ({
      value: priority,
      label: t(getPriorityLabelKey(priority)),
    })),
  ];

  const typeOptions: AxFilterOption[] = [
    {
      value: "all",
      label: t("supportHub.allTypes"),
    },
    ...SUPPORT_TYPE_OPTIONS.map((type) => ({
      value: type,
      label: t(getTypeLabelKey(type)),
    })),
  ];

  const sortOptions: AxFilterOption[] = SUPPORT_TICKET_SORT_OPTIONS.map(
    (option) => ({
      value: option.value,
      label: t(option.labelKey),
    }),
  );

  return (
    <AxFilterPanel
      searchValue={searchQuery}
      onSearchChange={onSearchQueryChange}
      searchPlaceholder={t("supportHub.searchPlaceholder")}
      selects={[
        {
          key: "status",
          value: statusFilter,
          onChange: onStatusFilterChange,
          options: statusOptions,
          ariaLabel: t("supportHub.allStatuses"),
        },
        {
          key: "priority",
          value: priorityFilter,
          onChange: onPriorityFilterChange,
          options: priorityOptions,
          ariaLabel: t("supportHub.allPriorities"),
        },
        {
          key: "type",
          value: typeFilter,
          onChange: onTypeFilterChange,
          options: typeOptions,
          ariaLabel: t("supportHub.allTypes"),
        },
        {
          key: "sort",
          value: sortMode,
          onChange: (value) => onSortModeChange(value as SupportTicketSortMode),
          options: sortOptions,
          ariaLabel: t("common.sortBy"),
        },
      ]}
    />
  );
}
