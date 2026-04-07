"use client";

/* ======================================================================
   SchedulerSingleNotifyConfirmModal.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Single worker weekly WhatsApp notification confirmation modal.

   This modal is triggered from SchedulerWeeklyBoard worker-row action.
   It previews one worker's full weekly schedule before sending.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-07
   - NEW: single assignment notify confirmation modal
   - REDESIGN: upgrade modal into single worker weekly schedule preview
   - ALIGN: adopt enterprise visual language from batch notify modal
   - ADD: worker summary section with weekly schedule cards
   - CHANGE: switch modal payload from single assignment fields to weekly slots
   - IMPROVE: remove inner slot card background for cleaner visual hierarchy
   - IMPROVE: align slot content layout with batch notify modal design language
   - FIX: ensure shift time and rest day labels are bottom-aligned within day cards
   - REFINE: simplify slot rendering structure using flex column layout
   ====================================================================== */

import { CalendarDays, Lock, MessageCircleMore, Moon, Phone, X } from "lucide-react";
import type { JobSlot } from "@/components/scheduler/types";

type Props = {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    workerName: string;
    phone?: string;
    slots: JobSlot[];
};

function normalizeText(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
}

function toDateSortKey(value: string): number {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
}

function isOffSlot(slot: JobSlot): boolean {
    const record = slot as unknown as Record<string, unknown>;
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
        month: "short",
        day: "numeric",
    });
}

function formatRangeEdge(value: string): string {
    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    }).toUpperCase();
}

function formatHeaderRange(slots: JobSlot[]): string {
    const dates = slots
        .map((slot) => normalizeText((slot as unknown as Record<string, unknown>)["date"]))
        .filter(Boolean)
        .sort((a, b) => toDateSortKey(a) - toDateSortKey(b));

    if (!dates.length) return "";

    return `${formatRangeEdge(dates[0])} – ${formatRangeEdge(dates[dates.length - 1])}`;
}

function getWorkerInitials(name: string): string {
    const parts = normalizeText(name).split(/\s+/).filter(Boolean);

    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function getAvatarToneClass(seed: string): string {
    const tones = [
        "bg-sky-100 text-sky-700",
        "bg-emerald-100 text-emerald-700",
        "bg-violet-100 text-violet-700",
        "bg-amber-100 text-amber-700",
        "bg-rose-100 text-rose-700",
        "bg-cyan-100 text-cyan-700",
    ] as const;

    let total = 0;
    for (let i = 0; i < seed.length; i += 1) total += seed.charCodeAt(i);

    return tones[total % tones.length] ?? tones[0];
}

function getCompactDayLabel(value: string, isOff: boolean): string {
    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return value.toUpperCase();
    }

    const weekday = parsed
        .toLocaleDateString("en-US", { weekday: "short" })
        .toUpperCase();
    const day = parsed.getDate();

    return isOff ? `${weekday} OFF` : `${weekday} ${day}`;
}

function getStatusDotClass(workingDays: number): string {
    if (workingDays <= 2) return "bg-rose-500";
    if (workingDays <= 3) return "bg-amber-500";
    return "bg-emerald-500";
}

export default function SchedulerSingleNotifyConfirmModal({
    open,
    onClose,
    onConfirm,
    workerName,
    phone,
    slots,
}: Props) {
    if (!open) return null;

    const sortedSlots = [...slots].sort((a, b) => {
        const aRecord = a as unknown as Record<string, unknown>;
        const bRecord = b as unknown as Record<string, unknown>;

        const aDate = normalizeText(aRecord["date"]);
        const bDate = normalizeText(bRecord["date"]);
        if (aDate !== bDate) return aDate.localeCompare(bDate);

        return normalizeText(aRecord["start"]).localeCompare(
            normalizeText(bRecord["start"])
        );
    });

    const groupedDays = Array.from(
        sortedSlots.reduce((map, slot) => {
            const record = slot as unknown as Record<string, unknown>;
            const date = normalizeText(record["date"]) || "Unknown date";
            const current = map.get(date) ?? [];
            current.push(slot);
            map.set(date, current);
            return map;
        }, new Map<string, JobSlot[]>())
    )
        .sort((a, b) => toDateSortKey(a[0]) - toDateSortKey(b[0]))
        .map(([date, daySlots]) => {
            const isOffDay =
                daySlots.length > 0 && daySlots.every((slot) => isOffSlot(slot));

            return {
                date,
                dayLabel: formatDayLabel(date),
                compactLabel: getCompactDayLabel(date, isOffDay),
                slots: daySlots,
                isOffDay,
            };
        });

    const workingDays = groupedDays.filter((day) => !day.isOffDay).length;
    const offDays = groupedDays.filter((day) => day.isOffDay).length;
    const scheduledDays = groupedDays.length;
    const isDisabled = !phone || sortedSlots.length === 0;
    const scheduleRangeText = formatHeaderRange(sortedSlots);
    const avatarToneClass = getAvatarToneClass(workerName);
    const statusDotClass = getStatusDotClass(workingDays);
    const visibleSummaryDays = groupedDays.slice(0, 4);
    const remainingDaysCount = Math.max(groupedDays.length - 4, 0);

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/45 px-3 py-4 sm:px-4 sm:py-6">
            <div className="flex max-h-[94vh] w-full max-w-[1120px] flex-col overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
                <div className="border-b border-slate-200 px-5 py-5 sm:px-8 sm:py-6">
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

                    <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 sm:px-5 sm:py-3.5">
                        <div className="flex items-center gap-3 text-[14px] text-slate-700">
                            <MessageCircleMore className="h-4 w-4 shrink-0 text-sky-600" />
                            <span>
                                This worker will receive{" "}
                                <span className="font-semibold text-sky-600">
                                    1 WhatsApp message
                                </span>{" "}
                                with their full weekly schedule.
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
                    <div className="overflow-hidden rounded-[18px] border border-slate-200 bg-white">
                        <div className="px-4 py-4 sm:px-5">
                            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                                <div className="flex min-w-0 items-center gap-4">
                                    <div className="relative shrink-0">
                                        <div
                                            className={`flex h-12 w-12 items-center justify-center rounded-full text-[16px] font-semibold ${avatarToneClass}`}
                                        >
                                            {getWorkerInitials(workerName)}
                                        </div>
                                        <span
                                            className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white ${statusDotClass}`}
                                        />
                                    </div>

                                    <div className="min-w-0">
                                        <div className="truncate text-[15px] font-semibold text-slate-900">
                                            {workerName}
                                        </div>

                                        <div className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-slate-500">
                                            <Phone className="h-3.5 w-3.5" />
                                            <span>{phone || "No phone number"}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="hidden flex-wrap items-center gap-2 lg:flex xl:min-w-0 xl:flex-1 xl:justify-center xl:px-4">
                                    <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700">
                                        {workingDays} Days Assigned
                                    </span>

                                    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-semibold text-slate-500">
                                        {offDays} OFF
                                    </span>

                                    <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[12px] font-semibold text-sky-600">
                                        {scheduledDays} Scheduled Days
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                                    <div className="hidden items-center gap-2 md:flex">
                                        {visibleSummaryDays.map((day) => (
                                            <span
                                                key={`summary-${day.date}`}
                                                className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.02em] text-slate-500"
                                            >
                                                {day.compactLabel}
                                            </span>
                                        ))}

                                        {remainingDaysCount > 0 ? (
                                            <span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-500">
                                                +{remainingDaysCount}
                                            </span>
                                        ) : null}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2 lg:hidden">
                                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700">
                                    {workingDays} Days Assigned
                                </span>

                                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-semibold text-slate-500">
                                    {offDays} OFF
                                </span>

                                <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[12px] font-semibold text-sky-600">
                                    {scheduledDays} Scheduled Days
                                </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2 xl:hidden">
                                {visibleSummaryDays.map((day) => (
                                    <span
                                        key={`summary-mobile-${day.date}`}
                                        className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.02em] text-slate-500"
                                    >
                                        {day.compactLabel}
                                    </span>
                                ))}

                                {remainingDaysCount > 0 ? (
                                    <span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-500">
                                        +{remainingDaysCount}
                                    </span>
                                ) : null}
                            </div>

                            <div className="mt-4 rounded-[20px] border border-slate-200 bg-slate-50/70 p-4">
                                <div className="mb-3 flex items-center justify-between gap-3">
                                    <div className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                                        <CalendarDays className="h-4 w-4" />
                                        Weekly Schedule
                                    </div>

                                    {scheduleRangeText ? (
                                        <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                                            {scheduleRangeText}
                                        </div>
                                    ) : null}
                                </div>

                                <div className="rounded-[18px] border border-slate-200 bg-white p-4">
                                    {groupedDays.length > 0 ? (
                                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
                                            {groupedDays.map((day) => (
                                                <div
                                                    key={day.date}
                                                    className="flex min-h-[188px] flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_0_rgba(15,23,42,0.03)]"
                                                >
                                                    <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                                                        {day.dayLabel}
                                                    </div>

                                                    <div className="mt-4 flex-1 flex flex-col">
                                                        {day.isOffDay ? (
                                                            <>
                                                                <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-semibold text-slate-500">
                                                                    <Moon className="h-3.5 w-3.5" />
                                                                    OFF
                                                                </div>

                                                                <div className="mt-auto text-[13px] text-slate-400">
                                                                    Rest day
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <>
                                                                    {day.slots.map((slot) => {
                                                                        const record = slot as unknown as Record<string, unknown>;
                                                                        const outletName =
                                                                            normalizeText(record["outlet_name"]) ||
                                                                            normalizeText(record["restaurant_name"]) ||
                                                                            normalizeText(record["outlet_id"]) ||
                                                                            "-";

                                                                        return (
                                                                            <div key={slot.id} className="flex h-full flex-col">
                                                                                <div className="text-[12px] font-semibold leading-5 text-slate-900">
                                                                                    {outletName}
                                                                                </div>

                                                                                <div className="mt-auto pt-2 text-[12px] font-semibold text-sky-600">
                                                                                    {slot.start}–{slot.end}
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-[13px] text-slate-400">No shift</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="border-t border-slate-200 bg-white px-8 py-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
                            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <div className="text-[13px] leading-5 text-amber-900">
                                Notification will only be sent after confirmation.
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={onConfirm}
                                disabled={isDisabled}
                                className={[
                                    "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-[14px] font-semibold text-white transition",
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
        </div>
    );
}