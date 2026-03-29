"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerMiniWeekPickerSheet.tsx

   PURPOSE
   ----------------------------------------------------------------------
   WeChat-style weekly date picker sheet for Scheduler mini mode.

   This component provides:
   - bottom-sheet week picker for mini / mobile UI
   - click any day to auto-select Monday → Sunday
   - compact week strip for previous / selected / next week
   - parent-controlled start/end state sync
   - single-screen mobile-first composition

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-29
   - REPLACE: nested trigger-based picker with inline WeChat-style week sheet
   - KEEP: weekly selection behavior aligned with SchedulerDateRangePicker
   - FIX: use local YYYY-MM-DD formatting (no UTC date shift)
   - KEEP: no scheduler logic change

   2026-03-29
   - SUPER WOW: remove repeated week summary blocks
   - SUPER WOW: collapse UI into single WeChat-style decision sheet
   - SUPER WOW: replace oversized preset cards with compact 3-up week strip
   - SUPER WOW: prioritize calendar height so month fits within screen
   - SUPER WOW: simplify hierarchy to header + week strip + calendar
   - KEEP: auto-select Monday → Sunday and close on selection

   2026-03-29
   - FIX: month navigation arrows now work using DayPicker defaultMonth
   - FIX: remove synchronous setState inside useEffect for display month sync
   - FIX: week strip uses previous / selected / next week relative to selected week
   - KEEP: compact single-screen WeChat picker layout
   ====================================================================== */

import React, { useEffect, useMemo } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import { CalendarDays, Check, X } from "lucide-react";
import { format } from "date-fns";
import { useI18n } from "@/i18n/LanguageProvider";
import "react-day-picker/dist/style.css";

type Props = {
  open: boolean;
  startDate: string;
  endDate: string;
  onClose: () => void;
  onChange: (start: string, end: string) => void;
};

type WeekCard = {
  key: "previous_week" | "selected_week" | "next_week";
  start: Date;
  end: Date;
};

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function fromIsoDate(value: string): Date | undefined {
  if (!value) return undefined;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return startOfDay(next);
}

function getStartOfWeek(date: Date): Date {
  const next = startOfDay(date);
  const day = next.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + diff);
  return startOfDay(next);
}

function getEndOfWeek(date: Date): Date {
  return addDays(getStartOfWeek(date), 6);
}

function getSelectedWeekRange(startDate: string): { start: Date; end: Date } {
  const anchor = fromIsoDate(startDate) ?? startOfDay(new Date());
  const start = getStartOfWeek(anchor);
  const end = getEndOfWeek(anchor);
  return { start, end };
}

function buildWeekStrip(startDate: string): WeekCard[] {
  const selected = getSelectedWeekRange(startDate);

  return [
    {
      key: "previous_week",
      start: addDays(selected.start, -7),
      end: addDays(selected.end, -7),
    },
    {
      key: "selected_week",
      start: selected.start,
      end: selected.end,
    },
    {
      key: "next_week",
      start: addDays(selected.start, 7),
      end: addDays(selected.end, 7),
    },
  ];
}

function formatCompactRange(start: Date, end: Date): string {
  return `${format(start, "dd MMM")} – ${format(end, "dd MMM")}`;
}

function weekCardClass(active: boolean): string {
  return [
    "relative min-w-0 flex-1 overflow-hidden rounded-2xl border px-2 py-2 text-left transition-all duration-200",
    active
      ? "border-blue-500 bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 text-white shadow-[0_8px_18px_rgba(37,99,235,0.22)]"
      : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200",
  ].join(" ");
}

export function SchedulerMiniWeekPickerSheet(props: Props) {
  const { open, startDate, endDate, onClose, onChange } = props;
  const { t } = useI18n();

  const selectedRange = useMemo<DateRange | undefined>(() => {
    const from = fromIsoDate(startDate);
    const to = fromIsoDate(endDate);

    if (!from && !to) {
      return undefined;
    }

    return { from, to };
  }, [startDate, endDate]);

  const selectedAnchorDate = useMemo(() => {
    return fromIsoDate(startDate);
  }, [startDate]);

  const selectedWeekLabel = useMemo(() => {
    const start = fromIsoDate(startDate);
    const end = fromIsoDate(endDate);

    if (!start || !end) {
      return t("scheduler.workspace.datePicker.selectWeek");
    }

    return `${format(start, "dd MMM yyyy")} – ${format(end, "dd MMM yyyy")}`;
  }, [startDate, endDate, t]);

  const calendarMonth = useMemo(() => {
    return fromIsoDate(startDate) ?? startOfDay(new Date());
  }, [startDate]);

  const weekStrip = useMemo(() => {
    return buildWeekStrip(startDate);
  }, [startDate]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  function applyRange(start: Date, end: Date) {
    const normalizedStart = startOfDay(start);
    const normalizedEnd = startOfDay(end);

    onChange(toIsoDate(normalizedStart), toIsoDate(normalizedEnd));
    onClose();
  }

  function handleSelect(date: Date | undefined) {
    if (!date) return;

    const start = getStartOfWeek(date);
    const end = getEndOfWeek(date);

    applyRange(start, end);
  }

  function getWeekLabel(key: WeekCard["key"]): string {
    if (key === "previous_week") {
      return t("scheduler.workspace.datePicker.previousWeek");
    }

    if (key === "next_week") {
      return t("scheduler.workspace.datePicker.nextWeek");
    }

    return t("scheduler.workspace.datePicker.selectedWeek");
  }

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[95]">
      <button
        type="button"
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-label={t("scheduler.mini.close")}
      />

      <div className="absolute inset-x-0 bottom-0">
        <div
          className="mx-auto w-full max-w-[640px] overflow-hidden rounded-t-[32px] border border-slate-200/90 bg-white shadow-[0_-18px_48px_rgba(15,23,42,0.18)] dark:border-slate-800 dark:bg-slate-950 dark:shadow-none"
          style={{
            height: "80vh",
            maxHeight: "80vh",
          }}
        >
          <div className="border-b border-slate-100 bg-white/95 dark:border-slate-800 dark:bg-slate-950/95">
            <div className="flex justify-center pt-2">
              <div className="h-1.5 w-14 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="flex items-center justify-between gap-3 px-3 pb-2.5 pt-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300">
                    <CalendarDays size={16} />
                  </div>

                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                      {t("scheduler.workspace.datePicker.selectWeek")}
                    </div>
                    <div className="truncate text-[12px] font-semibold text-slate-600 dark:text-slate-300">
                      {selectedWeekLabel}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label={t("scheduler.mini.close")}
              >
                <X size={17} />
              </button>
            </div>
          </div>

          <div
            className="flex h-[calc(80vh-68px)] flex-col px-3 pb-3 pt-2"
            style={{
              paddingBottom: "max(env(safe-area-inset-bottom, 0px), 10px)",
            }}
          >
            <div className="mb-2 grid grid-cols-3 gap-2">
              {weekStrip.map((week) => {
                const isActive =
                  toIsoDate(week.start) === startDate &&
                  toIsoDate(week.end) === endDate;

                return (
                  <button
                    key={`${week.key}-${toIsoDate(week.start)}`}
                    type="button"
                    className={weekCardClass(isActive)}
                    onClick={() => applyRange(week.start, week.end)}
                  >
                    {isActive ? (
                      <Check size={12} className="absolute right-2 top-2" />
                    ) : null}

                    <div className="truncate text-[9px] font-semibold uppercase tracking-[0.08em] opacity-90">
                      {getWeekLabel(week.key)}
                    </div>

                    <div className="mt-1 text-[10px] font-bold leading-tight">
                      {formatCompactRange(week.start, week.end)}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="min-h-0 flex-1 overflow-hidden rounded-[18px] border border-slate-200 bg-white px-2 py-1.5 dark:border-slate-800 dark:bg-slate-950">
              <DayPicker
                key={`${startDate}-${endDate}`}
                mode="single"
                defaultMonth={calendarMonth}
                selected={selectedAnchorDate}
                onSelect={handleSelect}
                numberOfMonths={1}
                weekStartsOn={1}
                showOutsideDays
                showWeekNumber={false}
                fixedWeeks
                modifiersClassNames={{
                  weekStart: "rdp-range_start",
                  weekEnd: "rdp-range_end",
                  weekMiddle: "rdp-range_middle",
                }}
                modifiers={{
                  weekStart: selectedRange?.from,
                  weekEnd: selectedRange?.to,
                  weekMiddle:
                    selectedRange?.from && selectedRange?.to
                      ? {
                          from: addDays(selectedRange.from, 1),
                          to: addDays(selectedRange.to, -1),
                        }
                      : undefined,
                }}
                classNames={{
                  months: "flex flex-col",
                  month: "space-y-0.5",
                  caption:
                    "relative flex items-center justify-center border-b border-slate-100 pb-1 dark:border-slate-800",
                  caption_label:
                    "text-[13px] font-semibold text-slate-800 dark:text-slate-100",
                  nav: "flex items-center gap-1",
                  nav_button:
                    "inline-flex h-[22px] w-[22px] items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-slate-100",
                  table: "mx-auto w-full border-collapse",
                  head_row: "flex w-full",
                  head_cell:
                    "flex h-5 w-[calc(100%/7)] items-center justify-center text-[9px] font-semibold uppercase tracking-[0.02em] text-slate-500 dark:text-slate-400",
                  row: "mt-0.5 flex w-full",
                  cell: "relative h-[30px] w-[calc(100%/7)] p-0 text-center text-sm",
                  day: "h-[26px] w-[26px] rounded-lg p-0 text-[10px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-900",
                  day_selected:
                    "bg-blue-600 text-white hover:bg-blue-600 hover:text-white focus:bg-blue-600 focus:text-white",
                  day_today:
                    "font-semibold text-slate-900 ring-1 ring-inset ring-slate-200 dark:text-slate-100 dark:ring-slate-700",
                  day_outside: "text-slate-300 dark:text-slate-600",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}