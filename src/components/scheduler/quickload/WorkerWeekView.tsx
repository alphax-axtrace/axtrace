"use client";

import { useMemo, useRef, useState } from "react";
import { Camera, Check, Copy, Send } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import { buildWeekIsoDates } from "./quickLoadDateUtils";
import type {
  MoveRecommendationMap,
  QuickLoadWorkerWeekRow,
  QuickLoadShift,
  QuickLoadFilters,
} from "./types";
import type { QuickLoadAvailabilityOverlay } from "./availabilityTypes";
import { QUICK_LOAD_POSITION_COLOR_MAP } from "./quickLoadPositionColorMap";
import { captureElementToClipboard } from "@/components/scheduler/shared/captureElementToClipboard";
import { WorkerWeekSnapshot } from "./WorkerWeekSnapshot";

type WorkerWeekViewProps = {
  startDate: string;
  rows: QuickLoadWorkerWeekRow[];
  filters: QuickLoadFilters;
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
};

const gridColumns = "150px repeat(7, minmax(120px, 1fr))";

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

  if (combinedKey.includes("STANDBY")) return map.STANDBY;
  if (combinedKey.includes("SCHOOL")) return map.SCHOOL;
  if (combinedKey.includes("DISCIPLINE")) return "#f28c48";
  if (combinedKey.includes("TRAINING")) return map.TRAINING;

  if (shift.isOff) return map.OFF;

  return map[shiftKey] || map[outletKey] || "#3f9442";
}

function getShiftTextColor(_shift: QuickLoadShift): string {
  return "#ffffff";
}

function getAvailabilityBgColor(overlay: QuickLoadAvailabilityOverlay): string {
  const key = normalize(overlay.label);
  return QUICK_LOAD_POSITION_COLOR_MAP[key]?.bg || "#64748b";
}

function ShiftCard({
  shift,
  isCut,
  onClick,
}: {
  shift: QuickLoadShift;
  isCut?: boolean;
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
      title={`${timeLabel} • ${bodyLabel}${shift.remarks ? ` • ${shift.remarks}` : ""}`}
      className={[
        "min-h-[38px] rounded-sm border px-1.5 py-0.5 pr-12 text-[10px] leading-tight shadow-[0_0_0_1px_rgba(0,0,0,0.04)]",
        isCut ? "opacity-50 ring-2 ring-blue-400 border-dashed" : "",
      ].join(" ")}
      style={{
        backgroundColor: getShiftBgColor(shift),
        borderColor: getShiftBgColor(shift),
        color: getShiftTextColor(shift),
      }}
    >
      <div className="truncate font-semibold">{timeLabel}</div>

      <div className="truncate text-[9px] font-semibold opacity-90">
        {bodyLabel}
      </div>

      <div className="truncate text-[9px] font-medium opacity-90">
        {shift.remarks ? `📝 ${shift.remarks}` : "\u00A0"}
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
      ? `${overlay.start} - ${overlay.end}${durationLabel !== "-" ? ` • ${durationLabel}` : ""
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
  startDate,
  rows,
  filters,
  moveRecommendations,
  cutShiftId,
  cutShiftDate,
  onCutShift,
  onPasteShift,
  onQuickAdd,
  onQuickDelete,
  onQuickEdit,
  onCopyAvailabilityLink,
  copiedAvailabilityWorkerId,
  onSendWorkerWhatsapp,
  sendingWhatsappWorkerId,
}: WorkerWeekViewProps) {
  const { t } = useI18n();

  const snapshotRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [capturedWorkerId, setCapturedWorkerId] = useState<string | null>(null);
  const [capturingWorkerId, setCapturingWorkerId] = useState<string | null>(
    null
  );

  const weekDays = useMemo(() => {
    return buildWeekIsoDates(startDate).map((isoDate) => {
      const date = getDateFromIsoDate(isoDate);
      return {
        date: isoDate,
        shortLabel: date.toLocaleDateString("en-GB", { weekday: "short" }),
      };
    });
  }, [startDate]);

  async function handleCaptureWorkerSchedule(
    row: QuickLoadWorkerWeekRow
  ): Promise<void> {
    setCapturingWorkerId(row.worker.id);

    try {
      const result = await captureElementToClipboard(
        snapshotRefs.current[row.worker.id],
        {
          backgroundColor: "#ffffff",
          pixelRatio: 2,
        }
      );

      if (!result.ok) {
        console.error(
          "[WorkerWeekView] failed to capture worker schedule",
          result.reason
        );
        return;
      }

      setCapturedWorkerId(row.worker.id);

      window.setTimeout(() => {
        setCapturedWorkerId((current) =>
          current === row.worker.id ? null : current
        );
      }, 2000);
    } catch (error) {
      console.error(
        "[WorkerWeekView] failed to capture worker schedule",
        error
      );
    } finally {
      setCapturingWorkerId((current) =>
        current === row.worker.id ? null : current
      );
    }
  }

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
              className="border-b border-slate-100 bg-slate-100 px-1 py-1 text-center dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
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
            const hasAvailabilityResponse = row.days.some(
              (day) => (day.availability ?? []).length > 0
            );

            return (
              <div key={row.worker.id} className="contents">
                <div className="sticky left-0 z-30 border-b border-slate-100 bg-white px-2 py-1.5 shadow-[2px_0_6px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded px-1 py-[1px] text-[9px] font-bold uppercase tracking-wide ${row.worker.workerType === "full_time"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-blue-100 text-blue-700"
                        }`}
                    >
                      {row.worker.workerType === "full_time" ? "FT" : "PT"}
                    </span>

                    <div className="flex min-w-0 items-center gap-1">
                      <span
                        className={`h-2 w-2 flex-shrink-0 rounded-full ${hasAvailabilityResponse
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
                      {row.totalHours}h · {row.totalShifts}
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
                              (row.worker as {
                                preferredLanguage?: string;
                                preferred_language?: string;
                              }).preferredLanguage ||
                              (row.worker as {
                                preferredLanguage?: string;
                                preferred_language?: string;
                              }).preferred_language,
                          });
                        }}
                        className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        title={t("scheduler.quickload.copyAvailabilityLink")}
                        aria-label={t(
                          "scheduler.quickload.copyAvailabilityLink"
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
                        disabled={capturingWorkerId === row.worker.id}
                        onClick={() => {
                          void handleCaptureWorkerSchedule(row);
                        }}
                        className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                        title="Capture weekly schedule"
                        aria-label="Capture weekly schedule"
                      >
                        {capturedWorkerId === row.worker.id ? (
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
                  const availability = dayData?.availability ?? [];
                  const isMoveTargetDate =
                    !cutShiftId || cutShiftDate === day.date;

                  const recommendation =
                    moveRecommendations?.[`${row.worker.id}#${day.date}`];

                  const recommendationTier =
                    recommendation?.tier ?? "neutral";

                  return (
                    <div
                      key={`${row.worker.id}-${day.date.slice(5)}`}
                      title={
                        recommendation?.reasons?.join(" • ") || undefined
                      }
                      className={[
                        "group relative min-h-[44px] overflow-hidden border-b p-0.5 transition-all duration-150",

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

                        {shifts.map((shift) => (
                          <div key={shift.id} className="group/shift relative">
                            <ShiftCard
                              shift={shift}
                              isCut={cutShiftId === shift.id}
                              onClick={() => {
                                onCutShift?.({
                                  shift,
                                  workerId: row.worker.id,
                                  workerName: row.worker.name,
                                  date: day.date,
                                });
                              }}
                            />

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
                          </div>
                        ))}

                        {shifts.length === 0 ? (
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
            ref={(element) => {
              snapshotRefs.current[row.worker.id] = element;
            }}
          >
            <WorkerWeekSnapshot row={row} startDate={startDate} />
          </div>
        ))}
      </div>
    </div>
  );
}