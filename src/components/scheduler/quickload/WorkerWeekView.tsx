"use client";

import { useEffect, useMemo, useRef } from "react";
import { Camera, Check, Copy, Send, Square, CheckSquare } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import { buildWeekIsoDates } from "./quickLoadDateUtils";
import type {
  MoveRecommendationMap,
  QuickLoadWorkerWeekRow,
  QuickLoadShift,
  QuickLoadFilters,
} from "./types";
import type { QuickLoadAvailabilityOverlay } from "./availabilityTypes";
import { WorkerWeekSnapshot } from "./WorkerWeekSnapshot";
import { useWorkerSnapshotCapture } from "../workspace/utils/useWorkerSnapshotCapture";
import type { SchedulerBoardRow } from "@/components/scheduler/shared/boardProjection";
import { getQuickLoadShiftColorConfig } from "./quickLoadShiftColorConfig";

type WorkerWeekViewProps = {
  tenantId: string;
  startDate: string;
  rows: QuickLoadWorkerWeekRow[];
  filters: QuickLoadFilters;
  lastPasteTarget?: {
    workerId: string;
    date: string;
  } | null;
  onLastPasteTargetConsumed?: () => void;
  moveRecommendations?: MoveRecommendationMap;
  cutShiftId?: string | null;
  cutShiftDate?: string | null;
  onCutShift?: (input: {
    shift: QuickLoadShift;
    workerId: string;
    workerName: string;
    date: string;
  }) => void;
  onPasteShift?: (input: {
    workerId: string;
    workerName: string;
    date: string;
  }) => void;
  onQuickAdd?: (input: {
    workerId: string;
    workerName: string;
    date: string;
  }) => void;
  onQuickDelete?: (input: {
    shiftId: string;
    pk?: string;
    sk?: string;
    workerId: string;
    workerName: string;
    date: string;
  }) => void;
  onQuickEdit?: (input: {
    shift: QuickLoadShift;
    workerId: string;
    workerName: string;
    date: string;
  }) => void;
  onUpdateConfirmationStatus?: (input: {
    shift: QuickLoadShift;
    workerId: string;
    date: string;
    confirmation_status: "CONFIRMED" | "NOT_CONFIRMED";
  }) => Promise<{ ok: boolean }>;

  onRefreshWorkerDate: (input: {
    workerId: string;
    date: string;
  }) => Promise<{ ok: boolean; rows: SchedulerBoardRow[] }>;

  onCopyAvailabilityLink?: (input: {
    workerId: string;
    workerName: string;
    employmentType?: string;
    preferredLanguage?: string;
  }) => void;
  copiedAvailabilityWorkerId?: string | null;

  onSendWorkerWhatsapp?: (input: {
    workerId: string;
    workerName: string;
    workerType?: string;
  }) => void;

  sendingWhatsappWorkerId?: string | null;

  selectionMode?: boolean;
  selectedShiftIds?: string[];

  onToggleShiftSelection?: (input: {
    shift: QuickLoadShift;
    workerId: string;
    workerName: string;
    date: string;
  }) => void;
};

const gridColumns = "150px repeat(7, minmax(120px, 1fr))";

function getDateFromIsoDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}
function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
function formatDuration(hours: number | null | undefined): string {
  if (typeof hours !== "number" || !Number.isFinite(hours)) return "-";

  const wholeHours = Math.floor(hours);
  const minutes = Math.round((hours - wholeHours) * 60);

  if (minutes === 0) return `${wholeHours}h`;
  if (wholeHours === 0) return `${minutes}min`;

  return `${wholeHours}h ${minutes}min`;
}

function normalizePayRate(value: number | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }

  return value;
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}
function formatCompactMoney(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
function formatPayRate(value: number | undefined): string | null {
  const payRate = normalizePayRate(value);

  if (payRate === null) {
    return null;
  }

  return formatMoney(payRate);
}

function calculateWorkerTotalPay(row: QuickLoadWorkerWeekRow): number {
  return row.days.reduce((workerTotal, day) => {
    return (
      workerTotal +
      day.shifts.reduce((dayTotal, shift) => {
        const payRate = normalizePayRate(shift.payRate);

        if (shift.isOff || payRate === null) {
          return dayTotal;
        }

        if (
          typeof shift.durationHours !== "number" ||
          !Number.isFinite(shift.durationHours) ||
          shift.durationHours <= 0
        ) {
          return dayTotal;
        }

        return dayTotal + shift.durationHours * payRate;
      }, 0)
    );
  }, 0);
}

function ShiftCard({
  tenantId,
  shift,
  isCut,
  isSelectionMode,
  isSelected,
  onClick,
}: {
  tenantId: string;
  shift: QuickLoadShift;
  isCut?: boolean;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
}) {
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
  const shiftColor = getQuickLoadShiftColorConfig({
    tenantId,
    shift,
  });
  const payRateLabel = isOff ? null : formatPayRate(shift.payRate);

  const isNotConfirmed = shift.confirmation_status === "NOT_CONFIRMED";

  const isConfirmed = !isNotConfirmed;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick?.();
        }
      }}
      title={[
        timeLabel,
        bodyLabel,
        shift.remarks,
        payRateLabel ? `Pay Rate: ${payRateLabel}` : "",
      ]
        .filter(Boolean)
        .join(" • ")}
      className={[
        "relative min-h-[38px] rounded-sm px-1.5 py-0.5 pr-12 text-[10px] leading-tight shadow-[0_0_0_1px_rgba(0,0,0,0.04)]",

        isNotConfirmed ? "border-2 border-dashed" : "border",

        isCut ? "opacity-50 ring-2 ring-blue-400 border-dashed" : "",
        isSelected ? "ring-2 ring-blue-500" : "",
        isSelectionMode ? "pl-6" : "",
      ].join(" ")}
      style={{
        backgroundColor: isConfirmed ? shiftColor.bg : "#ffffff",
        borderColor: shiftColor.bg,
        color: isConfirmed ? shiftColor.text : shiftColor.bg,
        borderWidth: isConfirmed ? 1 : 2,
        borderStyle: isNotConfirmed ? "dashed" : "solid",
      }}
    >
      {isSelectionMode ? (
        <span className="absolute left-1 top-1 inline-flex h-4 w-4 items-center justify-center rounded bg-white/90 text-blue-600 shadow-sm">
          {isSelected ? <CheckSquare size={13} /> : <Square size={13} />}
        </span>
      ) : null}

      <div className="truncate font-semibold">{timeLabel}</div>

      <div className="truncate text-[9px] font-semibold opacity-90">
        {bodyLabel}
      </div>

      <div className="truncate text-[9px] font-medium opacity-90">
        {shift.remarks || payRateLabel
          ? `${shift.remarks ? `📝 ${shift.remarks}` : ""}${
              shift.remarks && payRateLabel ? " · " : ""
            }${payRateLabel ? payRateLabel.replace("$", "") : ""}`
          : "\u00A0"}
      </div>
    </div>
  );
}

function AvailabilityCard({
  overlay,
}: {
  overlay: QuickLoadAvailabilityOverlay;
}) {
  const durationLabel = formatDuration(overlay.durationHours);

  const timeLabel =
    overlay.start && overlay.end
      ? `${overlay.start} - ${overlay.end}${
          durationLabel !== "-" ? ` • ${durationLabel}` : ""
        }`
      : overlay.label;

  return (
    <div
      className="min-h-[38px] rounded-sm border-2 border-dashed px-1.5 py-0.5 text-[10px] leading-tight shadow-[0_0_0_1px_rgba(0,0,0,0.02)]"
      style={{
        borderColor:
          overlay.displayType === "constraint"
            ? "#a5b4fc"
            : overlay.displayType === "unavailable"
              ? "#9ca3af"
              : "#cbd5e1",

        color:
          overlay.displayType === "constraint"
            ? "#4338ca"
            : overlay.displayType === "unavailable"
              ? "#4b5563"
              : "#334155",

        backgroundColor:
          overlay.displayType === "constraint"
            ? "#e0e7ff"
            : overlay.displayType === "unavailable"
              ? "#e5e7eb"
              : "#ffffff",
      }}
    >
      <div className="truncate font-semibold">{timeLabel}</div>

      <div className="truncate text-[9px] font-semibold opacity-90">
        {overlay.label}
      </div>
    </div>
  );
}

export function WorkerWeekView({
  tenantId,
  startDate,
  rows,
  filters,
  lastPasteTarget,
  onLastPasteTargetConsumed,
  moveRecommendations,
  cutShiftId,
  cutShiftDate,
  onCutShift,
  onPasteShift,
  onQuickAdd,
  onQuickDelete,
  onQuickEdit,
  onUpdateConfirmationStatus,
  onRefreshWorkerDate,
  onCopyAvailabilityLink,
  copiedAvailabilityWorkerId,
  onSendWorkerWhatsapp,
  sendingWhatsappWorkerId,

  selectionMode = false,
  selectedShiftIds = [],
  onToggleShiftSelection,
}: WorkerWeekViewProps) {
  const { t } = useI18n();
  const cellRefs = useRef(new Map<string, HTMLDivElement>());
  const {
    registerSnapshotRef,
    handleCaptureWorkerSchedule,
    isWorkerCaptured,
    isWorkerCapturing,
  } = useWorkerSnapshotCapture();

  const weekDays = useMemo(() => {
    return buildWeekIsoDates(startDate).map((isoDate) => {
      const date = getDateFromIsoDate(isoDate);
      return {
        date: isoDate,
        shortLabel: date.toLocaleDateString("en-GB", {
          weekday: "short",
        }),
        isToday: isoDate === getTodayIsoDate(),
      };
    });
  }, [startDate]);

  useEffect(() => {
    if (!lastPasteTarget) {
      return;
    }

    const cellKey = `${lastPasteTarget.workerId}#${lastPasteTarget.date}`;
    const cell = cellRefs.current.get(cellKey);

    if (!cell) {
      return;
    }

    window.requestAnimationFrame(() => {
      cell.scrollIntoView({
        block: "center",
        inline: "nearest",
        behavior: "smooth",
      });

      onLastPasteTargetConsumed?.();
    });
  }, [lastPasteTarget, onLastPasteTargetConsumed]);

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
          className="sticky top-[-1px] z-50 grid border-l border-t border-slate-100 bg-slate-100 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          style={{ gridTemplateColumns: gridColumns }}
        >
          <div className="sticky left-0 z-[60] border-b border-slate-100 bg-slate-100 px-1 py-1 text-xs font-bold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            {t("scheduler.quickload.worker")}
          </div>

          {weekDays.map((day) => (
            <div
              key={day.date.slice(5)}
              className={[
                "border-b px-1 py-1 text-center",
                day.isToday
                  ? "border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
                  : "border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-900",
              ].join(" ")}
            >
              <div
                className={[
                  "text-xs font-bold uppercase tracking-wide",
                  day.isToday
                    ? "text-amber-900 dark:text-amber-200"
                    : "text-slate-700 dark:text-slate-200",
                ].join(" ")}
              >
                {day.shortLabel} {day.date.slice(8)}
              </div>
            </div>
          ))}
        </div>

        <div
          className="grid border-l border-slate-100 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-950"
          style={{ gridTemplateColumns: gridColumns }}
        >
          {rows.map((row) => {
            const workerTotalPay = calculateWorkerTotalPay(row);

            const hasAvailabilityResponse = row.days.some(
              (day) => (day.availability ?? []).length > 0,
            );

            return (
              <div key={row.worker.id} className="contents">
                <div className="sticky left-0 z-30 border-b border-slate-100 bg-white px-2 py-1.5 shadow-[2px_0_6px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded px-1 py-[1px] text-[9px] font-bold uppercase tracking-wide ${
                        row.worker.workerType === "full_time"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {row.worker.workerType === "full_time" ? "FT" : "PT"}
                    </span>

                    <div className="flex min-w-0 items-center gap-1">
                      <span
                        className={`h-2 w-2 flex-shrink-0 rounded-full ${
                          hasAvailabilityResponse
                            ? "bg-emerald-500"
                            : "bg-slate-300 dark:bg-slate-600"
                        }`}
                      />

                      <span
                        title={row.worker.id}
                        className="truncate text-[11px] font-semibold leading-none text-slate-900 dark:text-slate-100"
                      >
                        {row.worker.name}
                      </span>
                    </div>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {row.totalHours}h · {formatCompactMoney(workerTotalPay)}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onCopyAvailabilityLink?.({
                            workerId: row.worker.id,
                            workerName: row.worker.name,
                            employmentType: row.worker.workerType,
                            preferredLanguage:
                              (
                                row.worker as {
                                  preferredLanguage?: string;
                                  preferred_language?: string;
                                }
                              ).preferredLanguage ||
                              (
                                row.worker as {
                                  preferredLanguage?: string;
                                  preferred_language?: string;
                                }
                              ).preferred_language,
                          });
                        }}
                        className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        title={t("scheduler.quickload.copyAvailabilityLink")}
                        aria-label={t(
                          "scheduler.quickload.copyAvailabilityLink",
                        )}
                      >
                        {copiedAvailabilityWorkerId === row.worker.id ? (
                          <Check size={12} />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onSendWorkerWhatsapp?.({
                            workerId: row.worker.id,
                            workerName: row.worker.name,
                            workerType: row.worker.workerType,
                          });
                        }}
                        className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        title={t("scheduler.sendWhatsapp")}
                        aria-label={t("scheduler.sendWhatsapp")}
                      >
                        {sendingWhatsappWorkerId === row.worker.id ? (
                          <Check size={12} />
                        ) : (
                          <Send size={12} />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isWorkerCapturing(row.worker.id)}
                        onClick={() => {
                          void handleCaptureWorkerSchedule(row.worker.id);
                        }}
                        className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        title="Capture weekly schedule"
                        aria-label="Capture weekly schedule"
                      >
                        {isWorkerCaptured(row.worker.id) ? (
                          <Check size={12} />
                        ) : (
                          <Camera size={12} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {weekDays.map((day) => {
                  const dayData = row.days.find((d) => d.date === day.date);
                  const shifts = dayData?.shifts ?? [];

                  const isSelectedWorkerRow =
                    cutShiftId !== null &&
                    cutShiftId !== undefined &&
                    row.days.some((workerDay) =>
                      workerDay.shifts.some(
                        (workerShift) => workerShift.id === cutShiftId,
                      ),
                    );

                  const visibleShifts = isSelectedWorkerRow
                    ? shifts.filter((shift) => shift.id === cutShiftId)
                    : shifts;

                  const availability = dayData?.availability ?? [];
                  const isMoveTargetDate =
                    !cutShiftId || cutShiftDate === day.date;

                  const recommendation =
                    moveRecommendations?.[`${row.worker.id}#${day.date}`];

                  const recommendationTier = recommendation?.tier ?? "neutral";

                  return (
                    <div
                      key={`${row.worker.id}-${day.date.slice(5)}`}
                      ref={(element) => {
                        const cellKey = `${row.worker.id}#${day.date}`;

                        if (element) {
                          cellRefs.current.set(cellKey, element);
                          return;
                        }

                        cellRefs.current.delete(cellKey);
                      }}
                      title={recommendation?.reasons?.join(" • ") || undefined}
                      className={[
                        "group relative min-h-[44px] overflow-hidden border-b p-0.5 transition-all duration-150",
                        day.date === getTodayIsoDate()
                          ? "bg-amber-50/60 dark:bg-amber-950/10"
                          : "",
                        recommendationTier === "best" &&
                        cutShiftId &&
                        isMoveTargetDate
                          ? "border-l-4 border-l-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-200 dark:bg-emerald-950/20"
                          : "",

                        recommendationTier === "possible" &&
                        cutShiftId &&
                        isMoveTargetDate
                          ? "border-l-4 border-l-amber-300"
                          : "",

                        recommendationTier === "conflict" &&
                        cutShiftId &&
                        isMoveTargetDate
                          ? "opacity-45 bg-slate-100 dark:bg-slate-900"
                          : "",

                        recommendationTier === "neutral" || !cutShiftId
                          ? "border-slate-100 bg-slate-50/40 hover:bg-white dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900"
                          : "",
                      ].join(" ")}
                    >
                      <div className="space-y-[2px]">
                        {filters.showAvailability &&
                          availability.map((overlay, index) => (
                            <AvailabilityCard
                              key={`${overlay.workerId}-${overlay.date}-${index}`}
                              overlay={overlay}
                            />
                          ))}

                        {visibleShifts.map((shift) => {
                          const isConfirmed =
                            (shift.confirmation_status ?? "CONFIRMED") ===
                            "CONFIRMED";

                          return (
                            <div
                              key={shift.id}
                              className="group/shift relative"
                            >
                              <ShiftCard
                                tenantId={tenantId}
                                shift={shift}
                                isCut={cutShiftId === shift.id}
                                isSelectionMode={selectionMode}
                                isSelected={selectedShiftIds.includes(shift.id)}
                                onClick={() => {
                                  if (selectionMode) {
                                    onToggleShiftSelection?.({
                                      shift,
                                      workerId: row.worker.id,
                                      workerName: row.worker.name,
                                      date: day.date,
                                    });
                                    return;
                                  }

                                  onCutShift?.({
                                    shift,
                                    workerId: row.worker.id,
                                    workerName: row.worker.name,
                                    date: day.date,
                                  });
                                }}
                              />

                              {!selectionMode ? (
                                <div
                                  className={[
                                    "absolute inset-y-0 right-1 z-20 flex items-center gap-1 transition-opacity duration-150",
                                    cutShiftId && isMoveTargetDate
                                      ? "pointer-events-auto opacity-100"
                                      : "pointer-events-none opacity-0 group-hover/shift:pointer-events-auto group-hover/shift:opacity-100",
                                  ].join(" ")}
                                >
                                  <button
                                    type="button"
                                    onClick={async (event) => {
                                      event.preventDefault();
                                      event.stopPropagation();

                                      if (!onUpdateConfirmationStatus) return;

                                      const isConfirmed =
                                        (shift.confirmation_status ??
                                          "CONFIRMED") === "CONFIRMED";

                                      const nextStatus = isConfirmed
                                        ? "NOT_CONFIRMED"
                                        : "CONFIRMED";

                                      await onUpdateConfirmationStatus({
                                        shift,
                                        workerId: row.worker.id,
                                        date: day.date,
                                        confirmation_status: nextStatus,
                                      });
                                      await onRefreshWorkerDate?.({
                                        workerId: row.worker.id,
                                        date: day.date,
                                      });
                                    }}
                                    className={[
                                      "flex h-5 w-5 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-all duration-150",
                                      isConfirmed
                                        ? "border border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                                        : "border border-slate-300 bg-white/70 text-slate-500 hover:border-emerald-300 hover:text-emerald-600",
                                    ].join(" ")}
                                    title={
                                      isConfirmed
                                        ? t("scheduler.boardUI.confirmed")
                                        : t("scheduler.boardUI.notConfirmed")
                                    }
                                    aria-label={
                                      isConfirmed
                                        ? t("scheduler.boardUI.confirmed")
                                        : t("scheduler.boardUI.notConfirmed")
                                    }
                                  >
                                    <Check size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onQuickEdit?.({
                                        shift,
                                        workerId: row.worker.id,
                                        workerName: row.worker.name,
                                        date: day.date,
                                      });
                                    }}
                                    className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-200/70 bg-white/70 text-slate-500 shadow-sm backdrop-blur-sm transition-all duration-150 hover:border-blue-300 hover:bg-blue-50/90 hover:text-blue-700"
                                    title={t("common.edit")}
                                    aria-label={t("common.edit")}
                                  >
                                    <span className="text-[11px] leading-none">
                                      ✎
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      onQuickDelete?.({
                                        shiftId: shift.id,
                                        pk: shift.pk,
                                        sk: shift.sk,
                                        workerId: row.worker.id,
                                        workerName: row.worker.name,
                                        date: day.date,
                                      });
                                    }}
                                    className="flex h-5 w-5 items-center justify-center rounded-full border border-rose-200/70 bg-white/70 text-rose-500 shadow-sm backdrop-blur-sm transition-all duration-150 hover:border-rose-300 hover:bg-rose-50/90 hover:text-rose-700"
                                    title={t("common.delete")}
                                    aria-label={t("common.delete")}
                                  >
                                    <span className="relative -top-[0.5px] text-[13px] font-semibold leading-none">
                                      ×
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (cutShiftId && onPasteShift) {
                                        onPasteShift({
                                          workerId: row.worker.id,
                                          workerName: row.worker.name,
                                          date: day.date,
                                        });

                                        return;
                                      }

                                      onQuickAdd?.({
                                        workerId: row.worker.id,
                                        workerName: row.worker.name,
                                        date: day.date,
                                      });
                                    }}
                                    className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-200/70 bg-white/70 text-slate-500 shadow-sm backdrop-blur-sm transition-all duration-150 hover:border-emerald-300 hover:bg-emerald-50/90 hover:text-emerald-700"
                                    title={t("scheduler.boardUI.addShift")}
                                    aria-label={t("scheduler.boardUI.addShift")}
                                  >
                                    <span className="relative -top-[0.5px] text-[13px] font-semibold leading-none">
                                      +
                                    </span>
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}

                        {visibleShifts.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (cutShiftId && onPasteShift) {
                                onPasteShift({
                                  workerId: row.worker.id,
                                  workerName: row.worker.name,
                                  date: day.date,
                                });

                                return;
                              }

                              onQuickAdd?.({
                                workerId: row.worker.id,
                                workerName: row.worker.name,
                                date: day.date,
                              });
                            }}
                            className={[
                              "absolute inset-y-0 right-1 z-20 flex items-center transition-opacity duration-150",
                              cutShiftId && isMoveTargetDate
                                ? "pointer-events-auto opacity-100"
                                : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100",
                            ].join(" ")}
                            title={t("scheduler.boardUI.addShift")}
                            aria-label={t("scheduler.boardUI.addShift")}
                          >
                            <span
                              className={[
                                "flex h-5 w-5 items-center justify-center rounded-full border border-slate-200/70 bg-white/70 text-slate-500 shadow-sm backdrop-blur-sm transition-all duration-150 hover:border-emerald-300 hover:bg-emerald-50/90 hover:text-emerald-700",
                                cutShiftId
                                  ? "ring-2 ring-emerald-300 border-emerald-400"
                                  : "",
                              ].join(" ")}
                            >
                              <span className="relative -top-[0.5px] text-[13px] font-semibold leading-none">
                                +
                              </span>
                            </span>
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-10000px] top-0 opacity-100"
      >
        {rows.map((row) => (
          <div
            key={`snapshot-${row.worker.id}`}
            ref={registerSnapshotRef(row.worker.id)}
          >
            <WorkerWeekSnapshot row={row} startDate={startDate} />
          </div>
        ))}
      </div>
    </div>
  );
}
