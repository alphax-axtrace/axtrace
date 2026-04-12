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

   2026-04-12
   - ADD: optional translation-key fields for i18n-safe UI rendering
   - KEEP: full backward compatibility with existing raw string demo data
   - KEEP: no logic change required for existing callers
   ====================================================================== */

export type RoomStatus = "available" | "reserved" | "occupied";

export type RoomActivityStatus = "stable" | "watch" | "attention";

export type RoomKpi = {
  label: string;
  labelKey?: string;
  value: string;
  note?: string;
  noteKey?: string;
};

export type RoomItem = {
  id: string;
  name: string;
  nameKey?: string;
  status: RoomStatus;
  note?: string;
  noteKey?: string;
};

export type RoomActivityItem = {
  id: string;
  time: string;
  title: string;
  titleKey?: string;
  detail: string;
  detailKey?: string;
  status: RoomActivityStatus;
};

export type RoomActionPriority = "high" | "medium" | "low";

export type RoomActionItem = {
  id: string;
  title: string;
  titleKey?: string;
  priority: RoomActionPriority;
  note?: string;
  noteKey?: string;
};

export type RoomInvoiceMode = {
  id: string;
  title: string;
  titleKey?: string;
  note?: string;
  noteKey?: string;
};