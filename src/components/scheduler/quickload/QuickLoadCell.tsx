// src/components/scheduler/quickload/QuickLoadCell.tsx

"use client";

import { useI18n } from "@/i18n/LanguageProvider";
import type { QuickLoadShift } from "./types";

type QuickLoadCellProps = {
  dayNumber: number;
  shifts: QuickLoadShift[];
};

export function QuickLoadCell({ dayNumber, shifts }: QuickLoadCellProps) {
  const { t } = useI18n();

  const visible = shifts.slice(0, 2);
  const extraCount = shifts.length - visible.length;

  return (
    <div className="min-h-[72px] border-r border-b border-slate-200 bg-white p-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-1 text-[10px] font-semibold text-slate-400">
        {dayNumber}
      </div>

      <div className="space-y-1">
        {visible.length === 0 ? (
          <div className="text-[11px] text-slate-300">-</div>
        ) : (
          visible.map((shift) => (
            <div
              key={shift.id}
              title={`${shift.outletName} ${shift.shift}`}
              className={[
                "rounded-md px-1.5 py-1 leading-tight",
                shift.isOff
                  ? "bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400"
                  : shift.isClosed
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
                    : shift.status === "UNASSIGNED"
                      ? "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"
                      : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
              ].join(" ")}
            >
              <div className="truncate font-semibold">
                {shift.isOff
                  ? t("scheduler.quickload.off")
                  : shift.status === "UNASSIGNED"
                    ? t("scheduler.quickload.unassigned")
                    : shift.outletShortCode}
              </div>
              <div className="truncate text-[10px] opacity-80">{shift.shift}</div>
            </div>
          ))
        )}

        {extraCount > 0 ? (
          <div className="text-[10px] font-semibold text-slate-400">
            +{extraCount}
          </div>
        ) : null}
      </div>
    </div>
  );
}