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
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Info,
  Lock,
  MessageCircleMore,
  Moon,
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

type WorkerScheduleEntry = {
  date: string;
  restaurantName: string;
  shift: string;
  sortKey: number;
  isOff: boolean;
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
  workingDays: number;
  offDays: number;
  dates: WorkerPreviewDay[];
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

function makeWorkerGroupKey(item: PreviewItem): string {
  const workerPhone = normalizeText(item.worker_phone);
  const workerName = normalizeText(item.worker_name);

  if (workerPhone) return `phone:${workerPhone}`;
  if (workerName) return `name:${workerName}`;

  return `slot:${normalizeText(item.slot_id)}`;
}

function makeSkippedWorkerKey(item: SkippedItem): string {
  const workerPhone = normalizeText(item.worker_phone);
  const workerName = normalizeText(item.worker_name);

  if (workerPhone) return `phone:${workerPhone}`;
  if (workerName) return `name:${workerName}`;

  return `slot:${normalizeText(item.slot_id)}`;
}

function groupSkippedItems(items: SkippedItem[]) {
  const map = new Map<
    string,
    {
      key: string;
      workerName: string;
      workerPhone: string;
      count: number;
      reasons: Record<string, number>;
    }
  >();

  for (const item of items) {
    const key = makeSkippedWorkerKey(item);
    const workerName = normalizeText(item.worker_name) || "Unknown worker";
    const workerPhone = normalizeText(item.worker_phone);

    const reason = normalizeText(item.skip_reason) || "Unknown";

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

  return Array.from(map.values());
}

function toDateSortKey(value: string): number {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
}

function isOffShift(value: string): boolean {
  return normalizeText(value).toUpperCase() === "OFF";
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

function formatHeaderRange(
  groups: WorkerPreviewGroup[],
  previewResult: WhatsAppDispatchPreviewResponse | null
): string {
  const previewItems = Array.isArray(previewResult?.preview_items)
    ? previewResult.preview_items
    : [];

  const datesFromPreview = previewItems
    .map((item) => normalizeText(item.date))
    .filter(Boolean)
    .sort((a, b) => toDateSortKey(a) - toDateSortKey(b));

  if (datesFromPreview.length > 0) {
    return `${formatRangeEdge(datesFromPreview[0])} – ${formatRangeEdge(
      datesFromPreview[datesFromPreview.length - 1]
    )}`;
  }

  const datesFromGroups = groups
    .flatMap((group) => group.dates.map((day) => day.date))
    .filter(Boolean)
    .sort((a, b) => toDateSortKey(a) - toDateSortKey(b));

  if (datesFromGroups.length === 0) {
    return "";
  }

  return `${formatRangeEdge(datesFromGroups[0])} – ${formatRangeEdge(
    datesFromGroups[datesFromGroups.length - 1]
  )}`;
}

function buildWorkerPreviewGroups(
  items: WhatsAppDispatchPreviewResponse["preview_items"] | null | undefined
): WorkerPreviewGroup[] {
  const source = Array.isArray(items) ? items : [];
  const workerMap = new Map<
    string,
    {
      key: string;
      workerName: string;
      workerPhone: string;
      dateMap: Map<string, WorkerScheduleEntry[]>;
    }
  >();

  for (const item of source) {
    const key = makeWorkerGroupKey(item);
    const workerName = normalizeText(item.worker_name) || "Unknown worker";
    const workerPhone = normalizeText(item.worker_phone);
    const date = normalizeText(item.date) || "Unknown date";
    const restaurantName = normalizeText(item.restaurant_name);
    const shift = normalizeText(item.shift);
    const isOff = isOffShift(shift);

    const existingWorker = workerMap.get(key) ?? {
      key,
      workerName,
      workerPhone,
      dateMap: new Map<string, WorkerScheduleEntry[]>(),
    };

    const existingEntries = existingWorker.dateMap.get(date) ?? [];

    existingEntries.push({
      date,
      restaurantName,
      shift,
      sortKey: toDateSortKey(date),
      isOff,
    });

    existingWorker.dateMap.set(date, existingEntries);

    if (!workerMap.has(key)) {
      workerMap.set(key, existingWorker);
    }
  }

  return Array.from(workerMap.values())
    .map((worker) => {
      const dates = Array.from(worker.dateMap.entries())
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
            entries: normalizedEntries,
          };
        });

      const workingDays = dates.filter((day) =>
        day.entries.some((entry) => !entry.isOff)
      ).length;

      const offDays = dates.filter((day) =>
        day.entries.every((entry) => entry.isOff)
      ).length;

      return {
        key: worker.key,
        workerName: worker.workerName,
        workerPhone: worker.workerPhone,
        workingDays,
        offDays,
        dates,
      };
    })
    .sort((a, b) => a.workerName.localeCompare(b.workerName));
}

function getWorkerInitials(name: string): string {
  const parts = normalizeText(name)
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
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

function getWorkerSearchText(worker: WorkerPreviewGroup): string {
  const parts: string[] = [worker.workerName, worker.workerPhone];

  for (const day of worker.dates) {
    parts.push(day.dayLabel);
    parts.push(day.compactLabel);

    for (const entry of day.entries) {
      parts.push(entry.restaurantName);
      parts.push(entry.shift);
    }
  }

  return parts.join(" ").toLowerCase();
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

function getWorkerStatusDotClass(worker: WorkerPreviewGroup): string {
  if (worker.workingDays <= 2) return "bg-rose-500";
  if (worker.workingDays <= 3) return "bg-amber-500";
  return "bg-emerald-500";
}

function getIssueCount(
  previewResult: WhatsAppDispatchPreviewResponse | null
): number {
  const skippedItems = Array.isArray(previewResult?.skipped_items)
    ? previewResult.skipped_items
    : [];

  return skippedItems.length;
}

function getUniqueTotalWorkers(
  readyWorkers: WorkerPreviewGroup[],
  previewResult: WhatsAppDispatchPreviewResponse | null
): number {
  const readyKeys = readyWorkers.map((worker) => worker.key);
  const skippedItems = Array.isArray(previewResult?.skipped_items)
    ? previewResult.skipped_items
    : [];
  const skippedKeys = skippedItems.map((item) => makeSkippedWorkerKey(item));

  return new Set([...readyKeys, ...skippedKeys]).size;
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

function getCurrentPageItems<T>(
  items: T[],
  page: number,
  pageSize: number
): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

function StatCard(props: {
  label: string;
  value: number;
  tone: "ready" | "skipped" | "total" | "issues";
}) {
  const toneClasses =
    props.tone === "ready"
      ? "border-emerald-200 bg-emerald-50 text-emerald-600"
      : props.tone === "skipped"
        ? "border-amber-200 bg-amber-50 text-amber-600"
        : props.tone === "total"
          ? "border-sky-200 bg-sky-50 text-sky-600"
          : "border-rose-200 bg-rose-50 text-rose-600";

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

  const [searchText, setSearchText] = useState("");
  const [expandedWorkers, setExpandedWorkers] = useState<Record<string, boolean>>(
    {}
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const workerGroups = useMemo(
    () => buildWorkerPreviewGroups(previewResult?.preview_items),
    [previewResult?.preview_items]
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
  const totalCount = getUniqueTotalWorkers(workerGroups, previewResult);
  const scheduleRangeText = formatHeaderRange(workerGroups, previewResult);

  const skippedItems = Array.isArray(previewResult?.skipped_items)
    ? previewResult?.skipped_items
    : [];

  const groupedSkippedWorkers = useMemo(
    () => groupSkippedItems(skippedItems),
    [skippedItems]
  );

  const skippedCount = groupedSkippedWorkers.length;
  const issuesCount = groupedSkippedWorkers.length;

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
                  Confirm &amp; Notify
                </div>
                <div className="mt-1 text-[14px] font-medium text-slate-500">
                  You are about to notify workers.
                </div>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="hidden items-center gap-4 lg:flex">
                <StatCard label="Ready" value={readyCount} tone="ready" />
                <StatCard label="Skipped" value={skippedCount} tone="skipped" />
                <StatCard label="Total" value={totalCount} tone="total" />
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

          <div className="mt-4 grid grid-cols-2 gap-3 lg:hidden">
            <StatCard label="Ready" value={readyCount} tone="ready" />
            <StatCard label="Skipped" value={skippedCount} tone="skipped" />
            <StatCard label="Total" value={totalCount} tone="total" />
            <StatCard label="Issues" value={issuesCount} tone="issues" />
          </div>

          <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 sm:px-5 sm:py-3.5">
            <div className="flex items-center gap-3 text-[14px] text-slate-700">
              <Info className="h-4 w-4 shrink-0 text-sky-600" />
              <span>
                Each worker will receive{" "}
                <span className="font-semibold text-sky-600">
                  1 WhatsApp message
                </span>{" "}
                with their full weekly schedule.
              </span>
            </div>
          </div>

          <div className="mt-4">
            <SchedulerSearchBar
              value={searchText}
              onChange={setSearchText}
              onReset={() => setSearchText("")}
              placeholder="Search worker, phone, restaurant, or shift..."
              wrapperClassName="w-full"
              inputClassName="h-12 rounded-2xl border-slate-200 bg-white text-[15px] text-slate-700 placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 text-[14px] font-medium text-slate-600">
              <Users className="h-4 w-4 text-slate-400" />
              <span>
                Showing {filteredWorkerGroups.length} of {workerGroups.length} workers
              </span>
            </div>

            <div className="flex items-center gap-6 text-[14px] font-semibold">
              <button
                type="button"
                onClick={expandAllWorkers}
                className="text-sky-600 transition hover:text-sky-700"
              >
                Expand all
              </button>
              <button
                type="button"
                onClick={collapseAllWorkers}
                className="text-sky-600 transition hover:text-sky-700"
              >
                Collapse all
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {pagedWorkerGroups.map((worker) => {
              const isExpanded = !!expandedWorkers[worker.key];
              const visibleSummaryDays = worker.dates.slice(0, 4);
              const remainingDaysCount = Math.max(worker.dates.length - 4, 0);
              const avatarToneClass = getAvatarToneClass(worker.key);
              const workerStatusDotClass = getWorkerStatusDotClass(worker);

              return (
                <div
                  key={worker.key}
                  className="overflow-hidden rounded-[18px] border border-slate-200 bg-white"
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

                          {worker.workerPhone ? (
                            <div className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-slate-500">
                              <Phone className="h-3.5 w-3.5" />
                              <span>{worker.workerPhone}</span>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="hidden flex-wrap items-center gap-2 lg:flex xl:min-w-0 xl:flex-1 xl:justify-center xl:px-4">
                        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700">
                          {worker.workingDays} Days Assigned
                        </span>

                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-semibold text-slate-500">
                          {worker.offDays} OFF
                        </span>

                        <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[12px] font-semibold text-sky-600">
                          {worker.dates.length} Scheduled Days
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                        <div className="hidden items-center gap-2 md:flex">
                          {visibleSummaryDays.map((day) => (
                            <span
                              key={`${worker.key}-summary-${day.date}`}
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

                        <button
                          type="button"
                          onClick={() => toggleWorker(worker.key)}
                          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                        >
                          <span>{isExpanded ? "Collapse" : "Expand"}</span>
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
                        {worker.workingDays} Days Assigned
                      </span>

                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-semibold text-slate-500">
                        {worker.offDays} OFF
                      </span>

                      <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[12px] font-semibold text-sky-600">
                        {worker.dates.length} Scheduled Days
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 xl:hidden">
                      {visibleSummaryDays.map((day) => (
                        <span
                          key={`${worker.key}-summary-mobile-${day.date}`}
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

                    {isExpanded ? (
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

                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
                          {worker.dates.map((day) => {
                            const firstEntry = day.entries[0];
                            const isOffDay =
                              day.entries.length > 0 &&
                              day.entries.every((entry) => entry.isOff);

                            return (
                              <div
                                key={`${worker.key}-${day.date}`}
                                className="flex min-h-[188px] flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_0_rgba(15,23,42,0.03)]"
                              >
                                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                                  {day.dayLabel}
                                </div>

                                <div className="mt-3 flex-1">
                                  {isOffDay ? (
                                    <div className="flex h-full flex-col">
                                      <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[12px] font-semibold text-slate-500">
                                        <Moon className="h-3.5 w-3.5" />
                                        OFF
                                      </div>

                                      <div className="mt-auto pt-3 text-[13px] text-slate-400">
                                        Rest day
                                      </div>
                                    </div>
                                  ) : firstEntry ? (
                                    <div className="flex h-full flex-col">
                                      <div>
                                        <div className="text-[14px] font-semibold leading-5 text-slate-900">
                                          {firstEntry.restaurantName || "-"}
                                        </div>

                                        {splitShiftLine(firstEntry.shift).title ? (
                                          <div className="mt-2 text-[13px] font-medium text-slate-600">
                                            {splitShiftLine(firstEntry.shift).title}
                                          </div>
                                        ) : null}
                                      </div>

                                      {day.entries.length > 1 ? (
                                        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                                          {day.entries.slice(1).map((entry, index) => {
                                            const parsed = splitShiftLine(entry.shift);

                                            return (
                                              <div
                                                key={`${worker.key}-${day.date}-${entry.restaurantName}-${index}`}
                                                className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                                              >
                                                <div className="text-[12px] font-semibold text-slate-700">
                                                  {entry.restaurantName || "-"}
                                                </div>

                                                {parsed.title ? (
                                                  <div className="mt-0.5 text-[11px] text-slate-500">
                                                    {parsed.title}
                                                  </div>
                                                ) : null}

                                                {parsed.timeText ? (
                                                  <div className="mt-1 text-[12px] font-semibold text-sky-600">
                                                    {parsed.timeText}
                                                  </div>
                                                ) : null}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      ) : null}

                                      <div className="mt-auto flex items-end pt-4">
                                        {splitShiftLine(firstEntry.shift).timeText ? (
                                          <div className="text-[14px] font-semibold leading-none text-sky-600">
                                            {splitShiftLine(firstEntry.shift).timeText}
                                          </div>
                                        ) : null}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-[13px] text-slate-400">
                                      No shift
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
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
                  No matching workers found
                </div>
                <div className="mt-1 text-[13px] text-slate-500">
                  Try another name, phone number, restaurant, or shift keyword.
                </div>
              </div>
            ) : null}
          </div>

          {skippedItems.length > 0 ? (
            <div className="mt-6 overflow-hidden rounded-[20px] border border-amber-200 bg-amber-50/60">
              <div className="border-b border-amber-200 px-5 py-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100">
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-slate-900">
                      Skipped Workers
                    </div>
                    <div className="text-[12px] text-slate-600">
                      These workers could not be included in the WhatsApp batch.
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3 px-5 py-4">
                {groupedSkippedWorkers.map((worker) => (
                  <div
                    key={worker.key}
                    className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-white px-4 py-4 md:flex-row md:items-center md:justify-between"
                  >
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
                          <span>
                            {worker.workerPhone ||
                              t("scheduler.workspace.notify.noPhone")}
                          </span>
                        </div>

                        <div className="mt-1 text-[12px] font-medium text-amber-700">
                          {worker.count} assignment{worker.count > 1 ? "s" : ""} skipped
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 md:max-w-[340px]">
                      {Object.entries(worker.reasons).map(([reason, count]) => (
                        <div
                          key={reason}
                          className="flex items-start gap-2 text-[12px] text-amber-900"
                        >
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                          <span>
                            <span className="font-semibold">
                              {formatSkipReason(reason)}
                            </span>
                            {count > 1 ? ` × ${count}` : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {filteredWorkerGroups.length > 0 ? (
            <div className="mt-6 flex items-center justify-between gap-4 rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="text-[13px] text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">
                  {pageStart}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-700">
                  {pageEnd}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-700">
                  {filteredWorkerGroups.length}
                </span>{" "}
                workers
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={currentPage <= 1}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-700">
                  Page {currentPage} / {totalPages}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={currentPage >= totalPages}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next page"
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
                {t("scheduler.workspace.notify.warning")}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={onClose}
                disabled={sendLoading}
              >
                {t("scheduler.admin.cancel")}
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
                  ? t("scheduler.status.sending")
                  : noSendableItems
                    ? t("scheduler.workspace.notify.none")
                    : `Send ${readyCount} Notification${readyCount === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}