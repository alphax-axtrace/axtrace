"use client";

/* ======================================================================
   WeeklyBoardHeader.tsx
   PURPOSE: Board header (Mon-Sun)
   ====================================================================== */

import React from "react";
import type { WeeklyBoardDay } from "../workspace/utils/weeklyBoardHelpers";

export default function WeeklyBoardHeader({
  days,
  highlightedDay,
}: {
  days: WeeklyBoardDay[];
  highlightedDay?: string;
}) {
  return (
    <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800">
      {days.map((day) => (
        <div
          key={day.key}
          className={[
            "px-2 py-2 text-center text-xs font-semibold",
            highlightedDay === day.key
              ? "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-300"
              : "text-slate-600 dark:text-slate-300",
          ].join(" ")}
        >
          {day.label}
        </div>
      ))}
    </div>
  );
}