"use client";

import { useMemo } from "react";
import { CheckSquare, Square } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { QuickLoadShift, QuickLoadWorkerWeekRow } from "./types";
import { getQuickLoadShiftColorConfig } from "./quickLoadShiftColorConfig";
import { buildQuickLoadWorkerDisplayLabel } from "./quickLoadWorkerDisplayConfig";
import {
  getQuickLoadFirstRemarkValue,
  getQuickLoadRemarkColor,
} from "./quickLoadRemarksConfig";

type WorkerDateRangeCalendarViewProps = {
  tenantId: string;
  startDate: string;
  endDate: string;
  rows: QuickLoadWorkerWeekRow[];

  selectionMode?: boolean;
  selectedShiftIds?: string[];
  onToggleShiftSelection?: (input: {
    shift: QuickLoadShift;
    workerId: string;
    workerName: string;
    date: string;
  }) => void;
};

type RangeShift = {
  shift: QuickLoadShift;
  worker: QuickLoadWorkerWeekRow["worker"];
};

type CalendarDay = {
  date: string;
  dayNumber: number;
  inRange: boolean;
  shifts: RangeShift[];
};

function toIsoDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function getTodayIsoDate(): string {
  return toIsoDate(new Date());
}

function parseIsoDate(value: string): Date | null {
  const [year, month, day] = value.split("-").map(Number);

  if (![year, month, day].every(Number.isFinite)) {
    return null;
  }

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() + 1 !== month ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfCalendarWeek(date: Date): Date {
  const next = new Date(date);
  const day = next.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + mondayOffset);
  return next;
}

function endOfCalendarWeek(date: Date): Date {
  const next = new Date(date);
  const day = next.getDay();
  const sundayOffset = day === 0 ? 0 : 7 - day;
  next.setDate(next.getDate() + sundayOffset);
  return next;
}

function buildCalendarRangeDays(input: {
  startDate: string;
  endDate: string;
  rows: QuickLoadWorkerWeekRow[];
}): CalendarDay[] {
  const parsedStartDate = parseIsoDate(input.startDate);
  const parsedEndDate = parseIsoDate(input.endDate);

  if (!parsedStartDate || !parsedEndDate) {
    return [];
  }

  const rangeStart =
    parsedStartDate <= parsedEndDate ? parsedStartDate : parsedEndDate;

  const rangeEnd =
    parsedStartDate <= parsedEndDate ? parsedEndDate : parsedStartDate;

  const calendarStart = startOfCalendarWeek(rangeStart);
  const calendarEnd = endOfCalendarWeek(rangeEnd);

  const shiftByDate = new Map<string, RangeShift[]>();

  for (const row of input.rows) {
    for (const day of row.days) {
      const current = shiftByDate.get(day.date) ?? [];

      for (const shift of day.shifts) {
        current.push({
          shift,
          worker: row.worker,
        });
      }

      shiftByDate.set(day.date, current);
    }
  }

  const days: CalendarDay[] = [];
  let currentDate = new Date(calendarStart);

  while (currentDate <= calendarEnd) {
    const isoDate = toIsoDate(currentDate);

    const matchedShifts = (shiftByDate.get(isoDate) ?? []).sort((a, b) => {
      const startCompare = a.shift.start.localeCompare(b.shift.start);
      if (startCompare !== 0) return startCompare;

      return a.worker.name.localeCompare(b.worker.name);
    });

    days.push({
      date: isoDate,
      dayNumber: currentDate.getDate(),
      inRange: currentDate >= rangeStart && currentDate <= rangeEnd,
      shifts: matchedShifts,
    });

    currentDate = addDays(currentDate, 1);
  }

  return days;
}

function calculateShiftCost(shift: QuickLoadShift): number {
  if (
    shift.isOff ||
    typeof shift.payRate !== "number" ||
    !Number.isFinite(shift.payRate) ||
    shift.payRate <= 0 ||
    typeof shift.durationHours !== "number" ||
    !Number.isFinite(shift.durationHours) ||
    shift.durationHours <= 0
  ) {
    return 0;
  }

  return shift.durationHours * shift.payRate;
}

function calculateDayCost(shifts: RangeShift[]): number {
  return shifts.reduce((sum, item) => sum + calculateShiftCost(item.shift), 0);
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

function formatPayRateLabel(value: number | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return "";
  }

  return value.toFixed(2);
}

function isFirstRemarkOnlyTenant(tenantId: string): boolean {
  return tenantId.trim().toLowerCase() === "infinix";
}

function buildRangeLine2Label(input: {
  tenantId: string;
  shift: QuickLoadShift;
}): string {
  const payRateLabel = formatPayRateLabel(input.shift.payRate);

  if (payRateLabel) return payRateLabel;

  const remarks = input.shift.remarks || "";

  const displayRemark = isFirstRemarkOnlyTenant(input.tenantId)
    ? getQuickLoadFirstRemarkValue(remarks)
    : remarks;

  if (getQuickLoadRemarkColor(input.tenantId, remarks)) {
    return displayRemark;
  }

  return "";
}

function formatDuration(hours: number): string {
  if (!Number.isFinite(hours)) return "-";
  return `${Number.isInteger(hours) ? hours.toFixed(0) : hours.toFixed(1)}h`;
}

function formatTimeLabel(value: string): string {
  const [hourText, minuteText] = value.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return value;
  }

  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;

  return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}

export function WorkerDateRangeCalendarView({
  tenantId,
  startDate,
  endDate,
  rows,
  selectionMode = false,
  selectedShiftIds = [],
  onToggleShiftSelection,
}: WorkerDateRangeCalendarViewProps) {
  const { t } = useI18n();
  const todayIsoDate = getTodayIsoDate();

  const calendarDays = useMemo(
    () =>
      buildCalendarRangeDays({
        startDate,
        endDate,
        rows,
      }),
    [startDate, endDate, rows],
  );

  const rangeCost = calendarDays.reduce(
    (sum, day) => sum + calculateDayCost(day.shifts),
    0,
  );

  const rangeHours = calendarDays.reduce(
    (sum, day) =>
      sum +
      day.shifts.reduce((daySum, item) => daySum + item.shift.durationHours, 0),
    0,
  );

  const rangeShiftCount = calendarDays.reduce(
    (sum, day) => sum + day.shifts.length,
    0,
  );

  const weekdayLabels = [
    t("scheduler.quickload.weekdayMon"),
    t("scheduler.quickload.weekdayTue"),
    t("scheduler.quickload.weekdayWed"),
    t("scheduler.quickload.weekdayThu"),
    t("scheduler.quickload.weekdayFri"),
    t("scheduler.quickload.weekdaySat"),
    t("scheduler.quickload.weekdaySun"),
  ];

  if (rows.length === 0) {
    return (
      <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
        {t("scheduler.quickload.noData")}
      </div>
    );
  }

  return (
    <div className="h-full min-w-[1180px] overflow-auto bg-slate-50 p-3 dark:bg-slate-950">
      <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
        <div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t("scheduler.workspace.datePicker.selectedRange")} {startDate} –{" "}
            {endDate}
          </div>

          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {rangeShiftCount} {t("scheduler.quickload.totalShifts")} ·{" "}
            {formatDuration(rangeHours)} · {formatMoney(rangeCost)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 border-l border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        {weekdayLabels.map((label) => (
          <div
            key={label}
            className="border-b border-r border-slate-200 bg-slate-50 px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
          >
            {label}
          </div>
        ))}

        {calendarDays.map((day) => (
          <div
            key={day.date}
            className={[
              "min-h-[152px] border-b border-r border-slate-200 p-1 dark:border-slate-800",
              day.date === todayIsoDate
                ? "bg-amber-50/70 dark:bg-amber-950/20"
                : day.inRange
                  ? "bg-white dark:bg-slate-950"
                  : "bg-slate-50 text-slate-300 dark:bg-slate-900/40",
            ].join(" ")}
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span
                className={[
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold",
                  day.date === todayIsoDate
                    ? "bg-amber-400 text-amber-950"
                    : day.inRange
                      ? "text-slate-500 dark:text-slate-400"
                      : "text-slate-300 dark:text-slate-600",
                ].join(" ")}
              >
                {day.dayNumber}
              </span>
            </div>

            <div className="space-y-0.5">
              {day.shifts.map(({ shift, worker }) => {
                const shiftColor = getQuickLoadShiftColorConfig({
                  tenantId,
                  shift,
                });

                const isNotConfirmed =
                  shift.confirmation_status === "NOT_CONFIRMED";

                const line2Label = buildRangeLine2Label({
                  tenantId,
                  shift,
                });

                const workerLabel = buildQuickLoadWorkerDisplayLabel(
                  worker,
                  tenantId,
                );

                return (
                  <div
                    key={shift.id}
                    role={selectionMode ? "button" : undefined}
                    tabIndex={selectionMode ? 0 : undefined}
                    onClick={() => {
                      if (!selectionMode) return;

                      onToggleShiftSelection?.({
                        shift,
                        workerId: worker.id,
                        workerName: worker.name,
                        date: day.date,
                      });
                    }}
                    onKeyDown={(event) => {
                      if (!selectionMode) return;

                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onToggleShiftSelection?.({
                          shift,
                          workerId: worker.id,
                          workerName: worker.name,
                          date: day.date,
                        });
                      }
                    }}
                    title={[
                      shift.workerName,
                      shift.outletName,
                      shift.shift,
                      shift.remarks,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    className={[
                      "relative min-h-[62px] rounded px-1.5 py-1 text-[10px] leading-[1.18] shadow-sm",
                      selectionMode ? "cursor-pointer pl-6" : "",
                      selectedShiftIds.includes(shift.id)
                        ? "ring-2 ring-blue-500"
                        : "",
                      isNotConfirmed ? "border-2 border-dashed" : "border",
                    ].join(" ")}
                    style={{
                      backgroundColor: isNotConfirmed
                        ? "transparent"
                        : shiftColor.bg,
                      borderColor: shiftColor.bg,
                      color: isNotConfirmed ? shiftColor.bg : shiftColor.text,
                    }}
                  >
                    {selectionMode ? (
                      <span className="absolute left-1 top-1 inline-flex h-4 w-4 items-center justify-center rounded bg-white/90 text-blue-600 shadow-sm">
                        {selectedShiftIds.includes(shift.id) ? (
                          <CheckSquare size={13} />
                        ) : (
                          <Square size={13} />
                        )}
                      </span>
                    ) : null}

                    <div className="truncate font-bold">
                      {formatTimeLabel(shift.start)} -{" "}
                      {formatTimeLabel(shift.end)} ·{" "}
                      {formatDuration(shift.durationHours)}
                    </div>

                    <div className="truncate font-semibold opacity-95">
                      {line2Label}
                    </div>

                    <div className="truncate opacity-90">{workerLabel}</div>

                    <div className="truncate opacity-90">
                      {line2Label === shift.remarks ? "" : shift.remarks || ""}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
