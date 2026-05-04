// src/components/scheduler/quickload/WorkerWeekView.tsx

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

function formatDuration(hours: number | null | undefined): string {
  if (typeof hours !== "number" || !Number.isFinite(hours)) return "-";

  const wholeHours = Math.floor(hours);
  const minutes = Math.round((hours - wholeHours) * 60);

  if (minutes === 0) return `${wholeHours}h`;
  if (wholeHours === 0) return `${minutes}min`;

  return `${wholeHours}h ${minutes}min`;
}
function normalize(value?: string): string {
  return (value || "").trim().toUpperCase();
}

function getShiftBgColor(shift: QuickLoadShift): string {
  const shiftKey = normalize(shift.shift);
  const outletKey = normalize(shift.outletName);
  const combinedKey = `${shiftKey} ${outletKey}`;

  const map: Record<string, string> = {
    "FULLTIMER SCHEDULING": "#3f9442",
    "FT - OFF DAY": "#8fa9a0",
    OFF: "#8fa9a0",
    SCHOOL: "#8fa9a0",
    STANDBY: "#5b5bd6",
    "SUSHI EXPRESS": "#a68b6b",
    TRAINING: "#9b8f86",
    "FT - AL - PAID ANNUAL LEAVE": "#6f63c6",
    "FT - ML - PAID MEDICAL LEAVE": "#9b59b6",
    "FT - NO PAY LEAVE ( DEDUCT SALARY )": "#ef5a5a",
    COMPLAINTS: "#f28c48",
    "LAST MIN ISSUES": "#f28c48",
    "FT - FIRST DAY": "#c89b5b",
    OVERTIME: "#3fa34d",
    "FT - ML - HALF DAY PAID MEDICAL LEAVE": "#14b8a6",
    "LAST WORKING DAY WITH COMPANY": "#4a67c2",
    "PH OIL": "#5aa7c7",
  };

// priority: semantic > off

if (combinedKey.includes("STANDBY")) return map.STANDBY;
if (combinedKey.includes("SCHOOL")) return map.SCHOOL;
if (combinedKey.includes("DISCIPLINE")) return "#f28c48";
if (combinedKey.includes("TRAINING")) return map.TRAINING;

// ONLY fallback to OFF after semantic checks
if (shift.isOff) return map.OFF;

  return map[shiftKey] || map[outletKey] || "#3f9442";
}

function getShiftTextColor(_shift: QuickLoadShift): string {
  return "#ffffff";
}

function ShiftCard({ shift }: { shift: QuickLoadShift }) {
  const { t } = useI18n();

  const isOff = shift.isOff;
  const durationLabel = formatDuration(shift.durationHours);
  const timeLabel =
    shift.start && shift.end
      ? `${shift.start} - ${shift.end} • ${durationLabel}`
      : shift.shift || "-";

  const bodyLabel = isOff
    ? t("scheduler.quickload.off")
    : shift.status === "UNASSIGNED"
      ? t("scheduler.quickload.unassigned")
      : shift.outletName || shift.shift || "-";

  return (
<div
  title={`${timeLabel} • ${bodyLabel}`}
  className="rounded-sm border px-2 py-1 text-[11px] leading-tight shadow-[0_0_0_1px_rgba(0,0,0,0.05)]"
  style={{
    backgroundColor: getShiftBgColor(shift),
    borderColor: getShiftBgColor(shift),
    color: getShiftTextColor(shift),
  }}
>
      <div className="truncate font-semibold">{timeLabel}</div>

      <div className="truncate text-[10px] font-semibold uppercase opacity-95">
        {bodyLabel}
      </div>

      {!isOff && shift.workerName && (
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