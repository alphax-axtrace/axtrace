// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsPortalSearchInput.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Shared search input for Ops Intake section-level workspaces.
//
// Responsibilities:
// - provide consistent search UX inside Ops Intake sections
// - show left search icon
// - show integrated reset button only when search text exists
// - keep caller-owned search state
// - support wrapper/input class overrides for screenshot-faithful layouts
//
// Non-responsibilities:
// - no filtering logic
// - no scheduler dependency
// - no global portal dependency
// - no backend interaction
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - ADD: Ops Intake shared search input component
// - ADD: integrated clear/reset action
// - ADD: wrapperClassName and inputClassName override support
// - KEEP: caller-owned state and filtering behavior
// ==============================================================================

"use client";

import { Search, X } from "lucide-react";

export default function OpsPortalSearchInput({
  value,
  onChange,
  onReset,
  placeholder,
  inputClassName = "",
  wrapperClassName = "",
}: {
  value: string;
  onChange: (value: string) => void;
  onReset: () => void;
  placeholder: string;
  inputClassName?: string;
  wrapperClassName?: string;
}) {
  const hasValue = value.trim().length > 0;

  return (
    <div className={["flex items-center gap-2", wrapperClassName].join(" ")}>
      <div className="group relative flex-1">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f1f5f9] text-[#64748b] transition-colors duration-200 group-focus-within:bg-[#dbeafe] group-focus-within:text-[#2563eb]">
            <Search size={15} />
          </div>
        </div>

        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={[
            "h-11 w-full rounded-xl border border-[#dbe3ef] bg-white pl-14 pr-11 text-[12px] font-medium text-[#0f172a] shadow-sm outline-none transition-all duration-200",
            "placeholder:font-normal placeholder:text-[#94a3b8]",
            "hover:border-[#cbd5e1] hover:shadow-md",
            "focus:border-[#60a5fa] focus:shadow-[0_0_0_4px_rgba(59,130,246,0.10)]",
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
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#dbe3ef] bg-[#f8fafc] text-[#64748b] transition-all duration-200 hover:border-[#cbd5e1] hover:bg-[#f1f5f9] hover:text-[#334155]">
              <X size={14} />
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}