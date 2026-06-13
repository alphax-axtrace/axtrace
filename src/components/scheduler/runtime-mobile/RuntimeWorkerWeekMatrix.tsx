"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type {
  QuickLoadShift,
  QuickLoadWorkerWeekRow,
} from "@/components/scheduler/quickload/types";
import { getQuickLoadShiftColorConfig } from "@/components/scheduler/quickload/quickLoadShiftColorConfig";
import {
  RUNTIME_STATUS_CONFIG,
  normalizeRuntimeStatus,
} from "./runtimeStatusConfig";

type Props = {
  tenantId: string;
  rows: QuickLoadWorkerWeekRow[];
  startDate: string;
  selectedOutlets: string[];
};

type DayInfo = {
  dateKey: string;
  dayLabel: string;
  dateLabel: string;
  isToday: boolean;
};

const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
const gridColumns = "72px repeat(7,minmax(0,1fr))";

function parseDateLocal(value: string): Date | null {
  if (!value) return null;

  const parts = value.split("-").map(Number);
  if (parts.length !== 3) return null;

  const [year, month, day] = parts;
  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function buildDays(startDate: string): DayInfo[] {
  const start = parseDateLocal(startDate) ?? new Date();
  const todayKey = toDateKey(new Date());

  return Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    const dateKey = toDateKey(date);

    return {
      dateKey,
      dayLabel: DAY_NAMES[date.getDay()] ?? "",
      dateLabel: String(date.getDate()),
      isToday: dateKey === todayKey,
    };
  });
}

function compactOutlet(label: string): string {
  return label
    .replace(/^OCD\s*-\s*/i, "")
    .replace(/^IHM\s*-\s*/i, "")
    .replace(/^IFM\s*-\s*/i, "")
    .replace(/\s*-\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isSchoolShift(shift: QuickLoadShift): boolean {
  return (
    shift.shift.trim().toUpperCase() === "SCHOOL" ||
    shift.outletId.trim().toUpperCase() === "SCHOOL" ||
    shift.outletName.trim().toUpperCase() === "SCHOOL"
  );
}

function getShiftLabel(shift: QuickLoadShift): string {
  return shift.outletName || shift.outletId || shift.shift || "";
}

function getShortOutletLabel(shift: QuickLoadShift): string {
  if (shift.isOff) return "OFF";
  if (isSchoolShift(shift)) return "School";

  return compactOutlet(getShiftLabel(shift)).slice(0, 18);
}

function getTimeLabel(shift: QuickLoadShift): string {
  if (shift.isOff || isSchoolShift(shift)) return "";
  if (!shift.start || !shift.end) return "";

  return `${shift.start.slice(0, 5)}-${shift.end.slice(0, 5)}`;
}

function getShiftTone(input: {
  tenantId: string;
  shift: QuickLoadShift | null;
}): {
  bg: string;
  text: string;
} {
  if (!input.shift) {
    return {
      bg: "#f8fafc",
      text: "#94a3b8",
    };
  }

  return getQuickLoadShiftColorConfig({
    tenantId: input.tenantId,
    shift: input.shift,
  });
}

function getWorkerTypeLabelKey(row: QuickLoadWorkerWeekRow): string {
  const raw = [row.worker.workerType, row.worker.label]
    .join(" ")
    .trim()
    .toLowerCase();

  if (raw.includes("float")) {
    return "scheduler.runtime.workerType.floater";
  }

  if (raw === "pt" || raw.includes("part")) {
    return "scheduler.runtime.workerType.partTime";
  }

  if (raw.includes("permit") || raw.includes("wp")) {
    return "scheduler.runtime.workerType.workPermit";
  }

  if (raw.includes("relief")) {
    return "scheduler.runtime.workerType.relief";
  }

  return "scheduler.runtime.workerType.fullTime";
}

function getVisibleRows(
  rows: QuickLoadWorkerWeekRow[],
  selectedOutlets: string[],
): QuickLoadWorkerWeekRow[] {
  if (selectedOutlets.length === 0) return rows;

  return rows.filter((row) =>
    row.days.some((day) =>
      day.shifts.some((shift) => {
        if (shift.isOff || isSchoolShift(shift)) return true;

        return selectedOutlets.includes(getShiftLabel(shift));
      }),
    ),
  );
}

function getShiftsForDay(
  row: QuickLoadWorkerWeekRow,
  dateKey: string,
  selectedOutlets: string[],
): QuickLoadShift[] {
  const day = row.days.find((item) => item.date === dateKey);
  const shifts = day?.shifts ?? [];

  return shifts
    .filter((shift) => {
      if (selectedOutlets.length === 0) return true;
      if (shift.isOff || isSchoolShift(shift)) return true;

      return selectedOutlets.includes(getShiftLabel(shift));
    })
    .sort((a, b) => {
      const aOff = a.isOff ? 1 : 0;
      const bOff = b.isOff ? 1 : 0;

      if (aOff !== bOff) return aOff - bOff;

      return a.start.localeCompare(b.start);
    });
}

function getRuntimeTheme(shift: QuickLoadShift) {
  const runtimeStatus = normalizeRuntimeStatus(
    shift.status ||
      (shift as unknown as Record<string, unknown>)["display_state"] ||
      (shift as unknown as Record<string, unknown>)["runtime_status"] ||
      (shift as unknown as Record<string, unknown>)["response_status"] ||
      "",
  );

  return runtimeStatus ? RUNTIME_STATUS_CONFIG[runtimeStatus] : null;
}

export default function RuntimeWorkerWeekMatrix({
  tenantId,
  rows,
  startDate,
  selectedOutlets,
}: Props) {
  const { t } = useI18n();
  const [selectedShift, setSelectedShift] = useState<QuickLoadShift | null>(
    null,
  );

  const days = useMemo(() => buildDays(startDate), [startDate]);

  const visibleRows = useMemo(
    () => getVisibleRows(rows, selectedOutlets),
    [rows, selectedOutlets],
  );

  return (
    <div className="px-1.5 py-1.5">
      {selectedShift ? (
        <div className="mb-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-sm">
          <div className="line-clamp-2 font-bold leading-tight text-slate-900">
            {getShiftLabel(selectedShift)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {selectedShift.date}
            {getTimeLabel(selectedShift)
              ? ` • ${getTimeLabel(selectedShift)}`
              : ""}
          </div>
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="w-full">
          <div
            className="sticky top-0 z-20 grid border-b border-slate-200 bg-slate-50"
            style={{ gridTemplateColumns: gridColumns }}
          >
            <div className="sticky left-0 z-30 bg-slate-50 px-0.5 py-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {t("scheduler.quickload.worker")}
            </div>

            {days.map((day) => (
              <div key={day.dateKey} className="px-0.5 py-2 text-center">
                <div
                  className={[
                    "text-[9px] font-bold",
                    day.isToday ? "text-emerald-700" : "text-slate-500",
                  ].join(" ")}
                >
                  {day.dayLabel}
                </div>
                <div
                  className={[
                    "text-[9px]",
                    day.isToday
                      ? "font-bold text-emerald-700"
                      : "text-slate-400",
                  ].join(" ")}
                >
                  {day.dateLabel}
                </div>
              </div>
            ))}
          </div>

          {visibleRows.map((row) => (
            <div
              key={row.worker.id}
              className="grid border-b border-slate-100 last:border-b-0"
              style={{ gridTemplateColumns: gridColumns }}
            >
              <div className="sticky left-0 z-10 bg-white px-0.5 py-1">
                <div className="flex min-h-[48px] flex-col justify-start">
                  <span className="inline-flex w-fit rounded-md bg-slate-100 px-1 py-[1px] text-[7px] font-bold uppercase leading-none tracking-wide text-slate-600">
                    {t(getWorkerTypeLabelKey(row))}
                  </span>

                  <div className="mt-1 line-clamp-2 break-words text-[10px] font-extrabold leading-tight text-slate-900">
                    {row.worker.name || row.worker.id}
                  </div>

                  <div className="mt-0.5 text-[10px] leading-none text-slate-500">
                    {row.totalHours.toFixed(0)}h
                  </div>
                </div>
              </div>

              {days.map((day) => {
                const dayShifts = getShiftsForDay(
                  row,
                  day.dateKey,
                  selectedOutlets,
                );

                return (
                  <div
                    key={`${row.worker.id}-${day.dateKey}`}
                    className={[
                      "min-h-[54px] border-l border-slate-100 p-0.5 align-top",
                      day.isToday ? "bg-emerald-50/40" : "bg-white",
                    ].join(" ")}
                  >
                    {dayShifts.length === 0 ? (
                      <div className="flex h-full min-h-[50px] items-center justify-center rounded-md bg-slate-50 text-[10px] text-slate-400">
                        -
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        {dayShifts.map((shift, index) => {
                          const runtimeTheme = getRuntimeTheme(shift);
                          const shiftTone = getShiftTone({
                            tenantId,
                            shift,
                          });

                          return (
                            <button
                              key={`${row.worker.id}-${day.dateKey}-${shift.id}-${index}`}
                              type="button"
                              onClick={() => setSelectedShift(shift)}
                              className={[
                                "block min-h-[36px] w-full rounded-md px-0.5 py-1 text-center text-[8px] font-medium leading-tight",
                                runtimeTheme?.borderClass || "",
                                selectedShift?.id === shift.id
                                  ? "ring-2 ring-slate-900"
                                  : "",
                              ].join(" ")}
                              style={{
                                backgroundColor: shiftTone.bg,
                                color: shiftTone.text,
                                borderColor: shiftTone.bg,
                              }}
                              title={`${getShiftLabel(shift)} ${getTimeLabel(
                                shift,
                              )}`.trim()}
                            >
                              <div className="line-clamp-2 whitespace-pre-line break-words">
                                {getShortOutletLabel(shift)}
                              </div>

                              {getTimeLabel(shift) ? (
                                <div className="mt-0.5 truncate text-[7px]">
                                  {getTimeLabel(shift)}
                                </div>
                              ) : null}

                              {runtimeTheme ? (
                                <div
                                  className={[
                                    "mt-0.5 rounded px-[2px] py-[1px]",
                                    "text-[7px] font-bold uppercase leading-none",
                                    runtimeTheme.footerClass,
                                  ].join(" ")}
                                >
                                  {runtimeTheme.shortLabel}
                                </div>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}

          {visibleRows.length === 0 ? (
            <div className="p-5 text-center text-sm text-slate-500">
              {t("scheduler.runtime.noWorkersFound")}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
