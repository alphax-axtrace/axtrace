"use client";

import { useMemo } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import { buildWeekIsoDates } from "./quickLoadDateUtils";
import type { QuickLoadWorkerWeekRow, QuickLoadShift } from "./types";

type WorkerWeekViewProps = {
  startDate: string;
  rows: QuickLoadWorkerWeekRow[];
};

const gridColumns = "180px repeat(7, minmax(130px, 1fr))";

function getDateFromIsoDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function getShiftTone(shift: QuickLoadShift): string {
  if (shift.isOff) return "bg-slate-300 text-white dark:bg-slate-700";
  if (shift.isClosed) return "bg-amber-200 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100";
  if (shift.status === "UNASSIGNED") return "bg-red-400 text-white dark:bg-red-700";
  return "bg-emerald-600 text-white dark:bg-emerald-700";
}

function ShiftCard({ shift }: { shift: QuickLoadShift }) {
  const { t } = useI18n();

  return (
    <div
      title={`${shift.shift} • ${shift.outletName}`}
      className={[
        "rounded-sm px-2 py-1 text-[11px] leading-tight shadow-[0_0_0_1px_rgba(0,0,0,0.05)]",
        getShiftTone(shift),
      ].join(" ")}
    >
      <div className="truncate font-semibold">{shift.shift || "-"}</div>
      <div className="truncate text-[10px] font-semibold uppercase opacity-95">
        {shift.isOff
          ? t("scheduler.quickload.off")
          : shift.status === "UNASSIGNED"
            ? t("scheduler.quickload.unassigned")
            : shift.outletName}
      </div>
      {shift.workerName && (
        <div className="truncate text-[10px] opacity-90">
          {shift.workerName}
        </div>
      )}
    </div>
  );
}

export function WorkerWeekView({ startDate, rows }: WorkerWeekViewProps) {
  const { t } = useI18n();

  const weekDays = useMemo(() => {
    return buildWeekIsoDates(startDate).map((isoDate) => {
      const date = getDateFromIsoDate(isoDate);
      return {
        date: isoDate,
        shortLabel: date.toLocaleDateString("en-GB", { weekday: "short" }),
      };
    });
  }, [startDate]);

  if (rows.length === 0) {
    return (
      <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
        {t("scheduler.quickload.noData")}
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto bg-slate-50 px-2 pb-2 dark:bg-slate-950">
      <div className="min-w-[1080px]">

        {/* HEADER */}
        <div
          className="sticky top-[-1px] z-50 grid border-l border-t border-slate-200 bg-slate-100 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          style={{ gridTemplateColumns: gridColumns }}
        >
          <div className="sticky left-0 z-[60] border-b border-r border-slate-200 bg-slate-100 px-2 py-2 text-xs font-bold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            {t("scheduler.quickload.worker")}
          </div>

          {weekDays.map((day) => (
            <div
              key={day.date}
              className="border-b border-r border-slate-200 bg-slate-100 px-2 py-2 text-center dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                {day.shortLabel}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {day.date}
              </div>
            </div>
          ))}
        </div>

        {/* BODY */}
        <div
          className="grid border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
          style={{ gridTemplateColumns: gridColumns }}
        >
          {rows.map((row) => (
            <div key={row.worker.id} className="contents">
              <div className="sticky left-0 z-30 border-b border-r border-slate-200 bg-white px-2 py-2 dark:border-slate-800 dark:bg-slate-950">
                <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {row.worker.name}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {row.totalHours}h · {row.totalShifts}{" "}
                  {t("scheduler.quickload.totalShifts")}
                </div>
              </div>

              {weekDays.map((day) => {
                const dayData = row.days.find((d) => d.date === day.date);
                const shifts = dayData?.shifts ?? [];

                return (
                  <div
                    key={`${row.worker.id}-${day.date}`}
                    className="min-h-[90px] overflow-hidden border-b border-r border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="space-y-[2px]">
                      {shifts.map((shift) => (
                        <ShiftCard key={shift.id} shift={shift} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}