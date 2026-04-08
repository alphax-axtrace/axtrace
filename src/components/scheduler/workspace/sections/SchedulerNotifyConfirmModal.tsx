"use client";

/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/sections/SchedulerNotifyConfirmModal.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Presentational notification confirmation modal for Scheduler workspace.
   Keeps preview and confirm-send rendering separate from workspace logic.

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

   2026-04-06 (append)
   - IMPROVE: align notify confirm modal with scheduler workspace operational UI
   - IMPROVE: replace inline search input with shared SchedulerSearchBar
   - IMPROVE: add expand all and collapse all controls for worker cards
   - IMPROVE: keep modal compact and scan-friendly for multi-worker preview

   2026-04-07
   - REDESIGN: rebuild modal to match Confirm & Notify enterprise preview UI
   - ADD: top stat cards for ready, skipped, total, and issues
   - ADD: compact worker rows with summary pills and inline expand control
   - ADD: expanded weekly schedule section with schedule cards
   - ADD: client-side pagination footer for worker preview list
   - FIX: repair full modal JSX structure after broken pasted version
   - FIX: align pagination display with safe page size logic
   - FIX: add missing Search icon import for empty-state rendering
   - KEEP: existing confirm workflow and modal API unchanged

   2026-04-08
   - REDESIGN: align batch notify modal to approved sendable-first batch confirmation UI
   - ADD: worker-level sendable and already-notified summary pills
   - ADD: expanded worker panel with sendable shifts list and weekly overview
   - ADD: weekly overview semantic states derived from preview and skipped items
   - KEEP: existing props contract and modal trigger behavior unchanged
   - FIX: treat skipped_items with missing skip_reason as already_notified in batch notify modal
   - FIX: prevent missing skip_reason rows from being misclassified as skipped days in weekly overview
   - KEEP: existing modal API contract and frontend-only patch approach
   - FIX: exclude already_notified assignments from Skipped Workers section in batch notify modal
   - FIX: keep missing skip_reason rows as already_notified fallback for frontend preview
   - KEEP: true worker-level skips such as missing_phone visible in skipped workers list
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Info,
  Lock,
  MessageCircleMore,
  Phone,
  Search,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";

import SchedulerSearchBar from "@/components/scheduler/ui/SchedulerSearchBar";
import { formatSkipReason } from "@/components/scheduler/workspace/utils/workspaceFormatters";
import type { WhatsAppDispatchPreviewResponse } from "@/components/scheduler/workspace/api/schedulerWorkspaceApi";

type TranslateFn = (key: string) => string;

type PreviewItem = NonNullable<
  WhatsAppDispatchPreviewResponse["preview_items"]
>[number];

type SkippedItem = NonNullable<
  WhatsAppDispatchPreviewResponse["skipped_items"]
>[number];

type OverviewDayState =
  | "already_notified"
  | "will_notify"
  | "off"
  | "skipped"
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
};

type SkippedWorkerGroup = {
  key: string;
  workerName: string;
  workerPhone: string;
  count: number;
  reasons: Record<string, number>;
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
    month: "short",
    day: "numeric",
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

function makeWorkerGroupKey(item: PreviewItem | SkippedItem): string {
  const workerPhone = normalizeText(item.worker_phone);
  const workerName = normalizeText(item.worker_name);

  if (workerPhone) return `phone:${workerPhone}`;
  if (workerName) return `name:${workerName}`;

  return `slot:${normalizeText(item.slot_id)}`;
}

function normalizeSkipReason(reason: string): string {
  return normalizeText(reason).toLowerCase().replace(/\s+/g, "_");
}

function isAlreadyNotifiedReason(reason: string): boolean {
  const normalized = normalizeSkipReason(reason);
  return (
    normalized.includes("already_notified") ||
    normalized.includes("already-notified") ||
    normalized.includes("alreadynotified")
  );
}

function isOffValue(value: string): boolean {
  return normalizeText(value).toUpperCase() === "OFF";
}

function groupSkippedItems(items: SkippedItem[]): SkippedWorkerGroup[] {
  const map = new Map<string, SkippedWorkerGroup>();

  for (const item of items) {
    let reason = normalizeText(item.skip_reason);

    // ------------------------------------------------------------------
    // FRONTEND PATCH
    // ------------------------------------------------------------------
    // Some skipped_items currently arrive without skip_reason, but observed
    // data shows these rows are already-notified / already-dispatched items.
    // Those rows should contribute to worker summary + weekly overview,
    // but should NOT appear in the Skipped Workers section.
    // ------------------------------------------------------------------
    if (!reason) {
      reason = "already_notified";
    }

    if (isAlreadyNotifiedReason(reason)) {
      continue;
    }

    const key = makeWorkerGroupKey(item);
    const workerName = normalizeText(item.worker_name) || "Unknown worker";
    const workerPhone = normalizeText(item.worker_phone);

    const existing = map.get(key) ?? {
      key,
      workerName,
      workerPhone,
      count: 0,
      reasons: {},
    };

    existing.count += 1;
    existing.reasons[reason] = (existing.reasons[reason] ?? 0) + 1;

    map.set(key, existing);
  }

  return Array.from(map.values()).sort((a, b) =>
    a.workerName.localeCompare(b.workerName)
  );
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
      overviewByDate: Map<string, OverviewDayState>;
      alreadyNotifiedCount: number;
    }
  >();

  for (const item of previewItems) {
    const key = makeWorkerGroupKey(item);
    const workerName = normalizeText(item.worker_name) || "Unknown worker";
    const workerPhone = normalizeText(item.worker_phone);
    const date = normalizeText(item.date) || "Unknown date";
    const restaurantName = normalizeText(item.restaurant_name);
    const shift = normalizeText(item.shift);
    const isOff = isOffValue(shift);

    const existing = workerMap.get(key) ?? {
      key,
      workerName,
      workerPhone,
      sendableByDate: new Map<string, WorkerScheduleEntry[]>(),
      overviewByDate: new Map<string, OverviewDayState>(),
      alreadyNotifiedCount: 0,
    };

    const currentEntries = existing.sendableByDate.get(date) ?? [];
    currentEntries.push({
      date,
      restaurantName,
      shift,
      sortKey: toDateSortKey(date),
      isOff,
    });
    existing.sendableByDate.set(date, currentEntries);

    const currentState = existing.overviewByDate.get(date);
    if (currentState !== "already_notified") {
      existing.overviewByDate.set(date, isOff ? "off" : "will_notify");
    }

    workerMap.set(key, existing);
  }

  for (const item of skippedItems) {
    const key = makeWorkerGroupKey(item);
    const workerName = normalizeText(item.worker_name) || "Unknown worker";
    const workerPhone = normalizeText(item.worker_phone);
    const date = normalizeText(item.date) || "";
    const shift = normalizeText(item.shift);

    let reason = normalizeText(item.skip_reason);

    const existing = workerMap.get(key) ?? {
      key,
      workerName,
      workerPhone,
      sendableByDate: new Map<string, WorkerScheduleEntry[]>(),
      overviewByDate: new Map<string, OverviewDayState>(),
      alreadyNotifiedCount: 0,
    };

    // ------------------------------------------------------------------
    // FRONTEND PATCH
    // ------------------------------------------------------------------
    // Some skipped_items currently arrive without skip_reason, but based on
    // observed preview contract these rows represent already-dispatched /
    // already-notified assignments for an otherwise valid worker.
    //
    // Until backend returns an explicit skip_reason for every skipped item,
    // treat missing skip_reason as already_notified so batch UI does not
    // incorrectly classify them as skipped workers / skipped days.
    // ------------------------------------------------------------------
    if (!reason) {
      reason = "already_notified";
    }

    if (isAlreadyNotifiedReason(reason)) {
      existing.alreadyNotifiedCount += 1;

      if (date) {
        existing.overviewByDate.set(date, "already_notified");
      }
    } else if (date) {
      const state = isOffValue(shift) ? "off" : "skipped";

      if (!existing.overviewByDate.has(date)) {
        existing.overviewByDate.set(date, state);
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
          };
        });

      const sendableShiftCount = sendableDays.reduce(
        (total, day) => total + day.entries.filter((entry) => !entry.isOff).length,
        0
      );

      const compactDays = sendableDays.map((day) => day.compactLabel);

      const overviewDays = Array.from(worker.overviewByDate.entries())
        .sort((a, b) => toDateSortKey(a[0]) - toDateSortKey(b[0]))
        .map(([date, state]) => ({
          date,
          weekdayShort: formatWeekdayShort(date),
          dayMonthShort: formatDayMonthShort(date),
          state,
        }));

      return {
        key: worker.key,
        workerName: worker.workerName,
        workerPhone: worker.workerPhone,
        sendableShiftCount,
        sendableDayCount: sendableDays.length,
        alreadyNotifiedCount: worker.alreadyNotifiedCount,
        compactDays,
        sendableDays,
        overviewDays,
      };
    })
    .filter(
      (worker) =>
        worker.sendableShiftCount > 0 || worker.alreadyNotifiedCount > 0
    )
    .sort((a, b) => a.workerName.localeCompare(b.workerName));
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

function getCurrentPageItems<T>(
  items: T[],
  page: number,
  pageSize: number
): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

function buildPerPageOptions(total: number): number[] {
  const defaults = [10, 20, 50];
  const filtered = defaults.filter((value) => value < total);

  if (!filtered.includes(10)) {
    filtered.unshift(10);
  }

  return Array.from(
    new Set([...filtered, total > 0 ? Math.min(total, 50) : 10])
  )
    .filter((value) => value > 0)
    .sort((a, b) => a - b);
}

function StatCard(props: {
  label: string;
  value: number;
  tone: "ready" | "skipped" | "total";
}) {
  const toneClasses =
    props.tone === "ready"
      ? "border-emerald-200 bg-emerald-50 text-emerald-600"
      : props.tone === "skipped"
        ? "border-amber-200 bg-amber-50 text-amber-600"
        : "border-sky-200 bg-sky-50 text-sky-600";

  return (
    <div
      className={`flex h-[78px] min-w-[94px] flex-col justify-center rounded-2xl border px-4 ${toneClasses}`}
    >
      <div className="text-[11px] font-bold uppercase tracking-[0.12em]">
        {props.label}
      </div>
      <div className="mt-1 text-[20px] font-bold leading-none">
        {props.value}
      </div>
    </div>
  );
}

export default function SchedulerNotifyConfirmModal(props: {
  open: boolean;
  previewResult: WhatsAppDispatchPreviewResponse | null;
  sendLoading: boolean;
  noSendableItems: boolean;
  secondaryButtonClass: string;
  successButtonClass: string;
  disabledButtonClass: string;
  t: TranslateFn;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const {
    open,
    previewResult,
    sendLoading,
    noSendableItems,
    secondaryButtonClass,
    successButtonClass,
    disabledButtonClass,
    t,
    onClose,
    onConfirm,
  } = props;

  useEffect(() => {
    if (!previewResult) return;

    console.log("[Batch Notify] preview_items", previewResult.preview_items);
    console.log("[Batch Notify] skipped_items", previewResult.skipped_items);
  }, [previewResult]);

  const [searchText, setSearchText] = useState("");
  const [expandedWorkers, setExpandedWorkers] = useState<Record<string, boolean>>(
    {}
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const previewItems = useMemo(
    () =>
      Array.isArray(previewResult?.preview_items) ? previewResult.preview_items : [],
    [previewResult?.preview_items]
  );

  const skippedItems = useMemo(
    () =>
      Array.isArray(previewResult?.skipped_items) ? previewResult.skipped_items : [],
    [previewResult?.skipped_items]
  );

  const workerGroups = useMemo(
    () => buildWorkerPreviewGroups(previewItems, skippedItems),
    [previewItems, skippedItems]
  );

  const filteredWorkerGroups = useMemo(() => {
    const query = normalizeText(searchText).toLowerCase();

    if (!query) {
      return workerGroups;
    }

    return workerGroups.filter((worker) =>
      getWorkerSearchText(worker).includes(query)
    );
  }, [searchText, workerGroups]);

  const groupedSkippedWorkers = useMemo(
    () => groupSkippedItems(skippedItems),
    [skippedItems]
  );

  const perPageOptions = useMemo(
    () => buildPerPageOptions(filteredWorkerGroups.length),
    [filteredWorkerGroups.length]
  );

  const safePageSize = perPageOptions.includes(pageSize)
    ? pageSize
    : perPageOptions[0] ?? 10;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredWorkerGroups.length / safePageSize)
  );

  const pagedWorkerGroups = useMemo(
    () => getCurrentPageItems(filteredWorkerGroups, currentPage, safePageSize),
    [filteredWorkerGroups, currentPage, safePageSize]
  );

  const readyCount = workerGroups.length;
  const skippedCount = groupedSkippedWorkers.length;
  const totalCount = new Set([
    ...workerGroups.map((worker) => worker.key),
    ...groupedSkippedWorkers.map((worker) => worker.key),
  ]).size;

  const headerRangeText = getHeaderRange(previewItems, skippedItems);

  const copy = useMemo(
    () => ({
      title: safeTranslate(
        t,
        "scheduler.workspace.notify.confirmTitle",
        "Batch Notify"
      ),
      subtitle: safeTranslate(
        t,
        "scheduler.workspace.notify.confirmSubtitle",
        "You are about to notify workers."
      ),
      statReady: safeTranslate(
        t,
        "scheduler.workspace.notify.ready",
        "Ready"
      ),
      statSkipped: safeTranslate(
        t,
        "scheduler.workspace.notify.skipped",
        "Skipped"
      ),
      statTotal: safeTranslate(
        t,
        "scheduler.workspace.notify.total",
        "Total"
      ),
      previewInfo: safeTranslate(
        t,
        "scheduler.workspace.notify.sendableOnlyInfo",
        "Preview shows only sendable shifts. Already notified shifts are not included."
      ),
      searchPlaceholder: safeTranslate(
        t,
        "scheduler.workspace.notify.searchPlaceholder",
        "Search worker, phone, restaurant or shift..."
      ),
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
        "scheduler.workspace.notify.readySectionTitle",
        "Ready to Notify"
      ),
      readyToNotifyDescription: safeTranslate(
        t,
        "scheduler.workspace.notify.readySectionDescription",
        "These workers have sendable WhatsApp schedule items in this batch."
      ),
      sendableShiftsTitle: safeTranslate(
        t,
        "scheduler.workspace.notify.sendableShiftsTitle",
        "Sendable Shifts"
      ),
      sendableShiftsDescription: safeTranslate(
        t,
        "scheduler.workspace.notify.sendableShiftsDescription",
        "These shifts will be sent via WhatsApp."
      ),
      weeklyOverviewTitle: safeTranslate(
        t,
        "scheduler.workspace.notify.weeklyOverviewTitle",
        "Weekly Overview (for reference)"
      ),
      alreadyNotified: safeTranslate(
        t,
        "scheduler.workspace.notify.alreadyNotified",
        "Already notified"
      ),
      willNotify: safeTranslate(
        t,
        "scheduler.workspace.notify.willNotify",
        "Will notify"
      ),
      off: safeTranslate(t, "scheduler.common.off", "Off"),
      skipped: safeTranslate(
        t,
        "scheduler.workspace.notify.skipped",
        "Skipped"
      ),
      hide: safeTranslate(t, "scheduler.common.hide", "Hide"),
      expand: safeTranslate(t, "scheduler.common.expand", "Expand"),
      skippedWorkers: safeTranslate(
        t,
        "scheduler.workspace.notify.skippedSectionTitle",
        "Skipped Workers"
      ),
      skippedWorkersDescription: safeTranslate(
        t,
        "scheduler.workspace.notify.skippedSectionDescription",
        "These workers won't receive WhatsApp messages."
      ),
      noPhone: safeTranslate(
        t,
        "scheduler.workspace.notify.noPhone",
        "No phone number"
      ),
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
      warning: safeTranslate(
        t,
        "scheduler.workspace.notify.warning",
        "Messages will only be sent after you confirm."
      ),
      cancel: safeTranslate(t, "scheduler.admin.cancel", "Cancel"),
      sending: safeTranslate(t, "scheduler.status.sending", "Sending"),
      none: safeTranslate(
        t,
        "scheduler.workspace.notify.none",
        "Nothing to send"
      ),
      sendNotifications: safeTranslate(
        t,
        "scheduler.workspace.notify.sendNotifications",
        "Send Notifications"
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
      showing: safeTranslate(t, "scheduler.common.showing", "Showing"),
      to: safeTranslate(t, "scheduler.common.to", "to"),
      of: safeTranslate(t, "scheduler.common.of", "of"),
      workers: safeTranslate(t, "scheduler.workspace.notify.workers", "workers"),
      page: safeTranslate(t, "scheduler.common.page", "Page"),
      previousPage: safeTranslate(
        t,
        "scheduler.workspace.notify.previousPage",
        "Previous page"
      ),
      nextPage: safeTranslate(
        t,
        "scheduler.workspace.notify.nextPage",
        "Next page"
      ),
    }),
    [t]
  );

  useEffect(() => {
    if (open) {
      setSearchText("");
      setExpandedWorkers({});
      setCurrentPage(1);
      setPageSize(10);
    }
  }, [open]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  useEffect(() => {
    if (!perPageOptions.includes(pageSize)) {
      setPageSize(perPageOptions[0] ?? 10);
    }
  }, [pageSize, perPageOptions]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  function toggleWorker(workerKey: string) {
    setExpandedWorkers((current) => ({
      ...current,
      [workerKey]: !current[workerKey],
    }));
  }

  function expandAllWorkers() {
    const next: Record<string, boolean> = {};

    for (const worker of filteredWorkerGroups) {
      next[worker.key] = true;
    }

    setExpandedWorkers((current) => ({
      ...current,
      ...next,
    }));
  }

  function collapseAllWorkers() {
    const next: Record<string, boolean> = {};

    for (const worker of filteredWorkerGroups) {
      next[worker.key] = false;
    }

    setExpandedWorkers((current) => ({
      ...current,
      ...next,
    }));
  }

  if (!open) {
    return null;
  }

  const pageStart =
    filteredWorkerGroups.length === 0
      ? 0
      : (currentPage - 1) * safePageSize + 1;

  const pageEnd = Math.min(
    currentPage * safePageSize,
    filteredWorkerGroups.length
  );

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/45 px-3 py-4 sm:px-4 sm:py-6">
      <div className="flex max-h-[94vh] w-full max-w-[1320px] flex-col overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
        <div className="border-b border-slate-200 px-5 py-5 sm:px-8 sm:py-6">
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

            <div className="flex items-start gap-4">
              <div className="hidden items-center gap-4 lg:flex">
                <StatCard label={copy.statReady} value={readyCount} tone="ready" />
                <StatCard
                  label={copy.statSkipped}
                  value={skippedCount}
                  tone="skipped"
                />
                <StatCard label={copy.statTotal} value={totalCount} tone="total" />
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={sendLoading}
                aria-label="Close"
                className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 lg:hidden">
            <StatCard label={copy.statReady} value={readyCount} tone="ready" />
            <StatCard
              label={copy.statSkipped}
              value={skippedCount}
              tone="skipped"
            />
            <StatCard label={copy.statTotal} value={totalCount} tone="total" />
          </div>

          <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 sm:px-5 sm:py-3.5">
            <div className="flex items-center gap-3 text-[14px] text-slate-700">
              <Info className="h-4 w-4 shrink-0 text-sky-600" />
              <span>{copy.previewInfo}</span>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <SchedulerSearchBar
              value={searchText}
              onChange={setSearchText}
              onReset={() => setSearchText("")}
              placeholder={copy.searchPlaceholder}
              wrapperClassName="w-full xl:max-w-[520px]"
              inputClassName="h-12 rounded-2xl border-slate-200 bg-white text-[15px] text-slate-700 placeholder:text-slate-400"
            />

            <div className="flex flex-wrap items-center gap-6 text-[14px] font-semibold text-sky-600">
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
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
          <div className="mb-3 flex items-start gap-3">
            <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100">
              <Check className="h-3.5 w-3.5 text-emerald-700" />
            </div>

            <div>
              <div className="text-[18px] font-semibold text-slate-900">
                {copy.readyToNotify} ({readyCount} {copy.workers})
              </div>
              <div className="mt-0.5 text-[13px] text-slate-500">
                {copy.readyToNotifyDescription}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {pagedWorkerGroups.map((worker) => {
              const isExpanded = !!expandedWorkers[worker.key];
              const visibleSummaryDays = worker.compactDays.slice(0, 3);
              const remainingDaysCount = Math.max(
                worker.compactDays.length - visibleSummaryDays.length,
                0
              );
              const avatarToneClass = getAvatarToneClass(worker.key);
              const workerStatusDotClass =
                worker.sendableShiftCount >= 4
                  ? "bg-emerald-500"
                  : worker.sendableShiftCount >= 2
                    ? "bg-amber-500"
                    : "bg-sky-500";

              return (
                <div
                  key={worker.key}
                  className={`overflow-hidden rounded-[18px] border bg-white ${isExpanded
                    ? "border-emerald-200 shadow-[0_0_0_1px_rgba(16,185,129,0.08)]"
                    : "border-slate-200"
                    }`}
                >
                  <div className="px-4 py-4 sm:px-5">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="relative shrink-0">
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-full text-[16px] font-semibold ${avatarToneClass}`}
                          >
                            {getWorkerInitials(worker.workerName)}
                          </div>
                          <span
                            className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white ${workerStatusDotClass}`}
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="truncate text-[15px] font-semibold text-slate-900">
                            {worker.workerName}
                          </div>

                          <div className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-slate-500">
                            <Phone className="h-3.5 w-3.5" />
                            <span>{worker.workerPhone || copy.noPhone}</span>
                          </div>
                        </div>
                      </div>

                      <div className="hidden flex-wrap items-center gap-2 lg:flex xl:min-w-0 xl:flex-1 xl:justify-center xl:px-4">
                        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700">
                          {worker.sendableShiftCount} sendable shift
                          {worker.sendableShiftCount === 1 ? "" : "s"}
                        </span>

                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-semibold text-slate-500">
                          {worker.alreadyNotifiedCount} {copy.alreadyNotified.toLowerCase()}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                        <div className="hidden items-center gap-2 md:flex">
                          {visibleSummaryDays.map((dayLabel) => (
                            <span
                              key={`${worker.key}-${dayLabel}`}
                              className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.02em] text-slate-500"
                            >
                              {dayLabel}
                            </span>
                          ))}

                          {remainingDaysCount > 0 ? (
                            <span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-500">
                              +{remainingDaysCount}
                            </span>
                          ) : null}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleWorker(worker.key)}
                          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                        >
                          <span>{isExpanded ? copy.hide : copy.expand}</span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 lg:hidden">
                      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700">
                        {worker.sendableShiftCount} sendable shift
                        {worker.sendableShiftCount === 1 ? "" : "s"}
                      </span>

                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-semibold text-slate-500">
                        {worker.alreadyNotifiedCount} {copy.alreadyNotified.toLowerCase()}
                      </span>
                    </div>

                    {isExpanded ? (
                      <div className="mt-4 grid gap-4 xl:grid-cols-[0.95fr_1.55fr]">
                        <div className="rounded-[18px] border border-emerald-200 bg-emerald-50/70 p-4">
                          <div className="text-[15px] font-semibold text-emerald-800">
                            {copy.sendableShiftsTitle} ({worker.sendableShiftCount})
                          </div>
                          <div className="mt-1 text-[13px] text-emerald-700/90">
                            {copy.sendableShiftsDescription}
                          </div>

                          <div className="mt-4 space-y-3">
                            {worker.sendableDays.map((day) => (
                              <div
                                key={`${worker.key}-sendable-${day.date}`}
                                className="rounded-2xl border border-emerald-100 bg-white px-4 py-3"
                              >
                                <div className="text-[12px] font-bold uppercase tracking-[0.08em] text-slate-400">
                                  {day.dayLabel}
                                </div>

                                <div className="mt-3 space-y-3">
                                  {day.entries.map((entry, index) => {
                                    const parsed = splitShiftLine(entry.shift);

                                    return (
                                      <div
                                        key={`${worker.key}-${day.date}-${entry.restaurantName}-${index}`}
                                        className="min-w-0"
                                      >
                                        <div className="flex flex-wrap items-center gap-2">
                                          <div className="text-[14px] font-semibold text-slate-900">
                                            {entry.restaurantName || "-"}
                                          </div>

                                          {parsed.timeText ? (
                                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                                              {parsed.timeText}
                                            </span>
                                          ) : null}
                                        </div>

                                        {parsed.title ? (
                                          <div className="mt-1 text-[12px] text-slate-500">
                                            {parsed.title}
                                          </div>
                                        ) : null}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-[18px] border border-slate-200 bg-white p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="text-[16px] font-semibold text-slate-900">
                                {copy.weeklyOverviewTitle}
                              </div>
                            </div>

                            {headerRangeText ? (
                              <div className="hidden rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 sm:inline-flex">
                                {headerRangeText}
                              </div>
                            ) : null}
                          </div>

                          <div className="mt-5 flex flex-wrap items-center gap-5 text-[13px] font-medium text-slate-500">
                            <div className="inline-flex items-center gap-2">
                              <Check className="h-4 w-4 text-emerald-600" />
                              <span>{copy.alreadyNotified}</span>
                            </div>

                            <div className="inline-flex items-center gap-2">
                              <Circle className="h-4 w-4 text-emerald-600" />
                              <span>{copy.willNotify}</span>
                            </div>

                            <div className="inline-flex items-center gap-2">
                              <Circle className="h-4 w-4 text-slate-400" />
                              <span>{copy.off}</span>
                            </div>

                            <div className="inline-flex items-center gap-2">
                              <AlertTriangle className="h-4 w-4 text-amber-500" />
                              <span>{copy.skipped}</span>
                            </div>
                          </div>

                          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                            {worker.overviewDays.map((day) => {
                              const toneClasses =
                                day.state === "already_notified"
                                  ? "border-slate-200 bg-white"
                                  : day.state === "will_notify"
                                    ? "border-emerald-200 bg-emerald-50"
                                    : day.state === "off"
                                      ? "border-slate-200 bg-slate-50"
                                      : day.state === "skipped"
                                        ? "border-amber-200 bg-amber-50"
                                        : "border-slate-200 bg-slate-50";

                              const icon =
                                day.state === "already_notified" ? (
                                  <Check className="mx-auto h-6 w-6 text-emerald-600" />
                                ) : day.state === "will_notify" ? (
                                  <Circle className="mx-auto h-6 w-6 text-emerald-600" />
                                ) : day.state === "off" ? (
                                  <Circle className="mx-auto h-6 w-6 text-slate-400" />
                                ) : day.state === "skipped" ? (
                                  <AlertTriangle className="mx-auto h-6 w-6 text-amber-500" />
                                ) : (
                                  <Circle className="mx-auto h-6 w-6 text-slate-300" />
                                );

                              const bottomPrimary =
                                day.state === "already_notified"
                                  ? "Sent"
                                  : day.state === "will_notify"
                                    ? copy.willNotify
                                    : day.state === "off"
                                      ? copy.off
                                      : day.state === "skipped"
                                        ? copy.skipped
                                        : "";

                              const bottomPrimaryClass =
                                day.state === "already_notified"
                                  ? "text-slate-500"
                                  : day.state === "will_notify"
                                    ? "text-emerald-700"
                                    : day.state === "off"
                                      ? "text-slate-500"
                                      : day.state === "skipped"
                                        ? "text-amber-700"
                                        : "text-slate-300";

                              return (
                                <div
                                  key={`${worker.key}-overview-${day.date}`}
                                  className={`flex min-h-[142px] flex-col rounded-[16px] border px-3 py-4 text-center ${toneClasses}`}
                                >
                                  <div className="text-[14px] font-semibold tracking-[0.02em] text-slate-900">
                                    {day.weekdayShort}
                                  </div>

                                  <div className="mt-6">{icon}</div>

                                  <div className="mt-auto">
                                    <div
                                      className={`text-[14px] font-semibold ${day.state === "will_notify"
                                        ? "text-emerald-700"
                                        : day.state === "skipped"
                                          ? "text-amber-700"
                                          : "text-slate-500"
                                        }`}
                                    >
                                      {day.dayMonthShort}
                                    </div>

                                    <div
                                      className={`mt-1 text-[13px] font-medium ${bottomPrimaryClass}`}
                                    >
                                      {bottomPrimary}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}

            {pagedWorkerGroups.length === 0 ? (
              <div className="rounded-[20px] border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
                  <Search className="h-5 w-5 text-slate-400" />
                </div>
                <div className="mt-4 text-[15px] font-semibold text-slate-700">
                  {copy.noMatchingWorkers}
                </div>
                <div className="mt-1 text-[13px] text-slate-500">
                  {copy.noMatchingWorkersHint}
                </div>
              </div>
            ) : null}
          </div>

          {groupedSkippedWorkers.length > 0 ? (
            <div className="mt-6">
              <div className="mb-2 flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-amber-100">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                </div>

                <div>
                  <div className="text-[18px] font-semibold text-slate-900">
                    {copy.skippedWorkers} ({groupedSkippedWorkers.length})
                  </div>
                  <div className="mt-0.5 text-[13px] text-slate-500">
                    {copy.skippedWorkersDescription}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {groupedSkippedWorkers.map((worker) => {
                  const primaryReason =
                    Object.entries(worker.reasons).sort((a, b) => b[1] - a[1])[0]?.[0] ??
                    "";
                  const primaryReasonLabel = formatSkipReason(primaryReason);

                  return (
                    <div
                      key={worker.key}
                      className="rounded-[16px] border border-amber-200 bg-amber-50/40 px-4 py-3"
                    >
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[14px] font-semibold text-amber-700">
                            {getWorkerInitials(worker.workerName)}
                          </div>

                          <div className="min-w-0">
                            <div className="truncate text-[14px] font-semibold text-slate-900">
                              {worker.workerName}
                            </div>

                            <div className="mt-1 flex items-center gap-1.5 text-[12px] text-slate-500">
                              <Phone className="h-3.5 w-3.5" />
                              <span>{worker.workerPhone || copy.noPhone}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-[12px] font-semibold text-amber-800">
                            {primaryReasonLabel}
                          </span>

                          <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[12px] font-semibold text-slate-600">
                            {worker.count}{" "}
                            {worker.count === 1
                              ? copy.assignmentSkipped
                              : copy.assignmentsSkipped}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {filteredWorkerGroups.length > 0 ? (
            <div className="mt-6 flex items-center justify-between gap-4 rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="text-[13px] text-slate-500">
                {copy.showing}{" "}
                <span className="font-semibold text-slate-700">{pageStart}</span>{" "}
                {copy.to}{" "}
                <span className="font-semibold text-slate-700">{pageEnd}</span>{" "}
                {copy.of}{" "}
                <span className="font-semibold text-slate-700">
                  {filteredWorkerGroups.length}
                </span>{" "}
                {copy.workers}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={currentPage <= 1}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={copy.previousPage}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-700">
                  {copy.page} {currentPage} / {totalPages}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={currentPage >= totalPages}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={copy.nextPage}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-slate-200 bg-white px-8 py-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="text-[13px] leading-5 text-amber-900">
                {copy.warning}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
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
                  sendLoading || noSendableItems
                    ? disabledButtonClass
                    : successButtonClass
                }
                onClick={onConfirm}
                disabled={sendLoading || noSendableItems}
              >
                <MessageCircleMore className="h-4 w-4" />
                {sendLoading
                  ? copy.sending
                  : noSendableItems
                    ? copy.none
                    : `Send ${readyCount} ${copy.sendNotifications}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}