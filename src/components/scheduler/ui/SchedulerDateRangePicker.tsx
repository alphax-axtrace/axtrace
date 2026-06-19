"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerDateRangePicker.tsx

   PURPOSE
   ----------------------------------------------------------------------
   AxTrace-styled weekly date picker dropdown for Scheduler Admin.

   Features:
   - button-triggered dropdown
   - AxTrace-aligned compact popover styling
   - week-first selection UX
   - click any day to auto-select Monday → Sunday
   - scheduler-friendly quick presets
   - outside click to close
   - Tailwind-friendly styling
   - safe parent-controlled start/end state sync

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-11
   - ✅ ADD: SchedulerDateRangePicker component
   - ✅ ADD: button-triggered popover/dropdown behavior
   - ✅ ADD: quick presets
   - ✅ ADD: range calendar using react-day-picker
   - ✅ ADD: parent-controlled date sync via onChange(start, end)
   - ✅ ADD: outside-click close behavior
   - ✅ KEEP: MVP-safe integration contract for SchedulerAdminPage
   - ✅ UPDATE: align picker visual style with AxTrace admin UI
   - ✅ UPDATE: replace wide dual-month layout with compact left-rail-friendly layout
   - ✅ UPDATE: reduce dropdown width and height for Scheduler Admin sidebar usage
   - ✅ KEEP: subtle slate + light blue styling consistent with AxTrace forms
   - ✅ FIX: refine range dropdown panel styling to better match AxTrace theme
   - ✅ FIX: soften dropdown shadow/background and use lighter continuous range highlight

   2026-03-11
   - ✅ UPDATE: clicking any single day now auto-selects the full week
            (Monday → Sunday)
   - ✅ UPDATE: redesign presets for scheduler weekly UX
            • This Week
            • Next Week
            • Previous Week
            • This Month
            • Last Month
   - ✅ UPDATE: restyle trigger and popover to better match AxTrace Scheduler
            admin cards and controls
   - ✅ UPDATE: add week summary header in calendar panel
   - ✅ UPDATE: make selected week feel more continuous and intentional
   - ✅ KEEP: existing onChange(start, end) contract unchanged

   2026-03-11
   - ✅ ADD: variant prop support for default admin mode and sidebar workspace mode
   - ✅ ADD: sidebar-optimized single-column popover layout for narrow scheduler rails
   - ✅ KEEP: default admin picker layout unchanged

   2026-03-11
   - ✅ FIX: render dropdown via portal to avoid clipping inside scheduler rails/panels
   - ✅ ADD: fixed-position popover placement based on trigger button bounds
   - ✅ ADD: viewport-safe horizontal positioning for default/sidebar variants

   2026-03-12
   - ✅ ADD: presetMode prop to support weekly-only quick presets
   - ✅ KEEP: admin picker can continue using full preset list
   - ✅ FIX: workspace/sidebar picker can now hide month presets to match weekly planner behavior

   2026-03-27
   - ✅ FIX: remove mounted state/effect to avoid React setState-in-effect warning
   - ✅ KEEP: portal rendering guarded with document availability check

   2026-03-27
   - ✅ FIX: use function-based i18n access t("...") instead of object path access
   - ✅ KEEP: no logic change, only translation access fix
   ====================================================================== */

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
import "react-day-picker/dist/style.css";

type PickerVariant = "default" | "sidebar";
type PresetMode = "all" | "weekly";
type SelectionMode = "week" | "month";

type Props = {
  startDate: string;
  endDate: string;
  onChange: (start: string, end: string) => void;
  variant?: PickerVariant;
  presetMode?: PresetMode;
  selectionMode?: SelectionMode;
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
  const start = getStartOfWeek(date);
  return addDays(start, 6);
}

function getPreviewStartDate(date: Date, selectionMode: SelectionMode): Date {
  if (selectionMode === "month") {
    return getStartOfMonth(date);
  }

  return getStartOfWeek(date);
}

function getPreviewEndDate(date: Date, selectionMode: SelectionMode): Date {
  if (selectionMode === "month") {
    return getEndOfMonth(date);
  }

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
  presetMode: PresetMode,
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

function presetBtnClass(active: boolean, variant: PickerVariant): string {
  return [
    "w-full rounded-xl border px-3 py-2 text-left transition-colors",
    variant === "sidebar" ? "bg-white" : "",
    active
      ? "border-blue-200 bg-blue-50 text-blue-700 shadow-sm"
      : "border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-white",
  ].join(" ");
}

function getPopupWidth(variant: PickerVariant): number {
  return variant === "sidebar" ? 320 : 560;
}

function computePopupPosition(
  rect: DOMRect,
  variant: PickerVariant,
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

export default function SchedulerDateRangePicker(props: Props) {
  const {
    startDate,
    endDate,
    onChange,
    variant = "default",
    presetMode = "all",
    selectionMode = "week",
  } = props;

  const { t } = useI18n();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState<boolean>(false);
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const [popupPosition, setPopupPosition] = useState<PopupPosition | null>(
    null,
  );
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => {
    const selected = fromIsoDate(startDate);
    return selected
      ? new Date(selected.getFullYear(), selected.getMonth(), 1)
      : new Date();
  });
  const selectedRange = useMemo<DateRange | undefined>(() => {
    const from = fromIsoDate(startDate);
    const to = fromIsoDate(endDate);
    if (!from && !to) return undefined;
    return { from, to };
  }, [startDate, endDate]);

  const selectedAnchorDate = useMemo(() => {
    return fromIsoDate(startDate);
  }, [startDate]);

  const activePreset = useMemo(() => {
    return detectActivePreset(startDate, endDate, presetMode);
  }, [startDate, endDate, presetMode]);

  const triggerLabel = useMemo(() => {
    const start = fromIsoDate(startDate);
    const end = fromIsoDate(endDate);

    if (!start && !end) {
      return t("scheduler.workspace.datePicker.selectWeek");
    }

    if (start && !end) {
      return format(start, "dd MMM yyyy");
    }

    if (!start && end) {
      return format(end, "dd MMM yyyy");
    }

    if (!start || !end) {
      return t("scheduler.workspace.datePicker.selectWeek");
    }

    if (startDate === endDate) {
      return format(start, "dd MMM yyyy");
    }

    return `${format(start, "dd MMM yyyy")} – ${format(end, "dd MMM yyyy")}`;
  }, [startDate, endDate, t]);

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

    if (selectionMode === "month") {
      applyRange(getStartOfMonth(date), getEndOfMonth(date));
      return;
    }

    applyRange(getStartOfWeek(date), getEndOfWeek(date));
  }
  const openPicker = useCallback(() => {
    const selected = selectedAnchorDate ?? new Date();
    setVisibleMonth(new Date(selected.getFullYear(), selected.getMonth(), 1));
    setOpen(true);
  }, [selectedAnchorDate]);

  const isSidebar = variant === "sidebar";
  const showMonthPresets = presetMode === "all";
  const canRenderPortal = typeof document !== "undefined";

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
            {isSidebar ? (
              <div className="flex flex-col p-3">
                <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {t("scheduler.workspace.datePicker.selectedRange")}
                  </div>
                  <div className="mt-1 text-sm font-medium text-slate-900">
                    {triggerLabel}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {selectionMode === "month"
                      ? t(
                          "scheduler.workspace.datePicker.clickDateToSelectMonth",
                        )
                      : t(
                          "scheduler.workspace.datePicker.clickDateToSelectWeek",
                        )}
                  </div>
                </div>

                <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {t("scheduler.workspace.datePicker.quickSelect")}
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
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

                    <button
                      type="button"
                      className={presetBtnClass(
                        activePreset === "next_week",
                        variant,
                      )}
                      onClick={() => {
                        const { start, end } = presetNextWeek();
                        applyRange(start, end);
                      }}
                    >
                      <div className="text-sm font-medium">
                        {t("scheduler.workspace.datePicker.nextWeek")}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {t("scheduler.workspace.datePicker.nextWeekHelper")}
                      </div>
                    </button>

                    <button
                      type="button"
                      className={presetBtnClass(
                        activePreset === "previous_week",
                        variant,
                      )}
                      onClick={() => {
                        const { start, end } = presetPreviousWeek();
                        applyRange(start, end);
                      }}
                    >
                      <div className="text-sm font-medium">
                        {t("scheduler.workspace.datePicker.previousWeek")}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {t("scheduler.workspace.datePicker.previousWeekHelper")}
                      </div>
                    </button>

                    {showMonthPresets ? (
                      <>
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
                            {t(
                              "scheduler.workspace.datePicker.thisMonthHelper",
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          className={presetBtnClass(
                            activePreset === "last_month",
                            variant,
                          )}
                          onClick={() => {
                            const { start, end } = presetLastMonth();
                            applyRange(start, end);
                          }}
                        >
                          <div className="text-sm font-medium">
                            {t("scheduler.workspace.datePicker.lastMonth")}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {t(
                              "scheduler.workspace.datePicker.lastMonthHelper",
                            )}
                          </div>
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <DayPicker
                    mode="single"
                    month={visibleMonth}
                    onMonthChange={setVisibleMonth}
                    selected={selectedAnchorDate}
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
                      weekStart: selectedRange?.from,
                      weekEnd: selectedRange?.to,
                      weekMiddle:
                        selectedRange?.from && selectedRange?.to
                          ? {
                              from: addDays(selectedRange.from, 1),
                              to: addDays(selectedRange.to, -1),
                            }
                          : undefined,

                      // 👇 HOVER PREVIEW
                      hoverStart: hoverDate
                        ? getPreviewStartDate(hoverDate, selectionMode)
                        : undefined,
                      hoverEnd: hoverDate
                        ? getPreviewEndDate(hoverDate, selectionMode)
                        : undefined,
                      hoverMiddle: hoverDate
                        ? {
                            from: addDays(
                              getPreviewStartDate(hoverDate, selectionMode),
                              1,
                            ),
                            to: addDays(
                              getPreviewEndDate(hoverDate, selectionMode),
                              -1,
                            ),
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
                        "font-semibold text-slate-900 ring-1 ring-inset ring-slate-200",
                      day_outside: "text-slate-300",
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-[150px_minmax(0,1fr)]">
                <div className="border-r border-slate-200 bg-slate-50/70 p-3">
                  <div className="mb-2 px-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {t("scheduler.workspace.datePicker.quickSelect")}
                    </div>
                  </div>

                  <div className="space-y-1.5">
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

                    <button
                      type="button"
                      className={presetBtnClass(
                        activePreset === "next_week",
                        variant,
                      )}
                      onClick={() => {
                        const { start, end } = presetNextWeek();
                        applyRange(start, end);
                      }}
                    >
                      <div className="text-sm font-medium">
                        {t("scheduler.workspace.datePicker.nextWeek")}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {t("scheduler.workspace.datePicker.nextWeekHelper")}
                      </div>
                    </button>

                    <button
                      type="button"
                      className={presetBtnClass(
                        activePreset === "previous_week",
                        variant,
                      )}
                      onClick={() => {
                        const { start, end } = presetPreviousWeek();
                        applyRange(start, end);
                      }}
                    >
                      <div className="text-sm font-medium">
                        {t("scheduler.workspace.datePicker.previousWeek")}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {t("scheduler.workspace.datePicker.previousWeekHelper")}
                      </div>
                    </button>

                    {showMonthPresets ? (
                      <>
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
                            {t(
                              "scheduler.workspace.datePicker.thisMonthHelper",
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          className={presetBtnClass(
                            activePreset === "last_month",
                            variant,
                          )}
                          onClick={() => {
                            const { start, end } = presetLastMonth();
                            applyRange(start, end);
                          }}
                        >
                          <div className="text-sm font-medium">
                            {t("scheduler.workspace.datePicker.lastMonth")}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {t(
                              "scheduler.workspace.datePicker.lastMonthHelper",
                            )}
                          </div>
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="bg-white p-3">
                  <div className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {selectionMode === "month"
                          ? t("scheduler.workspace.datePicker.selectMonth")
                          : t("scheduler.workspace.datePicker.selectWeek")}
                      </div>
                      <div className="mt-1 text-sm font-medium text-slate-900">
                        {selectionMode === "month"
                          ? t(
                              "scheduler.workspace.datePicker.clickDateToSelectMonth",
                            )
                          : t(
                              "scheduler.workspace.datePicker.clickDateToSelectWeek",
                            )}
                      </div>
                    </div>

                    <div className="shrink-0 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700">
                      {triggerLabel}
                    </div>
                  </div>

                  <DayPicker
                    mode="single"
                    month={visibleMonth}
                    onMonthChange={setVisibleMonth}
                    selected={selectedAnchorDate}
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

                      // 👇 hover styles
                      hoverStart: "rdp-hover_start",
                      hoverEnd: "rdp-hover_end",
                      hoverMiddle: "rdp-hover_middle",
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

                      hoverStart: hoverDate
                        ? getPreviewStartDate(hoverDate, selectionMode)
                        : undefined,
                      hoverEnd: hoverDate
                        ? getPreviewEndDate(hoverDate, selectionMode)
                        : undefined,
                      hoverMiddle: hoverDate
                        ? {
                            from: addDays(
                              getPreviewStartDate(hoverDate, selectionMode),
                              1,
                            ),
                            to: addDays(
                              getPreviewEndDate(hoverDate, selectionMode),
                              -1,
                            ),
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
                        "font-semibold text-slate-900 ring-1 ring-inset ring-slate-200",
                      day_outside: "text-slate-300",
                    }}
                  />
                </div>
              </div>
            )}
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
        aria-label={t("scheduler.workspace.datePicker.openWeeklyDatePicker")}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-slate-900">
              {triggerLabel}
            </div>

            <div className="mt-0.5 text-[11px] text-slate-600 lg:hidden">
              {t("scheduler.workspace.datePicker.weeklySelectionHelper")}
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
