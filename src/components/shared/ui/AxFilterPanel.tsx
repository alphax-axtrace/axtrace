/* ======================================================================
   src/components/shared/ui/AxFilterPanel.tsx
   ====================================================================== */

"use client";

import type { CSSProperties } from "react";

import { axInputClass, axPanelClass, axSelectClass } from "./axResponsive";

export type AxFilterOption = {
  value: string;
  label: string;
};

export type AxSelectFilter = {
  key: string;
  value: string;
  onChange: (value: string) => void;
  options: AxFilterOption[];
  ariaLabel: string;
};

type Props = {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  selects: AxSelectFilter[];
};

export default function AxFilterPanel({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  selects,
}: Props) {
  const desktopGridClass =
    selects.length <= 3
      ? "md:grid-cols-[1fr_repeat(3,160px)]"
      : "md:grid-cols-2 lg:grid-cols-[minmax(260px,1fr)_repeat(var(--ax-filter-select-count),minmax(120px,160px))]";

  return (
    <div
      className={[axPanelClass, "grid gap-2 p-3", desktopGridClass].join(" ")}
      style={
        {
          "--ax-filter-select-count": String(selects.length),
        } as CSSProperties
      }
    >
      <input
        value={searchValue}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder={searchPlaceholder}
        className={axInputClass}
      />

      <div className="grid grid-cols-2 gap-2 md:contents">
        {selects.map((select) => (
          <select
            key={select.key}
            aria-label={select.ariaLabel}
            value={select.value}
            onChange={(event) => select.onChange(event.target.value)}
            className={axSelectClass}
          >
            {select.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ))}
      </div>
    </div>
  );
}
