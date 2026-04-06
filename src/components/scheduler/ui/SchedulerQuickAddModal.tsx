"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  getSchedulerRecommendationsApi,
  type SchedulerQuickAddMode,
  type SchedulerRecommendationItem,
} from "../workspace/api/schedulerWorkspaceApi";
import { formatTimeOptionLabel } from "@/components/scheduler/workspace/utils/quickAddTime";
/* ======================================================================
   src/components/scheduler/ui/SchedulerQuickAddModal.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-05
   - ADD: recent quick add patterns scoped by workerId
   - ADD: max 5 recent patterns per worker
   - ADD: dedupe by workerId + outletId + startTime + endTime + mode
   - ADD: recent item autofill for mode / outlet / start / end
   - FIX: show recent only when outlet query is empty
   - FIX: avoid setState synchronously inside effect by deriving recent list with useMemo
   - FIX: keep recent refresh after save using recentVersion trigger
   - FIX: guard workerId before trim to avoid runtime crash
   - KEEP: additive only, MVP-safe, no architecture refactor
   ====================================================================== */

const RECENT_QUICK_ADD_STORAGE_KEY =
  "axtrace.scheduler.quickadd.recent.v1";

type RecentQuickAddItem = {
  workerId: string;
  outletId: string;
  outletName: string;
  startTime: string;
  endTime: string;
  mode: SchedulerQuickAddMode;
  updatedAt: number;
};

type RecentQuickAddStore = Record<string, RecentQuickAddItem[]>;

export type QuickAddDraft = {
  mode: SchedulerQuickAddMode;
  locationId: string;
  startTime: string;
  endTime: string;
  remarks: string;
};

export type QuickAddFieldErrors = {
  outlet?: string;
  start?: string;
  end?: string;
};

export type SchedulerQuickAddOutletOption = {
  id: string;
  name: string;
};

type SchedulerQuickAddModalProps = {
  open: boolean;
  onClose: () => void;
  onSave: () => void | Promise<void>;
  saving: boolean;
  draft: QuickAddDraft;
  setDraft: React.Dispatch<React.SetStateAction<QuickAddDraft>>;
  outletQuery: string;
  setOutletQuery: (value: string) => void;
  filteredOutletOptions: SchedulerQuickAddOutletOption[];
  allOutletOptions: SchedulerQuickAddOutletOption[];
  startOptions: string[];
  endOptions: string[];
  applyDuration: (hours: number) => void;
  error: string;
  fieldErrors: QuickAddFieldErrors;
  workerLabel: string;
  workerId: string;
  dateLabel: string;
};

function loadRecentQuickAddStore(): RecentQuickAddStore {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(RECENT_QUICK_ADD_STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const store: RecentQuickAddStore = {};

    for (const [workerId, value] of Object.entries(
      parsed as Record<string, unknown>
    )) {
      if (!Array.isArray(value)) continue;

      const validItems = value.filter(
        (item): item is RecentQuickAddItem => {
          if (!item || typeof item !== "object") return false;

          const record = item as Record<string, unknown>;

          return (
            typeof record["workerId"] === "string" &&
            typeof record["outletId"] === "string" &&
            typeof record["outletName"] === "string" &&
            typeof record["startTime"] === "string" &&
            typeof record["endTime"] === "string" &&
            typeof record["mode"] === "string" &&
            typeof record["updatedAt"] === "number"
          );
        }
      );

      store[workerId] = validItems;
    }

    return store;
  } catch {
    return {};
  }
}

function saveRecentQuickAddStore(store: RecentQuickAddStore) {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(
    RECENT_QUICK_ADD_STORAGE_KEY,
    JSON.stringify(store)
  );
}

function getTenantId(): string {
  if (typeof window === "undefined") return "infinix";

  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("tenant");

  if (fromQuery && fromQuery.trim()) {
    return fromQuery.trim().toLowerCase();
  }

  return "infinix";
}

function mapRecommendationToRecentItem(
  workerId: string,
  item: SchedulerRecommendationItem
): RecentQuickAddItem {
  return {
    workerId,
    outletId: item.outlet_id,
    outletName: item.outlet_name,
    startTime: item.start,
    endTime: item.end,
    mode:
      item.pattern_type === "off"
        ? "off"
        : item.pattern_type === "discipline_issue"
          ? "discipline_issue"
          : "shift",
    updatedAt: Date.now(),
  };
}

function isSameRecentQuickAddItem(
  a: RecentQuickAddItem,
  b: RecentQuickAddItem
): boolean {
  return (
    a.workerId === b.workerId &&
    a.outletId === b.outletId &&
    a.startTime === b.startTime &&
    a.endTime === b.endTime &&
    a.mode === b.mode
  );
}

function getRecentQuickAddItemsByWorker(workerId: string): RecentQuickAddItem[] {
  if (!workerId.trim()) return [];

  const store = loadRecentQuickAddStore();
  return store[workerId] ?? [];
}

function pushRecentQuickAddItem(item: RecentQuickAddItem) {
  if (!item.workerId.trim()) return;

  const store = loadRecentQuickAddStore();
  const currentItems = store[item.workerId] ?? [];

  const dedupedItems = currentItems.filter(
    (existingItem) => !isSameRecentQuickAddItem(existingItem, item)
  );

  const nextItems = [item, ...dedupedItems]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 5);

  store[item.workerId] = nextItems;
  saveRecentQuickAddStore(store);
}

export default function SchedulerQuickAddModal(
  props: SchedulerQuickAddModalProps
) {
  const {
    open,
    onClose,
    onSave,
    saving,
    draft,
    setDraft,
    outletQuery,
    setOutletQuery,
    filteredOutletOptions,
    allOutletOptions,
    startOptions,
    endOptions,
    applyDuration,
    error,
    fieldErrors,
    workerLabel,
    workerId,
    dateLabel,
  } = props;

  const { t } = useI18n();

const [isOutletOpen, setIsOutletOpen] = useState(false);
const [highlightIndex, setHighlightIndex] = useState(0);
const [isOutletFocused, setIsOutletFocused] = useState(false);
const [recentVersion, setRecentVersion] = useState(0);
const [recentQuickAddItems, setRecentQuickAddItems] = useState<RecentQuickAddItem[]>([]);
const [recentQuickAddLoading, setRecentQuickAddLoading] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);

  const safeWorkerId = typeof workerId === "string" ? workerId.trim() : "";

  const selectedOutlet = useMemo(() => {
    return (
      allOutletOptions.find((item) => item.id === draft.locationId) ?? null
    );
  }, [allOutletOptions, draft.locationId]);

useEffect(() => {
  async function loadRecentQuickAdd() {
    if (!open || !safeWorkerId) {
      setRecentQuickAddItems([]);
      return;
    }

    try {
      setRecentQuickAddLoading(true);

      const result = await getSchedulerRecommendationsApi({
        tenant_id: getTenantId(),
        worker_id: safeWorkerId,
      });

      if (result.ok) {
        setRecentQuickAddItems(
          result.items.map((item) =>
            mapRecommendationToRecentItem(safeWorkerId, item)
          )
        );
        return;
      }

      setRecentQuickAddItems(getRecentQuickAddItemsByWorker(safeWorkerId));
    } catch (error) {
      console.error("[scheduler][recent-quick-add] load failed", error);
      setRecentQuickAddItems(getRecentQuickAddItemsByWorker(safeWorkerId));
    } finally {
      setRecentQuickAddLoading(false);
    }
  }

  void recentVersion;
  void loadRecentQuickAdd();
}, [open, safeWorkerId, recentVersion]);

const recentQuickAddOptions = useMemo(() => {
  return recentQuickAddItems.slice(0, 5);
}, [recentQuickAddItems]);

  const isValid = useMemo(() => {
    if (!draft.startTime || !draft.endTime) return false;
    if (draft.startTime >= draft.endTime) return false;
    if (draft.mode === "shift" && !draft.locationId.trim()) return false;
    return true;
  }, [draft]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!containerRef.current) return;

      if (!containerRef.current.contains(event.target as Node)) {
        setIsOutletOpen(false);
        setIsOutletFocused(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);
useEffect(() => {
  function handleRecentUpdated(event: Event) {
    const customEvent = event as CustomEvent<{ workerId?: string }>;
    const updatedWorkerId =
      typeof customEvent.detail?.workerId === "string"
        ? customEvent.detail.workerId.trim()
        : "";

    if (!updatedWorkerId) return;
    if (updatedWorkerId !== safeWorkerId) return;

    setRecentVersion((prev) => prev + 1);
  }

  window.addEventListener(
    "axtrace.quickadd.recent.updated",
    handleRecentUpdated
  );

  return () => {
    window.removeEventListener(
      "axtrace.quickadd.recent.updated",
      handleRecentUpdated
    );
  };
}, [safeWorkerId]);

  function commitOutletSelection(item: SchedulerQuickAddOutletOption) {
    setDraft((prev) => ({
      ...prev,
      locationId: item.id,
    }));
    setOutletQuery(item.name);
    setIsOutletOpen(false);
    setIsOutletFocused(false);
    setHighlightIndex(0);
  }

  function applyRecentQuickAddItem(item: RecentQuickAddItem) {
    setDraft((prev) => ({
      ...prev,
      mode: item.mode,
      locationId: item.outletId,
      startTime: item.startTime,
      endTime: item.endTime,
    }));
    setOutletQuery(item.outletName);
    setIsOutletOpen(false);
    setIsOutletFocused(false);
    setHighlightIndex(0);
  }

async function handleSave() {
  const savedWorkerId = safeWorkerId;
  const savedLocationId = draft.locationId;
  const savedStartTime = draft.startTime.trim();
  const savedEndTime = draft.endTime.trim();
  const savedMode = draft.mode;

  const savedOutlet =
    allOutletOptions.find((item) => item.id === savedLocationId) ?? null;

  await Promise.resolve(onSave());

if (!savedWorkerId) return;
if (!savedStartTime || !savedEndTime) return;

const normalizedOutletId =
  savedMode === "off"
    ? "OFF"
    : savedMode === "discipline_issue"
      ? "DISCIPLINE_ISSUE"
      : savedOutlet?.id || savedLocationId;

const normalizedOutletName =
  savedMode === "off"
    ? "OFF"
    : savedMode === "discipline_issue"
      ? "DISCIPLINE ISSUE"
      : savedOutlet?.name || savedLocationId;

if (!normalizedOutletId || !normalizedOutletName) return;

  void normalizedOutletId;
  void normalizedOutletName;

  setRecentVersion((prev) => prev + 1);
  setIsOutletOpen(false);
  setIsOutletFocused(false);
  setHighlightIndex(0);
}

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-3 sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.18)] dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t("scheduler.quickAdd.title")}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t("scheduler.quickAdd.subtitle")}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-500 dark:border-slate-900 dark:bg-slate-900/40 dark:text-slate-400">
          {workerLabel} • {dateLabel}
        </div>

        <div className="px-5 py-4">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                {t("scheduler.quickAdd.modeLabel")}
              </label>

              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    value: "shift" as SchedulerQuickAddMode,
                    label: t("scheduler.quickAdd.modeShift"),
                  },
                  {
                    value: "off" as SchedulerQuickAddMode,
                    label: t("scheduler.quickAdd.modeOff"),
                  },
                  {
                    value: "discipline_issue" as SchedulerQuickAddMode,
                    label: t("scheduler.quickAdd.modeDisciplineIssue"),
                  },
                ].map((item) => {
                  const active = draft.mode === item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          mode: item.value,
                          locationId:
                            item.value === "discipline_issue"
                              ? ""
                              : prev.locationId,
                        }))
                      }
                      className={[
                        "h-10 rounded-xl border text-sm font-medium transition",
                        active
                          ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900",
                      ].join(" ")}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {draft.mode !== "discipline_issue" ? (
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                    {t("scheduler.quickAdd.outletLabel")}
                    {draft.mode === "shift"
                      ? ` ${t("scheduler.quickAdd.outletRequiredSuffix")}`
                      : ""}
                  </label>

                  <div ref={containerRef} className="relative">
                    <div
                      className={[
                        "relative overflow-hidden rounded-2xl border bg-white transition-all duration-200",
                        isOutletFocused
                          ? "border-slate-400 shadow-[0_10px_30px_rgba(15,23,42,0.10)] ring-4 ring-slate-200/60 dark:border-slate-600 dark:ring-slate-800"
                          : "border-slate-200 dark:border-slate-800",
                        "dark:bg-slate-950",
                      ].join(" ")}
                    >
                      <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                        ⌕
                      </div>

                      <input
                        value={selectedOutlet ? selectedOutlet.name : outletQuery}
                        onFocus={() => {
                          setIsOutletFocused(true);
                          setIsOutletOpen(true);

                          if (selectedOutlet) {
                            setOutletQuery(selectedOutlet.name);
                            setDraft((prev) => ({
                              ...prev,
                              locationId: "",
                            }));
                          }
                        }}
                        onChange={(e) => {
                          const value = e.target.value;
                          setOutletQuery(value);
                          setHighlightIndex(0);

                          if (draft.locationId) {
                            setDraft((prev) => ({
                              ...prev,
                              locationId: "",
                            }));
                          }

                          setIsOutletOpen(true);
                        }}
                        onKeyDown={(e) => {
                          if (!filteredOutletOptions.length) return;

                          if (e.key === "ArrowDown") {
                            e.preventDefault();
                            setHighlightIndex((prev) =>
                              prev + 1 >= filteredOutletOptions.length ? 0 : prev + 1
                            );
                          }

                          if (e.key === "ArrowUp") {
                            e.preventDefault();
                            setHighlightIndex((prev) =>
                              prev - 1 < 0 ? filteredOutletOptions.length - 1 : prev - 1
                            );
                          }

                          if (e.key === "Enter") {
                            e.preventDefault();

                            const selected = filteredOutletOptions[highlightIndex];
                            if (!selected) return;

                            commitOutletSelection(selected);
                          }

                          if (e.key === "Escape") {
                            setIsOutletOpen(false);
                            setIsOutletFocused(false);
                          }
                        }}
                        placeholder={t("scheduler.quickAdd.outletSearchPlaceholder")}
                        className="h-11 w-full bg-transparent pl-10 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
                      />
                    </div>

                    {isOutletOpen &&
                    outletQuery.trim().length > 0 &&
                    filteredOutletOptions.length > 0 ? (
                      <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-20 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_40px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-slate-950">
                        <div className="border-b border-slate-100 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:border-slate-900 dark:text-slate-500">
                          Best matches
                        </div>

                        <div className="max-h-64 overflow-auto py-1">
                          {filteredOutletOptions.slice(0, 5).map((item, index) => {
                            const highlighted = index === highlightIndex;

                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => commitOutletSelection(item)}
                                className={[
                                  "block w-full px-3 py-3 text-left transition",
                                  highlighted
                                    ? "bg-slate-100 dark:bg-slate-900"
                                    : "hover:bg-slate-50 dark:hover:bg-slate-900/70",
                                ].join(" ")}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div
                                      className={[
                                        "truncate text-sm",
                                        highlighted
                                          ? "font-semibold text-slate-900 dark:text-slate-100"
                                          : "font-medium text-slate-800 dark:text-slate-200",
                                      ].join(" ")}
                                    >
                                      {item.name}
                                    </div>
                                    <div className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                                      {item.id}
                                    </div>
                                  </div>

                                  {highlighted ? (
                                    <div className="shrink-0 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-slate-900">
                                      Enter
                                    </div>
                                  ) : null}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>
{!draft.locationId &&
outletQuery.trim().length === 0 &&
recentQuickAddLoading ? (
  <div className="mt-2 text-xs text-slate-400 dark:text-slate-500">
    Loading recent...
  </div>
) : null}
                  {!draft.locationId &&
                  outletQuery.trim().length === 0 &&
                  recentQuickAddOptions.length > 0 ? (
                    <div className="mt-2">
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                        Recent
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {recentQuickAddOptions.map((item) => (
                          <button
                            key={`${item.workerId}-${item.outletId}-${item.startTime}-${item.endTime}-${item.mode}`}
                            type="button"
                            onClick={() => applyRecentQuickAddItem(item)}
                            className="inline-flex max-w-full items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <span className="truncate">
                              {item.outletName} • {formatTimeOptionLabel(item.startTime)}–{formatTimeOptionLabel(item.endTime)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {selectedOutlet ? (
                    <div className="mt-2">
                      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                        <span className="max-w-[260px] truncate">
                          {selectedOutlet.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDraft((prev) => ({
                              ...prev,
                              locationId: "",
                            }));
                            setOutletQuery("");
                            setIsOutletOpen(true);
                            setIsOutletFocused(true);
                          }}
                          className="text-slate-400 transition hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {fieldErrors.outlet ? (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {fieldErrors.outlet}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  {t("scheduler.quickAdd.startLabel")}
                </label>

                <select
                  value={draft.startTime}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      startTime: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-200/60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-600 dark:focus:ring-slate-800"
                >
                  <option value="">{t("scheduler.quickAdd.startLabel")}</option>
                  {startOptions.map((time) => (
                    <option key={time} value={time}>
                      {formatTimeOptionLabel(time)}
                    </option>
                  ))}
                </select>

                {fieldErrors.start ? (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {fieldErrors.start}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  {t("scheduler.quickAdd.endLabel")}
                </label>

                <select
                  value={draft.endTime}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      endTime: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-200/60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-600 dark:focus:ring-slate-800"
                >
                  <option value="">{t("scheduler.quickAdd.endLabel")}</option>
                  {endOptions.map((time) => (
                    <option key={time} value={time}>
                      {formatTimeOptionLabel(time)}
                    </option>
                  ))}
                </select>

                {fieldErrors.end ? (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {fieldErrors.end}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  {t("scheduler.quickAdd.durationLabel")}
                </label>

                <div className="flex flex-wrap gap-2">
                  {[
                    { label: t("scheduler.quickAdd.duration3"), hours: 3 },
                    { label: t("scheduler.quickAdd.duration5"), hours: 5 },
                    { label: t("scheduler.quickAdd.duration7"), hours: 7 },
                    { label: t("scheduler.quickAdd.duration75"), hours: 7.5 },
                    { label: t("scheduler.quickAdd.duration8"), hours: 8 },
                    { label: t("scheduler.quickAdd.duration9"), hours: 9 },
                    { label: t("scheduler.quickAdd.duration11"), hours: 11 },
                    { label: t("scheduler.quickAdd.duration12"), hours: 12 },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => applyDuration(item.hours)}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  {t("scheduler.quickAdd.remarksLabel")}
                </label>

                <textarea
                  value={draft.remarks}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      remarks: e.target.value,
                    }))
                  }
                  placeholder={t("scheduler.quickAdd.remarksPlaceholder")}
                  rows={2}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-4 focus:ring-slate-200/60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-600 dark:focus:ring-slate-800"
                />
              </div>
            </div>

            {error ? (
              <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            {t("scheduler.quickAdd.cancelButton")}
          </button>

          <button
            type="button"
            onClick={() => {
              void handleSave();
            }}
            disabled={!isValid || saving}
            className={[
              "rounded-xl px-5 py-2 text-sm font-semibold transition",
              !isValid || saving
                ? "cursor-not-allowed bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500"
                : "bg-slate-900 text-white hover:shadow-md dark:bg-white dark:text-slate-900",
            ].join(" ")}
          >
            {saving
              ? t("scheduler.quickAdd.savingButton")
              : t("scheduler.quickAdd.saveButton")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}