/* ======================================================================
   src/components/portal/agents/roomControl/types.ts

   PURPOSE
   ----------------------------------------------------------------------
   Local UI types for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: Room Control local types
   - KEEP: strict typing
   - KEEP: no any
   ====================================================================== */

export type RoomStatus = "available" | "reserved" | "occupied";

export type RoomActivityStatus = "stable" | "watch" | "attention";

export type RoomKpi = {
  label: string;
  value: string;
  note?: string;
};

export type RoomItem = {
  id: string;
  name: string;
  status: RoomStatus;
  note?: string;
};

export type RoomActivityItem = {
  id: string;
  time: string;
  title: string;
  detail: string;
  status: RoomActivityStatus;
};

export type RoomActionPriority = "high" | "medium" | "low";

export type RoomActionItem = {
  id: string;
  title: string;
  priority: RoomActionPriority;
  note?: string;
};

export type RoomInvoiceMode = {
  id: string;
  title: string;
  note?: string;
};