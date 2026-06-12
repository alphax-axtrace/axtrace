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
    
    2026-05-29
    - RESTORE: base week availability load in QuickLoad wrapper
    - REMOVE: ax:scheduler-workspace-refresh listener from this wrapper
    - CHANGE: availability now uses base week load plus QuickLoadRoot worker/date patch pipeline
    - KEEP: runtime row patching unchanged
    - KEEP: OFF fallback state preparation unchanged
    - ADD: QuickLoad notify pipeline props
    - ADD: onPreviewNotifySlot passthrough
    - ADD: onNotifyWorkerSlots passthrough
    - KEEP: availability loading unchanged
    - KEEP: runtime refresh unchanged
    - KEEP: OFF fallback preparation unchanged
    - RESULT: QuickLoadRoot can reuse Scheduler notify infrastructure

    2026-05-31
    - FIX: resolve React Hooks set-state-in-effect lint violations in QuickLoad availability reload effects
    - CLEANUP: remove duplicate availability reload triggers while preserving initial load and refresh-complete reload behavior
   ====================================================================== */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { QuickLoadRoot } from "./QuickLoadRoot";
import type { RawAvailabilityEntry } from "./quickLoadAvailabilityTransform";
import type { SchedulerState, JobSlot } from "../types";
import type {
  FrontendDispatchPreview,
} from "../workspace/dispatch/dispatchTypes";
import type { SchedulerBoardRow } from "@/components/scheduler/shared/boardProjection";
import { getString } from "../workspace/utils/workspaceFormatters";
import { updateRuntimeConfirmationStatus } from "../workspace/api/schedulerWorkspaceApi";

type Props = {
  schedulerState: SchedulerState;
  tenantId: string;
  startDate: string;
  endDate: string;
  refreshLoading?: boolean;

  onDateRangeChange: (
    start: string,
    end: string
  ) => void;

  onRefreshResults: (
    reason: "manual"
  ) => Promise<void>;

  showFilters: boolean;

  onRuntimeRowsPatched?: (input: {
    workerId: string;
    date: string;
    rows: SchedulerBoardRow[];
  }) => void;

  onPreviewNotifySlot?: (
    slotId: string,
    options?: {
      phoneOverride?: string;
    }
  ) => Promise<FrontendDispatchPreview>;

  onNotifyWorkerSlots?: (
    slotIds: string[],
    options?: {
      phoneOverride?: string;
      mode?: "worker_weekly" | "generic_batch";
      workerId?: string;
    }
  ) => Promise<{
    ok: boolean;
    reason?: string;
  }>;
  autoAssignFeedbackMessage?: string;
  autoAssignFeedbackTone?: "success" | "warning" | "error";
  autoAssignUndoVisible?: boolean;
  autoAssignUndoLoading?: boolean;
  onUndoLastAutoAssign?: () => Promise<void>;
  onDismissAutoAssignFeedback?: () => void;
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

function scheduleQuickLoadRuntimeTask(task: () => void): () => void {
  const taskId = window.setTimeout(task, 0);

  return () => {
    window.clearTimeout(taskId);
  };
}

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

function isRuntimeManagedOffSource(value: unknown): boolean {
  const source = getString(value)?.trim().toUpperCase() || "";

  return source === "QUICK_ADD" || source === "FT_OFF_AUTO_CREATE";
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
      const slotRecord = slotItem as unknown as Record<string, unknown>;
      const source = getString(slotRecord["source"])?.trim().toUpperCase() || "";

      if (!isRuntimeManagedOffSource(source)) {
        lastWorkspaceOffSlotMap.set(key, slotItem);
      }
    }
  }

  const currentStateKeys = new Set(slotMap.keys());

  for (const [key, offSlot] of lastWorkspaceOffSlotMap.entries()) {
    if (!isSlotInsideDateRange(offSlot, startDate, endDate)) {
      lastWorkspaceOffSlotMap.delete(key);
      continue;
    }

    if (!slotMap.has(key)) {
      const offRecord = offSlot as unknown as Record<string, unknown>;

      if (isRuntimeManagedOffSource(offRecord["source"])) {
        lastWorkspaceOffSlotMap.delete(key);
        continue;
      }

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
  refreshLoading = false,
  onDateRangeChange,
  onRefreshResults,
  showFilters,
  onRuntimeRowsPatched,

  onPreviewNotifySlot,
  onNotifyWorkerSlots,

  autoAssignFeedbackMessage = "",
  autoAssignFeedbackTone = "success",
  autoAssignUndoVisible = false,
  autoAssignUndoLoading = false,
  onUndoLastAutoAssign,
  onDismissAutoAssignFeedback,
}: Props) {
  const [quickLoadLoading, setQuickLoadLoading] = useState(false);
  const [availabilityEntries, setAvailabilityEntries] = useState<
    RawAvailabilityEntry[]
  >([]);

  const previousRefreshLoadingRef = useRef(refreshLoading);

  const loadAvailabilityWeek = useCallback(async () => {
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
        : Array.isArray(json.items)
          ? json.items
          : Array.isArray(json.rows)
            ? json.rows
            : Array.isArray(json.data?.entries)
              ? json.data.entries
              : Array.isArray(json.data?.items)
                ? json.data.items
                : Array.isArray(json.data?.rows)
                  ? json.data.rows
                  : [];

      setAvailabilityEntries(entries);
    } catch (error) {
      console.error("[availability] load failed", error);
      setAvailabilityEntries([]);
    }
  }, [tenantId, startDate]);

  useEffect(() => {
    return scheduleQuickLoadRuntimeTask(() => {
      void loadAvailabilityWeek();
    });
  }, [loadAvailabilityWeek]);

  useEffect(() => {
    const wasRefreshing = previousRefreshLoadingRef.current;

    previousRefreshLoadingRef.current = refreshLoading;

    if (!wasRefreshing || refreshLoading) {
      return;
    }

    return scheduleQuickLoadRuntimeTask(() => {
      void loadAvailabilityWeek();
    });
  }, [refreshLoading, loadAvailabilityWeek]);

  function handleQuickLoadDateRangeChange(start: string, end: string): void {
    setQuickLoadLoading(true);
    onDateRangeChange(start, end);
  }

  useEffect(() => {
    if (!quickLoadLoading) return;
    if (!tenantId || !startDate || !endDate) return;

    return scheduleQuickLoadRuntimeTask(() => {
      void onRefreshResults("manual").finally(() => {
        setQuickLoadLoading(false);
      });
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

  async function handleUpdateConfirmationStatus(input: {
    shift: unknown;
    workerId: string;
    date: string;
    confirmation_status: "CONFIRMED" | "NOT_CONFIRMED";
  }): Promise<{ ok: boolean }> {
    if (!tenantId) {
      return { ok: false };
    }
    const record = input.shift as unknown as Record<string, unknown>;

    const pk =
      getString(record["pk"]) ||
      getString(record["source_pk"]);

    const sk =
      getString(record["sk"]) ||
      getString(record["source_sk"]) ||
      getString(record["id"]) ||
      getString(record["slot_id"]);

    if (!pk || !sk) {
      console.error("[runtime] missing pk/sk on shift", input.shift);
      return { ok: false };
    }
    return await updateRuntimeConfirmationStatus({
      tenant_id: tenantId,
      pk,
      sk,
      confirmation_status: input.confirmation_status,
    });
  }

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
      onUpdateConfirmationStatus={handleUpdateConfirmationStatus}

      onPreviewNotifySlot={onPreviewNotifySlot}
      onNotifyWorkerSlots={onNotifyWorkerSlots}

      autoAssignFeedbackMessage={autoAssignFeedbackMessage}
      autoAssignFeedbackTone={autoAssignFeedbackTone}
      autoAssignUndoVisible={autoAssignUndoVisible}
      autoAssignUndoLoading={autoAssignUndoLoading}
      onUndoLastAutoAssign={onUndoLastAutoAssign}
      onDismissAutoAssignFeedback={onDismissAutoAssignFeedback}
    />
  );
}