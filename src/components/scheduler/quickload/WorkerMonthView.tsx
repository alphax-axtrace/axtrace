"use client";

import { useMemo } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { QuickLoadShift, QuickLoadWorkerMonthRow } from "./types";
import { buildQuickLoadWorkerDisplayLabel } from "./quickLoadWorkerDisplayConfig";
import { getQuickLoadPayRateOptions } from "./quickLoadPayRateConfig";
import { getQuickLoadRemarkOptions } from "./quickLoadRemarksConfig";

type WorkerMonthViewProps = {
  tenantId: string;
  year: number;
  month: number;
  rows: QuickLoadWorkerMonthRow[];
};

type MonthShift = {
  shift: QuickLoadShift;
  worker: QuickLoadWorkerMonthRow["worker"];
};

type CalendarDay = {
  date: string;
  dayNumber: number;
  inMonth: boolean;
  shifts: MonthShift[];
};

function toIsoDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function buildCalendarDays(
  year: number,
  month: number,
  rows: QuickLoadWorkerMonthRow[],
): CalendarDay[] {
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);

  const startOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
  const startDate = new Date(year, month - 1, 1 - startOffset);

  const endOffset = lastDay.getDay() === 0 ? 0 : 7 - lastDay.getDay();
  const totalDays = startOffset + lastDay.getDate() + endOffset;

  const shiftByDate = new Map<string, MonthShift[]>();

  for (const row of rows) {
    for (const day of row.days) {
      const current = shiftByDate.get(day.date) ?? [];
      shiftByDate.set(day.date, [
        ...current,
        ...day.shifts.map((shift) => ({
          shift,
          worker: row.worker,
        })),
      ]);
    }
  }

  return Array.from({ length: totalDays }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + index);

    const isoDate = toIsoDate(date);

    return {
      date: isoDate,
      dayNumber: date.getDate(),
      inMonth: date.getFullYear() === year && date.getMonth() + 1 === month,
      shifts: (shiftByDate.get(isoDate) ?? []).sort((a, b) => {
        const startCompare = a.shift.start.localeCompare(b.shift.start);
        if (startCompare !== 0) return startCompare;
        return a.worker.name.localeCompare(b.worker.name);
      }),
    };
  });
}

function calculateShiftCost(shift: QuickLoadShift): number {
  if (
    typeof shift.payRate !== "number" ||
    !Number.isFinite(shift.payRate) ||
    shift.payRate <= 0
  ) {
    return 0;
  }

  return shift.durationHours * shift.payRate;
}

function calculateDayCost(shifts: MonthShift[]): number {
  return shifts.reduce((sum, item) => sum + calculateShiftCost(item.shift), 0);
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

function formatDuration(hours: number): string {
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

type MonthPosition = {
  label: string;
  color?: string;
};

function normalizeConfigValue(value: string): string {
  return value.trim().toLowerCase();
}

function getFirstRemark(value?: string): string {
  return (
    (value ?? "")
      .split(",")
      .map((item) => item.trim())
      .find(Boolean) ?? ""
  );
}

function buildMonthPosition(input: {
  shift: QuickLoadShift;
  worker: QuickLoadWorkerMonthRow["worker"];
  tenantId: string;
  offLabel: string;
  defaultFtShiftLabel: string;
}): MonthPosition {
  const { shift, worker, tenantId, offLabel, defaultFtShiftLabel } = input;

  if (
    typeof shift.payRate === "number" &&
    Number.isFinite(shift.payRate) &&
    shift.payRate > 0
  ) {
    const matchedPayRate = getQuickLoadPayRateOptions(tenantId).find(
      (option) => Number(option.value) === shift.payRate,
    );

    return {
      label: matchedPayRate
        ? `$${matchedPayRate.label}`
        : `$${shift.payRate.toFixed(2)}`,
      color: matchedPayRate?.color,
    };
  }

  const firstRemark = getFirstRemark(shift.remarks);

  if (firstRemark) {
    const matchedRemark = getQuickLoadRemarkOptions(tenantId).find(
      (option) =>
        normalizeConfigValue(option.value) ===
        normalizeConfigValue(firstRemark),
    );

    return {
      label: matchedRemark?.label ?? firstRemark,
      color: matchedRemark?.color,
    };
  }

  if (shift.isOff) {
    return {
      label: offLabel,
    };
  }

  return {
    label: worker.workerType === "full_time" ? defaultFtShiftLabel : "-",
  };
}

function buildMonthWorkerLabel(
  worker: QuickLoadWorkerMonthRow["worker"],
  tenantId: string,
): string {
  return buildQuickLoadWorkerDisplayLabel(worker, tenantId);
}

export function WorkerMonthView({
  tenantId,
  year,
  month,
  rows,
}: WorkerMonthViewProps) {
  const { t } = useI18n();

  const calendarDays = useMemo(
    () => buildCalendarDays(year, month, rows),
    [year, month, rows],
  );

  const monthCost = calendarDays.reduce(
    (sum, day) => sum + calculateDayCost(day.shifts),
    0,
  );

  const monthHours = calendarDays.reduce(
    (sum, day) =>
      sum +
      day.shifts.reduce((daySum, item) => daySum + item.shift.durationHours, 0),
    0,
  );

  const monthShiftCount = calendarDays.reduce(
    (sum, day) => sum + day.shifts.length,
    0,
  );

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
            {t("scheduler.quickload.month")} {month}/{year}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {monthShiftCount} {t("scheduler.quickload.totalShifts")} ·{" "}
            {formatDuration(monthHours)} · {formatMoney(monthCost)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 border-l border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => (
          <div
            key={label}
            className="border-b border-r border-slate-200 bg-slate-50 px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
          >
            {label}
          </div>
        ))}

        {calendarDays.map((day) => {
          return (
            <div
              key={day.date}
              className={[
                "min-h-[132px] border-b border-r border-slate-200 p-1 dark:border-slate-800",
                day.inMonth
                  ? "bg-white dark:bg-slate-950"
                  : "bg-slate-50 text-slate-300 dark:bg-slate-900/40",
              ].join(" ")}
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span
                  className={[
                    "text-[11px] font-semibold",
                    day.inMonth
                      ? "text-slate-500 dark:text-slate-400"
                      : "text-slate-300 dark:text-slate-600",
                  ].join(" ")}
                >
                  {day.dayNumber}
                </span>
              </div>

              <div className="space-y-0.5">
                {day.shifts.map(({ shift, worker }) => {
                  const position = buildMonthPosition({
                    shift,
                    worker,
                    tenantId,
                    offLabel: t("scheduler.quickload.off"),
                    defaultFtShiftLabel: "FULLTIMER SCHEDULING",
                  });

                  return (
                    <div
                      key={shift.id}
                      title={[
                        shift.workerName,
                        shift.outletName,
                        shift.shift,
                        shift.remarks,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      className={[
                        "rounded px-1.5 py-1 text-[10px] leading-[1.2]",
                        shift.confirmation_status === "NOT_CONFIRMED"
                          ? "border border-dashed border-slate-400"
                          : "border border-transparent",
                        shift.isOff
                          ? "bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400"
                          : shift.isClosed
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
                            : shift.status === "UNASSIGNED"
                              ? "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"
                              : "bg-[#0f8f5f] text-white shadow-sm",
                      ].join(" ")}
                    >
                      <div className="truncate font-bold">
                        {formatTimeLabel(shift.start)} -{" "}
                        {formatTimeLabel(shift.end)} •{" "}
                        {formatDuration(shift.durationHours)}
                      </div>

                      <div
                        className="truncate font-semibold opacity-90"
                        style={
                          position.color ? { color: position.color } : undefined
                        }
                      >
                        {position.label}
                      </div>

                      <div className="truncate opacity-90">
                        {buildMonthWorkerLabel(worker, tenantId)}
                      </div>

                      {shift.remarks ? (
                        <div className="truncate opacity-90">
                          {shift.remarks}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
