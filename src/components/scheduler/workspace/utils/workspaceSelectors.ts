/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/utils/workspaceSelectors.ts

   PURPOSE
   ----------------------------------------------------------------------
   Selector and derived-state helpers for Scheduler workspace.
   Handles slot status checks, worker/outlet lookup, and coverage metrics.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 1 (Workspace Refactor: Utils Extraction)
   - ADD: extracted selector and derived helpers from SchedulerWorkspaceView
   - KEEP: logic unchanged (refactor only)
   - IMPROVE: isolate scheduler-specific data access and calculations

   ====================================================================== */
import type { JobSlot, SchedulerState } from "@/components/scheduler/types";
import {
  formatDayLabel,
  getNum,
  getString,
  getStringArray,
  parseHourMinutes,
} from "./workspaceFormatters";

export function getWorkerType(
  worker: SchedulerState["workers"][number],
): string {
  const record = worker as unknown as Record<string, unknown>;
  return getString(record["worker_type"]) ?? getString(record["type"]) ?? "";
}

export function getWorkerZones(
  worker: SchedulerState["workers"][number],
): string[] {
  const record = worker as unknown as Record<string, unknown>;

  const preferredLocations = getStringArray(record["preferred_locations"]);
  if (preferredLocations.length > 0) return preferredLocations;

  const zones = getStringArray(record["zones"]);
  if (zones.length > 0) return zones;

  const zone = getStringArray(record["zone"]);
  if (zone.length > 0) return zone;

  return [];
}

export function getOutletLabel(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  return (
    getString(record["outlet_name"]) ??
    getString(record["outlet"]) ??
    getString(record["outlet_id"]) ??
    "Outlet"
  );
}

export function getOutletZoneBySlot(
  slot: JobSlot,
  outlets: SchedulerState["outlets"],
): string {
  const record = slot as unknown as Record<string, unknown>;
  const slotOutletId = getString(record["outlet_id"]) ?? "";
  const slotOutletName =
    getString(record["outlet_name"]) ?? getString(record["outlet"]) ?? "";

  const outlet =
    outlets.find((item) => {
      const outletRecord = item as unknown as Record<string, unknown>;
      const outletId = getString(outletRecord["id"]) ?? "";
      const outletName = getString(outletRecord["name"]) ?? "";
      return (
        (slotOutletId && outletId === slotOutletId) ||
        (slotOutletName && outletName === slotOutletName)
      );
    }) ?? null;

  if (!outlet) return "";

  const outletRecord = outlet as unknown as Record<string, unknown>;
  return (
    getString(outletRecord["zone"]) ?? getString(outletRecord["location"]) ?? ""
  );
}

export function countUnassignedSlots(state: SchedulerState): number {
  let count = 0;

  for (const slot of state.slots) {
    const status = String(
      (slot as unknown as Record<string, unknown>)["status"] ?? "",
    ).toUpperCase();

    if (
      !status ||
      status === "UNASSIGNED" ||
      status === "OPEN" ||
      status === "EMPTY"
    ) {
      count += 1;
    }
  }

  return count;
}

export function isSlotUnassigned(slot: JobSlot): boolean {
  const status = String(
    (slot as unknown as Record<string, unknown>)["status"] ?? "",
  ).toUpperCase();

  return (
    !status ||
    status === "UNASSIGNED" ||
    status === "OPEN" ||
    status === "EMPTY"
  );
}

export function getSlotDayKey(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  return String(record["dow"] ?? record["day"] ?? record["weekday"] ?? "");
}

export function getSlotStartValue(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;
  return getString(record["start"]) ?? getString(record["start_time"]) ?? "";
}

export function getSlotDurationHours(slot: JobSlot): number {
  const record = slot as unknown as Record<string, unknown>;
  const start =
    getString(record["start"]) ?? getString(record["start_time"]) ?? "";
  const end = getString(record["end"]) ?? getString(record["end_time"]) ?? "";

  const startMin = parseHourMinutes(start);
  const endMin = parseHourMinutes(end);

  if (startMin === null || endMin === null) return 0;
  if (endMin <= startMin) return 0;

  return (endMin - startMin) / 60;
}

export function countAssignedSlots(state: SchedulerState): number {
  let count = 0;

  for (const slot of state.slots) {
    const status = String(
      (slot as unknown as Record<string, unknown>)["status"] ?? "",
    ).toUpperCase();

    if (status === "ASSIGNED") {
      count += 1;
    }
  }

  return count;
}

export function getCoveragePct(assigned: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((assigned / total) * 100);
}

export function getWeekLabelSafe(
  outputJson: {
    state: { week?: { label?: string } };
    meta?: { weekLabel?: string };
  },
  state: SchedulerState,
): string {
  return (
    state.week?.label ??
    outputJson.state.week?.label ??
    outputJson.meta?.weekLabel ??
    "Schedule Week"
  );
}

export function getConfidencePctSafe(
  outputJson: { meta?: { confidencePct?: number } },
  state: SchedulerState,
): number | null {
  const insightConfidence = getNum(state.insights?.confidence);

  if (insightConfidence !== null) {
    return Math.round(insightConfidence * 100);
  }

  return getNum(outputJson.meta?.confidencePct);
}

function getSlotNavigationId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["id"]) ??
    getString(record["slot_id"]) ??
    getString(record["source_sk"]) ??
    getString(record["sk"]) ??
    getString(record["assignment_sk_v2"]) ??
    getString(record["assignment_sk"]) ??
    ""
  );
}

export function compareOpenShiftSlotsForNavigation(
  a: JobSlot,
  b: JobSlot,
): number {
  const aRecord = a as unknown as Record<string, unknown>;
  const bRecord = b as unknown as Record<string, unknown>;

  const dayA = formatDayLabel(
    aRecord["dow"] ?? aRecord["day"] ?? aRecord["weekday"] ?? a.dow,
  );
  const dayB = formatDayLabel(
    bRecord["dow"] ?? bRecord["day"] ?? bRecord["weekday"] ?? b.dow,
  );

  const dayOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayIndexA = dayOrder.indexOf(dayA);
  const dayIndexB = dayOrder.indexOf(dayB);

  if (dayIndexA !== dayIndexB) {
    return dayIndexA - dayIndexB;
  }

  const timeCompare = getSlotStartValue(a).localeCompare(getSlotStartValue(b));
  if (timeCompare !== 0) {
    return timeCompare;
  }

  const outletCompare = getOutletLabel(a).localeCompare(getOutletLabel(b));
  if (outletCompare !== 0) {
    return outletCompare;
  }

  return getSlotNavigationId(a).localeCompare(getSlotNavigationId(b));
}
