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

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-19
   - ✅ ADD: extract shared SchedulerSearchBar from SchedulerWeeklyBoard
   - ✅ ADD: support reusable scheduler-wide search UI with reset action
   - ✅ ADD: support custom wrapperClassName and inputClassName overrides
   - ✅ KEEP: existing search behavior, styling, and reset interaction unchanged
   ====================================================================== */

import React from "react";
import { Search } from "lucide-react";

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

  return (
    <div className={["flex items-center gap-2", wrapperClassName].join(" ")}>
      <div className="relative flex-1">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={[
            "w-full h-10 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 pl-9 pr-3 text-sm text-slate-700 dark:text-slate-200 outline-none placeholder:text-slate-400",
            inputClassName,
          ].join(" ")}
        />
      </div>

      {value.trim() ? (
        <button
          type="button"
          onClick={onReset}
          className="shrink-0 rounded-md border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20 px-2 py-1 text-[11px] font-medium text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/30"
        >
          Reset
        </button>
      ) : null}
    </div>
  );
}