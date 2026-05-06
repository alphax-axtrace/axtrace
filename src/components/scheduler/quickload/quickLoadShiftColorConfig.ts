// src/components/scheduler/quickload/quickLoadShiftColorConfig.ts

import type { QuickLoadShift } from "./types";
import { QUICK_LOAD_POSITION_COLOR_MAP } from "./quickLoadPositionColorMap";

export const QUICK_LOAD_SHIFT_CARD_BASE_CLASS =
  "rounded-sm px-2 py-1 text-[11px] leading-tight shadow-[0_0_0_1px_rgba(0,0,0,0.05)]";

function normalize(value?: string): string {
  return (value || "").trim().toUpperCase();
}

export function getQuickLoadShiftColorClass(
  shift: QuickLoadShift
): string {
  const key = normalize(shift.shift);

  const config =
    QUICK_LOAD_POSITION_COLOR_MAP[key] ||
    (shift.isOff
      ? { bg: "#8fa9a0", text: "text-slate-800" }
      : { bg: "#3f9442", text: "text-white" });

  return [
    `bg-[${config.bg}]`,
    `border`,
    `border-[${config.bg}]`,
    config.text,
  ].join(" ");
}