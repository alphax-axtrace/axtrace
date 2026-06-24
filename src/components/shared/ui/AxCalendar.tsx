"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { DayPicker, type DateRange } from "react-day-picker";
import { format } from "date-fns";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  axInputClass,
  axPrimaryButtonClass,
} from "@/components/shared/ui/axResponsive";
import "react-day-picker/dist/style.css";

export type AxCalendarMode = "week" | "month" | "custom";
export type AxCalendarVariant = "default" | "sidebar";
export type AxCalendarPresetMode = "all" | "weekly";

export type AxCalendarValue = {
  startDate: string;
  endDate: string;
};

type PresetKey =
  | "this_week"
  | "next_week"
  | "previous_week"
  | "this_month"
  | "last_month";

type PopupPosition = {
  top: number;
  left: number;
  width: number;
};

type Props = {
  mode: AxCalendarMode;
  value: AxCalendarValue;
  variant?: AxCalendarVariant;
  presetMode?: AxCalendarPresetMode;
  onModeChange?: (mode: AxCalendarMode) => void;
  onChange: (startDate: string, endDate: string) => void;
};

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function fromIsoDate(value: string): Date | undefined {
  if (!value) return undefined;

  const [year, month, day] = value.split("-").map(Number);

  if (![year, month, day].every(Number.isFinite)) {
    return undefined;
  }

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() + 1 !== month ||
    date.getDate() !== day
  ) {
    return undefined;
  }

  return date;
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

function getStartOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function getEndOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function getStartOfLastMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() - 1, 1);
}

function getEndOfLastMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 0);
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

function getPreviewStartDate(date: Date, mode: AxCalendarMode): Date {
  if (mode === "month") return getStartOfMonth(date);
  if (mode === "custom") return date;
  return getStartOfWeek(date);
}

function getPreviewEndDate(date: Date, mode: AxCalendarMode): Date {
  if (mode === "month") return getEndOfMonth(date);
  if (mode === "custom") return date;
  return getEndOfWeek(date);
}

function presetThisWeek(): { start: Date; end: Date } {
  const today = startOfDay(new Date());
  return {
    start: getStartOfWeek(today),
    end: getEndOfWeek(today),
  };
}

function presetNextWeek(): { start: Date; end: Date } {
  const nextWeekReference = addDays(new Date(), 7);
  return {
    start: getStartOfWeek(nextWeekReference),
    end: getEndOfWeek(nextWeekReference),
  };
}

function presetPreviousWeek(): { start: Date; end: Date } {
  const previousWeekReference = addDays(new Date(), -7);
  return {
    start: getStartOfWeek(previousWeekReference),
    end: getEndOfWeek(previousWeekReference),
  };
}

function presetThisMonth(): { start: Date; end: Date } {
  const today = new Date();
  return {
    start: getStartOfMonth(today),
    end: getEndOfMonth(today),
  };
}

function presetLastMonth(): { start: Date; end: Date } {
  const today = new Date();
  return {
    start: getStartOfLastMonth(today),
    end: getEndOfLastMonth(today),
  };
}

function detectActivePreset(
  startDate: string,
  endDate: string,
  presetMode: AxCalendarPresetMode,
): PresetKey | null {
  const candidates: Array<{
    key: PresetKey;
    value: { start: Date; end: Date };
  }> = [
    { key: "this_week", value: presetThisWeek() },
    { key: "next_week", value: presetNextWeek() },
    { key: "previous_week", value: presetPreviousWeek() },
    ...(presetMode === "all"
      ? [
          { key: "this_month" as const, value: presetThisMonth() },
          { key: "last_month" as const, value: presetLastMonth() },
        ]
      : []),
  ];

  for (const candidate of candidates) {
    if (
      toIsoDate(candidate.value.start) === startDate &&
      toIsoDate(candidate.value.end) === endDate
    ) {
      return candidate.key;
    }
  }

  return null;
}

function presetBtnClass(active: boolean, variant: AxCalendarVariant): string {
  return [
    "w-full rounded-xl border px-3 py-2 text-left transition-colors",
    variant === "sidebar" ? "bg-white" : "",
    active
      ? "border-blue-200 bg-blue-50 text-blue-700 shadow-sm"
      : "border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-white",
  ].join(" ");
}

function getPopupWidth(variant: AxCalendarVariant): number {
  return variant === "sidebar" ? 320 : 560;
}

function computePopupPosition(
  rect: DOMRect,
  variant: AxCalendarVariant,
): PopupPosition {
  const popupWidth = getPopupWidth(variant);
  const viewportWidth = window.innerWidth;
  const gap = 8;
  const viewportPadding = 16;

  let left = rect.left;
  const maxLeft = viewportWidth - popupWidth - viewportPadding;

  if (left > maxLeft) {
    left = Math.max(viewportPadding, maxLeft);
  }

  if (left < viewportPadding) {
    left = viewportPadding;
  }

  return {
    top: rect.bottom + gap,
    left,
    width: popupWidth,
  };
}

function buildDisplayLabel(input: {
  startDate: string;
  endDate: string;
  fallback: string;
}): string {
  const start = fromIsoDate(input.startDate);
  const end = fromIsoDate(input.endDate);

  if (!start && !end) return input.fallback;
  if (start && !end) return format(start, "dd MMM yyyy");
  if (!start && end) return format(end, "dd MMM yyyy");
  if (!start || !end) return input.fallback;
  if (input.startDate === input.endDate) return format(start, "dd MMM yyyy");

  return `${format(start, "dd MMM yyyy")} – ${format(end, "dd MMM yyyy")}`;
}

function getModeTitle(
  mode: AxCalendarMode,
  t: (key: string) => string,
): string {
  if (mode === "month") {
    return t("scheduler.workspace.datePicker.selectMonth");
  }

  if (mode === "custom") {
    return t("scheduler.workspace.datePicker.selectCustomRange");
  }

  return t("scheduler.workspace.datePicker.selectWeek");
}

function getModeHelper(
  mode: AxCalendarMode,
  t: (key: string) => string,
): string {
  if (mode === "month") {
    return t("scheduler.workspace.datePicker.clickDateToSelectMonth");
  }

  if (mode === "custom") {
    return t("scheduler.workspace.datePicker.clickDateToSelectRange");
  }

  return t("scheduler.workspace.datePicker.clickDateToSelectWeek");
}

export default function AxCalendar({
  mode,
  value,
  variant = "default",
  presetMode = "all",
  onModeChange,
  onChange,
}: Props) {
  const { t } = useI18n();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const [popupPosition, setPopupPosition] = useState<PopupPosition | null>(
    null,
  );
  const [customDraftStartDate, setCustomDraftStartDate] = useState(
    value.startDate,
  );
  const [customDraftEndDate, setCustomDraftEndDate] = useState(value.endDate);

  const [visibleMonth, setVisibleMonth] = useState<Date>(() => {
    const selected = fromIsoDate(value.startDate);
    return selected
      ? new Date(selected.getFullYear(), selected.getMonth(), 1)
      : new Date();
  });

  const selectedRange = useMemo<DateRange | undefined>(() => {
    const from = fromIsoDate(value.startDate);
    const to = fromIsoDate(value.endDate);
    if (!from && !to) return undefined;
    return { from, to };
  }, [value.startDate, value.endDate]);

  const selectedAnchorDate = useMemo(() => {
    return fromIsoDate(value.startDate);
  }, [value.startDate]);

  const activePreset = useMemo(() => {
    return detectActivePreset(value.startDate, value.endDate, presetMode);
  }, [value.startDate, value.endDate, presetMode]);

  const triggerLabel = useMemo(() => {
    return buildDisplayLabel({
      startDate: value.startDate,
      endDate: value.endDate,
      fallback: getModeTitle(mode, t),
    });
  }, [value.startDate, value.endDate, mode, t]);

  useEffect(() => {
    function onDocumentMouseDown(event: MouseEvent) {
      const targetNode = event.target as Node;

      if (rootRef.current?.contains(targetNode)) return;
      if (popupRef.current?.contains(targetNode)) return;

      setOpen(false);
    }

    document.addEventListener("mousedown", onDocumentMouseDown);
    return () => document.removeEventListener("mousedown", onDocumentMouseDown);
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    if (!triggerRef.current) return;

    function updatePosition() {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      setPopupPosition(computePopupPosition(rect, variant));
    }

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, variant]);

  function applyRange(start: Date, end: Date) {
    onChange(toIsoDate(startOfDay(start)), toIsoDate(startOfDay(end)));
    setOpen(false);
  }

  function handleSelect(date: Date | undefined) {
    if (!date) return;

    if (mode === "month") {
      applyRange(getStartOfMonth(date), getEndOfMonth(date));
      return;
    }

    if (mode === "custom") {
      const selectedDate = toIsoDate(startOfDay(date));

      if (!customDraftStartDate || customDraftEndDate) {
        setCustomDraftStartDate(selectedDate);
        setCustomDraftEndDate("");
        return;
      }

      if (selectedDate < customDraftStartDate) {
        setCustomDraftEndDate(customDraftStartDate);
        setCustomDraftStartDate(selectedDate);
        return;
      }

      setCustomDraftEndDate(selectedDate);
      return;
    }

    applyRange(getStartOfWeek(date), getEndOfWeek(date));
  }

  function applyCustomRange() {
    const start = fromIsoDate(customDraftStartDate);
    const end = fromIsoDate(customDraftEndDate);

    if (!start || !end) return;

    applyRange(start, end);
  }

  const openPicker = useCallback(() => {
    const selected = selectedAnchorDate ?? new Date();

    setCustomDraftStartDate(value.startDate);
    setCustomDraftEndDate(value.endDate);
    setVisibleMonth(new Date(selected.getFullYear(), selected.getMonth(), 1));
    setOpen(true);
  }, [selectedAnchorDate, value.startDate, value.endDate]);

  const isSidebar = variant === "sidebar";
  const showMonthPresets = presetMode === "all";
  const canRenderPortal = typeof document !== "undefined";

  const customDraftRange = useMemo<DateRange | undefined>(() => {
    const from = fromIsoDate(customDraftStartDate);
    const to = fromIsoDate(customDraftEndDate);

    if (!from && !to) return undefined;

    return { from, to };
  }, [customDraftStartDate, customDraftEndDate]);

  const displayRange = mode === "custom" ? customDraftRange : selectedRange;

  const popupContent =
    open && canRenderPortal && popupPosition
      ? createPortal(
          <div
            ref={popupRef}
            className="fixed z-[1000] rounded-2xl border border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.10)]"
            style={{
              top: popupPosition.top,
              left: popupPosition.left,
              width: popupPosition.width,
              maxWidth: "calc(100vw - 32px)",
            }}
          >
            <div
              className={
                isSidebar
                  ? "flex flex-col p-3"
                  : "grid grid-cols-[150px_minmax(0,1fr)]"
              }
            >
              <div
                className={
                  isSidebar
                    ? "mb-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                    : "border-r border-slate-200 bg-slate-50/70 p-3"
                }
              >
                <div className="mb-2 px-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {t("scheduler.workspace.datePicker.mode")}
                  </div>
                </div>
                <div className="space-y-1.5">
                  {(["week", "month", "custom"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => onModeChange?.(item)}
                      className={presetBtnClass(mode === item, variant)}
                    >
                      <div className="text-sm font-medium">
                        {t(`scheduler.workspace.datePicker.${item}`)}
                      </div>

                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {item === "week"
                          ? t(
                              "scheduler.workspace.datePicker.weeklySelectionHelper",
                            )
                          : item === "month"
                            ? t(
                                "scheduler.workspace.datePicker.monthlySelectionHelper",
                              )
                            : t(
                                "scheduler.workspace.datePicker.customRangeHelper",
                              )}
                      </div>
                    </button>
                  ))}
                </div>

                {mode === "week" ? (
                  <div className="mt-3 border-t border-slate-200 pt-3">
                    <button
                      type="button"
                      className={presetBtnClass(
                        activePreset === "this_week",
                        variant,
                      )}
                      onClick={() => {
                        const { start, end } = presetThisWeek();
                        applyRange(start, end);
                      }}
                    >
                      <div className="text-sm font-medium">
                        {t("scheduler.workspace.datePicker.thisWeek")}
                      </div>

                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {t("scheduler.workspace.datePicker.thisWeekHelper")}
                      </div>
                    </button>
                  </div>
                ) : mode === "month" ? (
                  <div className="mt-3 border-t border-slate-200 pt-3">
                    <button
                      type="button"
                      className={presetBtnClass(
                        activePreset === "this_month",
                        variant,
                      )}
                      onClick={() => {
                        const { start, end } = presetThisMonth();
                        applyRange(start, end);
                      }}
                    >
                      <div className="text-sm font-medium">
                        {t("scheduler.workspace.datePicker.thisMonth")}
                      </div>

                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {t("scheduler.workspace.datePicker.thisMonthHelper")}
                      </div>
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="bg-white p-3">
                <div className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {getModeTitle(mode, t)}
                    </div>
                    <div className="mt-1 text-sm font-medium text-slate-900">
                      {getModeHelper(mode, t)}
                    </div>
                  </div>

                  <div className="shrink-0 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700">
                    {triggerLabel}
                  </div>
                </div>

                {mode === "custom" ? (
                  <div className="mb-3 grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={customDraftStartDate}
                      onChange={(event) =>
                        setCustomDraftStartDate(event.target.value)
                      }
                      className={axInputClass}
                      aria-label={t("common.startDate")}
                    />

                    <input
                      type="date"
                      value={customDraftEndDate}
                      onChange={(event) =>
                        setCustomDraftEndDate(event.target.value)
                      }
                      className={axInputClass}
                      aria-label={t("common.endDate")}
                    />
                  </div>
                ) : null}

                <DayPicker
                  mode="single"
                  month={visibleMonth}
                  onMonthChange={setVisibleMonth}
                  selected={
                    mode === "custom"
                      ? fromIsoDate(customDraftStartDate)
                      : selectedAnchorDate
                  }
                  onSelect={handleSelect}
                  onDayMouseEnter={(date) => setHoverDate(date)}
                  onDayMouseLeave={() => setHoverDate(null)}
                  numberOfMonths={1}
                  weekStartsOn={1}
                  showOutsideDays
                  showWeekNumber={false}
                  modifiersClassNames={{
                    weekStart: "rdp-range_start",
                    weekEnd: "rdp-range_end",
                    weekMiddle: "rdp-range_middle",
                    hoverStart: "rdp-hover_start",
                    hoverEnd: "rdp-hover_end",
                    hoverMiddle: "rdp-hover_middle",
                  }}
                  modifiers={{
                    weekStart: displayRange?.from,
                    weekEnd: displayRange?.to,
                    weekMiddle:
                      displayRange?.from && displayRange?.to
                        ? {
                            from: addDays(displayRange.from, 1),
                            to: addDays(displayRange.to, -1),
                          }
                        : undefined,
                    hoverStart: hoverDate
                      ? getPreviewStartDate(hoverDate, mode)
                      : undefined,
                    hoverEnd: hoverDate
                      ? getPreviewEndDate(hoverDate, mode)
                      : undefined,
                    hoverMiddle:
                      hoverDate && mode !== "custom"
                        ? {
                            from: addDays(
                              getPreviewStartDate(hoverDate, mode),
                              1,
                            ),
                            to: addDays(getPreviewEndDate(hoverDate, mode), -1),
                          }
                        : undefined,
                  }}
                  classNames={{
                    months: "flex flex-col",
                    month: "space-y-3",
                    caption:
                      "relative flex items-center justify-center border-b border-slate-100 pb-2",
                    caption_label: "text-sm font-semibold text-slate-800",
                    nav: "flex items-center gap-1",
                    nav_button:
                      "inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700",
                    table: "w-full border-collapse",
                    head_row: "flex",
                    head_cell:
                      "flex h-8 w-10 items-center justify-center text-[11px] font-semibold uppercase tracking-wide text-slate-500",
                    row: "mt-1 flex w-full",
                    cell: "relative h-10 w-10 p-0 text-center text-sm",
                    day: "h-10 w-10 rounded-full p-0 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100",
                    day_selected:
                      "bg-blue-600 text-white hover:bg-blue-600 hover:text-white focus:bg-blue-600 focus:text-white",
                    day_today:
                      "rounded-none border-2 border-slate-400 bg-white font-bold text-slate-900",
                    day_outside: "text-slate-300",
                  }}
                />

                {mode === "custom" ? (
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {t("common.cancel")}
                    </button>

                    <button
                      type="button"
                      onClick={applyCustomRange}
                      disabled={
                        !fromIsoDate(customDraftStartDate) ||
                        !fromIsoDate(customDraftEndDate)
                      }
                      className={axPrimaryButtonClass}
                    >
                      {t("common.apply")}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (open) {
            setOpen(false);
            return;
          }

          openPicker();
        }}
        className={[
          "w-full text-left transition-colors",
          "rounded-full border border-slate-200 bg-white",
          "px-3 py-2",
          "hover:border-slate-300 hover:bg-slate-50",
          "focus:outline-none focus:ring-2 focus:ring-blue-100",
          open ? "border-blue-300 bg-blue-50/50" : "",
        ].join(" ")}
        aria-expanded={open}
        aria-label={t("scheduler.workspace.datePicker.openDatePicker")}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-slate-900">
              {triggerLabel}
            </div>

            <div className="mt-0.5 text-[11px] text-slate-600 lg:hidden">
              {mode === "month"
                ? t("scheduler.workspace.datePicker.monthlySelectionHelper")
                : mode === "custom"
                  ? t("scheduler.workspace.datePicker.customRangeHelper")
                  : t("scheduler.workspace.datePicker.weeklySelectionHelper")}
            </div>
          </div>

          <div
            className={[
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
              "border text-[10px] transition-colors",
              open
                ? "border-blue-300 bg-blue-100 text-blue-700"
                : "border-slate-200 bg-slate-50 text-slate-500",
            ].join(" ")}
            aria-hidden="true"
          >
            {open ? "▴" : "▾"}
          </div>
        </div>
      </button>

      {popupContent}
    </div>
  );
}
