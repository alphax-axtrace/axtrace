/* ======================================================================
   src/lib/agents/demo/useRoomControlVM.ts

   PURPOSE
   ----------------------------------------------------------------------
   Demo VM for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: Room Control demo VM
   - KEEP: deterministic local demo data
   - KEEP: strict typing
   - KEEP: no any

   2026-04-11 (wow enrichment)
   - ADD: KPI notes to simulate real operations insight
   - REFINE: activity wording for realism
   - REFINE: actions with clearer intent
   - KEEP: same data contract (no UI break)
   ====================================================================== */

import type {
  RoomActionItem,
  RoomActivityItem,
  RoomInvoiceMode,
  RoomItem,
  RoomKpi,
} from "@/components/portal/agents/roomControl/types";

export function useRoomControlVM() {
  const kpis: RoomKpi[] = [
    {
      label: "Today's Bookings",
      value: "12",
      note: "+1 since yesterday",
    },
    {
      label: "Rooms In Use",
      value: "8",
      note: "75% occupancy",
    },
    {
      label: "Pending Check-ins",
      value: "3",
      note: "2 arriving soon",
    },
    {
      label: "Unpaid Bookings",
      value: "2",
      note: "1 overdue",
    },
  ];

  const rooms: RoomItem[] = [
    {
      id: "a",
      name: "Room A",
      status: "occupied",
      note: "In use · 75%",
    },
    {
      id: "b",
      name: "Room B",
      status: "reserved",
      note: "Arriving in 10 mins",
    },
    {
      id: "c",
      name: "Room C",
      status: "available",
      note: "Ready for booking",
    },
  ];

  const activity: RoomActivityItem[] = [
    {
      id: "activity-1",
      time: "10:00",
      title: "Check-in pending",
      detail: "Room B · Guest not arrived",
      status: "attention",
    },
    {
      id: "activity-2",
      time: "09:50",
      title: "Arrival in 10 mins",
      detail: "John Tan · Room B",
      status: "watch",
    },
    {
      id: "activity-3",
      time: "09:01",
      title: "Payment received",
      detail: "Meeting Room B · $120",
      status: "stable",
    },
    {
      id: "activity-4",
      time: "09:00",
      title: "New booking",
      detail: "John Tan (Website)",
      status: "stable",
    },
    {
      id: "activity-5",
      time: "08:40",
      title: "Invoice overdue",
      detail: "Booking #1023 · Room A",
      status: "attention",
    },
  ];

  const actions: RoomActionItem[] = [
    {
      id: "1",
      title: "Complete check-in (Room B)",
      priority: "high",
      note: "Guest arriving shortly",
    },
    {
      id: "2",
      title: "Verify payment",
      priority: "medium",
      note: "Invoice still unpaid",
    },
  ];

  const invoiceModes: RoomInvoiceMode[] = [
    {
      id: "1",
      title: "Long-Term Rental",
      note: "Monthly billing · fixed tenant",
    },
    {
      id: "2",
      title: "Short-Term Booking",
      note: "Per session · ad-hoc booking",
    },
  ];

  return {
    title: "Room Control",
    subtitle: "Live room operations, bookings, and actions",
    kpis,
    rooms,
    activity,
    actions,
    invoiceModes,
  };
}