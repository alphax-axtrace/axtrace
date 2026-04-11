/* ======================================================================
   src/components/portal/agents/roomControl/selectors.ts

   PURPOSE
   ----------------------------------------------------------------------
   Pure display helpers for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: room status, activity, and priority helpers
   - KEEP: strict typing
   - KEEP: no any
   ====================================================================== */

import type {
  RoomActionPriority,
  RoomActivityStatus,
  RoomStatus,
} from "./types";

/* ================= ROOM STATUS ================= */

export function getRoomStatusClasses(status: RoomStatus): string {
  switch (status) {
    case "available":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "reserved":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "occupied":
      return "border-rose-200 bg-rose-50 text-rose-700";
    default:
      return "border-neutral-200 bg-white text-neutral-700";
  }
}

export function getRoomStatusLabel(status: RoomStatus): string {
  switch (status) {
    case "available":
      return "Available";
    case "reserved":
      return "Reserved";
    case "occupied":
      return "Occupied";
    default:
      return status;
  }
}

/* ================= ACTIVITY ================= */

export function getActivityDotClasses(
  status: RoomActivityStatus,
): string {
  switch (status) {
    case "stable":
      return "bg-emerald-500";
    case "watch":
      return "bg-amber-500";
    case "attention":
      return "bg-rose-500";
    default:
      return "bg-neutral-400";
  }
}

/* ================= ACTION PRIORITY ================= */

export function getPriorityBadgeClasses(
  priority: RoomActionPriority,
): string {
  switch (priority) {
    case "high":
      return "bg-rose-100 text-rose-700";
    case "medium":
      return "bg-sky-100 text-sky-700";
    case "low":
      return "bg-emerald-100 text-emerald-700";
    default:
      return "bg-neutral-100 text-neutral-700";
  }
}