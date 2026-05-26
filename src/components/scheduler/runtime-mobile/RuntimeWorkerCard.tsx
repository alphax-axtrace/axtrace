"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";

import type {
  QuickLoadShift,
  QuickLoadWorkerWeekRow,
} from "@/components/scheduler/quickload/types";

import { getQuickLoadShiftColorClass } from "@/components/scheduler/quickload/quickLoadShiftColorConfig";

type Props = {
  row: QuickLoadWorkerWeekRow;
  startDate: string;
};

type DayCell = {
  dayLabel: string;
  dateLabel: string;
  dateKey: string;
  isToday: boolean;
  shifts: QuickLoadShift[];
};

const DAY_NAMES = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
] as const;

function parseDateLocal(
  value: string
): Date | null {
  if (!value) {
    return null;
  }

  const parts =
    value
      .split("-")
      .map(Number);

  if (parts.length !== 3) {
    return null;
  }

  const [
    year,
    month,
    day,
  ] = parts;

  if (
    !year ||
    !month ||
    !day
  ) {
    return null;
  }

  return new Date(
    year,
    month - 1,
    day
  );
}

function toDateKey(
  date: Date
): string {
  const year =
    date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isSchoolShift(
  shift: QuickLoadShift
): boolean {
  return (
    shift.shift
      .trim()
      .toUpperCase() ===
    "SCHOOL"
  );
}

function getShiftLabel(
  shift: QuickLoadShift
): string {
  return (
    shift.outletName ||
    shift.outletId ||
    shift.shift ||
    ""
  ).trim();
}

function getShiftShortLabel(
  shift: QuickLoadShift
): string {
  if (shift.isOff) {
    return "OFF";
  }

  if (
    isSchoolShift(shift)
  ) {
    return "School";
  }

  return getShiftLabel(shift)
    .replace(
      /^OCD\s*-\s*/i,
      ""
    )
    .replace(
      /^IHM\s*-\s*/i,
      ""
    )
    .replace(
      /^IFM\s*-\s*/i,
      ""
    )
    .replace(
      /\s*-\s*/g,
      " "
    )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
}

function getShiftShortTime(
  shift: QuickLoadShift
): string {
  if (
    !shift.start ||
    !shift.end ||
    shift.isOff ||
    isSchoolShift(shift)
  ) {
    return "";
  }

  return `${shift.start.slice(
    0,
    5
  )}-${shift.end.slice(
    0,
    5
  )}`;
}

function buildWeekCells(
  row: QuickLoadWorkerWeekRow,
  startDate: string
): DayCell[] {
  const weekStart =
    parseDateLocal(
      startDate
    ) ?? new Date();

  const todayKey =
    toDateKey(
      new Date()
    );

  return Array.from({
    length: 7,
  }).map((_, index) => {
    const date =
      new Date(
        weekStart
      );

    date.setDate(
      weekStart.getDate() +
        index
    );

    const dateKey =
      toDateKey(date);

    const day =
      row.days.find(
        (item) =>
          item.date ===
          dateKey
      );

    const shifts =
      (
        day?.shifts ?? []
      ).sort((a, b) => {
        const aOff =
          a.isOff ? 1 : 0;

        const bOff =
          b.isOff ? 1 : 0;

        if (
          aOff !== bOff
        ) {
          return (
            aOff - bOff
          );
        }

        return a.start.localeCompare(
          b.start
        );
      });

    return {
      dayLabel:
        DAY_NAMES[
          date.getDay()
        ] ?? "",

      dateLabel: String(
        date.getDate()
      ),

      dateKey,

      isToday:
        dateKey ===
        todayKey,

      shifts,
    };
  });
}

function getTodayShift(
  row: QuickLoadWorkerWeekRow
): QuickLoadShift | null {
  const todayKey =
    toDateKey(
      new Date()
    );

  for (const day of row.days) {
    if (
      day.date === todayKey &&
      day.shifts.length > 0
    ) {
      return (
        day.shifts[0] ??
        null
      );
    }
  }

  return (
    row.days[0]?.shifts[0] ??
    null
  );
}

function getWorkerTypeLabel(
  row: QuickLoadWorkerWeekRow
): string {
  return (
    row.worker
      .workerType ||
    row.worker.label ||
    ""
  ).trim();
}

function getSelectedTitle(
  shift:
    | QuickLoadShift
    | null,
  t: (key: string) => string
): string {
  if (!shift) {
    return t(
      "scheduler.runtime.noResponse"
    );
  }

  if (shift.isOff) {
    return t(
      "scheduler.runtime.off"
    );
  }

  if (
    isSchoolShift(shift)
  ) {
    return t(
      "scheduler.runtime.school"
    );
  }

  return (
    getShiftLabel(shift) ||
    t(
      "scheduler.runtime.unknownOutlet"
    )
  );
}

function getSelectedTime(
  shift:
    | QuickLoadShift
    | null
): string {
  if (
    !shift ||
    shift.isOff ||
    isSchoolShift(shift)
  ) {
    return "";
  }

  if (
    !shift.start ||
    !shift.end
  ) {
    return "";
  }

  return `${shift.start} → ${shift.end}`;
}

function getShiftTone(
  shift:
    | QuickLoadShift
    | null
): string {
  if (!shift) {
    return "bg-slate-50 text-slate-400";
  }

  return getQuickLoadShiftColorClass(
    shift
  );
}

export default function RuntimeWorkerCard({
  row,
  startDate,
}: Props) {
  const { t } =
    useI18n();

  const weekCells =
    useMemo(
      () =>
        buildWeekCells(
          row,
          startDate
        ),
      [row, startDate]
    );

  const todayShift =
    useMemo(
      () =>
        getTodayShift(
          row
        ),
      [row]
    );

  const [
    selectedShift,
    setSelectedShift,
  ] = useState<
    QuickLoadShift | null
  >(todayShift);

  useEffect(() => {
    setSelectedShift(
      todayShift
    );
  }, [todayShift]);

  const workerName =
    row.worker.name ||
    row.worker.id;

  const workerType =
    getWorkerTypeLabel(
      row
    );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-700">
          {workerName
            .slice(0, 1)
            .toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="truncate text-lg font-bold leading-tight text-slate-900">
              {workerName}
            </div>

            {workerType ? (
              <div className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                {
                  workerType
                }
              </div>
            ) : null}
          </div>

          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            {t(
              "scheduler.runtime.today"
            )}
          </div>

          <div className="mt-0.5 truncate text-sm font-semibold text-slate-900">
            {getSelectedTitle(
              selectedShift,
              t
            )}
          </div>

          {getSelectedTime(
            selectedShift
          ) ? (
            <div className="text-xs text-slate-700">
              {getSelectedTime(
                selectedShift
              )}
            </div>
          ) : null}
        </div>

        <div className="shrink-0 text-right">
          <div className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-600">
            {row.totalHours.toFixed(
              0
            )}
            h
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1">
        {weekCells.map(
          (
            cell,
            index
          ) => (
            <div
              key={`${row.worker.id}-${cell.dateKey}-${index}`}
              className="min-w-0"
            >
              <div
                className={[
                  "text-center text-[9px] font-bold",
                  cell.isToday
                    ? "text-emerald-700"
                    : "text-slate-500",
                ].join(
                  " "
                )}
              >
                {
                  cell.dayLabel
                }
              </div>

              <div
                className={[
                  "text-center text-[9px]",
                  cell.isToday
                    ? "font-bold text-emerald-700"
                    : "text-slate-400",
                ].join(
                  " "
                )}
              >
                {
                  cell.dateLabel
                }
              </div>

              <div className="mt-1 flex h-[58px] flex-col gap-0.5 overflow-hidden rounded-lg bg-slate-50 p-0.5">
                {cell.shifts
                  .length ===
                0 ? (
                  <div className="flex h-full items-center justify-center text-[10px] text-slate-400">
                    -
                  </div>
                ) : (
                  cell.shifts
                    .slice(
                      0,
                      2
                    )
                    .map(
                      (
                        shift,
                        shiftIndex
                      ) => {
                        const label =
                          getShiftShortLabel(
                            shift
                          );

                        const time =
                          getShiftShortTime(
                            shift
                          );

                        const isSelected =
                          selectedShift
                            ?.id ===
                          shift.id;

                        return (
                          <button
                            key={`${row.worker.id}-${cell.dateKey}-${shift.id}-${shiftIndex}`}
                            type="button"
                            title={`${getShiftLabel(shift)} ${time}`.trim()}
                            onClick={() =>
                              setSelectedShift(
                                shift
                              )
                            }
                            className={[
                              "flex min-h-0 flex-1 flex-col items-center justify-center rounded-md px-1 text-center text-[9px] font-bold leading-tight transition",
                              getShiftTone(
                                shift
                              ),
                              isSelected
                                ? "ring-2 ring-slate-900"
                                : "",
                            ].join(
                              " "
                            )}
                          >
                            <div className="line-clamp-2 break-words text-[8px] leading-tight">
                              {
                                label
                              }
                            </div>

                            {time ? (
                              <div className="max-w-full truncate text-[8px]">
                                {
                                  time
                                }
                              </div>
                            ) : null}
                          </button>
                        );
                      }
                    )
                )}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}