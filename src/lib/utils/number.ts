"use client";

/* ======================================================================
   AxTrace Safe Number Utilities (STRICT MODE - HARDENED)
   ====================================================================== */

type NumericInput =
  | number
  | string
  | null
  | undefined;

export function safeNumber(value: NumericInput): number {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const num =
    typeof value === "number"
      ? value
      : Number(value);

  return Number.isFinite(num) ? num : 0;
}

export function formatNumber(
  value: NumericInput,
  decimals: number = 2
): string {
  const num = safeNumber(value);

  if (!Number.isFinite(num)) {
    return "0";
  }

  return num.toFixed(decimals);
}

export function formatInt(value: NumericInput): string {
  return String(Math.round(safeNumber(value)));
}

export function formatPercent(
  value: NumericInput,
  decimals: number = 2
): string {
  const num = safeNumber(value);

  if (!Number.isFinite(num)) {
    return "0%";
  }

  return `${num.toFixed(decimals)}%`;
}

/**
 * Alias for calculations (clean + safe)
 */
export function n(value: NumericInput): number {
  return safeNumber(value);
}