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

   2026-04-11
   - UI: compact layout further to reduce modal scrolling
   - UI: embed country code selector inside phone number field
   - FIX: exclude OFF slots from sendable preview/day-state calculation
   - FIX: ensure OFF days count correctly in weekly summary
   - KEEP: existing onConfirm contract by returning one normalized phone string

   2026-05-08
    - ADD: render backend-driven skippedItems in single worker notify modal
    - ADD: skipped reason section inside Message Preview panel
    - KEEP: existing previewItems / sendableSlots fallback behavior unchanged
    - KEEP: phone override and confirm send behavior unchanged
    - RESULT: modal explains why selected worker schedule items are sendable or skipped before WhatsApp dispatch

    2026-05-09
    - FIX: align modal confirm enablement with weekly runtime schedule visibility
    - CHANGE: allow confirm when worker has any weekly visible schedule, including OFF-only or already-confirmed weeks
    - KEEP: message preview limited to sendable backend preview items
    - KEEP: weekly overview showing OFF / working / sendable / no-shift states
    - KEEP: skippedItems, manual phone override, and existing modal contract unchanged
    - RESULT: modal no longer blocks valid worker weekly schedule sends when no sendable-only slots exist

    2026-05-18
   - ADD: support submitting state for notify confirm action
   - ADD: disable confirm / cancel / close actions while submitting
   - ADD: show loading indicator and "Sending..." label during submission
   - KEEP: existing modal layout, preview rendering, and confirm flow unchanged
   - RESULT: improved UX feedback and prevents duplicate send during API latency

   2026-05-19
    - ADD: support isResend UI state for confirm action
    - ADD: dynamic CTA label (Resend WhatsApp / Resending...)
    - KEEP: existing confirm logic and send flow unchanged
    - ADD: selectedDates state to support per-day selection in resend flow
    - ADD: derive selectedSlots from user selection for send scope control
    - ADD: pass selectedSlots via onConfirm to parent component
    - CHANGE: Message Preview badge driven by selection (Will send / Not selected)
    - CHANGE: OFF day icon behavior (X when unselected, Send when selected)
    - ADD: scroll isolation for Message Preview list (exclude Select All row)
    - KEEP: existing notify modal structure and backend contract unchanged

   2026-05-21
    - CHANGE: unify phone input UX by removing conditional display logic (showPhoneInput) and always rendering inline editable phone field
    - CHANGE: update validation logic to use manualPhone instead of deprecated showPhoneInput condition
    - KEEP: existing onConfirm contract, effectivePhone resolution, and backend dispatch behavior unchanged
    - RESULT: consistent input-first UX with correct validation and no runtime errors (e.g. undefined showPhoneInput)
   ====================================================================== */

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronDown,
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

import type { FrontendDispatchItem } from "@/components/scheduler/workspace/dispatch/dispatchTypes";

type TranslateFn = (key: string) => string;

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: (
    phoneOverride?: string,
    selectedSlots?: JobSlot[]
  ) => void;
  submitting?: boolean;
  workerName: string;
  phone?: string;
  slots: JobSlot[];
  sendableSlots: JobSlot[];
  previewItems?: FrontendDispatchItem[];
  skippedItems?: FrontendDispatchItem[];
  isResend?: boolean;
  t?: TranslateFn;
};

type DayState = "sendable" | "off" | "working" | "none";

type CountryOption = {
  code: string;
  label: string;
  dialCode: string;
  flag: string;
};

const COUNTRY_OPTIONS: CountryOption[] = [
  { code: "SG", label: "Singapore", dialCode: "+65", flag: "🇸🇬" },
  { code: "MY", label: "Malaysia", dialCode: "+60", flag: "🇲🇾" },
  { code: "ID", label: "Indonesia", dialCode: "+62", flag: "🇮🇩" },
  { code: "TH", label: "Thailand", dialCode: "+66", flag: "🇹🇭" },
  { code: "VN", label: "Vietnam", dialCode: "+84", flag: "🇻🇳" },
  { code: "PH", label: "Philippines", dialCode: "+63", flag: "🇵🇭" },
  { code: "CN", label: "China", dialCode: "+86", flag: "🇨🇳" },
  { code: "HK", label: "Hong Kong", dialCode: "+852", flag: "🇭🇰" },
  { code: "TW", label: "Taiwan", dialCode: "+886", flag: "🇹🇼" },
  { code: "AU", label: "Australia", dialCode: "+61", flag: "🇦🇺" },
  { code: "IN", label: "India", dialCode: "+91", flag: "🇮🇳" },
  { code: "GB", label: "United Kingdom", dialCode: "+44", flag: "🇬🇧" },
  { code: "US", label: "United States", dialCode: "+1", flag: "🇺🇸" },
];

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
  return value.replace(/[^\d]/g, "").trim();
}

function normalizePhoneOutput(value: string): string {
  return value.replace(/\s+/g, "").trim();
}

function isValidPhoneInput(value: string): boolean {
  const normalized = normalizePhoneInput(value);
  return /^\d{6,14}$/.test(normalized);
}

function buildFullPhone(dialCode: string, localNumber: string): string {
  const normalizedLocal = normalizePhoneInput(localNumber);
  if (!normalizedLocal) return "";
  return `${dialCode}${normalizedLocal}`;
}

function isValidFullPhone(value: string): boolean {
  const normalized = normalizePhoneOutput(value);
  return /^\+\d{8,15}$/.test(normalized);
}

function inferCountryFromPhone(phone?: string): CountryOption {
  const normalized = normalizePhoneOutput(phone ?? "");
  const matched = [...COUNTRY_OPTIONS]
    .sort((a, b) => b.dialCode.length - a.dialCode.length)
    .find((option) => normalized.startsWith(option.dialCode));

  return matched ?? COUNTRY_OPTIONS[0];
}

function extractLocalNumber(phone: string, dialCode: string): string {
  const normalized = normalizePhoneOutput(phone);
  if (!normalized.startsWith(dialCode)) {
    return normalized.replace(/^\+/, "");
  }
  return normalized.slice(dialCode.length);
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

function isContractSendableItem(item: FrontendDispatchItem): boolean {
  const allowedActions: string[] = Array.isArray(item.allowed_actions)
    ? item.allowed_actions
    : [];

  return (
    allowedActions.includes("notify") &&
    normalizeText(item.shift).toUpperCase() !== "OFF"
  );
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
  submitting = false,
  workerName,
  phone,
  slots,
  sendableSlots,
  previewItems,
  skippedItems,
  isResend = false,
  t,
}: Omit<Props, "open">) {
  const translate: TranslateFn = t ?? ((key) => key);

  const initialCountry = useMemo(() => inferCountryFromPhone(phone), [phone]);
  const initialLocalPhone = useMemo(
    () => (phone ? extractLocalNumber(phone, initialCountry.dialCode) : ""),
    [phone, initialCountry.dialCode]
  );

  const [selectedCountryCode, setSelectedCountryCode] = useState(
    initialCountry.code
  );
  const [manualPhone, setManualPhone] = useState(initialLocalPhone);

  const selectedCountry =
    COUNTRY_OPTIONS.find((item) => item.code === selectedCountryCode) ??
    COUNTRY_OPTIONS[0];

  const normalizedManualPhone = useMemo(
    () => normalizePhoneInput(manualPhone),
    [manualPhone]
  );

  const hasSavedPhone = !!normalizeText(phone);
  const fullManualPhone = buildFullPhone(
    selectedCountry.dialCode,
    normalizedManualPhone
  );
  const hasValidManualPhone =
    isValidPhoneInput(normalizedManualPhone) &&
    isValidFullPhone(fullManualPhone);

  const effectivePhone =
    hasValidManualPhone && normalizedManualPhone
      ? fullManualPhone
      : hasSavedPhone
        ? normalizeText(phone)
        : "";

  const showPhoneValidationError =
    manualPhone.trim().length > 0 && !hasValidManualPhone;

  const copy = {
    title: safeTranslate(
      translate,
      "scheduler.singleNotify.title",
      "Notify Worker"
    ),
    subtitle: safeTranslate(
      translate,
      "scheduler.singleNotify.subtitle",
      "Review this worker's weekly notification payload before sending."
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
      "No phone number found for this worker. You can still review the schedule and enter a temporary phone number for this send."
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
      "e.g. 9123 4567"
    ),
    manualPhoneInvalid: safeTranslate(
      translate,
      "scheduler.singleNotify.manualPhoneInvalid",
      "Enter a valid phone number."
    ),
    phoneEditHint: safeTranslate(
      translate,
      "scheduler.singleNotify.phoneEditHint",
      "Click to edit phone for this send only"
    ),

    phoneEditingHint: safeTranslate(
      translate,
      "scheduler.singleNotify.phoneEditingHint",
      "Temporary number for this send only"
    ),
    manualPhoneTemporary: safeTranslate(
      translate,
      "scheduler.singleNotify.manualPhoneTemporary",
      "Temporary only"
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
      "Only pending shifts for this send action are shown below."
    ),
    willSend: safeTranslate(
      translate,
      "scheduler.singleNotify.willSend",
      "Will send"
    ),
    notSelected: safeTranslate(
      translate,
      "scheduler.singleNotify.notSelected",
      "Not selected"
    ),
    previewFooter: safeTranslate(
      translate,
      "scheduler.singleNotify.previewFooter",
      "Preview shows only sendable shifts"
    ),
    selectionCount: safeTranslate(
      translate,
      "scheduler.singleNotify.selectionCount",
      "Selected"
    ),
    noSelectionReason: safeTranslate(
      translate,
      "scheduler.singleNotify.noSelectionReason",
      "Select at least one shift to send."
    ),
    skippedTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.skippedTitle",
      "Skipped Items"
    ),
    skippedDescription: safeTranslate(
      translate,
      "scheduler.singleNotify.skippedDescription",
      "These items will not be sent based on backend dispatch rules."
    ),
    skippedEmpty: safeTranslate(
      translate,
      "scheduler.singleNotify.skippedEmpty",
      "No skipped items."
    ),
    noPendingItems: safeTranslate(
      translate,
      "scheduler.singleNotify.noPendingItems",
      "No pending schedule items to send. This worker has already been notified or has no new sendable shifts."
    ),

    weeklyOverviewTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.weeklyOverviewTitle",
      "Weekly Overview"
    ),
    weeklyOverviewDescription: safeTranslate(
      translate,
      "scheduler.singleNotify.weeklyOverviewDescription",
      "A quick view of the worker's full week for reference."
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

    missingPhoneReason: safeTranslate(
      translate,
      "scheduler.singleNotify.missingPhoneReason",
      "Enter a phone number before sending."
    ),
    invalidPhoneReason: safeTranslate(
      translate,
      "scheduler.singleNotify.invalidPhoneReason",
      "Phone number format is invalid."
    ),
    noSendableReason: safeTranslate(
      translate,
      "scheduler.singleNotify.noSendableReason",
      "There are no pending shifts to send."
    ),

    sendSingle: safeTranslate(
      translate,
      "scheduler.singleNotify.sendSingle",
      "Send 1 Notification"
    ),
    sendZero: safeTranslate(
      translate,
      "scheduler.singleNotify.sendZero",
      "Nothing to Send"
    ),

    phoneNumberLabel: safeTranslate(
      translate,
      "scheduler.singleNotify.phoneNumberLabel",
      "Phone Number"
    ),

    cancel: safeTranslate(translate, "scheduler.admin.cancel", "Cancel"),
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

  const contractSendableSlotIds = useMemo(() => {
    const items = Array.isArray(previewItems) ? previewItems : [];

    return new Set(
      items
        .filter(isContractSendableItem)
        .map((item) => normalizeText(item.slot_id))
        .filter(Boolean)
    );
  }, [previewItems]);

  const effectiveSendableSlots =
    contractSendableSlotIds.size > 0
      ? sendableSlots.filter((slot) => {
        return contractSendableSlotIds.has(slot.id);
      })
      : sendableSlots;

  const rawSendableSlotsByDate = effectiveSendableSlots.reduce((map, slot) => {
    const record = toRecord(slot);
    const date = normalizeText(record["date"]) || "Unknown date";
    const current = map.get(date) ?? [];
    current.push(slot);
    map.set(date, current);
    return map;
  }, new Map<string, JobSlot[]>());

  const sendableSlotsByDate = new Map<string, JobSlot[]>(
    Array.from(rawSendableSlotsByDate.entries()).map(([date, daySlots]) => [
      date,
      daySlots.filter((slot) => !isOffSlot(slot)),
    ])
  );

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
      isSendableDay: state === "sendable",
    };
  });

  const previewDays = groupedDays.filter((day) => day.state !== "none");

  const selectableDays = previewDays;

  const [selectedDates, setSelectedDates] = useState<Set<string>>(
    () => new Set(selectableDays.map((day) => day.date))
  );

  const selectedCount = selectedDates.size;
  const totalSelectableCount = selectableDays.length;

  const selectedSlots = sortedSlots.filter((slot) => {
    const date = normalizeText(toRecord(slot)["date"]);
    return selectedDates.has(date);
  });

  function toggleSelectAll() {
    setSelectedDates(
      selectedCount === totalSelectableCount
        ? new Set()
        : new Set(selectableDays.map((day) => day.date))
    );
  }

  function toggleDate(date: string) {
    setSelectedDates((current) => {
      const next = new Set(current);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  }
  const workingDays = groupedDays.filter(
    (day) => day.state === "working" || day.state === "sendable"
  ).length;
  const offDays = groupedDays.filter((day) => day.state === "off").length;
  const scheduledDays = groupedDays.filter((day) => day.state !== "none").length;
  const sendableDays = groupedDays.filter((day) => day.state === "sendable").length;
  const totalSendableSlots = groupedDays.reduce(
    (total, day) => total + day.sendableSlots.length,
    0
  );

  const normalizedSkippedItems = Array.isArray(skippedItems)
    ? skippedItems.filter((item) => normalizeText(item.slot_id))
    : [];

  const hasWeeklyVisibleSchedule =
    groupedDays.some((day) => day.state !== "none");

  let disabledReason: string | null = null;

  if (!effectivePhone) {
    disabledReason = copy.missingPhoneReason;
  } else if (manualPhone.trim().length > 0 && !hasValidManualPhone) {
    disabledReason = copy.invalidPhoneReason;
  } else if (!hasWeeklyVisibleSchedule) {
    disabledReason = copy.noSendableReason;
  }

  if (!disabledReason && selectedSlots.length === 0) {
    disabledReason = copy.noSelectionReason;
  }

  const isSubmitting = !!submitting;
  const isDisabled = !!disabledReason || isSubmitting;
  const avatarToneClass = getAvatarToneClass(workerName);
  const scheduleRangeText = formatHeaderRange(sortedSlots);
  const primaryCtaLabel = isResend
    ? `Resend WhatsApp (${selectedCount})`
    : `Send WhatsApp (${selectedCount})`;

  const submittingCtaLabel = isResend ? "Resending..." : "Sending...";

  function handleConfirm() {
    if (isDisabled || isSubmitting) return;

    onConfirm(normalizePhoneOutput(effectivePhone), selectedSlots);
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/45 px-2 py-2 sm:px-3 sm:py-3">
      <div className="flex max-h-[92vh] w-full max-w-[1180px] flex-col overflow-hidden rounded-[26px] border border-slate-200 bg-[#fbfbfc] shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
        <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50">
                <MessageCircleMore className="h-4 w-4 text-emerald-600" />
              </div>

              <div className="min-w-0">
                <div className="text-[20px] font-semibold tracking-[-0.02em] text-slate-900">
                  {copy.title}
                </div>
                <div className="mt-0.5 text-[12px] font-medium text-slate-500">
                  {copy.subtitle}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label={copy.close}
              className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-4 py-3 sm:px-6 sm:py-4">
          <div className="rounded-[18px] border border-emerald-200 bg-white px-4 py-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[18px] font-semibold ${avatarToneClass}`}
                >
                  {getWorkerInitials(workerName)}
                </div>

                <div className="min-w-0">
                  <div className="truncate text-[17px] font-semibold uppercase tracking-[0.01em] text-slate-900">
                    {workerName}
                  </div>

                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-slate-500">
                    <div className="flex flex-col gap-1">
                      <div
                        className="flex h-8 overflow-hidden rounded-lg border border-blue-300 bg-white shadow-sm ring-2 ring-blue-100"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="relative w-[92px] shrink-0 border-r border-slate-200 bg-slate-50">
                          <select
                            value={selectedCountryCode}
                            onChange={(event) => setSelectedCountryCode(event.target.value)}
                            disabled={isSubmitting}
                            className="h-full w-full appearance-none bg-transparent pl-2 pr-6 text-[11px] font-semibold text-slate-700 outline-none"
                          >
                            {COUNTRY_OPTIONS.map((option) => (
                              <option key={option.code} value={option.code}>
                                {option.code} {option.dialCode}
                              </option>
                            ))}
                          </select>

                          <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                        </div>

                        <input
                          type="tel"
                          inputMode="tel"
                          value={manualPhone}
                          disabled={isSubmitting}
                          onChange={(event) => setManualPhone(event.target.value)}
                          placeholder={copy.manualPhonePlaceholder}
                          className="h-full w-[150px] bg-white px-2 text-[12px] text-slate-900 outline-none placeholder:text-slate-400"
                        />
                      </div>

                      {showPhoneValidationError ? (
                        <span className="text-[10px] font-medium text-rose-600">
                          {copy.manualPhoneInvalid}
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400">
                          {copy.phoneEditingHint}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-50 px-3 py-1.5 text-[12px] font-semibold text-emerald-700">
                  <Calendar className="h-3.5 w-3.5" />
                  {workingDays} {copy.daysAssigned}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-50 px-3 py-1.5 text-[12px] font-semibold text-amber-700">
                  <Send className="h-3.5 w-3.5" />
                  {selectedCount} {copy.selectionCount}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-50 px-3 py-1.5 text-[12px] font-semibold text-rose-700">
                  <XCircle className="h-3.5 w-3.5" />
                  {offDays} {copy.off}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-100 px-3 py-1.5 text-[12px] font-semibold text-slate-600">
                  <Users className="h-3.5 w-3.5" />
                  {scheduledDays} {copy.scheduledDays}
                </span>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-sky-200 bg-sky-50 px-3 py-2.5">
              <div className="flex items-center gap-2.5 text-[12px] text-slate-700">
                <Info className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                <span>
                  {copy.infoPrefix}{" "}
                  <span className="font-semibold text-sky-600">
                    {totalSendableSlots === 0
                      ? copy.zeroWhatsappMessages
                      : copy.oneWhatsappMessage}
                  </span>{" "}
                  {copy.infoSuffix}
                </span>
              </div>
            </div>
          </div>

          {/* {!hasSavedPhone ? (
            <div className="mt-3 rounded-[16px] border border-amber-200 bg-amber-50 px-4 py-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/70">
                  <Phone className="h-3.5 w-3.5 text-amber-700" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium text-amber-900">
                    {copy.missingPhoneWarning}
                  </div>

                  <div className="mt-2.5 rounded-2xl border border-amber-200 bg-white px-3 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-[13px] font-semibold text-slate-900">
                        {copy.manualPhoneTitle}
                      </div>
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        {copy.manualPhoneTemporary}
                      </span>
                    </div>

                    <div className="mt-1 text-[11px] text-slate-500">
                      {copy.manualPhoneDescription}
                    </div>

                    <div className="mt-2.5">
                      <label className="block">
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                          {copy.phoneNumberLabel}
                        </div>

                        <div className="flex h-10 overflow-hidden rounded-2xl border border-slate-200 bg-white focus-within:border-sky-300 focus-within:ring-2 focus-within:ring-sky-100">
                          <div className="relative w-[96px] shrink-0 border-r border-slate-200 bg-slate-50">
                            <select
                              value={selectedCountryCode}
                              onChange={(event) =>
                                setSelectedCountryCode(event.target.value)
                              }
                              className="h-full w-full appearance-none bg-transparent pl-3 pr-7 text-[12px] font-semibold text-slate-700 outline-none"
                            >
                              {COUNTRY_OPTIONS.map((option) => (
                                <option key={option.code} value={option.code}>
                                  {option.code} {option.dialCode}
                                </option>
                              ))}
                            </select>

                            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          </div>

                          <input
                            type="tel"
                            inputMode="tel"
                            value={manualPhone}
                            onChange={(event) => setManualPhone(event.target.value)}
                            placeholder={copy.manualPhonePlaceholder}
                            className="h-full w-full bg-white px-3 text-[13px] text-slate-900 outline-none placeholder:text-slate-400"
                          />
                        </div>
                      </label>
                    </div>

                    {showPhoneValidationError ? (
                      <div className="mt-1.5 text-[11px] font-medium text-rose-600">
                        {copy.manualPhoneInvalid}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ) : null} */}

          <div className="mt-3 grid min-h-0 gap-3 xl:grid-cols-[0.94fr_1.36fr]">
            <div className="flex min-h-0 flex-col rounded-[16px] border border-slate-200 bg-white p-3">
              <div className="flex items-start gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50">
                  <MessageCircleMore className="h-3.5 w-3.5 text-emerald-600" />
                </div>

                <div>
                  <div className="text-[14px] font-semibold text-slate-900">
                    {copy.messagePreviewTitle}
                  </div>
                  <div className="mt-0.5 text-[12px] text-slate-500">
                    {copy.messagePreviewDescription}
                  </div>
                </div>
              </div>

              <div className="mt-3 min-h-0 flex-1 rounded-[16px] border border-slate-200 bg-slate-50 p-2.5">
                {previewDays.length > 0 ? (
                  <div className="space-y-2">
                    <div className="mb-2 flex items-center justify-between rounded-[12px] border border-slate-200 bg-slate-50 px-2.5 py-2">

                      <button
                        type="button"
                        onClick={toggleSelectAll}
                        disabled={isSubmitting}
                        className="text-[12px] font-semibold text-sky-600 hover:text-sky-700 disabled:text-slate-300"
                      >
                        {selectedCount === totalSelectableCount
                          ? "Clear All"
                          : "Select All"}
                      </button>

                      <span className="text-[11px] font-medium text-slate-500">
                        Selected: {selectedCount}/{totalSelectableCount}
                      </span>

                    </div>
                    <div className="max-h-[400px] space-y-2 overflow-y-auto pr-1">
                      {previewDays.map((day, index) => {
                        const isSelected = selectedDates.has(day.date);

                        const previewBadgeText = isSelected
                          ? copy.willSend
                          : copy.notSelected;

                        const previewBadgeClass = isSelected
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-500";

                        return (
                          <div key={day.date}>
                            <div
                              onClick={() => toggleDate(day.date)}
                              className={[
                                "cursor-pointer rounded-[12px] border px-2.5 py-2 transition",
                                selectedDates.has(day.date)
                                  ? "border-sky-200 bg-sky-50"
                                  : "border-slate-200 bg-white hover:bg-slate-50",
                              ].join(" ")}
                            >
                              <div className="flex items-start gap-2">
                                <div
                                  className={[
                                    "mt-0.5 flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-md",
                                    isSelected
                                      ? "bg-amber-100"
                                      : day.state === "off"
                                        ? "bg-rose-100"
                                        : "bg-emerald-100",
                                  ].join(" ")}
                                >
                                  {isSelected ? (
                                    <Send className="h-3 w-3 text-amber-700" />
                                  ) : day.state === "off" ? (
                                    <XCircle className="h-3 w-3 text-rose-700" />
                                  ) : (
                                    <Check className="h-3 w-3 text-emerald-600" />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1">
                                    <div className="text-[12px] font-semibold text-slate-900">
                                      {day.dayLabel}
                                    </div>

                                    <span
                                      className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${previewBadgeClass}`}
                                    >
                                      {previewBadgeText}
                                    </span>
                                  </div>

                                  {day.state === "off" ? (
                                    <div className="mt-1 text-[11px] font-semibold text-rose-700">
                                      {copy.off}
                                    </div>
                                  ) : (
                                    <div className="mt-1 space-y-1">
                                      {day.slots
                                        .filter((slot) => !isOffSlot(slot))
                                        .map((slot) => {
                                          const display = getSlotDisplay(slot);

                                          return (
                                            <div
                                              key={slot.id}
                                              className="flex flex-wrap items-center gap-1"
                                            >
                                              <div className="min-w-0 text-[11px] font-semibold text-slate-900">
                                                {display.outletLabel}
                                              </div>

                                              <span className="inline-flex items-center rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-700">
                                                {display.timeLabel}
                                              </span>
                                            </div>
                                          );
                                        })}
                                    </div>
                                  )}
                                </div>
                                <input
                                  type="checkbox"
                                  checked={selectedDates.has(day.date)}
                                  onChange={(event) => {
                                    event.stopPropagation();
                                    toggleDate(day.date);
                                  }}
                                  onClick={(event) => event.stopPropagation()}
                                  disabled={isSubmitting}
                                  className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 self-center shrink-0"
                                />
                              </div>
                            </div>

                            {index < previewDays.length - 1 ? (
                              <div className="mt-2 border-t border-slate-200" />
                            ) : null}

                          </div>
                        );
                      })}
                    </div>


                    <div className="pt-0.5 text-right text-[10px] font-medium text-slate-400">
                      {copy.previewFooter}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[14px] bg-white p-3">
                    <div className="text-[12px] font-medium text-slate-500">
                      {copy.noPendingItems}
                    </div>
                  </div>
                )}
              </div>
              {normalizedSkippedItems.length > 0 ? (
                <div className="mt-3 rounded-[14px] border border-amber-200 bg-amber-50 px-3 py-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-semibold text-amber-900">
                        {copy.skippedTitle}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-amber-800">
                        {copy.skippedDescription}
                      </div>

                      <div className="mt-2 space-y-1.5">
                        {normalizedSkippedItems.map((item) => {
                          const reason =
                            normalizeText(item.raw_skip_reason) ||
                            normalizeText((item as unknown as Record<string, unknown>)["skip_reason"]) ||
                            "skipped";

                          return (
                            <div
                              key={item.slot_id}
                              className="rounded-xl border border-amber-200 bg-white px-2.5 py-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0 text-[11px] font-semibold text-slate-900">
                                  {normalizeText(item.date) || "Unknown date"} •{" "}
                                  {normalizeText(item.restaurant_name) || "Unknown outlet"}
                                </div>

                                <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-semibold text-amber-800">
                                  {reason}
                                </span>
                              </div>

                              {normalizeText(item.shift) ? (
                                <div className="mt-1 text-[10px] font-medium text-slate-500">
                                  {normalizeText(item.shift)}
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex min-h-0 flex-col rounded-[16px] border border-slate-200 bg-white p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-slate-900">
                    {copy.weeklyOverviewTitle}
                  </div>
                  <div className="mt-0.5 text-[12px] text-slate-500">
                    {copy.weeklyOverviewDescription}
                  </div>
                </div>

                {scheduleRangeText ? (
                  <div className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-500 sm:inline-flex">
                    {scheduleRangeText}
                  </div>
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] font-medium text-slate-500">
                <div className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{copy.workingDay}</span>
                </div>

                <div className="inline-flex items-center gap-1.5">
                  <XCircle className="h-3.5 w-3.5 text-rose-600" />
                  <span>{copy.off}</span>
                </div>

                <div className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-slate-400" />
                  <span>{copy.noShift}</span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {groupedDays.map((day) => {
                  const tileTone =
                    day.state === "off"
                      ? "border-rose-200 bg-rose-50"
                      : day.state === "none"
                        ? "border-slate-200 bg-slate-50"
                        : "border-slate-200 bg-white";

                  return (
                    <div
                      key={day.date}
                      className={`flex min-h-[108px] flex-col items-center rounded-[14px] border px-2 py-2.5 text-center ${tileTone}`}
                    >
                      <div className="text-[11px] font-semibold tracking-[0.02em] text-slate-900">
                        {day.weekdayShort}
                      </div>

                      <div className="mt-2.5">
                        {day.state === "off" ? (
                          <XCircle className="mx-auto h-4.5 w-4.5 text-rose-600" />
                        ) : day.state === "none" ? (
                          <AlertTriangle className="mx-auto h-4.5 w-4.5 text-slate-400" />
                        ) : (
                          <Check className="mx-auto h-4.5 w-4.5 text-emerald-600" />
                        )}
                      </div>

                      <div className="mt-auto">
                        <div
                          className={`text-[11px] font-semibold ${day.state === "sendable"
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
                          className={`mt-0.5 text-[10px] font-medium ${day.state === "sendable"
                            ? "text-amber-700"
                            : day.state === "off"
                              ? "text-rose-600"
                              : day.state === "working"
                                ? "text-transparent select-none"
                                : "text-slate-400"
                            }`}
                        >
                          {day.state === "off"
                            ? copy.off
                            : day.state === "none"
                              ? copy.noShift
                              : copy.workingDay}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          <div className="mt-3 rounded-[14px] border border-amber-200 bg-amber-50 px-3 py-2.5">
            <div className="flex items-center gap-2.5 text-[12px] font-medium text-amber-900">
              <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>{copy.confirmWarning}</span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-h-[16px] text-[11px] font-medium text-amber-700">
              {disabledReason ?? ""}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {copy.cancel}
              </button>

              <button
                type="button"
                onClick={handleConfirm}
                disabled={isDisabled}
                aria-busy={isSubmitting}
                title={disabledReason ?? ""}
                className={[
                  "inline-flex h-10 items-center justify-center gap-2 rounded-2xl px-4 text-[13px] font-semibold text-white transition",
                  isDisabled
                    ? "cursor-not-allowed bg-slate-300"
                    : "bg-emerald-600 hover:bg-emerald-700",
                ].join(" ")}
              >
                {isSubmitting ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/70 border-t-transparent" />
                ) : (
                  <MessageCircleMore className="h-3.5 w-3.5" />
                )}

                {isSubmitting ? submittingCtaLabel : primaryCtaLabel}
              </button>
            </div>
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
    previewItems,
    skippedItems
  } = props;

  if (!open) {
    return null;
  }

  const modalResetKey = [
    workerName,
    normalizeText(phone),
    slots.length,
    sendableSlots.length,
    previewItems?.length ?? 0,
    skippedItems?.length ?? 0,
    props.isResend === true ? "resend" : "send",
  ].join("::");

  return (
    <SchedulerSingleNotifyConfirmModalContent
      key={modalResetKey}
      {...props}
    />
  );
}