"use client";

import { useMemo, useState } from "react";
import { Filter, X } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  buildQuickLoadState,
  buildWorkerWeekRows,
} from "./quickLoadTransform";
import { QuickLoadToolbar } from "./QuickLoadToolbar";
import { WorkerWeekView } from "./WorkerWeekView";
import {
  getSchedulerWeekStartDate,
  normalizeToSchedulerWeekStart,
} from "./quickLoadDateUtils";
import type { QuickLoadFilters } from "./types";
import {
  buildAvailabilityOverlay,
  type RawAvailabilityEntry,
} from "./quickLoadAvailabilityTransform";

type QuickLoadRootProps = {
  schedulerState: unknown;
  startDate?: string;
  endDate?: string;
  isLoading?: boolean;
  onDateRangeChange?: (start: string, end: string) => void;
};
function normalizeWorkerIdForAvailability(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

export function QuickLoadRoot({
  schedulerState,
  startDate,
  isLoading,
  onDateRangeChange,
}: QuickLoadRootProps) {
  const { t } = useI18n();

const quickLoadState = useMemo(() => {
  if (typeof schedulerState !== "object" || schedulerState === null) {
    return buildQuickLoadState({});
  }

  const record = schedulerState as Record<string, unknown>;

  const normalizedSchedulerState = {
    ...record,
    slots: Array.isArray(record.slots)
      ? record.slots
      : Array.isArray(record.schedule_rows)
        ? record.schedule_rows
        : Array.isArray(record.rows)
          ? record.rows
          : [],
  };

  return buildQuickLoadState(
    normalizedSchedulerState as Parameters<typeof buildQuickLoadState>[0]
  );
}, [schedulerState]);

const availabilityOverlays = useMemo(() => {
  const record =
    typeof schedulerState === "object" && schedulerState !== null
      ? (schedulerState as Record<string, unknown>)
      : {};

  const rawAvailability = Array.isArray(record.availability)
    ? record.availability
    : Array.isArray(record.availability_rows)
      ? record.availability_rows
      : Array.isArray(record.availability_entries)
        ? record.availability_entries
        : [];

  return rawAvailability
    .map((entry) => buildAvailabilityOverlay(entry as RawAvailabilityEntry))
    .filter((overlay): overlay is NonNullable<typeof overlay> => overlay !== null);
}, [schedulerState]);

  const schedulerLoadedWeekStartDate = useMemo(() => {
    const firstShiftDate = quickLoadState.shifts
      .map((shift) => shift.date)
      .filter((date): date is string => typeof date === "string")
      .sort()[0];

    return firstShiftDate
      ? normalizeToSchedulerWeekStart(firstShiftDate)
      : getSchedulerWeekStartDate();
  }, [quickLoadState.shifts]);

  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState<QuickLoadFilters>(() => ({
    periodMode: "week",
    groupBy: "worker",
    workerIds: ["all"],
    outletIds: ["all"],
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    weekStartDate: schedulerLoadedWeekStartDate,
  }));

const effectiveWeekStartDate = normalizeToSchedulerWeekStart(
  startDate || filters.weekStartDate || schedulerLoadedWeekStartDate
);
console.log("QUICKLOAD ROOT ACTIVE");
const workerWeekRows = useMemo(() => {
  const rows = buildWorkerWeekRows({
    quickLoadState,
    startDate: effectiveWeekStartDate,
    workerIds: filters.workerIds,
    outletIds: filters.outletIds,
  });
console.log("worker rows debug", {
  rowsCount: rows.length,
  firstRow: rows[0],
  availabilityOverlaysCount: availabilityOverlays.length,
});
return rows.map((row) => {
  const matchedCount = availabilityOverlays.filter(
    (overlay) =>
      normalizeWorkerIdForAvailability(overlay.workerId) ===
      normalizeWorkerIdForAvailability(row.worker.id)
  ).length;

  if (availabilityOverlays.length > 0) {
    console.log("availability match debug", {
      rowWorkerId: row.worker.id,
      normalizedRowWorkerId: normalizeWorkerIdForAvailability(row.worker.id),
      matchedCount,
      firstOverlay: availabilityOverlays[0],
      firstOverlayNormalized: normalizeWorkerIdForAvailability(
        availabilityOverlays[0]?.workerId ?? ""
      ),
    });
  }

  return {
    ...row,
    days: row.days.map((day) => ({
      ...day,
      availability: availabilityOverlays.filter(
        (overlay) =>
          normalizeWorkerIdForAvailability(overlay.workerId) ===
            normalizeWorkerIdForAvailability(row.worker.id) &&
          overlay.date === day.date
      ),
    })),
  };
});
}, [
  quickLoadState,
  effectiveWeekStartDate,
  filters.workerIds,
  filters.outletIds,
  availabilityOverlays,
]);

  const hasWorkers = quickLoadState.workers.length > 0;

  return (
    <section className="flex h-full min-h-0 flex-col bg-slate-50 dark:bg-slate-950">
      <div className="shrink-0 border-b border-slate-200 bg-white px-3 py-1 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowFilters((value) => !value)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            {showFilters ? <X size={14} /> : <Filter size={14} />}
          </button>
        </div>

        {showFilters ? (
          <div className="mt-2">
            <QuickLoadToolbar
              filters={{
                ...filters,
                periodMode: "week",
                groupBy: "worker",
                weekStartDate: effectiveWeekStartDate,
              }}
              workers={quickLoadState.workers}
              outlets={quickLoadState.outlets}
              outletGroups={quickLoadState.outletGroups}
              onChange={setFilters}
              onDateRangeChange={onDateRangeChange}
            />
          </div>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {isLoading ? (
          <div className="p-4">
            <div className="relative h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className="absolute inset-y-0 left-0 w-1/3 animate-[slide_1.2s_linear_infinite] rounded-full bg-blue-500" />
            </div>

            <style jsx>{`
              @keyframes slide {
                0% {
                  transform: translateX(-100%);
                }
                100% {
                  transform: translateX(300%);
                }
              }
            `}</style>
          </div>
        ) : !hasWorkers ? (
          <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
            {t("scheduler.quickload.loading")}
          </div>
        ) : workerWeekRows.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
            {t("scheduler.quickload.noData")}
          </div>
        ) : (
          <WorkerWeekView
            startDate={effectiveWeekStartDate}
            rows={workerWeekRows}
          />
        )}
      </div>
    </section>
  );
}