"use client";

/* ======================================================================
   SchedulerSingleNotifyConfirmModal.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Single worker weekly WhatsApp notification confirmation modal.

   This modal is triggered from SchedulerWeeklyBoard worker-row action.
   It previews one worker's weekly notification payload before sending.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-08
   - REDESIGN: align single notify modal to two-column enterprise UI
   - CHANGE: message preview now shows only sendable dates for this send action
   - CHANGE: weekly overview uses semantic states instead of generic success state
   - ADD: pending-to-send state with yellow send icon
   - ADD: OFF state with red visuals
   - KEEP: weekly grouping and worker summary logic
   ====================================================================== */

import {
    AlertTriangle,
    Calendar,
    Check,
    Info,
    Lock,
    MessageCircleMore,
    Phone,
    Send,
    Users,
    X,
    XCircle,
} from "lucide-react";
import type { JobSlot } from "@/components/scheduler/types";

type Props = {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    workerName: string;
    phone?: string;
    slots: JobSlot[];
    sendableSlots: JobSlot[];
};

type DayState = "sendable" | "off" | "working" | "none";

function normalizeText(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
}

function normalizeLower(value: unknown): string {
    return normalizeText(value).toLowerCase();
}

function toDateSortKey(value: string): number {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
}

function toRecord(slot: JobSlot): Record<string, unknown> {
    return slot as unknown as Record<string, unknown>;
}

function isOffSlot(slot: JobSlot): boolean {
    const record = toRecord(slot);
    const outletName = normalizeText(record["outlet_name"]).toUpperCase();
    const shift = normalizeText(record["shift"]).toUpperCase();
    const status = normalizeText(record["status"]).toUpperCase();

    return status === "OFF" || outletName === "OFF" || shift === "OFF";
}

function formatDayLabel(value: string): string {
    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed.toLocaleDateString("en-US", {
        weekday: "short",
        day: "numeric",
        month: "short",
    });
}

function formatRangeEdge(value: string): string {
    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed
        .toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
        })
        .toUpperCase();
}

function formatHeaderRange(slots: JobSlot[]): string {
    const dates = slots
        .map((slot) => normalizeText(toRecord(slot)["date"]))
        .filter(Boolean)
        .sort((a, b) => toDateSortKey(a) - toDateSortKey(b));

    if (!dates.length) return "";

    return `${formatRangeEdge(dates[0])} – ${formatRangeEdge(
        dates[dates.length - 1]
    )}`;
}

function getWorkerInitials(name: string): string {
    const parts = normalizeText(name).split(/\s+/).filter(Boolean);

    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function getAvatarToneClass(seed: string): string {
    const tones = [
        "bg-cyan-100 text-cyan-700",
        "bg-sky-100 text-sky-700",
        "bg-violet-100 text-violet-700",
        "bg-emerald-100 text-emerald-700",
        "bg-amber-100 text-amber-700",
        "bg-rose-100 text-rose-700",
    ] as const;

    let total = 0;
    for (let i = 0; i < seed.length; i += 1) total += seed.charCodeAt(i);

    return tones[total % tones.length] ?? tones[0];
}

function formatWeekdayShort(value: string): string {
    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return value.slice(0, 3).toUpperCase();
    }

    return parsed
        .toLocaleDateString("en-US", { weekday: "short" })
        .toUpperCase();
}

function formatDayMonthShort(value: string): string {
    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed
        .toLocaleDateString("en-US", {
            day: "numeric",
            month: "short",
        })
        .toUpperCase();
}

function formatTimeValue(value: string): string {
    if (!value) return "";

    const normalized = value.trim();
    const parsed = new Date(`1970-01-01T${normalized}`);

    if (Number.isNaN(parsed.getTime())) {
        return normalized;
    }

    return parsed.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
}

function formatTimeRange(start?: string, end?: string): string {
    if (!start || !end) return "";
    return `${formatTimeValue(start)} – ${formatTimeValue(end)}`;
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function formatIsoDate(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = `${date.getMonth() + 1}`.padStart(2, "0");
    const dd = `${date.getDate()}`.padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

function startOfWeekMonday(date: Date): Date {
    const copy = new Date(date);
    const day = copy.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    copy.setDate(copy.getDate() + diff);
    copy.setHours(0, 0, 0, 0);
    return copy;
}

export default function SchedulerSingleNotifyConfirmModal({
    open,
    onClose,
    onConfirm,
    workerName,
    phone,
    slots,
    sendableSlots,
}: Props) {
    if (!open) return null;

    const sortedSlots = [...slots].sort((a, b) => {
        const aRecord = toRecord(a);
        const bRecord = toRecord(b);

        const aDate = normalizeText(aRecord["date"]);
        const bDate = normalizeText(bRecord["date"]);

        if (aDate !== bDate) return aDate.localeCompare(bDate);

        return normalizeText(aRecord["start"]).localeCompare(
            normalizeText(bRecord["start"])
        );
    });

    const slotsByDate = sortedSlots.reduce((map, slot) => {
        const record = toRecord(slot);
        const date = normalizeText(record["date"]) || "Unknown date";
        const current = map.get(date) ?? [];
        current.push(slot);
        map.set(date, current);
        return map;
    }, new Map<string, JobSlot[]>());

    const sendableSlotsByDate = sendableSlots.reduce((map, slot) => {
        const record = toRecord(slot);
        const date = normalizeText(record["date"]) || "Unknown date";
        const current = map.get(date) ?? [];
        current.push(slot);
        map.set(date, current);
        return map;
    }, new Map<string, JobSlot[]>());

    const slotDates = Array.from(slotsByDate.keys())
        .filter((value) => value !== "Unknown date")
        .sort((a, b) => toDateSortKey(a) - toDateSortKey(b));

    const weekStart = slotDates.length
        ? startOfWeekMonday(new Date(slotDates[0]))
        : startOfWeekMonday(new Date());

    const weekDates = Array.from({ length: 7 }, (_, index) =>
        formatIsoDate(addDays(weekStart, index))
    );

    const groupedDays = weekDates.map((date) => {
        const daySlots = slotsByDate.get(date) ?? [];
        const daySendableSlots = sendableSlotsByDate.get(date) ?? [];

        let state: DayState = "none";

        if (daySendableSlots.length > 0) {
            state = "sendable";
        } else if (daySlots.length > 0 && daySlots.every((slot) => isOffSlot(slot))) {
            state = "off";
        } else if (daySlots.length > 0) {
            state = "working";
        } else {
            state = "none";
        }

        return {
            date,
            weekdayShort: formatWeekdayShort(date),
            dayMonthShort: formatDayMonthShort(date),
            dayLabel: formatDayLabel(date),
            slots: daySlots,
            sendableSlots: daySendableSlots,
            state,
            isOffDay: state === "off",
            isSendableDay: state === "sendable",
        };
    });

    const previewDays = groupedDays.filter((day) => day.isSendableDay);
    const workingDays = groupedDays.filter(
        (day) => day.state === "working" || day.state === "sendable"
    ).length;
    const offDays = groupedDays.filter((day) => day.state === "off").length;
    const scheduledDays = groupedDays.filter((day) => day.state !== "none").length;
    const isDisabled = !phone || sendableSlots.length === 0;
    const avatarToneClass = getAvatarToneClass(workerName);
    const scheduleRangeText = formatHeaderRange(sortedSlots);

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/45 px-3 py-4 sm:px-4 sm:py-6">
            <div className="flex max-h-[94vh] w-full max-w-[1360px] flex-col overflow-hidden rounded-[30px] border border-slate-200 bg-[#fbfbfc] shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
                <div className="border-b border-slate-200 bg-white px-5 py-5 sm:px-8 sm:py-6">
                    <div className="flex items-start justify-between gap-5">
                        <div className="flex min-w-0 items-start gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50">
                                <MessageCircleMore className="h-6 w-6 text-emerald-600" />
                            </div>

                            <div className="min-w-0">
                                <div className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 sm:text-[24px]">
                                    Notify Worker
                                </div>
                                <div className="mt-1 text-[14px] font-medium text-slate-500">
                                    You are about to notify this worker.
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close"
                            className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3.5 sm:px-5">
                        <div className="flex items-center gap-3 text-[14px] text-slate-700">
                            <Info className="h-4 w-4 shrink-0 text-sky-600" />
                            <span>
                                This worker will receive{" "}
                                <span className="font-semibold text-sky-600">
                                    1 WhatsApp message
                                </span>{" "}
                                with their pending schedule items only.
                            </span>
                        </div>
                    </div>

                    {!phone ? (
                        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 sm:px-5">
                            <div className="flex items-center gap-3 text-[14px] text-amber-900">
                                <Phone className="h-4 w-4 shrink-0 text-amber-600" />
                                <span>
                                    No phone number found for this worker. You can review the schedule,
                                    but WhatsApp cannot be sent until a phone number is available.
                                </span>
                            </div>
                        </div>
                    ) : null}
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
                    <div className="rounded-[20px] border border-emerald-200 bg-white px-5 py-4 sm:px-6">
                        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                            <div className="flex min-w-0 items-center gap-4">
                                <div
                                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-[22px] font-semibold ${avatarToneClass}`}
                                >
                                    {getWorkerInitials(workerName)}
                                </div>

                                <div className="min-w-0">
                                    <div className="truncate text-[20px] font-semibold uppercase tracking-[0.01em] text-slate-900">
                                        {workerName}
                                    </div>

                                    <div className="mt-1 flex items-center gap-2 text-[14px] font-medium text-slate-500">
                                        <Phone className="h-4 w-4" />
                                        <span>{phone || "No phone number"}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <span className="inline-flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2 text-[14px] font-semibold text-emerald-700">
                                    <Calendar className="h-4 w-4" />
                                    {workingDays} Days Assigned
                                </span>

                                <span className="inline-flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-2 text-[14px] font-semibold text-rose-700">
                                    <XCircle className="h-4 w-4" />
                                    {offDays} OFF
                                </span>

                                <span className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2 text-[14px] font-semibold text-slate-600">
                                    <Users className="h-4 w-4" />
                                    {scheduledDays} Scheduled Days
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 grid gap-5 xl:grid-cols-[1.05fr_1.55fr]">
                        <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-5">
                            <div className="flex items-start gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50">
                                    <MessageCircleMore className="h-5 w-5 text-emerald-600" />
                                </div>

                                <div>
                                    <div className="text-[16px] font-semibold text-slate-900">
                                        Message Preview
                                    </div>
                                    <div className="mt-1 text-[14px] text-slate-500">
                                        This is the content that will be sent to the worker.
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 rounded-[20px] border border-emerald-200 bg-emerald-50 p-4">
                                {previewDays.length > 0 ? (
                                    <div className="space-y-4 rounded-[16px] bg-white/55 p-4">
                                        {previewDays.map((day, index) => (
                                            <div key={day.date}>
                                                <div className="flex items-start gap-3">
                                                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100">
                                                        <Send className="h-4 w-4 text-amber-700" />
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <div className="text-[15px] font-semibold text-slate-900">
                                                                {day.dayLabel}
                                                            </div>

                                                            <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-[12px] font-semibold text-amber-800">
                                                                Will send
                                                            </span>
                                                        </div>

                                                        <div className="mt-2 space-y-3">
                                                            {day.sendableSlots.map((slot) => {
                                                                const record =
                                                                    toRecord(slot);
                                                                const outletName =
                                                                    normalizeText(
                                                                        record["outlet_name"]
                                                                    ) ||
                                                                    normalizeText(
                                                                        record["restaurant_name"]
                                                                    ) ||
                                                                    normalizeText(
                                                                        record["outlet_id"]
                                                                    ) ||
                                                                    "-";

                                                                const outletSubline =
                                                                    normalizeText(
                                                                        record["zone"]
                                                                    ) ||
                                                                    normalizeText(
                                                                        record["location_name"]
                                                                    ) ||
                                                                    "";

                                                                const start =
                                                                    normalizeText(
                                                                        record["start"]
                                                                    );
                                                                const end =
                                                                    normalizeText(
                                                                        record["end"]
                                                                    );

                                                                return (
                                                                    <div
                                                                        key={slot.id}
                                                                        className="min-w-0"
                                                                    >
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <div className="text-[14px] font-semibold text-slate-900">
                                                                                {outletName}
                                                                            </div>

                                                                            {start &&
                                                                                end ? (
                                                                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                                                                                    {formatTimeRange(
                                                                                        start,
                                                                                        end
                                                                                    )}
                                                                                </span>
                                                                            ) : null}
                                                                        </div>

                                                                        {outletSubline ? (
                                                                            <div className="mt-0.5 text-[14px] text-slate-500">
                                                                                {outletSubline}
                                                                            </div>
                                                                        ) : null}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>

                                                {index < previewDays.length - 1 ? (
                                                    <div className="mt-4 border-t border-slate-300/70" />
                                                ) : null}
                                            </div>
                                        ))}

                                        <div className="pt-1 text-right text-[13px] font-medium text-slate-400">
                                            Preview shows only sendable shifts
                                        </div>
                                    </div>
                                ) : (
                                    <div className="rounded-[16px] bg-white/55 p-4 text-[14px] text-slate-500">
                                        No pending schedule items to send. This worker has already been notified or has no new sendable shifts.
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="rounded-[18px] border border-slate-200 bg-white p-5">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <div className="text-[16px] font-semibold text-slate-900">
                                        Weekly Overview (for reference)
                                    </div>
                                    <div className="mt-1 text-[14px] text-slate-500">
                                        A quick view of the worker&apos;s full week.
                                    </div>
                                </div>

                                {scheduleRangeText ? (
                                    <div className="hidden rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 sm:inline-flex">
                                        {scheduleRangeText}
                                    </div>
                                ) : null}
                            </div>

                            <div className="mt-5 flex flex-wrap items-center gap-5 text-[14px] font-medium text-slate-500">
                                <div className="inline-flex items-center gap-2">
                                    <Check className="h-4 w-4 text-emerald-600" />
                                    <span>Working Day</span>
                                </div>

                                <div className="inline-flex items-center gap-2">
                                    <XCircle className="h-4 w-4 text-rose-600" />
                                    <span>OFF</span>
                                </div>

                                <div className="inline-flex items-center gap-2">
                                    <Send className="h-4 w-4 text-amber-600" />
                                    <span>Pending to Send</span>
                                </div>

                                <div className="inline-flex items-center gap-2">
                                    <AlertTriangle className="h-4 w-4 text-slate-400" />
                                    <span>No Assignment</span>
                                </div>
                            </div>

                            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                                {groupedDays.map((day) => {
                                    const tileTone =
                                        day.state === "sendable"
                                            ? "border-amber-300 bg-amber-50"
                                            : day.state === "off"
                                                ? "border-rose-200 bg-rose-50"
                                                : day.state === "working"
                                                    ? "border-slate-200 bg-white"
                                                    : "border-slate-200 bg-slate-50";

                                    return (
                                        <div
                                            key={day.date}
                                            className={`flex min-h-[188px] flex-col items-center rounded-[16px] border px-3 py-4 text-center ${tileTone}`}
                                        >
                                            <div className="text-[14px] font-semibold tracking-[0.02em] text-slate-900">
                                                {day.weekdayShort}
                                            </div>

                                            <div className="mt-7">
                                                {day.state === "sendable" ? (
                                                    <Send className="mx-auto h-6 w-6 text-amber-600" />
                                                ) : day.state === "off" ? (
                                                    <XCircle className="mx-auto h-6 w-6 text-rose-600" />
                                                ) : day.state === "working" ? (
                                                    <Check className="mx-auto h-6 w-6 text-emerald-600" />
                                                ) : (
                                                    <AlertTriangle className="mx-auto h-6 w-6 text-slate-400" />
                                                )}
                                            </div>

                                            <div className="mt-auto">
                                                <div
                                                    className={`text-[14px] font-semibold ${day.state === "sendable"
                                                        ? "text-amber-700"
                                                        : day.state === "off"
                                                            ? "text-rose-700"
                                                            : day.state === "working"
                                                                ? "text-slate-500"
                                                                : "text-slate-400"
                                                        }`}
                                                >
                                                    {day.dayMonthShort}
                                                </div>

                                                <div
                                                    className={`mt-1 text-[13px] font-medium ${day.state === "sendable"
                                                        ? "text-amber-700"
                                                        : day.state === "off"
                                                            ? "text-rose-600"
                                                            : day.state === "working"
                                                                ? "text-transparent select-none"
                                                                : "text-slate-400"
                                                        }`}
                                                >
                                                    {day.state === "sendable"
                                                        ? "Will send"
                                                        : day.state === "off"
                                                            ? "OFF"
                                                            : day.state === "none"
                                                                ? "No shift"
                                                                : "."}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 rounded-[16px] border border-amber-200 bg-amber-50 px-5 py-4">
                        <div className="flex items-center gap-3 text-[14px] font-medium text-amber-900">
                            <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                            <span>Messages will only be sent after you confirm.</span>
                        </div>
                    </div>
                </div>

                <div className="border-t border-slate-200 bg-white px-5 py-4 sm:px-8">
                    <div className="flex items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 text-[15px] font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            onClick={onConfirm}
                            disabled={isDisabled}
                            className={[
                                "inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-[15px] font-semibold text-white transition",
                                isDisabled
                                    ? "cursor-not-allowed bg-slate-300"
                                    : "bg-emerald-600 hover:bg-emerald-700",
                            ].join(" ")}
                        >
                            <MessageCircleMore className="h-4 w-4" />
                            Send WhatsApp
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}