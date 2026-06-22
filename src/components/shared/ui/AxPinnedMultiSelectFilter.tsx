"use client";

/* ======================================================================
   src/components/shared/ui/AxPinnedMultiSelectFilter.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Shared Sling-style pinned multi-select filter.

   DESIGN
   ----------------------------------------------------------------------
   - Selected options stay pinned at the top.
   - Search filters available options.
   - Available list scrolls independently.
   - Caller owns ordering logic.
   - Component preserves incoming option order.
   - Caller provides all i18n labels.
   - No backend dependency.
   - No `any`.

   ORDERING RULE
   ----------------------------------------------------------------------
   Do NOT sort options inside this component.

   The caller must pass options in the intended display order.

   This protects module-specific business ordering, for example Scheduler
   worker ordering by:
   - employer
   - employment type
   - assignment mode
   - permit type
   - name
   - missing values last

   CHANGELOG
   ----------------------------------------------------------------------
   2026-06-22
   - ADD: shared pinned multi-select filter for large lists.
   - ADD: selected section pinned above available section.
   - ADD: caller-owned ordering contract.
   - KEEP: controlled selectedIds / onChange contract.
   ====================================================================== */

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

export type AxPinnedMultiSelectOption = {
  id: string;
  label: string;
  searchText?: string;
};

type AxPinnedMultiSelectFilterProps = {
  label: string;
  allLabel: string;
  selectedIds: string[];
  options: AxPinnedMultiSelectOption[];
  onChange: (nextIds: string[]) => void;

  searchPlaceholder: string;
  selectedLabel: string;
  availableLabel: string;
  clearLabel: string;

  className?: string;
  dropdownClassName?: string;
};

function normalizeSearch(value: string): string {
  return value.trim().toLowerCase();
}

function isAllSelected(selectedIds: string[]): boolean {
  return selectedIds.includes("all");
}

export function AxPinnedMultiSelectFilter({
  label,
  allLabel,
  selectedIds,
  options,
  onChange,
  searchPlaceholder,
  selectedLabel,
  availableLabel,
  clearLabel,
  className = "",
  dropdownClassName = "",
}: AxPinnedMultiSelectFilterProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent): void {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const selectedOptionIds = useMemo(() => {
    if (isAllSelected(selectedIds)) {
      return new Set<string>();
    }

    return new Set(selectedIds);
  }, [selectedIds]);

  const selectedOptionsInCallerOrder = useMemo(() => {
    if (isAllSelected(selectedIds)) {
      return [];
    }

    return options.filter((option) => selectedOptionIds.has(option.id));
  }, [options, selectedIds, selectedOptionIds]);

  const availableOptionsInCallerOrder = useMemo(() => {
    const normalizedQuery = normalizeSearch(query);

    return options.filter((option) => {
      if (selectedOptionIds.has(option.id)) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const searchText = normalizeSearch(option.searchText ?? option.label);

      return searchText.includes(normalizedQuery);
    });
  }, [options, query, selectedOptionIds]);

  const summary = useMemo(() => {
    if (isAllSelected(selectedIds)) {
      return allLabel;
    }

    if (selectedOptionsInCallerOrder.length === 1) {
      return selectedOptionsInCallerOrder[0]?.label ?? allLabel;
    }

    return `${selectedOptionsInCallerOrder.length} ${selectedLabel}`;
  }, [allLabel, selectedIds, selectedLabel, selectedOptionsInCallerOrder]);

  function toggleId(id: string): void {
    if (id === "all") {
      onChange(["all"]);
      return;
    }

    const currentIds = isAllSelected(selectedIds) ? [] : selectedIds;

    const nextIds = currentIds.includes(id)
      ? currentIds.filter((currentId) => currentId !== id)
      : [...currentIds, id];

    onChange(nextIds.length === 0 ? ["all"] : nextIds);
  }

  function clearAll(): void {
    onChange(["all"]);
  }

  return (
    <div ref={containerRef} className={["relative", className].join(" ")}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex h-8 w-full min-w-[160px] items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto sm:min-w-[190px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <span className="min-w-0 truncate">
          <span className="text-slate-400">{label}: </span>
          {summary}
        </span>

        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      </button>

      {open ? (
        <div
          className={[
            "absolute left-0 top-9 z-[80] w-[360px] rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-950 sm:w-[420px]",
            dropdownClassName,
          ].join(" ")}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-xs font-semibold text-slate-500">
              {label}
            </span>

            {!isAllSelected(selectedIds) ? (
              <button
                type="button"
                onClick={clearAll}
                className="shrink-0 text-xs text-blue-600 hover:underline dark:text-blue-400"
              >
                {clearLabel}
              </button>
            ) : null}
          </div>

          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />

            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-7 pr-7 text-xs outline-none focus:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            />

            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label={clearLabel}
                title={clearLabel}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => toggleId("all")}
            className="mb-2 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-900"
          >
            <span className="truncate">{allLabel}</span>

            {isAllSelected(selectedIds) ? (
              <Check className="h-3.5 w-3.5 shrink-0" />
            ) : null}
          </button>

          {!isAllSelected(selectedIds) &&
          selectedOptionsInCallerOrder.length > 0 ? (
            <div className="mb-2 rounded-lg border border-slate-100 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="px-1 pb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                {selectedLabel} ({selectedOptionsInCallerOrder.length})
              </div>

              <div className="max-h-[112px] overflow-auto">
                {selectedOptionsInCallerOrder.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => toggleId(option.id)}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-white dark:hover:bg-slate-950"
                  >
                    <span
                      className="min-w-0 truncate text-left"
                      title={option.id}
                    >
                      {option.label}
                    </span>

                    <Check className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-lg border border-slate-100 p-1 dark:border-slate-800">
            <div className="px-1 pb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
              {availableLabel} ({availableOptionsInCallerOrder.length})
            </div>

            <div className="max-h-[220px] overflow-auto">
              {availableOptionsInCallerOrder.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => toggleId(option.id)}
                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  <span
                    className="min-w-0 truncate text-left"
                    title={option.id}
                  >
                    {option.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
