"use client";

/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/quickload/SchedulerQuickLoadRuntimeSection.tsx

   PURPOSE
   ----------------------------------------------------------------------
   QuickLoad runtime section wrapper for Scheduler.
   Handles QuickLoad state preparation, runtime refresh wiring, and prop
   forwarding into QuickLoadRoot.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-05-26
    - ADD: showFilters prop to control QuickLoad filter visibility from workspace header
    - CHANGE: forward showFilters to QuickLoadRoot as the single source of truth
    - KEEP: QuickLoad state mapping, runtime refresh, and row patching logic unchanged
    - KEEP: no backend, dispatch, or scheduling mutation changes
    - RESULT: QuickLoad filter visibility is controlled by SchedulerWorkspaceView without duplicating local state
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";

import { QuickLoadRoot } from "./QuickLoadRoot";
import type { RawAvailabilityEntry } from "./quickLoadAvailabilityTransform";
import type { SchedulerState, JobSlot } from "../types";
import type { SchedulerBoardRow } from "@/components/scheduler/shared/boardProjection";
import { getString } from "../workspace/utils/workspaceFormatters";

type Props = {
  schedulerState: SchedulerState;
  tenantId: string;
  startDate: string;
  endDate: string;
  onDateRangeChange: (start: string, end: string) => void;
  onRefreshResults: (reason: "manual") => Promise<void>;
  showFilters: boolean;
  onRuntimeRowsPatched?: (input: {
    workerId: string;
    date: string;
    rows: SchedulerBoardRow[];
  }) => void;
};

function isWorkspaceOffSlot(slotItem: JobSlot): boolean {
  const record = slotItem as unknown as Record<string, unknown>;

  const status = (getString(record["status"]) || "").trim().toUpperCase();
  const shift = (getString(record["shift"]) || "").trim().toUpperCase();
  const outletId = (getString(record["outlet_id"]) || "").trim().toUpperCase();
  const outletName = (getString(record["outlet_name"]) || "").trim().toUpperCase();
  return (
    status === "OFF" ||
    shift === "OFF" ||
    outletId === "OFF" ||
    outletName === "OFF"
  );
}
function isSlotInsideDateRange(
  slotItem: JobSlot,
  startDate: string,
  endDate: string
): boolean {
  const record = slotItem as Record<string, unknown>;

  const date =
    getString(record["date"]) ||
    getString(record["shift_date"]);

  if (!date) {
    return false;
  }

  return date >= startDate && date <= endDate;
}
const lastWorkspaceOffSlotMap = new Map<string, JobSlot>();

function getWorkspaceQuickLoadSlotKey(slotItem: JobSlot): string {
  const record = slotItem as Record<string, unknown>;

  return (
    getString(record["source_sk"]) ||
    getString(record["sk"]) ||
    getString(record["id"]) ||
    getString(record["slot_id"]) ||
    [
      getString(record["date"]),
      getString(record["shift_date"]),
      getString(record["worker_id"]),
      getString(record["outlet_id"]),
      getString(record["shift"]),
      getString(record["start_time"]),
      getString(record["end_time"]),
    ]
      .filter(Boolean)
      .join("#")
  );
}

function buildQuickLoadSchedulerStateWithOffFallback(
  state: SchedulerState,
  startDate: string,
  endDate: string
): SchedulerState {
  const slotMap = new Map<string, JobSlot>();

  for (const slotItem of state.slots) {
    const key = getWorkspaceQuickLoadSlotKey(slotItem);
    slotMap.set(key, slotItem);

    if (isWorkspaceOffSlot(slotItem)) {
      lastWorkspaceOffSlotMap.set(key, slotItem);
    }
  }

  for (const [key, offSlot] of lastWorkspaceOffSlotMap.entries()) {
    if (!isSlotInsideDateRange(offSlot, startDate, endDate)) {
      lastWorkspaceOffSlotMap.delete(key);
      continue;
    }

    if (!slotMap.has(key)) {
      slotMap.set(key, offSlot);
    }
  }

  return {
    ...state,
    slots: Array.from(slotMap.values()),
  };
}

export function SchedulerQuickLoadRuntimeSection({
  schedulerState,
  tenantId,
  startDate,
  endDate,
  onDateRangeChange,
  onRefreshResults,
  showFilters,
  onRuntimeRowsPatched,
}: Props) {
  const [quickLoadLoading, setQuickLoadLoading] = useState(false);
  const [availabilityEntries, setAvailabilityEntries] = useState<
    RawAvailabilityEntry[]
  >([]);

  useEffect(() => {
    async function loadAvailability() {
      if (!tenantId || !startDate) return;

      const url = `/api/workforce/availability/list?tenant_id=${tenantId}&week_start=${startDate}`;

      try {
        const response = await fetch(url, {
          method: "GET",
          cache: "no-store",
        });

        const json = await response.json();

        const entries = Array.isArray(json.entries)
          ? json.entries
          : Array.isArray(json.data?.entries)
            ? json.data.entries
            : [];

        setAvailabilityEntries(entries);
      } catch (error) {
        console.error("[availability] load failed", error);
        setAvailabilityEntries([]);
      }
    }

    void loadAvailability();
  }, [tenantId, startDate]);

  function handleQuickLoadDateRangeChange(start: string, end: string): void {
    setQuickLoadLoading(true);
    onDateRangeChange(start, end);
  }

  useEffect(() => {
    if (!quickLoadLoading) return;
    if (!tenantId || !startDate || !endDate) return;

    void onRefreshResults("manual").finally(() => {
      setQuickLoadLoading(false);
    });
  }, [quickLoadLoading, tenantId, startDate, endDate, onRefreshResults]);

  const quickLoadSchedulerState = useMemo(() => {
    const nextState = buildQuickLoadSchedulerStateWithOffFallback(
      schedulerState,
      startDate,
      endDate
    );

    return {
      ...nextState,
      availability: availabilityEntries,
    };
  }, [schedulerState, availabilityEntries, startDate, endDate]);

  return (
    <QuickLoadRoot
      schedulerState={quickLoadSchedulerState}
      tenantId={tenantId}
      startDate={startDate}
      endDate={endDate}
      isLoading={quickLoadLoading}
      showFilters={showFilters}
      onDateRangeChange={handleQuickLoadDateRangeChange}
      onRuntimeRowsPatched={onRuntimeRowsPatched}
    />
  );
}