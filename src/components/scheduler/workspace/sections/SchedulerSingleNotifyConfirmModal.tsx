"use client";

/* ======================================================================
   src/components/scheduler/workspace/sections/SchedulerSingleNotifyConfirmModal.tsx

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

   2026-04-09
   - IMPROVE: refine single notify UX to align with batch notify visual system
   - IMPROVE: strengthen message preview hierarchy and empty-state clarity
   - IMPROVE: tighten worker summary card layout and badge consistency
   - IMPROVE: unify weekly overview tile tone, spacing, and legend readability
   - KEEP: existing props contract and single-worker send logic unchanged
   - CHANGE: add batch-style safeTranslate fallback pattern for single notify modal
   - CHANGE: replace hardcoded visible strings with translation-aware copy map
   - KEEP: existing UI structure, send flow, and day-state logic unchanged
   - TEMP: single-notify-specific keys use safeTranslate fallback until dictionary is expanded
   - ADD: optional t prop for backward-compatible translation support without breaking callers
   - CHANGE: add batch-style safeTranslate fallback pattern to SchedulerSingleNotifyConfirmModal
   - CHANGE: replace hardcoded visible strings with translation-aware copy mapping
   - ADD: support optional t prop for backward-compatible translation injection
   - KEEP: existing single notify UX, props behavior, send flow, and day-state logic unchanged
   - KEEP: use existing scheduler keys first where available (sendWhatsapp, boardUI.off, admin.cancel)
   - TEMP: single-notify-specific labels currently use safeTranslate fallback until dictionary keys are added
   - ADD: allow temporary phone input when worker phone is missing
   - CHANGE: pass optional phoneOverride back through onConfirm for single-send flow
   - KEEP: manual phone is used only for this send action and does not persist worker master data

   2026-04-09 — Phase 3 (React Compliance Hardening)
   - REMOVE: synchronous setState effect used to reset manual phone on open
   - CHANGE: remount modal inner content by key to reset local input state safely
   - FIX: eliminate conditional hook execution by moving hooks into mounted modal content component
   - KEEP: existing single notify UX, send flow, and phone override behavior unchanged
   ====================================================================== */

import { useMemo, useState } from "react";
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
import { getSlotDisplay } from "@/components/scheduler/workspace/utils/slotDisplay";

type TranslateFn = (key: string) => string;

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: (phoneOverride?: string) => void;
  workerName: string;
  phone?: string;
  slots: JobSlot[];
  sendableSlots: JobSlot[];
  t?: TranslateFn;
};

type DayState = "sendable" | "off" | "working" | "none";

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function safeTranslate(
  t: TranslateFn,
  key: string,
  fallback: string
): string {
  const value = normalizeText(t(key));
  if (!value || value === key) {
    return fallback;
  }
  return value;
}

function normalizePhoneInput(value: string): string {
  return value.replace(/\s+/g, "").trim();
}

function isValidPhoneInput(value: string): boolean {
  const normalized = normalizePhoneInput(value);

  if (!normalized) {
    return false;
  }

  return /^\+?\d{8,15}$/.test(normalized);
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

function SchedulerSingleNotifyConfirmModalContent({
  onClose,
  onConfirm,
  workerName,
  phone,
  slots,
  sendableSlots,
  t,
}: Omit<Props, "open">) {
  const [manualPhone, setManualPhone] = useState("");

  const translate: TranslateFn = t ?? ((key) => key);

  const normalizedManualPhone = useMemo(
    () => normalizePhoneInput(manualPhone),
    [manualPhone]
  );

  const hasSavedPhone = !!normalizeText(phone);
  const hasValidManualPhone = isValidPhoneInput(normalizedManualPhone);
  const effectivePhone = hasSavedPhone ? normalizeText(phone) : normalizedManualPhone;
  const showPhoneInput = !hasSavedPhone;
  const showPhoneValidationError =
    showPhoneInput && manualPhone.length > 0 && !hasValidManualPhone;

  const copy = {
    title: safeTranslate(
      translate,
      "scheduler.singleNotify.title",
      "Notify Worker"
    ),
    subtitle: safeTranslate(
      translate,
      "scheduler.singleNotify.subtitle",
      "You are about to notify this worker."
    ),

    infoPrefix: safeTranslate(
      translate,
      "scheduler.singleNotify.infoPrefix",
      "This worker will receive"
    ),
    zeroWhatsappMessages: safeTranslate(
      translate,
      "scheduler.singleNotify.zeroWhatsappMessages",
      "0 WhatsApp messages"
    ),
    oneWhatsappMessage: safeTranslate(
      translate,
      "scheduler.singleNotify.oneWhatsappMessage",
      "1 WhatsApp message"
    ),
    infoSuffix: safeTranslate(
      translate,
      "scheduler.singleNotify.infoSuffix",
      "with their pending schedule items only."
    ),

    missingPhoneWarning: safeTranslate(
      translate,
      "scheduler.singleNotify.missingPhoneWarning",
      "No phone number found for this worker. You can review the schedule, but WhatsApp cannot be sent until a phone number is available."
    ),

    manualPhoneTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.manualPhoneTitle",
      "Enter phone number for this send"
    ),
    manualPhoneDescription: safeTranslate(
      translate,
      "scheduler.singleNotify.manualPhoneDescription",
      "This number will be used only for this WhatsApp notification."
    ),
    manualPhonePlaceholder: safeTranslate(
      translate,
      "scheduler.singleNotify.manualPhonePlaceholder",
      "e.g. +65 9123 4567"
    ),
    manualPhoneInvalid: safeTranslate(
      translate,
      "scheduler.singleNotify.manualPhoneInvalid",
      "Enter a valid phone number including country code where needed."
    ),

    close: safeTranslate(translate, "scheduler.common.close", "Close"),

    noPhone: safeTranslate(
      translate,
      "scheduler.singleNotify.noPhone",
      "No phone number"
    ),

    daysAssigned: safeTranslate(
      translate,
      "scheduler.singleNotify.daysAssigned",
      "Days Assigned"
    ),
    off: safeTranslate(translate, "scheduler.boardUI.off", "OFF"),
    scheduledDays: safeTranslate(
      translate,
      "scheduler.singleNotify.scheduledDays",
      "Scheduled Days"
    ),

    messagePreviewTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.messagePreviewTitle",
      "Message Preview"
    ),
    messagePreviewDescription: safeTranslate(
      translate,
      "scheduler.singleNotify.messagePreviewDescription",
      "This is the content that will be sent to the worker."
    ),
    willSend: safeTranslate(
      translate,
      "scheduler.singleNotify.willSend",
      "Will send"
    ),
    previewFooter: safeTranslate(
      translate,
      "scheduler.singleNotify.previewFooter",
      "Preview shows only sendable shifts"
    ),
    noPendingItems: safeTranslate(
      translate,
      "scheduler.singleNotify.noPendingItems",
      "No pending schedule items to send. This worker has already been notified or has no new sendable shifts."
    ),

    weeklyOverviewTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.weeklyOverviewTitle",
      "Weekly Overview (for reference)"
    ),
    weeklyOverviewDescription: safeTranslate(
      translate,
      "scheduler.singleNotify.weeklyOverviewDescription",
      "A quick view of the worker's full week."
    ),
    workingDay: safeTranslate(
      translate,
      "scheduler.singleNotify.workingDay",
      "Working Day"
    ),
    noShift: safeTranslate(
      translate,
      "scheduler.singleNotify.noShift",
      "No shift"
    ),

    confirmWarning: safeTranslate(
      translate,
      "scheduler.singleNotify.confirmWarning",
      "Messages will only be sent after you confirm."
    ),

    cancel: safeTranslate(translate, "scheduler.admin.cancel", "Cancel"),
    sendWhatsapp: safeTranslate(
      translate,
      "scheduler.sendWhatsapp",
      "Send WhatsApp"
    ),
  };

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
    } else if (
      daySlots.length > 0 &&
      daySlots.every((slot) => isOffSlot(slot))
    ) {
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
  const isDisabled =
    !effectivePhone ||
    (showPhoneInput && !hasValidManualPhone) ||
    sendableSlots.length === 0;
  const avatarToneClass = getAvatarToneClass(workerName);
  const scheduleRangeText = formatHeaderRange(sortedSlots);

  function handleConfirm() {
    if (isDisabled) return;

    if (hasSavedPhone) {
      onConfirm();
      return;
    }

    onConfirm(normalizedManualPhone);
  }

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
                  {copy.title}
                </div>
                <div className="mt-1 text-[14px] font-medium text-slate-500">
                  {copy.subtitle}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={copy.close}
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-3 text-[14px] text-slate-700">
              <Info className="h-4 w-4 shrink-0 text-sky-600" />
              <span>
                {copy.infoPrefix}{" "}
                <span className="font-semibold text-sky-600">
                  {previewDays.length === 0
                    ? copy.zeroWhatsappMessages
                    : copy.oneWhatsappMessage}
                </span>{" "}
                {copy.infoSuffix}
              </span>
            </div>
          </div>

          {!hasSavedPhone ? (
            <>
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 sm:px-5">
                <div className="flex items-center gap-3 text-[14px] text-amber-900">
                  <Phone className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>{copy.missingPhoneWarning}</span>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 sm:px-5">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50">
                    <Phone className="h-4 w-4 text-sky-600" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-semibold text-slate-900">
                      {copy.manualPhoneTitle}
                    </div>
                    <div className="mt-1 text-[13px] text-slate-500">
                      {copy.manualPhoneDescription}
                    </div>

                    <div className="mt-3">
                      <input
                        type="tel"
                        inputMode="tel"
                        value={manualPhone}
                        onChange={(event) => setManualPhone(event.target.value)}
                        placeholder={copy.manualPhonePlaceholder}
                        className={[
                          "h-12 w-full rounded-2xl border bg-white px-4 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400",
                          showPhoneValidationError
                            ? "border-rose-300 ring-2 ring-rose-100"
                            : "border-slate-200 focus:border-sky-300 focus:ring-2 focus:ring-sky-100",
                        ].join(" ")}
                      />

                      {showPhoneValidationError ? (
                        <div className="mt-2 text-[13px] font-medium text-rose-600">
                          {copy.manualPhoneInvalid}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </>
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
                    <span>{effectivePhone || copy.noPhone}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2 text-[14px] font-semibold text-emerald-700">
                  <Calendar className="h-4 w-4" />
                  {workingDays} {copy.daysAssigned}
                </span>

                <span className="inline-flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-2 text-[14px] font-semibold text-rose-700">
                  <XCircle className="h-4 w-4" />
                  {offDays} {copy.off}
                </span>

                <span className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2 text-[14px] font-semibold text-slate-600">
                  <Users className="h-4 w-4" />
                  {scheduledDays} {copy.scheduledDays}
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
                    {copy.messagePreviewTitle}
                  </div>
                  <div className="mt-1 text-[14px] text-slate-500">
                    {copy.messagePreviewDescription}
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
                                {copy.willSend}
                              </span>
                            </div>

                            <div className="mt-3 space-y-3">
                              {day.sendableSlots.map((slot) => {
                                const display = getSlotDisplay(slot);

                                return (
                                  <div key={slot.id} className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <div className="text-[14px] font-semibold text-slate-900">
                                        {display.outletLabel}
                                      </div>

                                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                                        {display.timeLabel}
                                      </span>
                                    </div>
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
                      {copy.previewFooter}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[16px] bg-white/55 p-4">
                    <div className="text-[14px] font-medium text-slate-500">
                      {copy.noPendingItems}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[18px] border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[16px] font-semibold text-slate-900">
                    {copy.weeklyOverviewTitle}
                  </div>
                  <div className="mt-1 text-[14px] text-slate-500">
                    {copy.weeklyOverviewDescription}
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
                  <span>{copy.workingDay}</span>
                </div>

                <div className="inline-flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-rose-600" />
                  <span>{copy.off}</span>
                </div>

                <div className="inline-flex items-center gap-2">
                  <Send className="h-4 w-4 text-amber-600" />
                  <span>{copy.willSend}</span>
                </div>

                <div className="inline-flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-slate-400" />
                  <span>{copy.noShift}</span>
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
                          className={`text-[14px] font-semibold ${
                            day.state === "sendable"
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
                          className={`mt-1 text-[13px] font-medium ${
                            day.state === "sendable"
                              ? "text-amber-700"
                              : day.state === "off"
                                ? "text-rose-600"
                                : day.state === "working"
                                  ? "text-transparent select-none"
                                  : "text-slate-400"
                          }`}
                        >
                          {day.state === "sendable"
                            ? copy.willSend
                            : day.state === "off"
                              ? copy.off
                              : day.state === "none"
                                ? copy.noShift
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
              <span>{copy.confirmWarning}</span>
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
              {copy.cancel}
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={isDisabled}
              className={[
                "inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-[15px] font-semibold text-white transition",
                isDisabled
                  ? "cursor-not-allowed bg-slate-300"
                  : "bg-emerald-600 hover:bg-emerald-700",
              ].join(" ")}
            >
              <MessageCircleMore className="h-4 w-4" />
              {copy.sendWhatsapp}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SchedulerSingleNotifyConfirmModal(props: Props) {
  const {
    open,
    workerName,
    phone,
    slots,
    sendableSlots,
  } = props;

  if (!open) {
    return null;
  }

  const modalResetKey = [
    workerName,
    normalizeText(phone),
    slots.length,
    sendableSlots.length,
  ].join("::");

  return (
    <SchedulerSingleNotifyConfirmModalContent
      key={modalResetKey}
      {...props}
    />
  );
}