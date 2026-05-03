// src/components/scheduler/quickload/WorkerMonthView.tsx

"use client";

import { useI18n } from "@/i18n/LanguageProvider";
import { QuickLoadCell } from "./QuickLoadCell";
import type { QuickLoadWorkerMonthRow } from "./types";

type WorkerMonthViewProps = {
  year: number;
  month: number;
  rows: QuickLoadWorkerMonthRow[];
};

function getMonthDays(year: number, month: number): number[] {
  const daysInMonth = new Date(year, month, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, index) => index + 1);
}

export function WorkerMonthView({ year, month, rows }: WorkerMonthViewProps) {
  const { t } = useI18n();
  const days = getMonthDays(year, month);

  if (rows.length === 0) {
    return (
      <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
        {t("scheduler.quickload.noData")}
      </div>
    );
  }

  return (
    <div className="min-w-[1280px] p-3">
      <div
        className="sticky top-0 z-30 grid border-t border-l border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400"
        style={{
          gridTemplateColumns: `220px repeat(${days.length}, minmax(42px, 1fr))`,
        }}
      >
        <div className="sticky left-0 z-40 border-r border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
          {t("scheduler.quickload.worker")}
        </div>

        {days.map((day) => (
          <div
            key={day}
            className="border-r border-b border-slate-200 px-1 py-2 text-center dark:border-slate-800"
          >
            {day}
          </div>
        ))}
      </div>

      {rows.map((row) => (
        <div
          key={row.worker.id}
          className="grid border-l border-slate-200 dark:border-slate-800"
          style={{
            gridTemplateColumns: `220px repeat(${days.length}, minmax(42px, 1fr))`,
          }}
        >
          <div className="sticky left-0 z-20 border-r border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
            <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
              {row.worker.name}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {row.totalHours}h · {row.totalShifts}{" "}
              {t("scheduler.quickload.totalShifts")}
            </div>
          </div>

          {row.days.map((day, index) => (
            <QuickLoadCell
              key={day.date}
              dayNumber={index + 1}
              shifts={day.shifts}
            />
          ))}
        </div>
      ))}
    </div>
  );
}