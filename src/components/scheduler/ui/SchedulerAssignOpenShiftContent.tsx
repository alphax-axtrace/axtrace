"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerAssignOpenShiftContent.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Extracted assign-open-shift drawer content from SchedulerWeeklyBoard.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - EXTRACT: move SchedulerAssignOpenShiftContent out of SchedulerWeeklyBoard
   - KEEP: search, count summary, open shift CTA, and styling unchanged
   ====================================================================== */

import React, { useMemo, useState } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import SchedulerSearchBar from "./SchedulerSearchBar";
import type { SchedulerState } from "../types";
import type { AggregatedOpenShiftCard } from "./SchedulerOpenShiftsContent";
import {
  formatDurationHours,
  getWorkerLabel,
} from "../workspace/utils/weeklyBoardHelpers";
import {
  getOpenShiftPriorityBadgeClass,
  getOpenShiftPriorityLabel,
} from "./openShiftPriority";

export default function SchedulerAssignOpenShiftContent(props: {
  worker: SchedulerState["workers"][number];
  dayKey: string;
  dayLabel: string;
  items: AggregatedOpenShiftCard[];
  onAssign: (slotId: string) => void;
}) {
  const { worker, dayLabel, items, onAssign } = props;
  const [searchText, setSearchText] = useState("");
  const { t } = useI18n();

  const filteredItems = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    if (!keyword) return items;

    return items.filter((item) => {
      const haystack = [
        item.outletLabel,
        item.dayLabel,
        item.timeLabel,
        item.shiftLabel,
        formatDurationHours(item.representativeOpenSlot),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(keyword);
    });
  }, [items, searchText]);

  return (
    <div className="flex h-full min-h-0 flex-col rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="shrink-0 space-y-4">
        <section className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t("scheduler.boardUI.worker")}
              </div>

              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {getWorkerLabel(worker)}
              </div>

              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {worker.id} • {dayLabel}
              </div>

              <div className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                {t("scheduler.boardUI.drawerSubtitle")}
              </div>
            </div>

            <div className="shrink-0">
              <div className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {t("scheduler.boardUI.openShift")}
              </div>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-2">
          <SchedulerSearchBar
            value={searchText}
            onChange={setSearchText}
            onReset={() => setSearchText("")}
            placeholder={t("scheduler.filters.searchShift")}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="mt-4 space-y-3">
          <section className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t("scheduler.boardUI.openShifts")}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {filteredItems.length}
                </div>
              </div>

              <div className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {filteredItems.length > 0
                  ? t("scheduler.status.ready")
                  : t("scheduler.status.unavailable")}
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {!filteredItems.length ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 dark:border-slate-800">
                  <div className="text-sm text-slate-700 dark:text-slate-200">
                    {items.length > 0
                      ? t("scheduler.boardUI.empty.noMatch")
                      : t("scheduler.boardUI.empty.noShifts")}
                  </div>

                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {items.length > 0
                      ? t("common.search")
                      : t("scheduler.boardUI.empty.noShifts")}
                  </div>
                </div>
              ) : (
                <>
                  {filteredItems.map((item) => (
                    <button
                      key={item.aggregateKey}
                      type="button"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-left transition hover:bg-slate-50 active:scale-[0.995] dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900/40"
                      onClick={() => onAssign(item.representativeOpenSlot.id)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {item.outletLabel}
                            </div>

                            <span className={getOpenShiftPriorityBadgeClass(item.priority)}>
                              {getOpenShiftPriorityLabel(item.priority)}
                            </span>
                          </div>

                          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {dayLabel} • {item.timeLabel}
                            {formatDurationHours(item.representativeOpenSlot)
                              ? ` • ${formatDurationHours(item.representativeOpenSlot)}`
                              : ""}
                          </div>

                          <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                            {item.assignedCount} / {item.requiredCount}{" "}
                            {t("scheduler.boardUI.assigned").toLowerCase()}
                          </div>
                        </div>

                        <div className="shrink-0 rounded-full border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-slate-950 dark:text-emerald-300">
                          {t("scheduler.boardUI.assign")}
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}