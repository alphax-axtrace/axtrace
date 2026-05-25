"use client";

/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/sections/SchedulerNotifyConfirmModal.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Presentational batch notification confirmation modal for Scheduler
   workspace.

   This version keeps the batch contract and confirm behavior unchanged,
   while aligning expanded worker detail panels with the approved
   Single Notify design language:
   - compact collapsed rows
   - expanded two-column layout
   - left: Message Preview
   - right: Weekly Overview

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-30 — Phase 4 (Workspace Refactor: Modal Extraction)
   - ADD: extracted notification confirm modal UI from SchedulerWorkspaceView
   - KEEP: no change to notification workflow or API behavior
   - IMPROVE: reduce workspace file size and isolate modal rendering

   2026-04-06
   - CHANGE: aggregate preview list by worker on the frontend
   - CHANGE: render one worker card per worker instead of one row per slot
   - CHANGE: group schedule lines by date within each worker card
   - CHANGE: render OFF inline within the worker schedule instead of as a separate preview card
   - KEEP: skipped section remains slot-level for now

   2026-04-07
   - REDESIGN: rebuild modal to match Confirm & Notify enterprise preview UI
   - KEEP: existing confirm workflow and modal API unchanged

   2026-04-08 to 2026-04-10
   - KEEP: contract-driven items[] consumption
   - KEEP: already_notified fallback handling
   - KEEP: skipped/missing_phone frontend-only recovery behavior
   - KEEP: no backend contract changes

   2026-04-11
   - ADD: batch notify temporary phone override for missing_phone skipped workers only
   - ADD: local override validation and skipped-to-ready recovery inside batch modal
   - CHANGE: confirm action can pass optional overrides payload without breaking existing no-arg callers
   - KEEP: no backend persistence of phone override; override remains modal-local only

   2026-04-11 (UI ALIGNMENT)
   - CHANGE: compress default batch view to reduce modal height
   - CHANGE: merge already_notified into Not Sending section
   - CHANGE: default all rows to collapsed
   - CHANGE: expanded detail panels now follow Single Notify two-column structure
   - KEEP: existing contract, worker grouping, and confirm payload unchanged

   2026-04-11 (UI POLISH)
   - CHANGE: widen modal moderately for better two-column breathing room
   - CHANGE: center expanded content inside focused inner panel container
   - CHANGE: increase visual hierarchy between primary Message Preview and supporting Weekly Overview
   - CHANGE: make missing_phone feel more actionable and already_notified feel calmer
   - KEEP: all existing logic, grouping, overrides, and confirm payload unchanged

   2026-04-12
   - FIX: make row expansion header-only for both Ready and Not Sending sections
   - FIX: move expanded content outside clickable header to prevent accidental collapse
   - FIX: stabilize worker grouping key so temporary phone override does not remount worker cards
   
   2026-04-13
   - remove usage of rejected/skipped/already_dispatched from display_state
   - derive rejected state from assignment.status
   - derive blocked and already-notified states from blocked_reason
   - restrict drawer UI to Phase 2 display_state model (sendable/pending/accepted)
   - ensure drawer UI consistency with board and notify modal
   
   2026-04-17
   - KEEP: preserve contract-driven items[] consumption
   - KEEP: preserve preview_items / skipped_items fallback handling
   - KEEP: preserve frontend-only missing_phone recovery flow
   - FIX: classify skipped items via resolveSkipReason() instead of relying
          only on display_state
   - KEEP: no UI-level data filtering for empty slot_id / unknown date items
   - KEEP: no backend contract change and no layout change
   - FIX: align workerMap value shape in skippedItems branch with previewItems branch
   - FIX: add missing previewDates and previewAssignmentCount fields to fallback object
   - KEEP: no change to scheduling logic, preview generation, or UI behavior
   - KEEP: maintain backward compatibility with existing DynamoDB and API contracts

   2026-04-18
   ----------------------------------------------------------------------
   - FIX: preserve backend preview_items / skipped_items as modal truth inputs
   - FIX: classify skipped items through resolveSkipReason() instead of relying only on display_state
   - FIX: treat pending / accepted items as already_notified fallback when skip reason is missing
   - FIX: support stable Not Sending grouping for already_notified workers
   - FIX: preserve frontend-only missing_phone recovery behavior without changing modal layout or backend contract
   - KEEP: no contract change
   - KEEP: no layout change
   - KEEP: backward compatibility with existing preview payloads

   2026-04-25
   - Fix UI dispatch preview and notify flow to support missing phone recovery without changing backend contract

   2026-04-30
    - FIX: use allowed_actions as single source for notify eligibility
    - FIX: exclude pending and accepted from Ready to Notify
    - FIX: align preview with backend filtering
    - ADD: proper grouping into Ready and Not Sending

    2026-05-25
    - CHANGE: remove all explicit `any` usage in SchedulerNotifyConfirmModal.tsx
    - CHANGE: replace `(previewResult as any)` with typed runtime extension (`previewRuntimeResult`)
    - CHANGE: introduce `NotifyPreviewRuntimeItem` for safe narrowing of preview_items and skipped_items
    - CHANGE: refactor rawPreviewItems mapping to fully comply with FrontendDispatchItem contract
    - CHANGE: refactor rawSkippedItems mapping to remove spread of unknown fields and enforce strict typing
    - CHANGE: explicitly add required fields (is_off, raw_dispatch_status, etc.) to prevent union type mismatch
    - FIX: eliminate type conflict caused by mixed object shapes in preview/skipped arrays
    - KEEP: existing modal UI, grouping logic, override flow, and confirm payload unchanged
    - RESULT: type-safe preview + skipped pipeline aligned with backend contract without breaking runtime behavior
   ====================================================================== */


import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  Lock,
  MessageCircleMore,
  Phone,
  Search,
  Send,
  X,
  XCircle,
} from "lucide-react";

import SchedulerSearchBar from "@/components/scheduler/ui/SchedulerSearchBar";
import { formatSkipReason } from "@/components/scheduler/workspace/utils/workspaceFormatters";
import type {
  FrontendDispatchAction,
  FrontendDispatchItem,
  FrontendDispatchPreview,
} from "@/components/scheduler/workspace/dispatch/dispatchTypes";

type TranslateFn = (key: string) => string;

type PreviewItem = FrontendDispatchItem;
type SkippedItem = FrontendDispatchItem;

type OverviewDayState =
  | "already_notified"
  | "will_notify"
  | "off"
  | "working"
  | "none";

type WorkerScheduleEntry = {
  date: string;
  restaurantName: string;
  shift: string;
  sortKey: number;
  isOff: boolean;
};

type WorkerOverviewDay = {
  date: string;
  weekdayShort: string;
  dayMonthShort: string;
  state: OverviewDayState;
};

type WorkerPreviewDay = {
  date: string;
  dayLabel: string;
  compactLabel: string;
  entries: WorkerScheduleEntry[];
  state: OverviewDayState;
};

type WorkerPreviewGroup = {
  key: string;
  workerName: string;
  workerPhone: string;
  sendableShiftCount: number;
  sendableDayCount: number;
  alreadyNotifiedCount: number;
  compactDays: string[];
  sendableDays: WorkerPreviewDay[];
  overviewDays: WorkerOverviewDay[];
  messageBody?: string;
};

type NotSendingWorkerGroup = {
  key: string;
  workerName: string;
  workerPhone: string;
  count: number;
  reasons: Record<string, number>;
  previewDays: WorkerPreviewDay[];
  overviewDays: WorkerOverviewDay[];
  alreadyNotifiedCount: number;
};

type CountryOption = {
  code: string;
  label: string;
  dialCode: string;
  minDigits: number;
  maxDigits: number;
  placeholder: string;
};

type PhoneValidationResult = {
  isValid: boolean;
  normalizedPhone: string;
  error: string;
};

type BatchNotifyConfirmPayload = {
  overrides: Record<string, string>;
};

type NotifyPreviewRuntimeItem = {
  worker_id?: unknown;
  worker_name?: unknown;
  worker_phone?: unknown;
  dispatch_status?: unknown;
  display_state?: unknown;
  dates?: unknown;
  allowed_actions?: unknown;
  skip_reason?: unknown;
  message_body?: unknown;
  slot_ids?: unknown;
  assignment_count?: unknown;
  date?: unknown;
  shift?: unknown;
  restaurant_name?: unknown;
};

const WORKER_AVATAR_TONES = [
  "bg-sky-100 text-sky-700",
  "bg-emerald-100 text-emerald-700",
  "bg-violet-100 text-violet-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-cyan-100 text-cyan-700",
  "bg-orange-100 text-orange-700",
  "bg-lime-100 text-lime-700",
] as const;

const COUNTRY_OPTIONS: CountryOption[] = [
  {
    code: "SG",
    label: "SG +65",
    dialCode: "+65",
    minDigits: 8,
    maxDigits: 8,
    placeholder: "81234567",
  },
  {
    code: "MY",
    label: "MY +60",
    dialCode: "+60",
    minDigits: 9,
    maxDigits: 10,
    placeholder: "123456789",
  },
  {
    code: "ID",
    label: "ID +62",
    dialCode: "+62",
    minDigits: 9,
    maxDigits: 12,
    placeholder: "8123456789",
  },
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

function toDateSortKey(value: string): number {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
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
    return value.toUpperCase();
  }

  return parsed
    .toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
    })
    .toUpperCase();
}

function formatCompactDayLabel(value: string, isOff: boolean): string {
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

function splitShiftLine(value: string): {
  title: string;
  timeText: string;
} {
  const raw = normalizeText(value);

  if (!raw) {
    return {
      title: "-",
      timeText: "",
    };
  }

  const timePattern =
    /\b\d{1,2}:\d{2}\s*(?:-|–|—|to)\s*\d{1,2}:\d{2}\b/i;
  const timeMatch = raw.match(timePattern);

  if (!timeMatch || typeof timeMatch.index !== "number") {
    return {
      title: raw,
      timeText: "",
    };
  }

  const startIndex = timeMatch.index;
  const matchedTime = normalizeText(timeMatch[0]).replace(
    /\s*(?:-|—|to)\s*/i,
    "–"
  );
  const beforeTime = raw
    .slice(0, startIndex)
    .trim()
    .replace(/[•·\-–—,\s]+$/, "");

  if (!beforeTime) {
    return {
      title: "",
      timeText: matchedTime,
    };
  }

  return {
    title: beforeTime,
    timeText: matchedTime,
  };
}

function getWorkerInitials(name: string): string {
  const parts = normalizeText(name)
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function getAvatarToneClass(seed: string): string {
  let total = 0;

  for (let index = 0; index < seed.length; index += 1) {
    total += seed.charCodeAt(index);
  }

  return (
    WORKER_AVATAR_TONES[total % WORKER_AVATAR_TONES.length] ??
    WORKER_AVATAR_TONES[0]
  );
}

/* ==========================================================================
   IMPORTANT
   --------------------------------------------------------------------------
   Worker group key MUST remain stable while temporary phone override changes.

   Previous behavior:
   - missing phone worker used name:xxx
   - after entering valid override, recovered item used phone:+65...
   - key changed, row remounted, expanded state/input seemed to disappear

   Minimal fix:
   - prioritize stable worker_name first
   - only fallback to phone when name is unavailable
   ========================================================================== */
function makeWorkerGroupKey(item: PreviewItem | SkippedItem): string {
  const workerName = normalizeText(item.worker_name);
  const workerPhone = normalizeText(item.worker_phone);

  if (workerName) return `name:${workerName}`;
  if (workerPhone) return `phone:${workerPhone}`;

  return `slot:${normalizeText(item.slot_id)}`;
}

function normalizeSkipReason(reason: string): string {
  return normalizeText(reason).toLowerCase().replace(/\s+/g, "_");
}

function isAlreadyNotifiedReason(reason: string): boolean {
  const normalized = normalizeSkipReason(reason);

  return (
    normalized.includes("already_notified") ||
    normalized.includes("alreadynotified") ||
    normalized.includes("already_dispatched") ||
    normalized.includes("alreadydispatched")
  );
}

function isMissingPhoneReason(reason: string): boolean {
  const normalized = normalizeSkipReason(reason);

  return normalized === "missing_phone" || normalized.includes("missing_phone");
}

function isOffValue(value: string): boolean {
  return normalizeText(value).toUpperCase() === "OFF";
}

function getDefaultCountryCode(): string {
  return COUNTRY_OPTIONS[0]?.code ?? "SG";
}

function getCountryOption(code: string): CountryOption {
  return (
    COUNTRY_OPTIONS.find((option) => option.code === code) ??
    COUNTRY_OPTIONS[0]
  );
}

function sanitizePhoneInput(value: string): string {
  return value.replace(/[^\d]/g, "");
}

function validateTemporaryPhone(
  countryCode: string,
  phoneInput: string
): PhoneValidationResult {
  const country = getCountryOption(countryCode);
  const digits = sanitizePhoneInput(phoneInput);

  if (!digits) {
    return {
      isValid: false,
      normalizedPhone: "",
      error: "Phone number is required",
    };
  }

  if (digits.length < country.minDigits || digits.length > country.maxDigits) {
    return {
      isValid: false,
      normalizedPhone: "",
      error: `Enter ${country.minDigits}-${country.maxDigits} digits`,
    };
  }

  return {
    isValid: true,
    normalizedPhone: `${country.dialCode}${digits}`,
    error: "",
  };
}

function resolveBlockedReason(item: FrontendDispatchItem): string {
  return normalizeText(
    (item as { blocked_reason?: string | null }).blocked_reason
  );
}

function resolveSkipReason(item: SkippedItem): string {
  const rawSkipReason = normalizeText(
    (item as { raw_skip_reason?: string | null }).raw_skip_reason
  );
  const skipReason = normalizeText(
    (item as { skip_reason?: string | null }).skip_reason
  );
  const blockedReason = resolveBlockedReason(item);

  if (rawSkipReason) {
    return rawSkipReason;
  }

  if (skipReason) {
    return skipReason;
  }

  if (blockedReason) {
    return blockedReason;
  }

  if (
    item.display_state === "pending" ||
    item.display_state === "accepted"
  ) {
    return "already_notified";
  }

  return "skipped";
}

function getHeaderRange(
  previewItems: PreviewItem[],
  skippedItems: SkippedItem[]
): string {
  const allDates = [...previewItems, ...skippedItems]
    .map((item) => normalizeText(item.date))
    .filter(Boolean)
    .sort((a, b) => toDateSortKey(a) - toDateSortKey(b));

  if (allDates.length === 0) {
    return "";
  }

  return `${formatRangeEdge(allDates[0])} – ${formatRangeEdge(
    allDates[allDates.length - 1]
  )}`;
}

function isSendableItem(item: FrontendDispatchItem): boolean {
  const itemRecord = item as FrontendDispatchItem & {
    allowed_actions?: unknown;
  };

  const allowed = Array.isArray(itemRecord.allowed_actions)
    ? itemRecord.allowed_actions
    : item.display_state === "sendable"
      ? ["notify"] // fallback for old preview
      : [];

  return (
    allowed.includes("notify") &&
    normalizeText(item.shift).toUpperCase() !== "OFF"
  );
}

function isSkippedItem(item: FrontendDispatchItem): boolean {
  const reason = resolveSkipReason(item);
  return Boolean(reason) && item.display_state !== "sendable";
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

function getPreviewDatesFromItem(item: PreviewItem): string[] {
  const previewDates = (item as { _preview_dates?: unknown[] })._preview_dates;

  if (!Array.isArray(previewDates)) {
    return [];
  }

  return Array.from(
    new Set(previewDates.map((value) => normalizeText(value)).filter(Boolean))
  ).sort((a, b) => toDateSortKey(a) - toDateSortKey(b));
}

function getAssignmentCountFromItem(item: PreviewItem): number {
  const raw = (item as { _assignment_count?: number })._assignment_count;
  return typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
}

function parsePreviewMessageEntries(messageBody: string): WorkerScheduleEntry[] {
  const raw = normalizeText(messageBody);

  if (!raw) {
    return [];
  }

  const lines = raw.split(/\r?\n/).map((line) => line.trim());
  const entries: WorkerScheduleEntry[] = [];
  const seen = new Set<string>();

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const headerMatch = line.match(/^\d+\)\s*(\d{4}-\d{2}-\d{2})$/);

    if (!headerMatch) {
      continue;
    }

    const date = normalizeText(headerMatch[1]);
    const locationLine = normalizeText(lines[index + 1] ?? "");
    const timeLine = normalizeText(lines[index + 2] ?? "");

    if (
      !date ||
      !/^location:\s*/i.test(locationLine) ||
      !/^time:\s*/i.test(timeLine)
    ) {
      continue;
    }

    const restaurantName = normalizeText(
      locationLine.replace(/^location:\s*/i, "")
    );
    const timeText = normalizeText(timeLine.replace(/^time:\s*/i, ""));
    const isOff = isOffValue(restaurantName) || isOffValue(timeText);
    const shift = isOff ? "OFF" : timeText;
    const dedupeKey = `${date}__${restaurantName}__${shift}`;

    if (seen.has(dedupeKey)) {
      continue;
    }

    seen.add(dedupeKey);

    entries.push({
      date,
      restaurantName,
      shift,
      sortKey: toDateSortKey(date),
      isOff,
    });
  }

  return entries.sort((a, b) => a.sortKey - b.sortKey);
}

function buildWorkerPreviewGroups(
  previewItems: PreviewItem[],
  skippedItems: SkippedItem[]
): WorkerPreviewGroup[] {
  const workerMap = new Map<
    string,
    {
      key: string;
      workerName: string;
      workerPhone: string;
      sendableByDate: Map<string, WorkerScheduleEntry[]>;
      allEntriesByDate: Map<string, WorkerScheduleEntry[]>;
      overviewByDate: Map<string, OverviewDayState>;
      alreadyNotifiedCount: number;
      messageBody: string;
      previewDates: Set<string>;
      previewAssignmentCount: number;
    }
  >();

  for (const item of previewItems) {
    const key = makeWorkerGroupKey(item);
    const workerName = normalizeText(item.worker_name) || "Unknown worker";
    const workerPhone = normalizeText(item.worker_phone);
    const messageBody = normalizeText(
      (item as { message_body?: string }).message_body
    );
    const previewDates = getPreviewDatesFromItem(item);
    const previewAssignmentCount = getAssignmentCountFromItem(item);
    const parsedEntries = parsePreviewMessageEntries(messageBody);

    const existing = workerMap.get(key) ?? {
      key,
      workerName,
      workerPhone,
      sendableByDate: new Map<string, WorkerScheduleEntry[]>(),
      allEntriesByDate: new Map<string, WorkerScheduleEntry[]>(),
      overviewByDate: new Map<string, OverviewDayState>(),
      alreadyNotifiedCount: 0,
      messageBody: "",
      previewDates: new Set<string>(),
      previewAssignmentCount: 0,
    };

    if (!existing.messageBody && messageBody) {
      existing.messageBody = messageBody;
    }

    for (const previewDate of previewDates) {
      existing.previewDates.add(previewDate);

      const currentState = existing.overviewByDate.get(previewDate);
      if (currentState !== "already_notified") {
        existing.overviewByDate.set(previewDate, "will_notify");
      }
    }

    existing.previewAssignmentCount = Math.max(
      existing.previewAssignmentCount,
      previewAssignmentCount
    );

    if (parsedEntries.length > 0) {
      for (const entry of parsedEntries) {
        const sendableEntries = existing.sendableByDate.get(entry.date) ?? [];
        sendableEntries.push(entry);
        existing.sendableByDate.set(entry.date, sendableEntries);

        const allEntries = existing.allEntriesByDate.get(entry.date) ?? [];
        allEntries.push(entry);
        existing.allEntriesByDate.set(entry.date, allEntries);

        const currentState = existing.overviewByDate.get(entry.date);
        if (currentState !== "already_notified") {
          existing.overviewByDate.set(
            entry.date,
            entry.isOff ? "off" : "will_notify"
          );
        }
      }
    } else {
      const fallbackDate = normalizeText(item.date);
      const fallbackRestaurantName = normalizeText(item.restaurant_name);
      const fallbackShift = normalizeText(item.shift);

      if (fallbackDate && (fallbackRestaurantName || fallbackShift)) {
        const isOff = isOffValue(fallbackShift);

        const fallbackEntry: WorkerScheduleEntry = {
          date: fallbackDate,
          restaurantName: fallbackRestaurantName,
          shift: fallbackShift,
          sortKey: toDateSortKey(fallbackDate),
          isOff,
        };

        const sendableEntries = existing.sendableByDate.get(fallbackDate) ?? [];
        sendableEntries.push(fallbackEntry);
        existing.sendableByDate.set(fallbackDate, sendableEntries);

        const allEntries = existing.allEntriesByDate.get(fallbackDate) ?? [];
        allEntries.push(fallbackEntry);
        existing.allEntriesByDate.set(fallbackDate, allEntries);

        const currentState = existing.overviewByDate.get(fallbackDate);
        if (currentState !== "already_notified") {
          existing.overviewByDate.set(fallbackDate, isOff ? "off" : "will_notify");
        }

        existing.previewDates.add(fallbackDate);
      }
    }

    workerMap.set(key, existing);
  }

  for (const item of skippedItems) {
    const key = makeWorkerGroupKey(item);
    const workerName = normalizeText(item.worker_name) || "Unknown worker";
    const workerPhone = normalizeText(item.worker_phone);
    const date = normalizeText(item.date) || "";
    const shift = normalizeText(item.shift);
    const reason = resolveSkipReason(item);

    const existing = workerMap.get(key) ?? {
      key,
      workerName,
      workerPhone,
      sendableByDate: new Map<string, WorkerScheduleEntry[]>(),
      allEntriesByDate: new Map<string, WorkerScheduleEntry[]>(),
      overviewByDate: new Map<string, OverviewDayState>(),
      alreadyNotifiedCount: 0,
      messageBody: "",
      previewDates: new Set<string>(),
      previewAssignmentCount: 0,
    };

    if (date) {
      const allEntries = existing.allEntriesByDate.get(date) ?? [];
      allEntries.push({
        date,
        restaurantName: normalizeText(item.restaurant_name),
        shift,
        sortKey: toDateSortKey(date),
        isOff: isOffValue(shift),
      });
      existing.allEntriesByDate.set(date, allEntries);
    }

    if (isAlreadyNotifiedReason(reason)) {
      existing.alreadyNotifiedCount += 1;

      if (date) {
        const currentState = existing.overviewByDate.get(date);
        if (currentState !== "will_notify") {
          existing.overviewByDate.set(date, "already_notified");
        }
      }
    } else if (date && isOffValue(shift)) {
      if (!existing.overviewByDate.has(date)) {
        existing.overviewByDate.set(date, "off");
      }
    }

    workerMap.set(key, existing);
  }

  return Array.from(workerMap.values())
    .map((worker) => {
      const sendableDays = Array.from(worker.sendableByDate.entries())
        .sort((a, b) => toDateSortKey(a[0]) - toDateSortKey(b[0]))
        .map(([date, entries]) => {
          const hasWorkingEntry = entries.some((entry) => !entry.isOff);
          const normalizedEntries = hasWorkingEntry
            ? entries.filter((entry) => !entry.isOff)
            : entries;

          const isOffDay =
            normalizedEntries.length > 0 &&
            normalizedEntries.every((entry) => entry.isOff);

          return {
            date,
            dayLabel: formatDayLabel(date),
            compactLabel: formatCompactDayLabel(date, isOffDay),
            entries: normalizedEntries.sort((a, b) => a.sortKey - b.sortKey),
            state: (isOffDay ? "off" : "will_notify") as OverviewDayState,
          };
        });

      const parsedSendableShiftCount = sendableDays.reduce(
        (total, day) =>
          total + day.entries.filter((entry) => !entry.isOff).length,
        0
      );

      const sendableShiftCount =
        parsedSendableShiftCount > 0
          ? parsedSendableShiftCount
          : worker.previewAssignmentCount;

      const compactDays =
        sendableDays.length > 0
          ? sendableDays.map((day) => day.compactLabel)
          : Array.from(worker.previewDates)
            .sort((a, b) => toDateSortKey(a) - toDateSortKey(b))
            .map((date) => formatCompactDayLabel(date, false));

      const knownDates = Array.from(
        new Set([
          ...Array.from(worker.allEntriesByDate.keys()),
          ...Array.from(worker.previewDates),
        ])
      )
        .filter((date) => date && date !== "Unknown date")
        .sort((a, b) => toDateSortKey(a) - toDateSortKey(b));

      const firstKnownDate = knownDates[0] ?? "";

      const weekStart = firstKnownDate
        ? startOfWeekMonday(new Date(firstKnownDate))
        : startOfWeekMonday(new Date());

      const weekDates = Array.from({ length: 7 }, (_, index) =>
        formatIsoDate(addDays(weekStart, index))
      );

      const overviewDays = weekDates.map((date) => {
        const explicitState = worker.overviewByDate.get(date);
        const allEntries = worker.allEntriesByDate.get(date) ?? [];

        let state: OverviewDayState = "none";

        if (explicitState === "already_notified") {
          state = "already_notified";
        } else if (explicitState === "will_notify") {
          state = "will_notify";
        } else if (explicitState === "off") {
          state = "off";
        } else if (allEntries.length > 0) {
          const hasWorkingEntry = allEntries.some((entry) => !entry.isOff);
          const allOff = allEntries.every((entry) => entry.isOff);

          if (allOff) {
            state = "off";
          } else if (hasWorkingEntry) {
            state = "working";
          }
        }

        return {
          date,
          weekdayShort: formatWeekdayShort(date),
          dayMonthShort: formatDayMonthShort(date),
          state,
        };
      });

      return {
        key: worker.key,
        workerName: worker.workerName,
        workerPhone: worker.workerPhone,
        sendableShiftCount,
        sendableDayCount:
          sendableDays.length > 0 ? sendableDays.length : worker.previewDates.size,
        alreadyNotifiedCount: worker.alreadyNotifiedCount,
        compactDays,
        sendableDays,
        overviewDays,
        messageBody: worker.messageBody,
      };
    })
    .filter((worker) => worker.sendableShiftCount > 0)
    .sort((a, b) => a.workerName.localeCompare(b.workerName));
}

function getPrimaryReasonFromReasonMap(reasons: Record<string, number>): string {
  return Object.entries(reasons).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

function isAlreadyNotifiedWorkerGroup(worker: {
  reasons: Record<string, number>;
}): boolean {
  return isAlreadyNotifiedReason(getPrimaryReasonFromReasonMap(worker.reasons));
}

function buildNotSendingWorkerGroups(
  items: SkippedItem[]
): NotSendingWorkerGroup[] {
  const grouped = new Map<
    string,
    {
      key: string;
      workerName: string;
      workerPhone: string;
      count: number;
      reasons: Record<string, number>;
      items: SkippedItem[];
      alreadyNotifiedCount: number;
    }
  >();

  for (const item of items) {
    const key = makeWorkerGroupKey(item);
    const workerName = normalizeText(item.worker_name) || "Unknown worker";
    const workerPhone = normalizeText(item.worker_phone);
    const reason = resolveSkipReason(item);

    const existing = grouped.get(key) ?? {
      key,
      workerName,
      workerPhone,
      count: 0,
      reasons: {},
      items: [],
      alreadyNotifiedCount: 0,
    };

    existing.count += 1;
    existing.reasons[reason] = (existing.reasons[reason] ?? 0) + 1;
    existing.items.push(item);

    if (isAlreadyNotifiedReason(reason)) {
      existing.alreadyNotifiedCount += 1;
    }

    grouped.set(key, existing);
  }

  return Array.from(grouped.values())
    .map((worker) => {
      const itemsByDate = new Map<string, SkippedItem[]>();

      for (const item of worker.items) {
        const date = normalizeText(item.date) || "Unknown date";
        const current = itemsByDate.get(date) ?? [];
        current.push(item);
        itemsByDate.set(date, current);
      }

      const previewDays = Array.from(itemsByDate.entries())
        .sort((a, b) => toDateSortKey(a[0]) - toDateSortKey(b[0]))
        .map(([date, dayItems]) => {
          const entries = dayItems.map((item) => ({
            date,
            restaurantName: normalizeText(item.restaurant_name),
            shift: normalizeText(item.shift),
            sortKey: toDateSortKey(date),
            isOff: isOffValue(normalizeText(item.shift)),
          }));

          const hasWorkingEntry = entries.some((entry) => !entry.isOff);
          const normalizedEntries = hasWorkingEntry
            ? entries.filter((entry) => !entry.isOff)
            : entries;

          const isOffDay =
            normalizedEntries.length > 0 &&
            normalizedEntries.every((entry) => entry.isOff);

          const state: OverviewDayState =
            worker.alreadyNotifiedCount > 0 &&
              dayItems.some((item) =>
                isAlreadyNotifiedReason(resolveSkipReason(item))
              )
              ? "already_notified"
              : isOffDay
                ? "off"
                : "working";

          return {
            date,
            dayLabel: formatDayLabel(date),
            compactLabel: formatCompactDayLabel(date, isOffDay),
            entries: normalizedEntries.sort((a, b) => a.sortKey - b.sortKey),
            state,
          };
        });

      const knownDates = previewDays
        .map((day) => day.date)
        .filter((date) => date !== "Unknown date")
        .sort((a, b) => toDateSortKey(a) - toDateSortKey(b));

      const firstKnownDate = knownDates[0] ?? "";

      const weekStart = firstKnownDate
        ? startOfWeekMonday(new Date(firstKnownDate))
        : startOfWeekMonday(new Date());

      const weekDates = Array.from({ length: 7 }, (_, index) =>
        formatIsoDate(addDays(weekStart, index))
      );

      const previewDayMap = new Map(previewDays.map((day) => [day.date, day]));

      const overviewDays: WorkerOverviewDay[] = weekDates.map((date) => {
        const previewDay = previewDayMap.get(date);
        const state = previewDay?.state ?? "none";

        return {
          date,
          weekdayShort: formatWeekdayShort(date),
          dayMonthShort: formatDayMonthShort(date),
          state,
        };
      });

      return {
        key: worker.key,
        workerName: worker.workerName,
        workerPhone: worker.workerPhone,
        count: worker.count,
        reasons: worker.reasons,
        previewDays,
        overviewDays,
        alreadyNotifiedCount: worker.alreadyNotifiedCount,
      };
    })
    .sort((a, b) => {
      const aAlreadyNotified = isAlreadyNotifiedWorkerGroup(a);
      const bAlreadyNotified = isAlreadyNotifiedWorkerGroup(b);

      if (aAlreadyNotified !== bAlreadyNotified) {
        return aAlreadyNotified ? 1 : -1;
      }

      return a.workerName.localeCompare(b.workerName);
    });
}

function getWorkerSearchText(worker: WorkerPreviewGroup): string {
  const parts: string[] = [
    worker.workerName,
    worker.workerPhone,
    String(worker.sendableShiftCount),
    String(worker.alreadyNotifiedCount),
  ];

  for (const day of worker.sendableDays) {
    parts.push(day.dayLabel);
    parts.push(day.compactLabel);

    for (const entry of day.entries) {
      parts.push(entry.restaurantName);
      parts.push(entry.shift);
    }
  }

  return parts.join(" ").toLowerCase();
}

function getNotSendingSearchText(worker: NotSendingWorkerGroup): string {
  const parts: string[] = [
    worker.workerName,
    worker.workerPhone,
    String(worker.count),
    ...Object.keys(worker.reasons),
  ];

  for (const day of worker.previewDays) {
    parts.push(day.dayLabel);
    parts.push(day.compactLabel);

    for (const entry of day.entries) {
      parts.push(entry.restaurantName);
      parts.push(entry.shift);
    }
  }

  return parts.join(" ").toLowerCase();
}

function OverviewTiles(props: {
  days: WorkerOverviewDay[];
  copy: {
    off: string;
    willNotify: string;
    alreadyNotified: string;
    workingDay: string;
    noShift: string;
  };
}) {
  const { days, copy } = props;

  return (
    <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {days.map((day) => {
        const tileTone =
          day.state === "will_notify"
            ? "border-amber-300 bg-amber-50"
            : day.state === "off"
              ? "border-rose-200 bg-rose-50"
              : day.state === "already_notified"
                ? "border-slate-200 bg-white"
                : day.state === "working"
                  ? "border-slate-200 bg-white"
                  : "border-slate-200 bg-slate-50";

        return (
          <div
            key={day.date}
            className={`flex min-h-[96px] flex-col items-center rounded-[12px] border px-2 py-2 text-center ${tileTone}`}
          >
            <div className="text-[11px] font-semibold tracking-[0.02em] text-slate-900">
              {day.weekdayShort}
            </div>

            <div className="mt-2">
              {day.state === "will_notify" ? (
                <Send className="mx-auto h-4.5 w-4.5 text-amber-600" />
              ) : day.state === "off" ? (
                <XCircle className="mx-auto h-4.5 w-4.5 text-rose-600" />
              ) : day.state === "already_notified" ? (
                <Check className="mx-auto h-4.5 w-4.5 text-emerald-600" />
              ) : day.state === "working" ? (
                <Check className="mx-auto h-4.5 w-4.5 text-emerald-600" />
              ) : (
                <AlertTriangle className="mx-auto h-4.5 w-4.5 text-slate-400" />
              )}
            </div>

            <div className="mt-auto">
              <div
                className={`text-[11px] font-semibold ${day.state === "will_notify"
                  ? "text-amber-700"
                  : day.state === "off"
                    ? "text-rose-700"
                    : day.state === "none"
                      ? "text-slate-400"
                      : "text-slate-500"
                  }`}
              >
                {day.dayMonthShort}
              </div>

              <div
                className={`mt-0.5 text-[10px] font-medium ${day.state === "will_notify"
                  ? "text-amber-700"
                  : day.state === "off"
                    ? "text-rose-600"
                    : day.state === "none"
                      ? "text-slate-400"
                      : day.state === "already_notified"
                        ? "text-slate-500"
                        : "text-slate-500"
                  }`}
              >
                {day.state === "will_notify"
                  ? copy.willNotify
                  : day.state === "off"
                    ? copy.off
                    : day.state === "already_notified"
                      ? copy.alreadyNotified
                      : day.state === "none"
                        ? copy.noShift
                        : copy.workingDay}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MessagePreviewPanel(props: {
  title: string;
  description: string;
  previewDays: WorkerPreviewDay[];
  messageBody?: string;
  emptyText: string;
  copy: {
    willNotify: string;
    off: string;
    workingDay: string;
    alreadyNotified: string;
  };
}) {
  const { title, description, previewDays, messageBody, emptyText, copy } = props;

  const normalizedMessageBody = normalizeText(messageBody);

  return (
    <div className="flex min-h-0 flex-col rounded-[18px] border border-emerald-200/70 bg-white p-3.5 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50">
          <MessageCircleMore className="h-4 w-4 text-emerald-600" />
        </div>

        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-slate-900">{title}</div>
          <div className="mt-0.5 text-[12px] text-slate-500">{description}</div>
        </div>
      </div>

      <div className="mt-3 min-h-0 flex-1 rounded-[16px] border border-emerald-100 bg-emerald-50/40 p-2.5">
        {previewDays.length > 0 ? (
          <div className="space-y-2">
            {previewDays.map((day, index) => {
              const previewBadgeText =
                day.state === "already_notified"
                  ? copy.alreadyNotified
                  : day.state === "will_notify"
                    ? copy.willNotify
                    : day.state === "off"
                      ? copy.off
                      : copy.workingDay;

              const previewBadgeClass =
                day.state === "already_notified"
                  ? "bg-slate-100 text-slate-700"
                  : day.state === "will_notify"
                    ? "bg-amber-100 text-amber-800"
                    : day.state === "off"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-emerald-100 text-emerald-700";

              return (
                <div key={day.date}>
                  <div className="rounded-[12px] border border-white/80 bg-white px-2.5 py-2 shadow-[0_4px_14px_rgba(15,23,42,0.03)]">
                    <div className="flex items-start gap-2">
                      <div
                        className={[
                          "mt-0.5 flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-md",
                          day.state === "already_notified"
                            ? "bg-slate-100"
                            : day.state === "will_notify"
                              ? "bg-amber-100"
                              : day.state === "off"
                                ? "bg-rose-100"
                                : "bg-emerald-100",
                        ].join(" ")}
                      >
                        {day.state === "already_notified" ? (
                          <Check className="h-3 w-3 text-slate-700" />
                        ) : day.state === "will_notify" ? (
                          <Send className="h-3 w-3 text-amber-700" />
                        ) : day.state === "off" ? (
                          <XCircle className="h-3 w-3 text-rose-700" />
                        ) : (
                          <Check className="h-3 w-3 text-emerald-700" />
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
                            {day.entries
                              .filter((entry) => !entry.isOff)
                              .map((entry, entryIndex) => {
                                const parsed = splitShiftLine(entry.shift);

                                return (
                                  <div
                                    key={`${day.date}-${entry.restaurantName}-${entryIndex}`}
                                    className="flex flex-wrap items-center gap-1"
                                  >
                                    <div className="min-w-0 text-[11px] font-semibold text-slate-900">
                                      {entry.restaurantName || "-"}
                                    </div>

                                    {parsed.timeText ? (
                                      <span className="inline-flex items-center rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-700">
                                        {parsed.timeText}
                                      </span>
                                    ) : null}

                                    {parsed.title ? (
                                      <span className="text-[10px] text-slate-500">
                                        {parsed.title}
                                      </span>
                                    ) : null}
                                  </div>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {index < previewDays.length - 1 ? (
                    <div className="mt-2 border-t border-slate-200" />
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : normalizedMessageBody ? (
          <div className="rounded-[14px] border border-white/80 bg-white p-3 shadow-[0_4px_14px_rgba(15,23,42,0.03)]">
            <div className="whitespace-pre-wrap text-[12px] leading-5 text-slate-700">
              {normalizedMessageBody}
            </div>
          </div>
        ) : (
          <div className="rounded-[14px] border border-white/80 bg-white p-3">
            <div className="text-[12px] font-medium text-slate-500">
              {emptyText}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ExpandedWorkerPanels(props: {
  left: React.ReactNode;
  right: React.ReactNode;
}) {
  const { left, right } = props;

  return (
    <div className="mt-3 rounded-[20px] border border-slate-200 bg-gradient-to-b from-slate-50 to-white px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:px-4 sm:py-4">
      <div className="mx-auto grid min-h-0 max-w-[1220px] gap-3 xl:grid-cols-[minmax(0,1.18fr)_minmax(360px,0.92fr)] xl:items-start">
        {left}
        {right}
      </div>
    </div>
  );
}

function scrollWorkerCardIntoCenter(element: HTMLDivElement | null) {
  if (!element) return;

  const scrollContainer = element.closest(".scheduler-notify-modal-scroll");
  if (!(scrollContainer instanceof HTMLElement)) {
    element.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "nearest",
    });
    return;
  }

  const containerRect = scrollContainer.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();

  const currentScrollTop = scrollContainer.scrollTop;
  const elementOffsetTop =
    elementRect.top - containerRect.top + currentScrollTop;

  const targetScrollTop =
    elementOffsetTop -
    scrollContainer.clientHeight / 2 +
    elementRect.height / 2;

  scrollContainer.scrollTo({
    top: Math.max(targetScrollTop, 0),
    behavior: "smooth",
  });
}

function CompactReadyWorkerRow(props: {
  worker: WorkerPreviewGroup;
  isExpanded: boolean;
  onToggle: () => void;
  validOverrideMap: Record<string, string>;
  headerRangeText: string;
  copy: {
    noPhone: string;
    sendableShiftSingular: string;
    sendableShiftPlural: string;
    alreadyNotified: string;
    hide: string;
    expand: string;
    messagePreviewTitle: string;
    messagePreviewDescription: string;
    weeklyOverviewTitle: string;
    weeklyOverviewDescription: string;
    willNotify: string;
    off: string;
    workingDay: string;
    noShift: string;
    noPendingItems: string;
  };
}) {
  const {
    worker,
    isExpanded,
    onToggle,
    validOverrideMap,
    headerRangeText,
    copy,
  } = props;

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isExpanded) return;

    const frame = window.requestAnimationFrame(() => {
      scrollWorkerCardIntoCenter(containerRef.current);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isExpanded]);

  const avatarToneClass = getAvatarToneClass(worker.key);
  const visibleSummaryDays = worker.compactDays.slice(0, 4);
  const remainingDaysCount = Math.max(worker.compactDays.length - 4, 0);
  const hasTemporaryOverride =
    normalizeText(validOverrideMap[worker.key]).length > 0;

  return (
    <div
      ref={containerRef}
      className={[
        "overflow-hidden rounded-[16px] border bg-white transition-all",
        isExpanded
          ? "border-emerald-200 shadow-[0_14px_36px_rgba(15,23,42,0.08)]"
          : "border-slate-200",
      ].join(" ")}
    >
      <div
        onClick={onToggle}
        className="cursor-pointer px-3 py-2.5 sm:px-4 sm:py-3"
      >
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold ${avatarToneClass}`}
            >
              {getWorkerInitials(worker.workerName)}
            </div>

            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold text-slate-900">
                {worker.workerName}
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Phone className="h-3 w-3" />
                <span>{worker.workerPhone || copy.noPhone}</span>

                {hasTemporaryOverride ? (
                  <span className="inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-[9px] font-semibold text-sky-700">
                    Override
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-2xl bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
              {worker.sendableShiftCount}{" "}
              {worker.sendableShiftCount === 1
                ? copy.sendableShiftSingular
                : copy.sendableShiftPlural}
            </span>

            {worker.alreadyNotifiedCount > 0 ? (
              <span className="inline-flex items-center rounded-2xl bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                {worker.alreadyNotifiedCount} {copy.alreadyNotified}
              </span>
            ) : null}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggle();
              }}
              className={[
                "inline-flex items-center gap-1.5 rounded-2xl border px-2.5 py-1 text-[10px] font-semibold transition",
                isExpanded
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/60"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              <span>{isExpanded ? copy.hide : copy.expand}</span>
              {isExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {visibleSummaryDays.map((dayLabel) => (
            <span
              key={`${worker.key}-${dayLabel}`}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.01em] text-slate-500"
            >
              {dayLabel}
            </span>
          ))}

          {remainingDaysCount > 0 ? (
            <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] font-semibold text-slate-500">
              +{remainingDaysCount}
            </span>
          ) : null}
        </div>
      </div>

      {isExpanded ? (
        <div className="px-3 pb-3 sm:px-4 sm:pb-4">
          <ExpandedWorkerPanels
            left={
              <MessagePreviewPanel
                title={copy.messagePreviewTitle}
                description={copy.messagePreviewDescription}
                previewDays={worker.sendableDays}
                messageBody={worker.messageBody}
                emptyText={copy.noPendingItems}
                copy={copy}
              />
            }
            right={
              <div className="flex min-h-0 flex-col rounded-[18px] border border-slate-200 bg-white p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-slate-900">
                      {copy.weeklyOverviewTitle}
                    </div>
                    <div className="mt-0.5 text-[12px] text-slate-500">
                      {copy.weeklyOverviewDescription}
                    </div>
                  </div>

                  {headerRangeText ? (
                    <div className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-500 sm:inline-flex">
                      {headerRangeText}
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
                    <Check className="h-3.5 w-3.5 text-slate-500" />
                    <span>{copy.alreadyNotified}</span>
                  </div>

                  <div className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-slate-400" />
                    <span>{copy.noShift}</span>
                  </div>
                </div>

                <OverviewTiles days={worker.overviewDays} copy={copy} />
              </div>
            }
          />
        </div>
      ) : null}
    </div>
  );
}

function CompactNotSendingWorkerRow(props: {
  worker: NotSendingWorkerGroup;
  isExpanded: boolean;
  onToggle: () => void;
  headerRangeText: string;
  copy: {
    noPhone: string;
    temporaryOnly: string;
    phoneNumber: string;
    addTemporaryPhone: string;
    missingPhone: string;
    missingPhoneLabel: string;
    alreadyNotifiedLabel: string;
    alreadyNotifiedPreviewDescription: string;
    blockedPreviewDescription: string;
    noSchedulePreview: string;
    validTemporaryPhone: string;
    recoveredToReady: string;
    hide: string;
    expand: string;
    off: string;
    alreadyNotified: string;
    willNotify: string;
    workingDay: string;
    noShift: string;
    assignmentSkipped: string;
    assignmentsSkipped: string;
    messagePreviewTitle: string;
    weeklyOverviewTitle: string;
    weeklyOverviewDescription: string;
  };
  overrideCountryByWorker: Record<string, string>;
  overridePhoneInputByWorker: Record<string, string>;
  onOverrideCountryChange: (workerKey: string, countryCode: string) => void;
  onOverridePhoneChange: (workerKey: string, value: string) => void;
}) {
  const {
    worker,
    isExpanded,
    onToggle,
    headerRangeText,
    copy,
    overrideCountryByWorker,
    overridePhoneInputByWorker,
    onOverrideCountryChange,
    onOverridePhoneChange,
  } = props;

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isExpanded) return;

    const frame = window.requestAnimationFrame(() => {
      scrollWorkerCardIntoCenter(containerRef.current);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isExpanded]);

  const primaryReasonEntry = Object.entries(worker.reasons).sort(
    (a, b) => b[1] - a[1]
  )[0];

  const primaryReason: string = primaryReasonEntry?.[0] ?? "";

  const isMissingPhoneWorker = isMissingPhoneReason(primaryReason);
  const isAlreadyNotifiedWorker = isAlreadyNotifiedReason(primaryReason);

  const selectedCountryCode: string =
    overrideCountryByWorker[worker.key] ?? getDefaultCountryCode();
  const selectedCountry = getCountryOption(selectedCountryCode);
  const phoneInput: string = overridePhoneInputByWorker[worker.key] ?? "";
  const phoneValidation = validateTemporaryPhone(selectedCountryCode, phoneInput);
  const hasInput = normalizeText(phoneInput).length > 0;
  const canRecover = isMissingPhoneWorker && phoneValidation.isValid;

  const avatarToneClass = isAlreadyNotifiedWorker
    ? "bg-slate-100 text-slate-700"
    : "bg-amber-100 text-amber-700";

  const visibleSummaryDays = worker.previewDays
    .map((day) => day.compactLabel)
    .slice(0, 4);
  const remainingDaysCount = Math.max(worker.previewDays.length - 4, 0);

  const primaryReasonLabel = isMissingPhoneWorker
    ? copy.missingPhoneLabel
    : isAlreadyNotifiedWorker
      ? copy.alreadyNotifiedLabel
      : formatSkipReason(primaryReason);

  const reasonBadgeClass = isMissingPhoneWorker
    ? "bg-amber-100 text-amber-800"
    : isAlreadyNotifiedWorker
      ? "bg-slate-100 text-slate-700"
      : "bg-amber-100 text-amber-800";

  return (
    <div
      ref={containerRef}
      className={[
        "overflow-hidden rounded-[16px] border bg-white transition-all",
        isExpanded
          ? isMissingPhoneWorker
            ? "border-amber-200 shadow-[0_14px_36px_rgba(15,23,42,0.08)]"
            : "border-slate-200 shadow-[0_12px_28px_rgba(15,23,42,0.05)]"
          : "border-slate-200",
        isAlreadyNotifiedWorker ? "bg-slate-50/40" : "bg-white",
      ].join(" ")}
    >
      <div
        onClick={onToggle}
        className="cursor-pointer px-3 py-2.5 sm:px-4 sm:py-3"
      >
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold ${avatarToneClass}`}
            >
              {getWorkerInitials(worker.workerName)}
            </div>

            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold text-slate-900">
                {worker.workerName}
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Phone className="h-3 w-3" />
                <span>{worker.workerPhone || copy.noPhone}</span>

                {isMissingPhoneWorker ? (
                  <span className="inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-[9px] font-semibold text-sky-700">
                    {copy.temporaryOnly}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-2xl px-2.5 py-1 text-[10px] font-semibold ${reasonBadgeClass}`}
            >
              {primaryReasonLabel}
            </span>

            <span className="inline-flex items-center rounded-2xl bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
              {worker.count}{" "}
              {worker.count === 1
                ? copy.assignmentSkipped
                : copy.assignmentsSkipped}
            </span>

            {canRecover ? (
              <span className="inline-flex items-center rounded-2xl bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                {copy.recoveredToReady}
              </span>
            ) : null}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggle();
              }}
              className={[
                "inline-flex items-center gap-1.5 rounded-2xl border px-2.5 py-1 text-[10px] font-semibold transition",
                isExpanded
                  ? isMissingPhoneWorker
                    ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100/70"
                    : "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200/70"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              <span>{isExpanded ? copy.hide : copy.expand}</span>
              {isExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {visibleSummaryDays.map((dayLabel) => (
            <span
              key={`${worker.key}-${dayLabel}`}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.01em] text-slate-500"
            >
              {dayLabel}
            </span>
          ))}

          {remainingDaysCount > 0 ? (
            <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] font-semibold text-slate-500">
              +{remainingDaysCount}
            </span>
          ) : null}
        </div>
      </div>

      {isExpanded ? (
        <div className="px-3 pb-3 sm:px-4 sm:pb-4">
          {isMissingPhoneWorker ? (
            <div
              className="mt-3 rounded-[18px] border border-amber-200 bg-gradient-to-b from-amber-50 to-white px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onFocus={(e) => e.stopPropagation()}
            >
              <div className="mx-auto max-w-[1220px]">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 shadow-sm">
                    <Phone className="h-3.5 w-3.5 text-amber-700" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-amber-900">
                      {copy.addTemporaryPhone}
                    </div>

                    <div className="mt-2.5 rounded-2xl border border-amber-200 bg-white px-3 py-3 shadow-[0_8px_24px_rgba(245,158,11,0.08)]">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-[13px] font-semibold text-slate-900">
                          {copy.phoneNumber}
                        </div>
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          {copy.temporaryOnly}
                        </span>
                      </div>

                      <div className="mt-2">
                        <label className="block">
                          <div className="flex h-10 overflow-hidden rounded-2xl border border-slate-200 bg-white focus-within:border-sky-300 focus-within:ring-2 focus-within:ring-sky-100">
                            <div className="relative w-[96px] shrink-0 border-r border-slate-200 bg-slate-50">
                              <select
                                value={selectedCountryCode}
                                onClick={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                                onChange={(event) =>
                                  onOverrideCountryChange(
                                    worker.key,
                                    event.target.value
                                  )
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
                              inputMode="numeric"
                              value={phoneInput}
                              placeholder={selectedCountry.placeholder}
                              onClick={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                              onChange={(event) =>
                                onOverridePhoneChange(
                                  worker.key,
                                  event.target.value
                                )
                              }
                              className="h-full w-full bg-white px-3 text-[13px] text-slate-900 outline-none placeholder:text-slate-400"
                            />
                          </div>
                        </label>
                      </div>

                      <div className="mt-1.5 text-[11px]">
                        {hasInput ? (
                          phoneValidation.isValid ? (
                            <span className="font-medium text-emerald-700">
                              {copy.validTemporaryPhone}
                            </span>
                          ) : (
                            <span className="font-medium text-rose-600">
                              {phoneValidation.error}
                            </span>
                          )
                        ) : (
                          <span className="font-medium text-slate-500">
                            {copy.missingPhone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <ExpandedWorkerPanels
            left={
              <MessagePreviewPanel
                title={copy.messagePreviewTitle}
                description={
                  isAlreadyNotifiedWorker
                    ? copy.alreadyNotifiedPreviewDescription
                    : copy.blockedPreviewDescription
                }
                emptyText={copy.noSchedulePreview}
                previewDays={worker.previewDays}
                copy={copy}
              />
            }
            right={
              <div className="flex min-h-0 flex-col rounded-[18px] border border-slate-200 bg-white p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-slate-900">
                      {copy.weeklyOverviewTitle}
                    </div>
                    <div className="mt-0.5 text-[12px] text-slate-500">
                      {copy.weeklyOverviewDescription}
                    </div>
                  </div>

                  {headerRangeText ? (
                    <div className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-500 sm:inline-flex">
                      {headerRangeText}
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
                    <Send className="h-3.5 w-3.5 text-amber-600" />
                    <span>{copy.willNotify}</span>
                  </div>

                  <div className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-slate-400" />
                    <span>{copy.noShift}</span>
                  </div>
                </div>

                <OverviewTiles days={worker.overviewDays} copy={copy} />
              </div>
            }
          />
        </div>
      ) : null}
    </div>
  );
}

function SchedulerNotifyConfirmModalContent(props: {
  previewResult: FrontendDispatchPreview | null;
  sendLoading: boolean;
  noSendableItems: boolean;
  secondaryButtonClass: string;
  successButtonClass: string;
  disabledButtonClass: string;
  t: TranslateFn;
  onClose: () => void;
  onConfirm: (payload?: BatchNotifyConfirmPayload) => void;
}) {
  const {
    previewResult,
    sendLoading,
    secondaryButtonClass,
    successButtonClass,
    disabledButtonClass,
    t,
    onClose,
    onConfirm,
  } = props;

  const [searchText, setSearchText] = useState("");
  const previewRuntimeResult = previewResult as FrontendDispatchPreview & {
    preview_items?: unknown;
    skipped_items?: unknown;
  };

  const [expandedReadyWorkers, setExpandedReadyWorkers] = useState<
    Record<string, boolean>
  >({});
  const [expandedNotSendingWorkers, setExpandedNotSendingWorkers] = useState<
    Record<string, boolean>
  >({});
  const [overrideCountryByWorker, setOverrideCountryByWorker] = useState<
    Record<string, string>
  >({});
  const [overridePhoneInputByWorker, setOverridePhoneInputByWorker] = useState<
    Record<string, string>
  >({});

  const rawPreviewItems: PreviewItem[] = Array.isArray(
    previewRuntimeResult.preview_items
  )
    ? previewRuntimeResult.preview_items.map((item) => {
      const i = item as NotifyPreviewRuntimeItem;

      const normalizedDispatchStatus = normalizeText(
        i.dispatch_status
      ).toLowerCase();

      const normalizedDisplayState = normalizeText(
        i.display_state
      ).toLowerCase();

      const displayState: FrontendDispatchItem["display_state"] =
        normalizedDisplayState === "pending"
          ? "pending"
          : normalizedDisplayState === "accepted"
            ? "accepted"
            : normalizedDisplayState === "sendable"
              ? "sendable"
              : normalizedDispatchStatus === "pending"
                ? "pending"
                : normalizedDispatchStatus === "accepted"
                  ? "accepted"
                  : "sendable";

      return {
        slot_id: "",
        worker_id: normalizeText(i.worker_id),
        worker_name: normalizeText(i.worker_name) || "Unknown worker",
        worker_phone: normalizeText(i.worker_phone),
        restaurant_id: "",
        restaurant_name: "",
        date: Array.isArray(i.dates) ? normalizeText(i.dates[0]) : "",
        shift: "",
        status: "ASSIGNED",
        is_off: false,
        display_state: displayState,
        dispatch_status: normalizedDispatchStatus || "",
        raw_dispatch_status: normalizedDispatchStatus || "",
        allowed_actions: Array.isArray(i.allowed_actions)
          ? i.allowed_actions.filter(
            (action): action is FrontendDispatchAction => action === "notify"
          )
          : displayState === "sendable"
            ? ["notify"]
            : [],
        response_status: "",
        worker_response: "",
        skip_reason: normalizeText(i.skip_reason),
        raw_skip_reason: normalizeText(i.skip_reason),
        message_body: normalizeText(i.message_body),
        _preview_dates: Array.isArray(i.dates)
          ? i.dates.map((value) => normalizeText(value)).filter(Boolean)
          : [],
        _preview_slot_ids: Array.isArray(i.slot_ids)
          ? i.slot_ids.map((value) => normalizeText(value)).filter(Boolean)
          : [],
        _assignment_count: Number(i.assignment_count || 0),
      };
    })
    : Array.isArray(previewResult?.items)
      ? previewResult.items.filter((item) => isSendableItem(item))
      : [];

  const rawSkippedItems: SkippedItem[] = Array.isArray(
    previewRuntimeResult.skipped_items
  )
    ? [
      ...previewRuntimeResult.skipped_items.map((item) => {
        const i = item as NotifyPreviewRuntimeItem;

        return {
          slot_id: "",
          worker_id: normalizeText(i.worker_id),
          worker_name: normalizeText(i.worker_name) || "Unknown worker",
          worker_phone: normalizeText(i.worker_phone),
          restaurant_id: "",
          restaurant_name: normalizeText(i.restaurant_name),
          date: normalizeText(i.date),
          shift: normalizeText(i.shift),
          source_pk: undefined,
          source_sk: undefined,
          is_off: normalizeText(i.shift).toUpperCase() === "OFF",
          raw_dispatch_status: normalizeText(i.dispatch_status),
          raw_worker_response: "",
          raw_response_status: "",
          raw_skip_reason: normalizeText(i.skip_reason),
          display_state: "sendable" as FrontendDispatchItem["display_state"],
          attempt_count: undefined,
          latest_attempt_no: undefined,
          blocked_reason: normalizeText(i.skip_reason),
          allowed_actions: [],
        };
      }),
      ...rawPreviewItems
        .filter((item) => item.display_state !== "sendable")
        .map((item) => ({
          ...item,
          raw_skip_reason: resolveSkipReason(item),
        })),
    ]
    : Array.isArray(previewResult?.items)
      ? previewResult.items.filter((item) => isSkippedItem(item))
      : [];

  const hasValidDate = (item: FrontendDispatchItem): boolean => {
    return Boolean(item.date && item.date.trim());
  };

  const basePreviewItems: PreviewItem[] = rawPreviewItems.filter(hasValidDate);

  const baseSkippedItems: SkippedItem[] = rawSkippedItems.filter(hasValidDate);

  const missingPhoneWorkerKeySet = useMemo(() => {
    const next = new Set<string>();

    for (const item of baseSkippedItems) {
      const reason = resolveSkipReason(item);

      if (isMissingPhoneReason(reason)) {
        next.add(makeWorkerGroupKey(item));
      }
    }

    return next;
  }, [baseSkippedItems]);

  const validOverrideMap = useMemo(() => {
    const next: Record<string, string> = {};

    for (const workerKey of Array.from(missingPhoneWorkerKeySet)) {
      const countryCode =
        overrideCountryByWorker[workerKey] ?? getDefaultCountryCode();
      const phoneInput = overridePhoneInputByWorker[workerKey] ?? "";
      const validation = validateTemporaryPhone(countryCode, phoneInput);

      if (validation.isValid) {
        next[workerKey] = validation.normalizedPhone;
      }
    }

    return next;
  }, [
    missingPhoneWorkerKeySet,
    overrideCountryByWorker,
    overridePhoneInputByWorker,
  ]);

  const recoveredSkippedItems = useMemo(() => {
    return baseSkippedItems
      .filter((item) => {
        const reason = resolveSkipReason(item);
        const workerKey = makeWorkerGroupKey(item);

        return (
          isMissingPhoneReason(reason) &&
          normalizeText(validOverrideMap[workerKey]).length > 0
        );
      })
      .map((item) => {
        const workerKey = makeWorkerGroupKey(item);
        const overridePhone = validOverrideMap[workerKey] ?? "";

        return {
          ...item,
          worker_phone: overridePhone,
          display_state: "sendable" as FrontendDispatchItem["display_state"],
          allowed_actions: ["notify" as FrontendDispatchAction],
          skip_reason: "",
          raw_skip_reason: "",
        };
      });
  }, [baseSkippedItems, validOverrideMap]);

  const effectivePreviewItems: PreviewItem[] = useMemo(
    () =>
      [...basePreviewItems, ...recoveredSkippedItems].filter((item) => {
        return isSendableItem(item);
      }),
    [basePreviewItems, recoveredSkippedItems]
  );

  const effectiveSkippedItems: SkippedItem[] = useMemo(
    () =>
      baseSkippedItems.filter((item) => {
        const reason = resolveSkipReason(item);
        const workerKey = makeWorkerGroupKey(item);

        if (isMissingPhoneReason(reason)) {
          return normalizeText(validOverrideMap[workerKey]).length === 0;
        }

        return true;
      }),
    [baseSkippedItems, validOverrideMap]
  );

  const readyWorkers = useMemo(
    () => buildWorkerPreviewGroups(effectivePreviewItems, effectiveSkippedItems),
    [effectivePreviewItems, effectiveSkippedItems]
  );

  const notSendingWorkers = useMemo(
    () => buildNotSendingWorkerGroups(effectiveSkippedItems),
    [effectiveSkippedItems]
  );

  const filteredReadyWorkers = useMemo(() => {
    const query = normalizeText(searchText).toLowerCase();

    if (!query) {
      return readyWorkers;
    }

    return readyWorkers.filter((worker) =>
      getWorkerSearchText(worker).includes(query)
    );
  }, [searchText, readyWorkers]);

  const filteredNotSendingWorkers = useMemo(() => {
    const query = normalizeText(searchText).toLowerCase();

    if (!query) {
      return notSendingWorkers;
    }

    return notSendingWorkers.filter((worker) =>
      getNotSendingSearchText(worker).includes(query)
    );
  }, [searchText, notSendingWorkers]);

  const readyCount = readyWorkers.length;

  const notSendingCount = notSendingWorkers.length;

  const totalCount = new Set([
    ...readyWorkers.map((worker) => worker.key),
    ...notSendingWorkers.map((worker) => worker.key),
  ]).size;

  const totalSendableShifts = readyWorkers.reduce(
    (total, worker) => total + worker.sendableShiftCount,
    0
  );

  const effectiveNoSendableItems = effectivePreviewItems.length === 0;
  const headerRangeText = getHeaderRange(
    effectivePreviewItems,
    effectiveSkippedItems
  );
  const isSearchActive = normalizeText(searchText).length > 0;
  const noVisibleResults =
    filteredReadyWorkers.length === 0 &&
    filteredNotSendingWorkers.length === 0;

  const copy = useMemo(
    () => ({
      title: t("scheduler.confirmNotify"),
      subtitle: t("scheduler.workspace.notify.description"),

      infoPrefix: safeTranslate(
        t,
        "scheduler.workspace.notify.infoPrefix",
        "This batch will send"
      ),
      infoSuffix: safeTranslate(
        t,
        "scheduler.workspace.notify.infoSuffix",
        "using sendable shifts only."
      ),
      workersLabel: safeTranslate(
        t,
        "scheduler.workspace.notify.workersLabel",
        "workers"
      ),
      shiftsLabel: safeTranslate(
        t,
        "scheduler.workspace.notify.shiftsLabel",
        "shifts"
      ),

      previewInfo: safeTranslate(
        t,
        "scheduler.workspace.notify.sendableOnlyInfo",
        "Preview shows only sendable shifts. Already notified shifts are not included."
      ),

      searchPlaceholder: t("scheduler.filters.searchWorker"),

      expandAll: safeTranslate(
        t,
        "scheduler.workspace.notify.expandAll",
        "Expand all"
      ),
      collapseAll: safeTranslate(
        t,
        "scheduler.workspace.notify.collapseAll",
        "Collapse all"
      ),

      readyToNotify: safeTranslate(
        t,
        "scheduler.workspace.notify.readyToNotify",
        "Ready to Notify"
      ),
      readyToNotifyDescription: safeTranslate(
        t,
        "scheduler.workspace.notify.readyToNotifyDescription",
        "These workers have sendable WhatsApp schedule items in this batch."
      ),

      notSending: safeTranslate(
        t,
        "scheduler.workspace.notify.notSending",
        "Not Sending"
      ),
      notSendingDescription: safeTranslate(
        t,
        "scheduler.workspace.notify.notSendingDescription",
        "These workers will not receive WhatsApp messages in this send."
      ),

      noReadyRecipients: safeTranslate(
        t,
        "scheduler.workspace.notify.noReadyRecipients",
        "No ready recipients yet."
      ),
      noReadyRecipientsHint: safeTranslate(
        t,
        "scheduler.workspace.notify.noReadyRecipientsHint",
        "Review Not Sending workers below."
      ),

      sendableShiftSingular: safeTranslate(
        t,
        "scheduler.workspace.notify.sendableShiftSingular",
        "Sendable Shift"
      ),
      sendableShiftPlural: safeTranslate(
        t,
        "scheduler.workspace.notify.sendableShiftPlural",
        "Sendable Shifts"
      ),

      weeklyOverviewTitle: safeTranslate(
        t,
        "scheduler.singleNotify.weeklyOverviewTitle",
        "Weekly Overview"
      ),
      weeklyOverviewDescription: safeTranslate(
        t,
        "scheduler.singleNotify.weeklyOverviewDescription",
        "A quick view of the worker's full week for reference."
      ),
      messagePreviewTitle: safeTranslate(
        t,
        "scheduler.singleNotify.messagePreviewTitle",
        "Message Preview"
      ),
      messagePreviewDescription: safeTranslate(
        t,
        "scheduler.singleNotify.messagePreviewDescription",
        "Only pending shifts for this send action are shown below."
      ),

      alreadyNotified: safeTranslate(
        t,
        "scheduler.workspace.notify.sent",
        "Already notified"
      ),
      willNotify: safeTranslate(
        t,
        "scheduler.singleNotify.willSend",
        "Will send"
      ),
      off: t("scheduler.boardUI.off"),
      workingDay: safeTranslate(
        t,
        "scheduler.singleNotify.workingDay",
        "Working Day"
      ),
      noShift: safeTranslate(
        t,
        "scheduler.singleNotify.noShift",
        "No shift"
      ),

      hide: safeTranslate(t, "scheduler.workspace.notify.hide", "Hide"),
      expand: safeTranslate(t, "scheduler.workspace.notify.expand", "Expand"),

      noPhone: t("scheduler.workspace.notify.noPhone"),

      assignmentsSkipped: safeTranslate(
        t,
        "scheduler.workspace.notify.assignmentsSkipped",
        "assignments skipped"
      ),
      assignmentSkipped: safeTranslate(
        t,
        "scheduler.workspace.notify.assignmentSkipped",
        "assignment skipped"
      ),

      warning: t("scheduler.workspace.notify.warning"),
      cancel: t("scheduler.admin.cancel"),
      sending: t("scheduler.status.sending"),
      none: t("scheduler.workspace.notify.none"),

      sendNotificationSingular: safeTranslate(
        t,
        "scheduler.workspace.notify.sendNotificationSingular",
        "Notification"
      ),
      sendNotificationPlural: safeTranslate(
        t,
        "scheduler.workspace.notify.sendNotificationPlural",
        "Notifications"
      ),

      noMatchingWorkers: safeTranslate(
        t,
        "scheduler.workspace.notify.noMatchingWorkers",
        "No matching workers found"
      ),
      noMatchingWorkersHint: safeTranslate(
        t,
        "scheduler.workspace.notify.noMatchingWorkersHint",
        "Try another name, phone number, restaurant, or shift keyword."
      ),

      phoneNumber: safeTranslate(
        t,
        "scheduler.workspace.notify.phoneNumber",
        "Phone Number"
      ),
      temporaryOnly: safeTranslate(
        t,
        "scheduler.workspace.notify.temporaryOnly",
        "Temporary only"
      ),
      addTemporaryPhone: safeTranslate(
        t,
        "scheduler.workspace.notify.addTemporaryPhone",
        "Add temporary phone to recover this worker into Ready"
      ),
      missingPhone: safeTranslate(
        t,
        "scheduler.workspace.notify.missingPhone",
        "Missing phone"
      ),
      validTemporaryPhone: safeTranslate(
        t,
        "scheduler.workspace.notify.validTemporaryPhone",
        "Valid temporary phone. This worker is now included in Ready."
      ),
      recoveredToReady: safeTranslate(
        t,
        "scheduler.workspace.notify.recoveredToReady",
        "Recovered to Ready"
      ),

      noPendingItems: safeTranslate(
        t,
        "scheduler.singleNotify.noPendingItems",
        "No pending schedule items to send. This worker has already been notified or has no new sendable shifts."
      ),

      missingPhoneLabel: safeTranslate(
        t,
        "scheduler.workspace.notify.missingPhoneLabel",
        "Missing phone"
      ),

      alreadyNotifiedLabel: safeTranslate(
        t,
        "scheduler.workspace.notify.alreadyNotifiedLabel",
        "Already notified"
      ),

      alreadyNotifiedPreviewDescription: safeTranslate(
        t,
        "scheduler.workspace.notify.alreadyNotifiedPreviewDescription",
        "This worker already received these WhatsApp schedule items."
      ),

      blockedPreviewDescription: safeTranslate(
        t,
        "scheduler.workspace.notify.blockedPreviewDescription",
        "These schedule items are blocked from sending until the phone number is added."
      ),

      noSchedulePreview: safeTranslate(
        t,
        "scheduler.workspace.notify.noSchedulePreview",
        "No schedule preview available."
      ),

      noBlockedWorkers: safeTranslate(
        t,
        "scheduler.workspace.notify.noBlockedWorkers",
        "No blocked workers"
      ),

      noBlockedWorkersHint: safeTranslate(
        t,
        "scheduler.workspace.notify.noBlockedWorkersHint",
        "Everyone in this batch is ready to send."
      ),
    }),
    [t]
  );

  function handleSearchChange(value: string) {
    setSearchText(value);
  }

  function handleSearchReset() {
    setSearchText("");
  }

  function expandAllWorkers() {
    const nextReady: Record<string, boolean> = {};
    const nextNotSending: Record<string, boolean> = {};

    for (const worker of filteredReadyWorkers) {
      nextReady[worker.key] = true;
    }

    for (const worker of filteredNotSendingWorkers) {
      nextNotSending[worker.key] = true;
    }

    setExpandedReadyWorkers(nextReady);
    setExpandedNotSendingWorkers(nextNotSending);
  }

  function collapseAllWorkers() {
    const nextReady: Record<string, boolean> = {};
    const nextNotSending: Record<string, boolean> = {};

    for (const worker of filteredReadyWorkers) {
      nextReady[worker.key] = false;
    }

    for (const worker of filteredNotSendingWorkers) {
      nextNotSending[worker.key] = false;
    }

    setExpandedReadyWorkers(nextReady);
    setExpandedNotSendingWorkers(nextNotSending);
  }

  function handleOverrideCountryChange(workerKey: string, countryCode: string) {
    setOverrideCountryByWorker((current) => ({
      ...current,
      [workerKey]: countryCode,
    }));
  }

  function handleOverridePhoneChange(workerKey: string, value: string) {
    setOverridePhoneInputByWorker((current) => ({
      ...current,
      [workerKey]: sanitizePhoneInput(value),
    }));
  }

  function handleConfirmClick() {
    onConfirm({
      overrides: validOverrideMap,
    });
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 px-2 py-2 sm:px-3 sm:py-3">
      <div className="flex max-h-[92vh] w-full max-w-[1360px] flex-col overflow-hidden rounded-[24px] border border-slate-200 bg-[#fbfbfc] shadow-[0_24px_72px_rgba(15,23,42,0.18)]">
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
              disabled={sendLoading}
              aria-label="Close"
              className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid gap-2.5 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
            <div className="rounded-[16px] border border-emerald-200 bg-white px-3 py-2.5">
              <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-700">
                    <Info className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                    <span>
                      {copy.infoPrefix}{" "}
                      <span className="font-semibold text-emerald-700">
                        {readyCount} {copy.workersLabel}
                      </span>{" "}
                      /{" "}
                      <span className="font-semibold text-emerald-700">
                        {totalSendableShifts} {copy.shiftsLabel}
                      </span>{" "}
                      {copy.infoSuffix}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-2xl bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                    {readyCount} {copy.readyToNotify}
                  </span>

                  <span className="inline-flex items-center rounded-2xl bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
                    {notSendingCount} {copy.notSending}
                  </span>

                  <span className="inline-flex items-center rounded-2xl bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                    {totalCount} {copy.workersLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-[16px] border border-sky-200 bg-sky-50 px-3 py-2.5">
              <div className="flex items-center gap-2 text-[11px] text-slate-700">
                <Info className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                <span>{copy.previewInfo}</span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
            <SchedulerSearchBar
              value={searchText}
              onChange={handleSearchChange}
              onReset={handleSearchReset}
              placeholder={copy.searchPlaceholder}
              wrapperClassName="w-full xl:max-w-[560px]"
              inputClassName="h-10 rounded-2xl border-slate-200 bg-white text-[13px] text-slate-700 placeholder:text-slate-400"
            />

            <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold text-sky-600">
              <button
                type="button"
                onClick={expandAllWorkers}
                className="transition hover:text-sky-700"
              >
                {copy.expandAll}
              </button>
              <button
                type="button"
                onClick={collapseAllWorkers}
                className="transition hover:text-sky-700"
              >
                {copy.collapseAll}
              </button>
              {headerRangeText ? (
                <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  {headerRangeText}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="scheduler-notify-modal-scroll overflow-y-auto px-4 py-3 sm:px-6 sm:py-4">
          {noVisibleResults ? (
            <div className="rounded-[14px] border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm">
                <Search className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-3 text-[13px] font-semibold text-slate-700">
                {copy.noMatchingWorkers}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {copy.noMatchingWorkersHint}
              </div>
            </div>
          ) : (
            <>
              <div className="rounded-[18px] border border-emerald-200/70 bg-gradient-to-b from-emerald-50/70 to-white px-3 py-3 sm:px-4">
                <div className="flex items-start gap-2">
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                  </div>

                  <div>
                    <div className="text-[15px] font-semibold text-slate-900">
                      {copy.readyToNotify} ({filteredReadyWorkers.length})
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {copy.readyToNotifyDescription}
                    </div>
                  </div>
                </div>

                {filteredReadyWorkers.length > 0 ? (
                  <div className="mt-3 space-y-2.5">
                    {filteredReadyWorkers.map((worker) => (
                      <CompactReadyWorkerRow
                        key={worker.key}
                        worker={worker}
                        isExpanded={expandedReadyWorkers[worker.key] ?? false}
                        onToggle={() =>
                          setExpandedReadyWorkers((current) => ({
                            ...current,
                            [worker.key]: !current[worker.key],
                          }))
                        }
                        validOverrideMap={validOverrideMap}
                        headerRangeText={headerRangeText}
                        copy={copy}
                      />
                    ))}
                  </div>
                ) : !isSearchActive ? (
                  <div className="mt-3 rounded-[14px] border border-slate-200 bg-white px-3 py-3">
                    <div className="text-[12px] font-semibold text-slate-700">
                      {copy.noReadyRecipients}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {copy.noReadyRecipientsHint}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="mt-4 rounded-[18px] border border-slate-200 bg-white px-3 py-3 sm:px-4">
                <div className="flex items-start gap-2">
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-50">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                  </div>

                  <div>
                    <div className="text-[15px] font-semibold text-slate-900">
                      {copy.notSending} ({filteredNotSendingWorkers.length})
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {copy.notSendingDescription}
                    </div>
                  </div>
                </div>

                {filteredNotSendingWorkers.length > 0 ? (
                  <div className="mt-3 space-y-2.5">
                    {filteredNotSendingWorkers.map((worker) => (
                      <CompactNotSendingWorkerRow
                        key={worker.key}
                        worker={worker}
                        isExpanded={
                          expandedNotSendingWorkers[worker.key] ?? false
                        }
                        onToggle={() =>
                          setExpandedNotSendingWorkers((current) => ({
                            ...current,
                            [worker.key]: !current[worker.key],
                          }))
                        }
                        headerRangeText={headerRangeText}
                        copy={copy}
                        overrideCountryByWorker={overrideCountryByWorker}
                        overridePhoneInputByWorker={overridePhoneInputByWorker}
                        onOverrideCountryChange={handleOverrideCountryChange}
                        onOverridePhoneChange={handleOverridePhoneChange}
                      />
                    ))}
                  </div>
                ) : !isSearchActive ? (
                  <div className="mt-3 rounded-[14px] border border-slate-200 bg-slate-50 px-3 py-3">
                    <div className="text-[12px] font-semibold text-slate-700">
                      {copy.noBlockedWorkers}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {copy.noBlockedWorkersHint}
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          )}

          <div className="mt-3 rounded-[14px] border border-amber-200 bg-amber-50 px-3 py-2.5">
            <div className="flex items-center gap-2 text-[11px] font-medium text-amber-900">
              <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>{copy.warning}</span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white px-4 py-2.5 sm:px-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-h-[16px] text-[10px] font-medium text-slate-500">
              {effectiveNoSendableItems
                ? copy.none
                : `${readyCount} ${readyCount === 1
                  ? copy.sendNotificationSingular
                  : copy.sendNotificationPlural
                }`}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={onClose}
                disabled={sendLoading}
              >
                {copy.cancel}
              </button>

              <button
                type="button"
                className={
                  sendLoading || effectiveNoSendableItems
                    ? disabledButtonClass
                    : successButtonClass
                }
                onClick={handleConfirmClick}
                disabled={sendLoading || effectiveNoSendableItems}
              >
                <MessageCircleMore className="h-4 w-4" />
                {sendLoading
                  ? copy.sending
                  : effectiveNoSendableItems
                    ? copy.none
                    : `Send ${readyCount} ${readyCount === 1
                      ? copy.sendNotificationSingular
                      : copy.sendNotificationPlural
                    }`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SchedulerNotifyConfirmModal(props: {
  open: boolean;
  previewResult: FrontendDispatchPreview | null;
  sendLoading: boolean;
  noSendableItems: boolean;
  secondaryButtonClass: string;
  successButtonClass: string;
  disabledButtonClass: string;
  t: TranslateFn;
  onClose: () => void;
  onConfirm: (payload?: BatchNotifyConfirmPayload) => void;
}) {
  const { open, previewResult } = props;

  if (!open || !previewResult) {
    return null;
  }

  const itemCount = Array.isArray(previewResult.items)
    ? previewResult.items.length
    : 0;

  const modalResetKey = [
    previewResult.mode ?? "preview",
    previewResult.total_assignments ?? 0,
    previewResult.ready_to_send ?? 0,
    previewResult.skipped ?? 0,
    itemCount,
  ].join("::");

  return (
    <SchedulerNotifyConfirmModalContent
      key={modalResetKey}
      {...props}
      previewResult={previewResult}
    />
  );
}