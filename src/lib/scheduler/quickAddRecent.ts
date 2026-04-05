/* ======================================================================
   src/lib/scheduler/quickAddRecent.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-05
   - ADD: worker-scoped recent quick add storage for scheduler MVP
   - ADD: max 5 recent patterns per worker
   - ADD: dedupe by workerId + outletId + startTime + endTime + mode
   - ADD: safe localStorage parsing and validation
   - KEEP: additive only
   - KEEP: no any
   ====================================================================== */

import type { SchedulerQuickAddMode } from "@/components/scheduler/workspace/api/schedulerWorkspaceApi";

const RECENT_QUICK_ADD_STORAGE_KEY =
  "axtrace.scheduler.quickadd.recentPatterns.v2";

export type RecentQuickAddItem = {
  workerId: string;
  outletId: string;
  outletName: string;
  startTime: string;
  endTime: string;
  mode: SchedulerQuickAddMode;
  updatedAt: number;
};

type RecentQuickAddStore = Record<string, RecentQuickAddItem[]>;

function isSchedulerQuickAddMode(value: unknown): value is SchedulerQuickAddMode {
  return (
    value === "shift" ||
    value === "off" ||
    value === "discipline_issue"
  );
}

function isRecentQuickAddItem(value: unknown): value is RecentQuickAddItem {
  if (!value || typeof value !== "object") return false;

  const record = value as Record<string, unknown>;

  return (
    typeof record["workerId"] === "string" &&
    typeof record["outletId"] === "string" &&
    typeof record["outletName"] === "string" &&
    typeof record["startTime"] === "string" &&
    typeof record["endTime"] === "string" &&
    isSchedulerQuickAddMode(record["mode"]) &&
    typeof record["updatedAt"] === "number"
  );
}

function normalizeLegacyArray(items: RecentQuickAddItem[]): RecentQuickAddStore {
  const store: RecentQuickAddStore = {};

  for (const item of items) {
    if (!item.workerId.trim()) continue;

    const current = store[item.workerId] ?? [];
    store[item.workerId] = [...current, item];
  }

  return store;
}

function loadStore(): RecentQuickAddStore {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(RECENT_QUICK_ADD_STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw) as unknown;

    if (Array.isArray(parsed)) {
      const legacyItems = parsed.filter(isRecentQuickAddItem);
      return normalizeLegacyArray(legacyItems);
    }

    if (!parsed || typeof parsed !== "object") return {};

    const record = parsed as Record<string, unknown>;
    const result: RecentQuickAddStore = {};

    for (const [workerId, value] of Object.entries(record)) {
      if (!Array.isArray(value)) continue;

      const validItems = value
        .filter(isRecentQuickAddItem)
        .filter((item) => item.workerId === workerId);

      result[workerId] = validItems;
    }

    return result;
  } catch {
    return {};
  }
}

function saveStore(store: RecentQuickAddStore) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    RECENT_QUICK_ADD_STORAGE_KEY,
    JSON.stringify(store)
  );
}

function isSamePattern(
  left: RecentQuickAddItem,
  right: RecentQuickAddItem
): boolean {
  return (
    left.workerId === right.workerId &&
    left.outletId === right.outletId &&
    left.startTime === right.startTime &&
    left.endTime === right.endTime &&
    left.mode === right.mode
  );
}

export function loadRecentQuickAddItemsByWorker(
  workerId: string
): RecentQuickAddItem[] {
  if (!workerId.trim()) return [];

  const store = loadStore();
  const items = store[workerId] ?? [];

  return [...items].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
}

export function saveRecentQuickAddItem(item: {
  workerId: string;
  outletId: string;
  outletName: string;
  startTime: string;
  endTime: string;
  mode: SchedulerQuickAddMode;
}) {
  if (!item.workerId.trim()) return;
  if (!item.outletId.trim()) return;
  if (!item.outletName.trim()) return;
  if (!item.startTime.trim()) return;
  if (!item.endTime.trim()) return;

  const nextItem: RecentQuickAddItem = {
    ...item,
    updatedAt: Date.now(),
  };

  const store = loadStore();
  const currentItems = store[item.workerId] ?? [];

  const dedupedItems = currentItems.filter(
    (existing) => !isSamePattern(existing, nextItem)
  );

  store[item.workerId] = [nextItem, ...dedupedItems]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 5);

  saveStore(store);
}