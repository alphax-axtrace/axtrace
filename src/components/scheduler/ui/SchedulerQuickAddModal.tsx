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
import {
  QUICK_ADD_CATEGORY_OPTIONS,
  getQuickAddCategoryConfig,
  type SchedulerQuickAddCategory,
} from "./quickAdd/categoryConfig";
/* ======================================================================
   src/components/scheduler/ui/SchedulerQuickAddModal.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-05
   - ADD: recent quick add patterns scoped by workerId
   - ADD: max 5 recent patterns per worker
   - ADD: recent item autofill for mode / outlet / start / end
   - FIX: avoid workerId trim crash with safe guard
   - FIX: keep recent refresh after save using recentVersion trigger
   - KEEP: additive only, MVP-safe, no architecture refactor

   2026-04-06
   - REFACTOR: remove legacy localStorage-based recent quick add logic
   - REFACTOR: recommendations are now API/DynamoDB only
   - REFACTOR: remove dead recent update window event listener
   - REFACTOR: simplify save flow to backend refresh only
   - REFINE: keep premium compact suggestion pills and pulse highlight
   - KEEP: save, autofill, recommendation rendering, and backend logic unchanged
   ====================================================================== */
import { AxTagInput } from "@/components/shared/ui/AxTagInput";
import { getQuickLoadRemarkColor } from "@/components/scheduler/quickload/quickLoadRemarksConfig";
type RecentQuickAddItem = {
  workerId: string;
  outletId: string;
  outletName: string;
  startTime: string;
  endTime: string;
  mode: SchedulerQuickAddMode;
  patternType?: "shift" | "standby" | "off" | "school" | "discipline_issue";
  usageCount?: number;
};
type RecommendationCacheEntry = {
  items: RecentQuickAddItem[];
  cachedAt: number;
};

const RECOMMENDATION_CACHE_TTL_MS = 60_000;
const recommendationCache = new Map<string, RecommendationCacheEntry>();

function getRecommendationCacheKey(tenantId: string, workerId: string): string {
  return `${tenantId}::${workerId}`;
}

function getCachedRecommendations(
  tenantId: string,
  workerId: string,
): RecentQuickAddItem[] | null {
  const key = getRecommendationCacheKey(tenantId, workerId);
  const entry = recommendationCache.get(key);

  if (!entry) return null;

  if (Date.now() - entry.cachedAt > RECOMMENDATION_CACHE_TTL_MS) {
    recommendationCache.delete(key);
    return null;
  }

  return entry.items;
}

function setCachedRecommendations(
  tenantId: string,
  workerId: string,
  items: RecentQuickAddItem[],
): void {
  const key = getRecommendationCacheKey(tenantId, workerId);
  recommendationCache.set(key, {
    items,
    cachedAt: Date.now(),
  });
}

function invalidateCachedRecommendations(
  tenantId: string,
  workerId: string,
): void {
  const key = getRecommendationCacheKey(tenantId, workerId);
  recommendationCache.delete(key);
}

export type QuickAddDraft = {
  mode: SchedulerQuickAddMode;
  category: SchedulerQuickAddCategory;
  locationId: string;
  startTime: string;
  endTime: string;
  remarks: string;

  payRate: string;
};

export type QuickAddFieldErrors = {
  outlet?: string;
  start?: string;
  end?: string;
};

export type SchedulerQuickAddOutletOption = {
  id: string;
  name: string;

  service_start_date?: string;
  service_end_date?: string;
};

export type SchedulerQuickAddWorkerOption = {
  id: string;
  name: string;
  label: string;
  workerType: string;
};

export type SchedulerQuickAddPayRateOption = {
  value: string;
  label: string;
};

type SchedulerQuickAddModalProps = {
  mode?: "create" | "edit";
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

  workerOptions: SchedulerQuickAddWorkerOption[];
  selectedWorkerId: string;
  selectedWorkerName: string;
  onWorkerChange: (worker: SchedulerQuickAddWorkerOption) => void;

  payRateOptions: SchedulerQuickAddPayRateOption[];
  remarkOptions: SchedulerQuickAddPayRateOption[];
};

function getTenantId(): string {
  if (typeof window === "undefined") return "infinix";

  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("tenant");

  if (fromQuery && fromQuery.trim()) {
    return fromQuery.trim().toLowerCase();
  }

  return "infinix";
}

function isFirstRemarkOnlyTenant(tenantId: string): boolean {
  return tenantId.trim().toLowerCase() === "infinix";
}

function mapRecommendationToRecentItem(
  workerId: string,
  item: SchedulerRecommendationItem,
): RecentQuickAddItem {
  return {
    workerId,
    outletId: item.outlet_id,
    outletName: item.outlet_name,
    startTime: item.start,
    endTime: item.end,

    patternType: item.pattern_type,

    mode:
      item.pattern_type === "off"
        ? "off"
        : item.pattern_type === "school"
          ? "off"
          : item.pattern_type === "discipline_issue"
            ? "discipline_issue"
            : "shift",
    usageCount: item.usage_count ?? 0,
  };
}

function getRecentQuickAddItemKey(item: RecentQuickAddItem): string {
  return `${item.workerId}-${item.outletId}-${item.startTime}-${item.endTime}-${item.mode}`;
}

function getRecentChipTone(mode: SchedulerQuickAddMode): string {
  if (mode === "off") {
    return [
      "border-amber-200 bg-amber-50/90 text-amber-900",
      "hover:border-amber-300 hover:bg-amber-100/80",
      "dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 dark:hover:bg-amber-950/50",
    ].join(" ");
  }

  if (mode === "discipline_issue") {
    return [
      "border-rose-200 bg-rose-50/90 text-rose-900",
      "hover:border-rose-300 hover:bg-rose-100/80",
      "dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200 dark:hover:bg-rose-950/50",
    ].join(" ");
  }

  return [
    "border-slate-200 bg-slate-50/90 text-slate-800",
    "hover:border-slate-300 hover:bg-slate-100/80",
    "dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-800/90",
  ].join(" ");
}

function getRecentModeBadgeTone(mode: SchedulerQuickAddMode): string {
  if (mode === "off") {
    return "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200";
  }

  if (mode === "discipline_issue") {
    return "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-200";
  }

  return "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
}

function getRecentModeLabel(
  t: (key: string) => string,
  mode: SchedulerQuickAddMode,
): string {
  if (mode === "off") return t("scheduler.quickAdd.modeOff");
  if (mode === "discipline_issue") {
    return t("scheduler.quickAdd.modeDisciplineIssue");
  }
  return t("scheduler.quickAdd.modeShift");
}

export default function SchedulerQuickAddModal(
  props: SchedulerQuickAddModalProps,
) {
  const {
    mode = "create",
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
    workerOptions = [],
    selectedWorkerId,
    selectedWorkerName,
    onWorkerChange,
    payRateOptions,
    remarkOptions,
  } = props;

  const { t } = useI18n();
  const tenantId = getTenantId();
  const safeWorkerId =
    typeof selectedWorkerId === "string" && selectedWorkerId.trim()
      ? selectedWorkerId.trim()
      : typeof workerId === "string"
        ? workerId.trim()
        : "";
  const [isWorkerOpen, setIsWorkerOpen] = useState(false);
  const [workerQuery, setWorkerQuery] = useState("");
  const [workerHighlightIndex, setWorkerHighlightIndex] = useState(0);
  const [isWorkerFocused, setIsWorkerFocused] = useState(false);

  const [isOutletOpen, setIsOutletOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [isOutletFocused, setIsOutletFocused] = useState(false);
  const [recentVersion, setRecentVersion] = useState(0);
  const [recentQuickAddItems, setRecentQuickAddItems] = useState<
    RecentQuickAddItem[]
  >([]);
  const [recentQuickAddLoading, setRecentQuickAddLoading] = useState(false);
  const [pulseTopRecent, setPulseTopRecent] = useState(false);
  const [selectedRecentKey, setSelectedRecentKey] = useState<string>("");
  const workerContainerRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedWorker = useMemo(() => {
    return (
      workerOptions.find((item) => item.id === selectedWorkerId) ??
      workerOptions.find((item) => item.name === selectedWorkerName) ??
      null
    );
  }, [workerOptions, selectedWorkerId, selectedWorkerName]);

  const filteredWorkerOptions = useMemo(() => {
    const keyword = workerQuery.trim().toLowerCase();

    const sortedWorkers = [...workerOptions].sort((a, b) =>
      a.name.localeCompare(b.name),
    );

    if (!keyword) {
      return sortedWorkers;
    }

    return sortedWorkers.filter((worker) => {
      return (
        worker.id.toLowerCase().includes(keyword) ||
        worker.name.toLowerCase().includes(keyword) ||
        worker.label.toLowerCase().includes(keyword) ||
        worker.workerType.toLowerCase().includes(keyword)
      );
    });
  }, [workerOptions, workerQuery]);

  const workerPickerLabel =
    selectedWorker?.name || selectedWorkerName || workerLabel;

  const selectedOutlet = useMemo(() => {
    return (
      allOutletOptions.find((item) => item.id === draft.locationId) ?? null
    );
  }, [allOutletOptions, draft.locationId]);

  const selectedCategory = useMemo(() => {
    return getQuickAddCategoryConfig(draft.category);
  }, [draft.category]);

  const isSystemCategory = selectedCategory.locationId.trim().length > 0;
  const shouldShowPayRate = draft.category === "SHIFT";

  const remarksPreviewColor = isFirstRemarkOnlyTenant(tenantId)
    ? getQuickLoadRemarkColor(tenantId, draft.remarks)
    : null;
  useEffect(() => {
    let cancelled = false;

    async function loadRecentQuickAdd() {
      if (!open || !safeWorkerId) {
        setRecentQuickAddItems([]);
        setRecentQuickAddLoading(false);
        return;
      }

      const cached = getCachedRecommendations(tenantId, safeWorkerId);

      if (cached) {
        setRecentQuickAddItems(cached);
        setRecentQuickAddLoading(false);

        try {
          const result = await getSchedulerRecommendationsApi({
            tenant_id: tenantId,
            worker_id: safeWorkerId,
          });

          if (cancelled) return;

          if (!result.ok) {
            return;
          }

          const mappedItems = result.items.map((item) =>
            mapRecommendationToRecentItem(safeWorkerId, item),
          );

          setRecentQuickAddItems(mappedItems);
          setCachedRecommendations(tenantId, safeWorkerId, mappedItems);
        } catch (loadError) {
          if (cancelled) return;
          console.error(
            "[scheduler][recent-quick-add] background refresh failed",
            loadError,
          );
        }

        return;
      }

      try {
        setRecentQuickAddLoading(true);

        const result = await getSchedulerRecommendationsApi({
          tenant_id: tenantId,
          worker_id: safeWorkerId,
        });

        if (cancelled) return;

        if (!result.ok) {
          setRecentQuickAddItems([]);
          return;
        }

        const mappedItems = result.items.map((item) =>
          mapRecommendationToRecentItem(safeWorkerId, item),
        );

        setRecentQuickAddItems(mappedItems);
        setCachedRecommendations(tenantId, safeWorkerId, mappedItems);
      } catch (loadError) {
        if (cancelled) return;
        console.error("[scheduler][recent-quick-add] load failed", loadError);
        setRecentQuickAddItems([]);
      } finally {
        if (!cancelled) {
          setRecentQuickAddLoading(false);
        }
      }
    }

    void loadRecentQuickAdd();

    return () => {
      cancelled = true;
    };
  }, [open, safeWorkerId, recentVersion, tenantId]);

  const recentQuickAddOptions = useMemo(() => {
    return recentQuickAddItems.slice(0, 5);
  }, [recentQuickAddItems]);

  const showRecentQuickAddOptions = recentQuickAddOptions.length > 0;
  const isSearchActive =
    isOutletOpen ||
    outletQuery.trim().length > 0 ||
    isWorkerOpen ||
    workerQuery.trim().length > 0;

  useEffect(() => {
    if (!open || recentQuickAddOptions.length === 0) {
      setPulseTopRecent(false);
      return;
    }

    setPulseTopRecent(true);

    const timeout = window.setTimeout(() => {
      setPulseTopRecent(false);
    }, 1400);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [open, recentQuickAddOptions.length]);

  const isValid = useMemo(() => {
    if (!draft.startTime || !draft.endTime) return false;

    if (draft.startTime === draft.endTime) {
      return false;
    }

    if (selectedCategory.requireOutlet && !draft.locationId.trim()) {
      return false;
    }

    return true;
  }, [draft, selectedCategory.requireOutlet]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        workerContainerRef.current &&
        !workerContainerRef.current.contains(event.target as Node)
      ) {
        setIsWorkerOpen(false);
        setIsWorkerFocused(false);
      }

      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOutletOpen(false);
        setIsOutletFocused(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function commitWorkerSelection(item: SchedulerQuickAddWorkerOption) {
    onWorkerChange(item);
    setWorkerQuery("");
    setIsWorkerOpen(false);
    setIsWorkerFocused(false);
    setWorkerHighlightIndex(0);
  }

  function commitOutletSelection(item: SchedulerQuickAddOutletOption) {
    setSelectedRecentKey("");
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
    setPulseTopRecent(true);

    window.setTimeout(() => {
      setPulseTopRecent(false);
    }, 300);

    setSelectedRecentKey(getRecentQuickAddItemKey(item));

    setDraft((prev) => ({
      ...prev,

      mode: item.mode,

      category:
        item.patternType === "school"
          ? "SCHOOL"
          : item.patternType === "off"
            ? "OFF"
            : item.patternType === "discipline_issue"
              ? "DISCIPLINE_ISSUE"
              : item.patternType === "standby"
                ? "STANDBY"
                : item.outletId === "IHM_STANDBY"
                  ? "STANDBY"
                  : "SHIFT",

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
    const result = await Promise.resolve(onSave());

    if (safeWorkerId) {
      invalidateCachedRecommendations(tenantId, safeWorkerId);
    }

    setRecentVersion((prev) => prev + 1);
    setIsOutletOpen(false);
    setIsOutletFocused(false);
    setHighlightIndex(0);

    return result;
  }

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-2.5 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[880px] flex-col overflow-visible rounded-[26px] border border-slate-200/90 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.22)] dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="rounded-t-[26px] border-b border-slate-200/90 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="text-[22px] font-semibold leading-none text-slate-900 dark:text-slate-100">
                  {mode === "edit"
                    ? t("scheduler.quickAdd.editTitle")
                    : t("scheduler.quickAdd.title")}
                </div>
                <div className="hidden rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 sm:inline-flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  {t("scheduler.quickAdd.quickBadge")}
                </div>
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {mode === "edit"
                  ? t("scheduler.quickAdd.editSubtitle")
                  : t("scheduler.quickAdd.subtitle")}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:-translate-y-0.5 hover:bg-slate-50 hover:text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-900 dark:bg-slate-900/45 dark:text-slate-400">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {workerPickerLabel}
          </span>{" "}
          • {dateLabel}
        </div>

        <div className="min-h-0 flex-1 overflow-visible px-4 py-3">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                {t("scheduler.quickAdd.workerLabel")}{" "}
                {t("scheduler.quickAdd.workerRequiredSuffix")}
              </label>

              <div ref={workerContainerRef} className="relative">
                <div
                  className={[
                    "relative overflow-hidden rounded-2xl border bg-white transition-all duration-200",
                    isWorkerFocused
                      ? "border-slate-400 shadow-[0_10px_26px_rgba(15,23,42,0.10)] ring-4 ring-slate-200/60 dark:border-slate-600 dark:ring-slate-800"
                      : "border-slate-200 dark:border-slate-800",
                    "dark:bg-slate-950",
                  ].join(" ")}
                >
                  <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    ⌕
                  </div>

                  <input
                    value={
                      isWorkerFocused || workerQuery
                        ? workerQuery
                        : workerPickerLabel
                    }
                    onFocus={() => {
                      setWorkerQuery("");
                      setIsWorkerFocused(true);
                      setIsWorkerOpen(true);
                    }}
                    onChange={(event) => {
                      setWorkerQuery(event.target.value);
                      setWorkerHighlightIndex(0);
                      setIsWorkerOpen(true);
                    }}
                    onKeyDown={(event) => {
                      if (!filteredWorkerOptions.length) return;

                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setWorkerHighlightIndex((prev) =>
                          prev + 1 >= filteredWorkerOptions.length
                            ? 0
                            : prev + 1,
                        );
                      }

                      if (event.key === "ArrowUp") {
                        event.preventDefault();
                        setWorkerHighlightIndex((prev) =>
                          prev - 1 < 0
                            ? filteredWorkerOptions.length - 1
                            : prev - 1,
                        );
                      }

                      if (event.key === "Enter") {
                        event.preventDefault();

                        const selected =
                          filteredWorkerOptions[workerHighlightIndex];
                        if (!selected) return;

                        commitWorkerSelection(selected);
                      }

                      if (event.key === "Escape") {
                        setIsWorkerOpen(false);
                        setIsWorkerFocused(false);
                      }
                    }}
                    placeholder={t(
                      "scheduler.quickAdd.workerSearchPlaceholder",
                    )}
                    className="h-10 w-full bg-transparent pl-10 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
                  />
                </div>

                {isWorkerOpen && filteredWorkerOptions.length > 0 ? (
                  <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_40px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-slate-950">
                    <div className="border-b border-slate-100 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 dark:border-slate-900 dark:text-slate-500">
                      {t("scheduler.quickAdd.workerBestMatches")}
                    </div>

                    <div className="max-h-56 overflow-auto py-1">
                      {filteredWorkerOptions.slice(0, 8).map((item, index) => {
                        const highlighted = index === workerHighlightIndex;
                        const selected = item.id === selectedWorkerId;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => commitWorkerSelection(item)}
                            className={[
                              "block w-full px-3 py-2.5 text-left transition",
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
                                  {item.label ? ` • ${item.label}` : ""}
                                </div>
                              </div>

                              {selected ? (
                                <div className="shrink-0 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-slate-900">
                                  {t("scheduler.quickAdd.workerSelectedBadge")}
                                </div>
                              ) : highlighted ? (
                                <div className="shrink-0 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-slate-900">
                                  {t("scheduler.quickAdd.enterBadge")}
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

              {selectedWorker ? (
                <div className="mt-1">
                  <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                    <span className="max-w-[280px] truncate">
                      {selectedWorker.name}
                    </span>
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-slate-400">
                      {selectedWorker.workerType}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {QUICK_ADD_CATEGORY_OPTIONS.map((item) => {
                    const active = draft.category === item.key;

                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setSelectedRecentKey("");

                          setDraft((prev) => ({
                            ...prev,
                            category: item.key,
                            mode: item.mode,
                            locationId: item.locationId,
                            payRate: item.key === "SHIFT" ? prev.payRate : "",
                          }));

                          setOutletQuery(item.locationLabel);

                          setIsOutletOpen(false);
                          setIsOutletFocused(false);
                          setHighlightIndex(0);
                        }}
                        className={[
                          "flex h-10 items-center justify-center rounded-2xl border text-sm font-semibold transition-all duration-150",
                          active
                            ? "border-slate-900 bg-slate-900 text-white shadow-[0_8px_24px_rgba(15,23,42,0.16)] dark:border-white dark:bg-white dark:text-slate-900"
                            : "border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900",
                        ].join(" ")}
                      >
                        {t(item.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {!isSystemCategory ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                    {t("scheduler.quickAdd.recentLabel")}
                  </label>
                  {recentQuickAddLoading ? (
                    <div className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                      {t("scheduler.quickAdd.recentLoading")}
                    </div>
                  ) : null}
                </div>

                {showRecentQuickAddOptions ? (
                  <div
                    className={[
                      "flex flex-wrap gap-1.5 transition-all duration-200",
                      isSearchActive
                        ? "opacity-50 scale-[0.98]"
                        : "opacity-100 scale-100",
                    ].join(" ")}
                  >
                    {recentQuickAddOptions.map((item, index) => (
                      <button
                        key={getRecentQuickAddItemKey(item)}
                        type="button"
                        onClick={() => applyRecentQuickAddItem(item)}
                        className={[
                          "group inline-flex max-w-full items-center gap-2 rounded-full border px-2.5 py-1.5 text-left transition-all duration-150",
                          "hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(15,23,42,0.08)]",
                          selectedRecentKey === getRecentQuickAddItemKey(item)
                            ? "ring-2 ring-slate-900 shadow-[0_0_0_6px_rgba(15,23,42,0.08)] dark:ring-white dark:shadow-[0_0_0_6px_rgba(255,255,255,0.08)]"
                            : index === 0 && pulseTopRecent
                              ? "ring-2 ring-slate-300 shadow-[0_0_0_6px_rgba(148,163,184,0.12)] dark:ring-slate-600 dark:shadow-[0_0_0_6px_rgba(71,85,105,0.18)] animate-pulse"
                              : "",
                          getRecentChipTone(item.mode),
                        ].join(" ")}
                      >
                        <span
                          className={[
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                            getRecentModeBadgeTone(item.mode),
                          ].join(" ")}
                        >
                          {getRecentModeLabel(t, item.mode)}
                        </span>

                        <span className="min-w-0 truncate text-xs font-medium">
                          {item.outletName} •{" "}
                          {formatTimeOptionLabel(item.startTime)}–
                          {formatTimeOptionLabel(item.endTime)}
                        </span>

                        {item.usageCount && item.usageCount > 1 ? (
                          <span className="shrink-0 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-950/70 dark:text-slate-300">
                            {t("scheduler.quickAdd.recentUsage").replace(
                              "{count}",
                              String(item.usageCount),
                            )}
                          </span>
                        ) : null}

                        {index === 0 ? (
                          <span className="shrink-0 rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-slate-900">
                            {t("scheduler.quickAdd.aiBadge")}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {!isSystemCategory ? (
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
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
                          ? "border-slate-400 shadow-[0_10px_26px_rgba(15,23,42,0.10)] ring-4 ring-slate-200/60 dark:border-slate-600 dark:ring-slate-800"
                          : "border-slate-200 dark:border-slate-800",
                        "dark:bg-slate-950",
                      ].join(" ")}
                    >
                      <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                        ⌕
                      </div>

                      <input
                        value={outletQuery}
                        onFocus={() => {
                          setIsOutletFocused(true);
                          setIsOutletOpen(true);
                        }}
                        onChange={(e) => {
                          const value = e.target.value;

                          // 🔥 clear selected chip when user types
                          setSelectedRecentKey("");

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
                              prev + 1 >= filteredOutletOptions.length
                                ? 0
                                : prev + 1,
                            );
                          }

                          if (e.key === "ArrowUp") {
                            e.preventDefault();
                            setHighlightIndex((prev) =>
                              prev - 1 < 0
                                ? filteredOutletOptions.length - 1
                                : prev - 1,
                            );
                          }

                          if (e.key === "Enter") {
                            e.preventDefault();

                            const selected =
                              filteredOutletOptions[highlightIndex];
                            if (!selected) return;

                            commitOutletSelection(selected);
                          }

                          if (e.key === "Escape") {
                            setIsOutletOpen(false);
                            setIsOutletFocused(false);
                          }
                        }}
                        placeholder={t(
                          "scheduler.quickAdd.outletSearchPlaceholder",
                        )}
                        className="h-10 w-full bg-transparent pl-10 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
                      />
                    </div>

                    {isOutletOpen && filteredOutletOptions.length > 0 ? (
                      <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_40px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-slate-950">
                        <div className="border-b border-slate-100 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 dark:border-slate-900 dark:text-slate-500">
                          {t("scheduler.quickAdd.bestMatches")}
                        </div>

                        <div className="max-h-56 overflow-auto py-1">
                          {filteredOutletOptions
                            .slice(0, 5)
                            .map((item, index) => {
                              const highlighted = index === highlightIndex;

                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => commitOutletSelection(item)}
                                  className={[
                                    "block w-full px-3 py-2.5 text-left transition",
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
                                        {t("scheduler.quickAdd.enterBadge")}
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

                  {selectedOutlet ? (
                    <div className="mt-1">
                      <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                        <span className="max-w-[280px] truncate">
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
                <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                  {t("scheduler.quickAdd.startLabel")}
                </label>

                <select
                  value={draft.startTime}
                  onChange={(e) => {
                    setSelectedRecentKey("");
                    setDraft((prev) => ({
                      ...prev,
                      startTime: e.target.value,
                    }));
                  }}
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-200/60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-600 dark:focus:ring-slate-800"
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
                <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                  {t("scheduler.quickAdd.endLabel")}
                </label>

                <select
                  value={draft.endTime}
                  onChange={(e) => {
                    setSelectedRecentKey("");
                    setDraft((prev) => ({
                      ...prev,
                      endTime: e.target.value,
                    }));
                  }}
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-200/60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-600 dark:focus:ring-slate-800"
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

              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                  {t("scheduler.quickAdd.durationLabel")}
                </label>

                <div className="flex flex-wrap gap-1.5">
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
                      className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              {shouldShowPayRate ? (
                <div className="space-y-1.5 md:col-span-1">
                  <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                    {t("scheduler.quickAdd.payRateLabel")}
                  </label>

                  <AxTagInput
                    value={draft.payRate ? [draft.payRate] : []}
                    options={payRateOptions}
                    placeholder={t("scheduler.quickAdd.payRatePlaceholder")}
                    addLabel={t("common.add")}
                    dropdownPlacement="top"
                    singleSelect
                    allowCustom
                    onChange={(nextValue) =>
                      setDraft((prev) => ({
                        ...prev,
                        payRate: nextValue[0] ?? "",
                      }))
                    }
                  />
                </div>
              ) : null}
              <div className="space-y-1.5 md:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                    {t("scheduler.quickAdd.remarksLabel")}
                  </label>

                  {isFirstRemarkOnlyTenant(tenantId) ? (
                    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                      {t("scheduler.quickAdd.remarksFirstColorHint")}
                    </span>
                  ) : null}
                </div>

                <div
                  className={[
                    "rounded-[18px] transition",
                    remarksPreviewColor
                      ? "ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-950"
                      : "",
                  ].join(" ")}
                  style={
                    remarksPreviewColor
                      ? {
                        borderColor: remarksPreviewColor,
                        boxShadow: `0 0 0 2px ${remarksPreviewColor}`,
                      }
                      : undefined
                  }
                >
                  <AxTagInput
                    value={draft.remarks
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean)}
                    options={remarkOptions}
                    placeholder={t("scheduler.quickAdd.remarksPlaceholder")}
                    addLabel={t("common.add")}
                    allowCustom
                    dropdownPlacement="top"
                    dropdownClassName="max-h-72"
                    onChange={(nextValue) =>
                      setDraft((prev) => ({
                        ...prev,
                        remarks: nextValue.join(", "),
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            {error ? (
              <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="hidden text-xs text-slate-400 sm:block dark:text-slate-500">
            {isValid
              ? t("scheduler.quickAdd.subtitle")
              : t("scheduler.quickAdd.outletSearchPlaceholder")}
          </div>

          <div className="ml-auto flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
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
                "rounded-2xl px-5 py-2 text-sm font-semibold transition-all duration-150",
                !isValid || saving
                  ? "cursor-not-allowed bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500"
                  : "bg-slate-900 text-white shadow-[0_10px_26px_rgba(15,23,42,0.16)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(15,23,42,0.20)] dark:bg-white dark:text-slate-900",
              ].join(" ")}
            >
              {saving
                ? t("scheduler.quickAdd.savingButton")
                : t("scheduler.quickAdd.saveButton")}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
