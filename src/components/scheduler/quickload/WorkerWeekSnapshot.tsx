"use client";
/* ======================================================================
   src/components/scheduler/quickload/WorkerWeekSnapshot.tsx

   PURPOSE
   ----------------------------------------------------------------------
   clean hidden render-only worker weekly snapshot.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-06-01
    - ADD: clean worker-week snapshot renderer for PNG capture
    - ADD: 7-day weekly layout using QuickLoadWorkerWeekRow data
    - ADD: visual shift cards matching Scheduler runtime card language
    - KEEP: no edit/delete/add/hover/sticky behaviour
   ====================================================================== */

import { useMemo } from "react";
import { buildWeekIsoDates } from "./quickLoadDateUtils";
import type { QuickLoadShift, QuickLoadWorkerWeekRow } from "./types";

type WorkerWeekSnapshotProps = {
    row: QuickLoadWorkerWeekRow;
    startDate: string;
};

function getDateFromIsoDate(isoDate: string): Date {
    const [year, month, day] = isoDate.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function normalize(value?: string): string {
    return (value || "").trim().toUpperCase();
}

function formatDuration(hours: number | null | undefined): string {
    if (typeof hours !== "number" || !Number.isFinite(hours)) return "-";

    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);

    if (minutes === 0) return `${wholeHours}h`;
    if (wholeHours === 0) return `${minutes}min`;

    return `${wholeHours}h ${minutes}min`;
}

function getShiftBgColor(shift: QuickLoadShift): string {
    const shiftKey = normalize(shift.shift);
    const outletKey = normalize(shift.outletName);
    const combinedKey = `${shiftKey} ${outletKey}`;
    const workerId = normalize(shift.workerId);

    const map: Record<string, string> = {
        "FULLTIMER SCHEDULING": "#3f9442",
        "FT - OFF DAY": "#8fa9a0",
        MISC_CREW: "#2563eb",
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

    return workerId === "MISC_CREW"
        ? map.MISC_CREW
        : map[shiftKey] || map[outletKey] || "#3f9442";
}

function SnapshotShiftCard({ shift }: { shift: QuickLoadShift }) {
    const isOff = shift.isOff;

    const isConfirmed =
        (shift.confirmation_status ?? "NOT_CONFIRMED") ===
        "CONFIRMED";

    const shiftColor = getShiftBgColor(shift);

    const durationLabel = formatDuration(shift.durationHours);

    const timeLabel =
        shift.start && shift.end
            ? `${shift.start} - ${shift.end} • ${durationLabel}`
            : shift.shift || "-";

    const outletLabel = isOff
        ? "OFF"
        : shift.status === "UNASSIGNED"
            ? "Unassigned"
            : shift.outletName ||
            shift.outletShortCode ||
            shift.shift ||
            "-";

    return (
        <div
            className={[
                "min-h-[72px] rounded-md px-2 py-1.5 text-[10px] leading-tight shadow-sm",
                isConfirmed
                    ? "border"
                    : "border-2 border-dashed",
            ].join(" ")}
            style={{
                backgroundColor: isConfirmed
                    ? shiftColor
                    : "#ffffff",

                borderColor: shiftColor,

                color: isConfirmed
                    ? "#ffffff"
                    : shiftColor,
            }}
        >
            <div className="font-bold leading-snug">
                {timeLabel}
            </div>

            <div className="mt-1 whitespace-normal break-words text-[10px] font-semibold leading-snug opacity-95">
                {outletLabel}
            </div>

            {shift.remarks ? (
                <div className="mt-1 whitespace-normal break-words text-[9px] font-medium leading-snug opacity-90">
                    📝 {shift.remarks}
                </div>
            ) : null}
        </div>
    );
}

export function WorkerWeekSnapshot({
    row,
    startDate,
}: WorkerWeekSnapshotProps) {
    const weekDays = useMemo(() => {
        return buildWeekIsoDates(startDate).map((isoDate) => {
            const date = getDateFromIsoDate(isoDate);

            return {
                date: isoDate,
                shortLabel: date.toLocaleDateString("en-GB", {
                    weekday: "short",
                }),
                dayLabel: isoDate.slice(8),
            };
        });
    }, [startDate]);

    return (
        <div className="w-[1080px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                    <div className="text-lg font-bold text-slate-950">
                        {row.worker.name}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-slate-500">
                        Weekly Schedule · {row.totalHours}h · {row.totalShifts} shifts
                    </div>
                </div>

                <div className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold uppercase text-slate-600">
                    {row.worker.workerType === "full_time" ? "FT" : "PT"}
                </div>
            </div>

            <div className="grid grid-cols-7 overflow-hidden rounded-xl border border-slate-200">
                {weekDays.map((day) => (
                    <div
                        key={`header-${day.date}`}
                        className="border-r border-slate-200 bg-slate-100 px-2 py-2 text-center last:border-r-0"
                    >
                        <div className="text-xs font-bold uppercase text-slate-700">
                            {day.shortLabel}
                        </div>
                        <div className="text-[10px] font-medium text-slate-500">
                            {day.dayLabel}
                        </div>
                    </div>
                ))}

                {weekDays.map((day) => {
                    const dayData = row.days.find((item) => item.date === day.date);
                    const shifts = dayData?.shifts ?? [];

                    return (
                        <div
                            key={`body-${day.date}`}
                            className="min-h-[130px] border-r border-t border-slate-200 bg-slate-50 p-1.5 last:border-r-0"
                        >
                            <div className="space-y-1">
                                {shifts.length > 0 ? (
                                    shifts.map((shift) => (
                                        <SnapshotShiftCard key={shift.id} shift={shift} />
                                    ))
                                ) : (
                                    <div className="flex min-h-[42px] items-center justify-center rounded-md border border-dashed border-slate-300 bg-white text-[10px] font-semibold text-slate-400">
                                        No Shift
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}