// src/components/scheduler/quickload/CalendarMonthView.tsx

"use client";

import { useMemo } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { QuickLoadShift, QuickLoadState } from "./types";

type CalendarMonthViewProps = {
  year: number;
  month: number;
  quickLoadState: QuickLoadState;
  workerId: string;
  outletId: string;
};

type CalendarDay = {
  date: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  shifts: QuickLoadShift[];
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getMondayStart(year: number, month: number): Date {
  const first = new Date(year, month - 1, 1);
  const day = first.getDay();
  const offset = day === 0 ? -6 : 1 - day;

  const monday = new Date(first);
  monday.setDate(first.getDate() + offset);
  return monday;
}

function isVisibleShift(
  shift: QuickLoadShift,
  workerId: string,
  outletId: string
): boolean {
  if (workerId !== "all" && shift.workerId !== workerId) return false;
  if (outletId !== "all" && shift.outletId !== outletId) return false;
  return shift.status === "ASSIGNED" || shift.status === "UNASSIGNED";
}

function getShiftTone(shift: QuickLoadShift): string {
  if (shift.isOff) return "bg-slate-400 text-white";
  if (shift.isClosed) return "bg-amber-300 text-amber-950";
  if (shift.status === "UNASSIGNED") return "bg-rose-500 text-white";
  return "bg-emerald-600 text-white";
}

function buildCalendarDays(params: {
  year: number;
  month: number;
  shifts: QuickLoadShift[];
  workerId: string;
  outletId: string;
}): CalendarDay[] {
  const { year, month, shifts, workerId, outletId } = params;
  const start = getMondayStart(year, month);

  const shiftsByDate = new Map<string, QuickLoadShift[]>();

  for (const shift of shifts) {
    if (!isVisibleShift(shift, workerId, outletId)) continue;

    const existing = shiftsByDate.get(shift.date) ?? [];
    existing.push(shift);
    shiftsByDate.set(shift.date, existing);
  }

  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(start, index);
    const isoDate = toIsoDate(date);

    return {
      date: isoDate,
      dayNumber: date.getDate(),
      isCurrentMonth: date.getFullYear() === year && date.getMonth() + 1 === month,
      shifts: (shiftsByDate.get(isoDate) ?? []).sort((a, b) =>
        `${a.start}-${a.end}-${a.outletName}`.localeCompare(
          `${b.start}-${b.end}-${b.outletName}`
        )
      ),
    };
  });
}

function ShiftCard({ shift }: { shift: QuickLoadShift }) {
  const title = [
    shift.start && shift.end ? `${shift.start} - ${shift.end}` : shift.shift,
    shift.durationHours ? `• ${shift.durationHours}h` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      title={`${title} ${shift.outletName} ${shift.workerName}`}
      className={[
        "min-h-[54px] rounded-[3px] px-2 py-1.5 text-[11px] font-semibold leading-tight shadow-sm",
        getShiftTone(shift),
      ].join(" ")}
    >
      <div className="truncate">
        {shift.start && shift.end
          ? `${shift.start} - ${shift.end} • ${shift.durationHours || ""}h`
          : shift.shift}
      </div>
      <div className="truncate uppercase opacity-95">
        {shift.isOff ? "OFF" : shift.outletName}
      </div>
      <div className="truncate opacity-90">{shift.workerName}</div>
    </div>
  );
}

export function CalendarMonthView({
  year,
  month,
  quickLoadState,
  workerId,
  outletId,
}: CalendarMonthViewProps) {
  const { t } = useI18n();

  const days = useMemo(
    () =>
      buildCalendarDays({
        year,
        month,
        shifts: quickLoadState.shifts,
        workerId,
        outletId,
      }),
    [year, month, quickLoadState.shifts, workerId, outletId]
  );

  const weeks = useMemo(() => {
    return Array.from({ length: 6 }, (_, index) =>
      days.slice(index * 7, index * 7 + 7)
    );
  }, [days]);

  const weekLabels = [
    t("scheduler.quickload.monday"),
    t("scheduler.quickload.tuesday"),
    t("scheduler.quickload.wednesday"),
    t("scheduler.quickload.thursday"),
    t("scheduler.quickload.friday"),
    t("scheduler.quickload.saturday"),
    t("scheduler.quickload.sunday"),
  ];

  return (
    <div className="h-full min-h-0 w-full overflow-auto bg-slate-100">
      <div className="min-w-[1280px]">
        <div className="grid grid-cols-7 border-b border-slate-300 bg-slate-100">
          {weekLabels.map((label) => (
            <div
              key={label}
              className="h-8 border-r border-slate-300 px-2 text-center text-[12px] font-bold uppercase leading-8 text-slate-500 last:border-r-0"
            >
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {weeks.flat().map((day) => (
            <div
              key={day.date}
              className={[
                "min-h-[142px] border-r border-b border-slate-300 p-1 last:border-r-0",
                day.isCurrentMonth ? "bg-slate-50" : "bg-slate-200/60",
              ].join(" ")}
            >
              <div
                className={[
                  "mb-1 text-[12px] font-semibold",
                  day.isCurrentMonth ? "text-slate-500" : "text-slate-400",
                ].join(" ")}
              >
                {day.dayNumber}
              </div>

              <div className="space-y-1">
                {day.shifts.slice(0, 8).map((shift) => (
                  <ShiftCard key={shift.id} shift={shift} />
                ))}

                {day.shifts.length > 8 ? (
                  <div className="rounded bg-white/80 px-2 py-1 text-[11px] font-semibold text-slate-500">
                    +{day.shifts.length - 8}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}