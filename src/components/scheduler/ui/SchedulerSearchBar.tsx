"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerSearchBar.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Shared scheduler search input component for consistent search UX.

   This component provides:
   - reusable search input with left search icon
   - optional reset button shown only when search text exists
   - consistent styling across scheduler surfaces
   - flexible placeholder and wrapper/input class overrides

   Intended usage:
   - SchedulerWeeklyBoard worker search
   - WorkerPicker worker search
   - CellEligibleShiftChooser shift search
   - future scheduler list / drawer / modal search inputs

   DESIGN NOTES
   ----------------------------------------------------------------------
   - keeps search presentation consistent across scheduling workflows
   - separates shared search UI from board-specific logic
   - preserves caller-owned search state and filtering behavior
   - additive shared UI extraction only; no behavior change by default
   - WOW UI refresh:
     - stronger first-glance discoverability
     - higher visual hierarchy for search-as-entry-point
     - integrated clear action inside input
     - improved focus/hover affordance
     - optional wrapper reset button retained for compatibility

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-19
   - ✅ ADD: extract shared SchedulerSearchBar from SchedulerWeeklyBoard
   - ✅ ADD: support reusable scheduler-wide search UI with reset action
   - ✅ ADD: support custom wrapperClassName and inputClassName overrides
   - ✅ KEEP: existing search behavior, styling, and reset interaction unchanged

   2026-04-11
   - ✅ UPGRADE: refresh SchedulerSearchBar to WOW UI visual hierarchy
   - ✅ ADD: integrated clear button inside input for faster reset UX
   - ✅ IMPROVE: stronger hover/focus/active affordance without logic changes
   - ✅ KEEP: same props contract and caller-owned state behavior
   ====================================================================== */

import React from "react";
import { Search, X } from "lucide-react";

export default function SchedulerSearchBar(props: {
  value: string;
  onChange: (value: string) => void;
  onReset: () => void;
  placeholder: string;
  inputClassName?: string;
  wrapperClassName?: string;
}) {
  const {
    value,
    onChange,
    onReset,
    placeholder,
    inputClassName = "",
    wrapperClassName = "",
  } = props;

  const hasValue = value.trim().length > 0;

  return (
    <div className={["flex items-center gap-2", wrapperClassName].join(" ")}>
      <div className="group relative flex-1">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors duration-200 group-focus-within:bg-blue-50 group-focus-within:text-blue-600 dark:bg-slate-900 dark:text-slate-400 dark:group-focus-within:bg-blue-950/40 dark:group-focus-within:text-blue-300">
            <Search size={15} />
          </div>
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={[
            "h-11 w-full rounded-xl border border-slate-200/90 bg-white pl-14 pr-11 text-sm font-medium text-slate-700 shadow-sm outline-none transition-all duration-200",
            "placeholder:font-normal placeholder:text-slate-400",
            "hover:border-slate-300 hover:shadow-md",
            "focus:border-blue-400 focus:shadow-[0_0_0_4px_rgba(59,130,246,0.10)]",
            "dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-slate-700 dark:focus:border-blue-500",
            inputClassName,
          ].join(" ")}
        />

        {hasValue ? (
          <button
            type="button"
            onClick={onReset}
            aria-label="Clear search"
            className="absolute inset-y-0 right-2 flex items-center"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition-all duration-200 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200">
              <X size={14} />
            </span>
          </button>
        ) : null}
      </div>

      {hasValue ? (
        <button
          type="button"
          onClick={onReset}
          className="hidden shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-600 transition-colors duration-200 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100 sm:inline-flex"
        >
          Reset
        </button>
      ) : null}
    </div>
  );
}