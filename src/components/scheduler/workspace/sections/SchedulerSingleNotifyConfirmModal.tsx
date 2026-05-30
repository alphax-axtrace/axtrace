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

  2026-05-22
    - CHANGE: enhance Notify / WhatsApp Preview Modal to align with AxTrace enterprise UI design (2-column layout, high-density structure)
    - CHANGE: replace “Resend” status with runtime status badge using RUNTIME_STATUS_CONFIG (SENDABLE, PENDING, ACCEPTED, etc.)
    - CHANGE: update schedule table structure by removing Day column and merging into formatted Date (e.g. 18 May (Mon))
    - CHANGE: standardize time display format from 12-hour (10:30 AM - 10:30 PM) to 24-hour compact format (10:30-22:30)
    - CHANGE: unify Select All checkbox behavior and default all schedules to selected state on modal load
    - CHANGE: temporarily disable uncheck interaction for schedule rows and Select All (full-week send enforcement)
    - CHANGE: align Select All UI with row checkbox styling for consistent visual hierarchy
    - CHANGE: refactor Skipped / Not Included section from vertical list to compact inline chip layout for high-density display
    - CHANGE: reduce visual weight of skipped items (chip-based instead of card-based) to reflect secondary importance
    - CHANGE: improve WhatsApp preview formatting to always render full 7-day structure (including unselected days as empty lines instead of removing)
    - CHANGE: align preview action buttons (Accept / Reject / Request changes) into single row and mark as non-interactive preview state
    - CHANGE: expand modal width for better enterprise readability and reduce horizontal compression
    - ADD: preview-only indicator text to clarify non-clickable WhatsApp buttons
    - ADD: submitting state wiring from parent (submitting prop) to enable loading spinner and prevent duplicate send
    - KEEP: existing onConfirm contract (phoneOverride, selectedSlots) unchanged
    - KEEP: backend dispatch flow, gateway integration, and runtime behavior unchanged
    - KEEP: multi-tenant safety, traceability, and backward compatibility fully preserved
    - RESULT: modal now provides accurate send preview, clearer hierarchy, consistent UX, and production-ready interaction behavior

    2026-05-22
    - FIX: wire submitting state from parent

    2026-05-27
    - ADD: workerId and workerType props support in single notify modal
    - FIX: replace hardcoded Worker ID with parent-provided workerId
    - FIX: replace hardcoded Part Time fallback with normalized workerType label
    - FIX: use full worker name in WhatsApp preview greeting

    2026-05-31
    - CHANGE: display full worker-week schedule coverage including empty days in notify confirmation modal
    - ADD: support multi-shift rendering for the same day in schedule preview and WhatsApp preview
    - FIX: empty schedule days now display "-" instead of being omitted from weekly preview
    - FIX: align worker-week shift counts and WhatsApp preview content with actual visible schedule data
   ====================================================================== */

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Info,
  MessageCircleMore,
  X,
} from "lucide-react";
import type { JobSlot } from "@/components/scheduler/types";
import { getSlotDisplay } from "@/components/scheduler/workspace/utils/slotDisplay";
import {
  NOTIFY_RUNTIME_STATUS_CONFIG,
  buildWorkerWeekNotifySummary,
  isNotifyOffSlot,
} from "@/components/scheduler/workspace/utils/notifyHelper";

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
  workerId?: string;
  workerName: string;
  workerType?: string;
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
  return isNotifyOffSlot(slot);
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

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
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
    .toLocaleDateString("en-GB", { weekday: "short" })
}

function formatDayMonthShort(value: string): string {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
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
  workerId,
  workerName,
  workerType,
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

    modalSendTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.modalSendTitle",
      "Send WhatsApp Schedule"
    ),
    resendLatestVersion: safeTranslate(
      translate,
      "scheduler.singleNotify.resendLatestVersion",
      "Resend Latest Version"
    ),
    workerLabel: safeTranslate(translate, "scheduler.singleNotify.workerLabel", "Worker"),
    workerIdLabel: safeTranslate(translate, "scheduler.singleNotify.workerIdLabel", "Worker ID"),
    weekLabel: safeTranslate(translate, "scheduler.singleNotify.weekLabel", "Week"),
    timezoneLabel: safeTranslate(translate, "scheduler.singleNotify.timezoneLabel", "Timezone"),
    timezoneSingapore: safeTranslate(translate, "scheduler.singleNotify.timezoneSingapore", "Asia/Singapore"),

    workerContactTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.workerContactTitle",
      "Worker & Contact"
    ),
    statusLabel: safeTranslate(translate, "scheduler.singleNotify.statusLabel", "Status"),
    resendStatus: safeTranslate(translate, "scheduler.singleNotify.resendStatus", "Resend"),
    activeStatus: safeTranslate(translate, "scheduler.singleNotify.activeStatus", "Active"),
    attemptsLabel: safeTranslate(translate, "scheduler.singleNotify.attemptsLabel", "Attempts"),

    sendScopeTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.sendScopeTitle",
      "Schedule Included in This Message"
    ),
    dayColumn: safeTranslate(translate, "scheduler.singleNotify.dayColumn", "Day"),
    dateColumn: safeTranslate(translate, "scheduler.singleNotify.dateColumn", "Date"),
    scheduleColumn: safeTranslate(translate, "scheduler.singleNotify.scheduleColumn", "Schedule"),
    outletColumn: safeTranslate(translate, "scheduler.singleNotify.outletColumn", "Outlet / Location"),
    statusColumn: safeTranslate(translate, "scheduler.singleNotify.statusColumn", "Status"),
    scheduled: safeTranslate(translate, "scheduler.singleNotify.scheduled", "Scheduled"),

    skippedNotIncludedTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.skippedNotIncludedTitle",
      "Skipped / Not Included"
    ),
    notSelectedReason: safeTranslate(
      translate,
      "scheduler.singleNotify.notSelectedReason",
      "Unticked by supervisor"
    ),
    allDaysIncluded: safeTranslate(
      translate,
      "scheduler.singleNotify.allDaysIncluded",
      "All days are included in this message."
    ),

    whatsappPreviewTitle: safeTranslate(
      translate,
      "scheduler.singleNotify.whatsappPreviewTitle",
      "WhatsApp Message Preview"
    ),
    whatsappPreviewDescription: safeTranslate(
      translate,
      "scheduler.singleNotify.whatsappPreviewDescription",
      "This is exactly how the message will appear to the worker."
    ),
    copyMessage: safeTranslate(translate, "scheduler.singleNotify.copyMessage", "Copy Message"),
    skipThisWorker: safeTranslate(translate, "scheduler.singleNotify.skipThisWorker", "Skip This Worker"),

    acceptAll: safeTranslate(translate, "scheduler.singleNotify.acceptAll", "Accept all"),
    rejectAll: safeTranslate(translate, "scheduler.singleNotify.rejectAll", "Reject all"),
    requestChanges: safeTranslate(translate, "scheduler.singleNotify.requestChanges", "Request changes"),

    offDaysIncluded: safeTranslate(
      translate,
      "scheduler.singleNotify.offDaysIncluded",
      "OFF days are included in the message."
    ),
    updatedShiftHint: safeTranslate(
      translate,
      "scheduler.singleNotify.updatedShiftHint",
      "Updated shifts, if any, will be highlighted with ⚠️ in the preview."
    ),

    previewGreeting: safeTranslate(translate, "scheduler.singleNotify.previewGreeting", "Hi"),
    previewLine1: safeTranslate(
      translate,
      "scheduler.singleNotify.previewLine1",
      "This is your schedule from Infinix Scheduler."
    ),
    previewShiftCountPrefix: safeTranslate(
      translate,
      "scheduler.singleNotify.previewShiftCountPrefix",
      "You are scheduled for"
    ),
    previewShiftCountSuffix: safeTranslate(
      translate,
      "scheduler.singleNotify.previewShiftCountSuffix",
      "shifts this week."
    ),
    previewDetailIntro: safeTranslate(
      translate,
      "scheduler.singleNotify.previewDetailIntro",
      "Below is your detailed schedule for each day:"
    ),
    previewConfirmLine: safeTranslate(
      translate,
      "scheduler.singleNotify.previewConfirmLine",
      "Please confirm your schedule:"
    ),
    dayLabel: safeTranslate(translate, "scheduler.singleNotify.dayLabel", "Day"),

    workerTypeFallback: safeTranslate(
      translate,
      "scheduler.singleNotify.workerTypeFallback",
      "Part Time (PT)"
    ),
    defaultOutletFallback: safeTranslate(
      translate,
      "scheduler.singleNotify.defaultOutletFallback",
      "Default Outlet: Sukiya"
    ),
    lastUpdatedFallback: safeTranslate(
      translate,
      "scheduler.singleNotify.lastUpdatedFallback",
      "Last Updated"
    ),
    lastSentFallback: safeTranslate(
      translate,
      "scheduler.singleNotify.lastSentFallback",
      "Last sent"
    ),

    days: safeTranslate(
      translate,
      "scheduler.singleNotify.days",
      "days"
    ),

    shifts: safeTranslate(
      translate,
      "scheduler.singleNotify.shifts",
      "shifts"
    ),

    previewButtonsNotClickable: safeTranslate(
      translate,
      "scheduler.singleNotify.previewButtonsNotClickable",
      "Preview only — buttons are not clickable here."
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

  const previewDays = groupedDays;

  const selectableDays = previewDays;

  const [selectedDates, setSelectedDates] = useState<Set<string>>(
    () => new Set(selectableDays.map((day) => day.date))
  );

  const selectedCount = selectedDates.size;
  const totalSelectableCount = selectableDays.length;

  const selectedSlots = effectiveSendableSlots.filter((slot) => {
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

  function getFirstName(name: string): string {
    return normalizeText(name).split(/\s+/)[0] || normalizeText(name);
  }

  function getWorkerTypeLabel(value?: string): string {
    const normalized = normalizeText(value).toLowerCase();

    if (
      normalized === "ft" ||
      normalized === "full_time" ||
      normalized === "full-time" ||
      normalized === "full time"
    ) {
      return "Full Time (FT)";
    }

    if (
      normalized === "pt" ||
      normalized === "part_time" ||
      normalized === "part-time" ||
      normalized === "part time"
    ) {
      return "Part Time (PT)";
    }

    return "-";
  }

  function formatTime24h(value: unknown): string {
    const text = normalizeText(value);
    if (!text) return "";

    const match = text.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return text;

    let hour = Number(match[1]);
    const minute = match[2];
    const meridiem = match[3].toUpperCase();

    if (meridiem === "PM" && hour !== 12) hour += 12;
    if (meridiem === "AM" && hour === 12) hour = 0;

    return `${String(hour).padStart(2, "0")}:${minute}`;
  }

  function getPreviewTimeLabel(slot: JobSlot): string {
    const record = toRecord(slot);
    const start = formatTime24h(record["start"]);
    const end = formatTime24h(record["end"]);

    if (!start && !end) return "";
    if (!start || !end) return start || end;

    return `${start}-${end}`;
  }

  function formatPreviewWeekday(value: string): string {
    const text = normalizeText(value).toLowerCase();
    if (!text) return "";
    return text.charAt(0).toUpperCase() + text.slice(1);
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
    ? safeTranslate(translate, "scheduler.singleNotify.resendWhatsapp", "Resend WhatsApp")
    : safeTranslate(translate, "scheduler.singleNotify.sendWhatsapp", "Send WhatsApp");

  const submittingCtaLabel = isResend
    ? safeTranslate(translate, "scheduler.singleNotify.resending", "Resending...")
    : safeTranslate(translate, "scheduler.singleNotify.sending", "Sending...");

  const titleLabel = copy.modalSendTitle;
  const workerInitials = getWorkerInitials(workerName);
  const workerIdDisplay = normalizeText(workerId) || "-";
  const workerTypeLabel = getWorkerTypeLabel(workerType);

  const shiftCount = groupedDays.reduce((total, day) => {
    if (day.state === "off" || day.state === "none") {
      return total;
    }

    return total + day.slots.filter((slot) => !isOffSlot(slot)).length;
  }, 0);

  const backendSkippedRows = normalizedSkippedItems.map((item) => ({
    id: normalizeText(item.slot_id),
    label:
      normalizeText(item.date) ||
      normalizeText(item.slot_id) ||
      "Unknown date",
    reason:
      normalizeText(item.raw_skip_reason) ||
      normalizeText((item as unknown as Record<string, unknown>)["skip_reason"]) ||
      normalizeText((item as unknown as Record<string, unknown>)["blocked_reason"]) ||
      copy.skippedDescription,
  }));

  const untickedRows = groupedDays
    .filter((day) => day.state !== "none" && !selectedDates.has(day.date))
    .map((day) => ({
      id: day.date,
      label: `${day.weekdayShort.charAt(0)}${day.weekdayShort
        .slice(1)
        .toLowerCase()} ${day.dayMonthShort}`,
      reason: copy.notSelectedReason,
    }));

  const displaySkippedRows = [...backendSkippedRows, ...untickedRows];

  const previewWorkerName = normalizeText(workerName).toUpperCase();

  const selectedShiftCount = groupedDays.reduce((total, day) => {
    if (!selectedDates.has(day.date)) return total;
    if (day.state === "off" || day.state === "none") return total;

    return total + day.slots.filter((slot) => !isOffSlot(slot)).length;
  }, 0);
  const whatsappPreviewText = [
    `${copy.previewGreeting} ${previewWorkerName},`,
    "",
    copy.previewLine1,
    "",
    `${copy.previewShiftCountPrefix} ${selectedShiftCount} ${copy.previewShiftCountSuffix}`,
    "",
    copy.previewDetailIntro,
    "",
    ...groupedDays.map((day, index) => {
      const isSelected = selectedDates.has(day.date);
      const weekday = formatPreviewWeekday(day.weekdayShort);

      if (!isSelected) {
        return `${copy.dayLabel} ${index + 1}: ${day.dayMonthShort} (${weekday}) -`;
      }

      if (day.state === "none" || day.slots.length === 0) {
        return `${copy.dayLabel} ${index + 1}: ${day.dayMonthShort} (${weekday}) -`;
      }

      if (day.state === "off") {
        return `${copy.dayLabel} ${index + 1}: ${day.dayMonthShort} (${weekday}) - ${copy.off}`;
      }

      const shiftLines = day.slots
        .filter((slot) => !isOffSlot(slot))
        .map((slot) => {
          const display = getSlotDisplay(slot);

          return `- ${display.outletLabel || "-"} - ${getPreviewTimeLabel(slot) || "-"}`;
        });

      if (!shiftLines.length) {
        return `${copy.dayLabel} ${index + 1}: ${day.dayMonthShort} (${weekday}) -`;
      }

      if (shiftLines.length === 1) {
        return `${copy.dayLabel} ${index + 1}: ${day.dayMonthShort} (${weekday}) ${shiftLines[0].replace(/^- /, "- ")}`;
      }

      return [
        `${copy.dayLabel} ${index + 1}: ${day.dayMonthShort} (${weekday})`,
        ...shiftLines,
      ].join("\n");
    }),
    "",
    copy.previewConfirmLine,
  ].join("\n");

  const notifySummary = buildWorkerWeekNotifySummary(
    groupedDays.flatMap((day) => day.slots)
  );

  const modalRuntimeStatus = notifySummary.status;
  const modalRuntimeStatusTheme =
    NOTIFY_RUNTIME_STATUS_CONFIG[modalRuntimeStatus];

  const notSentDayLabels = notifySummary.notSentDayLabels;

  function handleConfirm() {
    if (isDisabled || isSubmitting) return;

    onConfirm(normalizePhoneOutput(effectivePhone), selectedSlots);
  }


  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/55 px-2 py-2">
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden rounded-none border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.28)] sm:max-h-[94vh] sm:rounded-[18px] xl:max-w-[1480px] 2xl:max-w-[1560px]">
        {/* Header */}
        <div className="border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <h2 className="text-[22px] font-bold tracking-[-0.02em] text-slate-950">
                  {copy.modalSendTitle}
                </h2>

                {isResend ? (
                  <span className="rounded-md border border-orange-200 bg-orange-50 px-3 py-1 text-[12px] font-semibold text-orange-700">
                    {copy.resendLatestVersion}
                  </span>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-5 text-[13px] font-medium text-slate-600">
                <span>
                  {copy.workerLabel}:{" "}
                  <span className="text-slate-900">{workerName}</span>
                </span>

                <span className="text-slate-300">+</span>

                <span>
                  {copy.workerIdLabel}:{" "}
                  <span className="text-slate-900">{workerIdDisplay}</span>
                </span>

                <span className="text-slate-300">+</span>

                <span>
                  {copy.weekLabel}:{" "}
                  <span className="text-slate-900">
                    {scheduleRangeText || "-"}
                  </span>
                </span>

                <span className="text-slate-300">+</span>

                <span>
                  {copy.timezoneLabel}:{" "}
                  <span className="text-slate-900">
                    {copy.timezoneSingapore}
                  </span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label={copy.close}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto px-4 py-4 sm:gap-5 sm:px-6 sm:py-5 xl:grid-cols-[1fr_1fr]">
          {/* Left Column */}
          <div className="space-y-4">
            {/* 1. Worker & Contact */}
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="text-[15px] font-bold text-blue-700">
                1. {copy.workerContactTitle}
              </h3>

              <div className="mt-4 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_210px]">
                <div className="flex min-w-0 items-center gap-4">
                  <div
                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-[24px] font-bold ${avatarToneClass}`}
                  >
                    {workerInitials}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="truncate text-[17px] font-bold text-slate-950">
                        {workerName}
                      </div>

                      <span className="rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
                        {isResend ? copy.resendStatus : copy.activeStatus}
                      </span>
                    </div>

                    <div className="mt-2 text-[13px] font-medium text-slate-600">
                      {workerTypeLabel}
                    </div>

                    <div className="mt-1 text-[13px] font-medium text-slate-600">
                      {copy.lastUpdatedFallback}: n/a
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                  <div className="text-[12px] font-bold text-slate-800">
                    {copy.statusLabel}
                  </div>

                  <div className="mt-2">
                    <span
                      className={[
                        "rounded-md px-2 py-1 text-[11px] font-semibold",
                        modalRuntimeStatusTheme.className,
                      ].join(" ")}
                    >
                      {modalRuntimeStatusTheme.fullLabel}
                    </span>
                  </div>

                  {/* {notSentDayLabels.length > 0 ? (
                    <div className="mt-2 text-[12px] font-medium text-amber-700">
                      Not sent: {notSentDayLabels.join(", ")}
                    </div>
                  ) : null} */}

                  <div className="mt-3 text-[12px] text-slate-500">
                    {copy.lastSentFallback} : n/a
                  </div>

                  <div className="mt-2 text-[12px] text-slate-500">
                    {copy.attemptsLabel}: n/a
                    {/* {isResend ? "2" : "1"} */}
                  </div>
                </div>
              </div>

              <div className="mt-2">
                <label className="block text-[13px] font-bold text-slate-900">
                  {copy.phoneNumberLabel}
                </label>

                <div className="mt-2 flex gap-3">
                  <div className="relative h-10 w-[135px] shrink-0 overflow-hidden rounded-lg border border-slate-300 bg-white">
                    <select
                      value={selectedCountryCode}
                      onChange={(event) =>
                        setSelectedCountryCode(event.target.value)
                      }
                      disabled={isSubmitting}
                      className="h-full w-full appearance-none bg-transparent pl-3 pr-7 text-[13px] font-semibold text-slate-800 outline-none"
                    >
                      {COUNTRY_OPTIONS.map((option) => (
                        <option key={option.code} value={option.code}>
                          {option.flag} {option.code} {option.dialCode}
                        </option>
                      ))}
                    </select>

                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>

                  <input
                    type="tel"
                    inputMode="tel"
                    value={manualPhone}
                    disabled={isSubmitting}
                    onChange={(event) => setManualPhone(event.target.value)}
                    placeholder={copy.manualPhonePlaceholder}
                    className={[
                      "h-10 flex-1 rounded-lg border bg-white px-3 text-[15px] font-medium text-slate-950 outline-none transition placeholder:text-slate-400",
                      showPhoneValidationError
                        ? "border-rose-300 ring-2 ring-rose-100"
                        : "border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100",
                    ].join(" ")}
                  />
                </div>

                <div
                  className={[
                    "mt-2 text-[12px] font-medium",
                    showPhoneValidationError ? "text-rose-600" : "text-blue-700",
                  ].join(" ")}
                >
                  {showPhoneValidationError
                    ? copy.manualPhoneInvalid
                    : copy.phoneEditingHint}
                </div>
              </div>
            </section>

            {/* 2. Schedule Included */}
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[15px] font-bold text-blue-700">
                  2. {copy.sendScopeTitle}
                </h3>

                <span className="rounded-md bg-blue-50 px-3 py-1 text-[12px] font-bold text-blue-700">
                  {groupedDays.length}{" "}
                  {copy.days} • {shiftCount} {copy.shifts}
                </span>
              </div>

              <div className="mt-4 overflow-x-auto rounded-lg border border-slate-100">
                <div className="min-w-[680px]">
                  <div className="grid grid-cols-[42px_120px_130px_1fr_92px] bg-slate-50 px-3 py-2 text-[12px] font-bold text-slate-500">
                    <div>
                      {/* <button
                        type="button"
                        onClick={toggleSelectAll}
                        disabled={isSubmitting}
                        className={[
                          "flex h-4 w-4 items-center justify-center rounded border transition",
                          selectedDates.size === selectableDays.length
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-300 bg-white",
                          isSubmitting ? "opacity-50 cursor-not-allowed" : "hover:border-blue-500",
                        ].join(" ")}
                      >
                        {selectedDates.size === selectableDays.length && (
                          <Check className="h-4 w-4" />
                        )}
                      </button> */}
                      <button
                        type="button"
                        disabled
                        title="Temporarily locked for full-week send"
                        className="flex h-4 w-4 cursor-not-allowed items-center justify-center rounded border border-blue-600 bg-blue-600 text-white opacity-80"
                      ></button>
                    </div>
                    <div>{copy.dateColumn} (Day)</div>
                    <div>{copy.scheduleColumn}</div>
                    <div>{copy.outletColumn}</div>
                    <div>{copy.statusColumn}</div>
                  </div>

                  {groupedDays.map((day) => {
                    const selected = selectedDates.has(day.date);
                    const displaySlots = day.slots.filter((slot) => !isOffSlot(slot));

                    return (
                      // <button
                      //   type="button"
                      //   key={day.date}
                      //   disabled={isSubmitting}
                      //   onClick={() => toggleDate(day.date)}
                      //   className="grid w-full grid-cols-[42px_120px_130px_1fr_92px] items-center border-t border-slate-100 px-3 py-2 text-left text-[13px] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      // >
                      <button
                        type="button"
                        key={day.date}
                        disabled={isSubmitting}
                        onClick={undefined}
                        title="Temporarily locked for full-week send"
                        className="grid w-full cursor-default grid-cols-[42px_120px_130px_1fr_92px] items-center border-t border-slate-100 px-3 py-2 text-left text-[13px]"
                      >
                        <span
                          className={[
                            "mt-[2px] flex h-4 w-4 items-center justify-center rounded border",
                            selected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-300 bg-white",
                          ].join(" ")}
                        >
                          {selected ? <Check className="h-3 w-3" /> : null}
                        </span>

                        <span className="font-semibold text-slate-700">
                          {day.dayMonthShort} ({formatPreviewWeekday(day.weekdayShort)})
                        </span>

                        <span className="space-y-1 font-semibold text-slate-950">
                          {day.state === "off" ? (
                            <div>{copy.off}</div>
                          ) : day.state === "none" ? (
                            <div>-</div>
                          ) : displaySlots.length > 0 ? (
                            displaySlots.map((slot) => (
                              <div key={String(toRecord(slot)["id"] ?? getPreviewTimeLabel(slot))}>
                                {getPreviewTimeLabel(slot) || "-"}
                              </div>
                            ))
                          ) : (
                            <div>-</div>
                          )}
                        </span>

                        <span className="min-w-0 space-y-1 text-slate-700">
                          {day.state === "off" || day.state === "none" ? (
                            <div>-</div>
                          ) : displaySlots.length > 0 ? (
                            displaySlots.map((slot) => {
                              const display = getSlotDisplay(slot);

                              return (
                                <div
                                  key={String(toRecord(slot)["id"] ?? display.outletLabel)}
                                  className="truncate"
                                >
                                  {display.outletLabel || "-"}
                                </div>
                              );
                            })
                          ) : (
                            <div>-</div>
                          )}
                        </span>

                        <span>
                          {!selected ? (
                            <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-500">
                              {copy.notSelected}
                            </span>
                          ) : day.state === "off" ? (
                            <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">
                              {copy.off}
                            </span>
                          ) : day.state === "none" ? (
                            <span className="text-[11px] font-bold text-slate-400">
                              -
                            </span>
                          ) : (
                            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">
                              {copy.scheduled}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 3. Skipped */}
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="text-[15px] font-bold text-blue-700">
                3. {copy.skippedNotIncludedTitle} ({displaySkippedRows.length})
              </h3>

              <div className="mt-4">
                {displaySkippedRows.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {displaySkippedRows.map((item) => (
                      <div
                        key={item.id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] text-amber-800"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />

                        <span className="whitespace-nowrap font-medium">
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-3 text-[13px] font-medium text-emerald-700">
                    <Check className="h-4 w-4" />
                    {copy.allDaysIncluded}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Right Column */}
          <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-bold text-blue-700">
                  4. {copy.whatsappPreviewTitle}
                </h3>

                <div className="mt-1 text-[12px] font-medium text-slate-500">
                  {copy.whatsappPreviewDescription}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(whatsappPreviewText);
                }}
                className="ml-auto inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-[12px] font-semibold text-blue-700 transition hover:bg-blue-100"
              >
                <Copy className="h-4 w-4" />
                {copy.copyMessage}
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-[#efe7db] p-6">
              <div className="flex justify-center">
                <div className="w-full max-w-[560px] rounded-xl bg-white px-5 py-4 shadow-md">
                  <div className="whitespace-pre-wrap text-[15px] font-medium leading-7 text-slate-900">
                    {whatsappPreviewText}
                  </div>

                  <div className="mt-2 text-right text-[11px] text-slate-400">
                    18:05
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-200 pt-3 text-center text-[12px] font-semibold text-green-700">
                    <div className="cursor-not-allowed rounded-lg border border-slate-200 bg-white px-2 py-2 opacity-80">
                      {copy.acceptAll}
                    </div>

                    <div className="cursor-not-allowed rounded-lg border border-slate-200 bg-white px-2 py-2 opacity-80">
                      {copy.rejectAll}
                    </div>

                    <div className="cursor-not-allowed rounded-lg border border-slate-200 bg-white px-2 py-2 opacity-80">
                      {copy.requestChanges}
                    </div>

                  </div>
                  <div className="mt-2 text-center text-[11px] font-medium text-slate-400">
                    {copy.previewButtonsNotClickable}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-lg bg-blue-50 px-4 py-3 text-[13px] font-medium text-slate-700">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />

                <div>
                  <div>{copy.offDaysIncluded}</div>
                  <div>{copy.updatedShiftHint}</div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-[14px] font-semibold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copy.cancel}
          </button>

          <div className="flex items-center gap-3">
            {/* <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-blue-200 bg-white px-5 py-2.5 text-[14px] font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copy.skipThisWorker}
            </button> */}

            <button
              type="button"
              onClick={handleConfirm}
              disabled={isDisabled}
              title={disabledReason ?? undefined}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-[14px] font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <MessageCircleMore className="h-4 w-4" />
              {isSubmitting ? submittingCtaLabel : primaryCtaLabel}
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
    workerId,
    workerName,
    workerType,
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
    workerId ?? "",
    workerName,
    workerType ?? "",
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