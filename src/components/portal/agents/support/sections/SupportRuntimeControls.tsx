"use client";

import {
  SUPPORT_PRIORITY_OPTIONS,
  SUPPORT_STATUS_OPTIONS,
  SUPPORT_TYPE_OPTIONS,
  getPriorityLabelKey,
  getStatusLabelKey,
  getTypeLabelKey,
} from "../selectors";

type Props = {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;

  statusFilter: string;
  onStatusFilterChange: (value: string) => void;

  priorityFilter: string;
  onPriorityFilterChange: (value: string) => void;

  typeFilter: string;
  onTypeFilterChange: (value: string) => void;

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
  t,
}: Props) {
  return (
    <div className="grid gap-2 rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-3 shadow-[0_18px_40px_rgba(15,23,42,0.05)] md:grid-cols-[1fr_160px_160px_160px]">
      <input
        value={searchQuery}
        onChange={(event) =>
          onSearchQueryChange(event.target.value)
        }
        placeholder={t("supportHub.searchPlaceholder")}
        className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400"
      />

      <select
        value={statusFilter}
        onChange={(event) =>
          onStatusFilterChange(event.target.value)
        }
        className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm"
      >
        <option value="all">
          {t("supportHub.allStatuses")}
        </option>
        {SUPPORT_STATUS_OPTIONS.map((status) => (
          <option key={status} value={status}>
            {t(getStatusLabelKey(status))}
          </option>
        ))}
      </select>

      <select
        value={priorityFilter}
        onChange={(event) =>
          onPriorityFilterChange(event.target.value)
        }
        className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm"
      >
        <option value="all">
          {t("supportHub.allPriorities")}
        </option>
        {SUPPORT_PRIORITY_OPTIONS.map((priority) => (
          <option key={priority} value={priority}>
            {t(getPriorityLabelKey(priority))}
          </option>
        ))}
      </select>

      <select
        value={typeFilter}
        onChange={(event) =>
          onTypeFilterChange(event.target.value)
        }
        className="h-10 rounded-2xl border border-slate-200 bg-white px-3 text-sm"
      >
        <option value="all">
          {t("supportHub.allTypes")}
        </option>
        {SUPPORT_TYPE_OPTIONS.map((type) => (
          <option key={type} value={type}>
            {t(getTypeLabelKey(type))}
          </option>
        ))}
      </select>
    </div>
  );
}