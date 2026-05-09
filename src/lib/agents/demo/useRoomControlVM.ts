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

   2026-04-12 (live demo pass)
   - ADD: deterministic live clock for time-aware demo behavior
   - ADD: rotating room lifecycle states to reduce static feel
   - ADD: derived activity stream based on current live phase
   - ADD: derived KPI notes and priority actions from live state
   - KEEP: same exported hook name
   - KEEP: same returned VM shape
   - KEEP: no any

   2026-04-12 (i18n safe)
   - FIX: add translation key fields while preserving existing live demo logic
   - KEEP: existing fallback English strings for backward compatibility
   - KEEP: no behavior change
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";

import type {
  RoomActionItem,
  RoomActivityItem,
  RoomInvoiceMode,
  RoomItem,
  RoomKpi,
} from "@/components/portal/agents/roomControl/types";

type DemoPhase = 0 | 1 | 2 | 3;

type DemoClock = {
  hour: number;
  minute: number;
};

const DEMO_START_MINUTES = 10 * 60;
const CLOCK_TICK_MS = 10_000;
const CLOCK_STEP_MINUTES = 1;
const PHASE_TICK_MS = 20_000;
const PHASE_COUNT = 4;

function pad2(value: number): string {
  return value.toString().padStart(2, "0");
}

function formatTime(clock: DemoClock): string {
  return `${pad2(clock.hour)}:${pad2(clock.minute)}`;
}

function addMinutes(totalMinutes: number, delta: number): number {
  const MINUTES_IN_DAY = 24 * 60;
  const next = (totalMinutes + delta) % MINUTES_IN_DAY;
  return next < 0 ? next + MINUTES_IN_DAY : next;
}

function toClock(totalMinutes: number): DemoClock {
  const safeMinutes = addMinutes(totalMinutes, 0);

  return {
    hour: Math.floor(safeMinutes / 60),
    minute: safeMinutes % 60,
  };
}

function minutesUntil(
  currentTotalMinutes: number,
  targetTotalMinutes: number,
): number {
  return targetTotalMinutes - currentTotalMinutes;
}

function getRoomBArrivalMinutes(phase: DemoPhase): number {
  switch (phase) {
    case 0:
      return 10;
    case 1:
      return 4;
    case 2:
      return 0;
    case 3:
      return -12;
  }
}

function getRoomANote(phase: DemoPhase): string {
  switch (phase) {
    case 0:
      return "In use · 75%";
    case 1:
      return "In use · 82%";
    case 2:
      return "Extended · +15 mins";
    case 3:
      return "Awaiting payment";
  }
}

function getRoomBStatus(phase: DemoPhase): RoomItem["status"] {
  switch (phase) {
    case 0:
    case 1:
      return "reserved";
    case 2:
    case 3:
      return "occupied";
  }
}

function getRoomBNote(arrivalDeltaMinutes: number, phase: DemoPhase): string {
  if (phase >= 2) {
    if (phase === 2) {
      return "Checked in · session started";
    }

    return "In use · payment pending";
  }

  if (arrivalDeltaMinutes > 0) {
    return `Arriving in ${arrivalDeltaMinutes} mins`;
  }

  if (arrivalDeltaMinutes === 0) {
    return "Guest arriving now";
  }

  return `Late by ${Math.abs(arrivalDeltaMinutes)} mins`;
}

function getTodayBookingsValue(phase: DemoPhase): string {
  switch (phase) {
    case 0:
      return "12";
    case 1:
      return "12";
    case 2:
      return "13";
    case 3:
      return "13";
  }
}

function getRoomsInUseValue(phase: DemoPhase): string {
  switch (phase) {
    case 0:
      return "8";
    case 1:
      return "8";
    case 2:
      return "9";
    case 3:
      return "9";
  }
}

function getPendingCheckinsValue(phase: DemoPhase): string {
  switch (phase) {
    case 0:
      return "3";
    case 1:
      return "2";
    case 2:
      return "1";
    case 3:
      return "0";
  }
}

function getUnpaidBookingsValue(phase: DemoPhase): string {
  switch (phase) {
    case 0:
      return "2";
    case 1:
      return "2";
    case 2:
      return "2";
    case 3:
      return "3";
  }
}

function buildKpis(phase: DemoPhase): RoomKpi[] {
  return [
    {
      label: "Today's Bookings",
      labelKey: "roomControl.kpis.todayBookings.label",
      value: getTodayBookingsValue(phase),
      note:
        phase >= 2
          ? "+2 since yesterday"
          : "+1 since yesterday",
      noteKey:
        phase >= 2
          ? "roomControl.kpis.todayBookings.noteUp2"
          : "roomControl.kpis.todayBookings.noteUp1",
    },
    {
      label: "Rooms In Use",
      labelKey: "roomControl.kpis.roomsInUse.label",
      value: getRoomsInUseValue(phase),
      note:
        phase >= 2
          ? "83% occupancy"
          : "75% occupancy",
      noteKey:
        phase >= 2
          ? "roomControl.kpis.roomsInUse.note83"
          : "roomControl.kpis.roomsInUse.note75",
    },
    {
      label: "Pending Check-ins",
      labelKey: "roomControl.kpis.pendingCheckins.label",
      value: getPendingCheckinsValue(phase),
      note:
        phase === 0
          ? "2 arriving soon"
          : phase === 1
            ? "1 arriving now"
            : phase === 2
              ? "1 just checked in"
              : "All arrivals processed",
      noteKey:
        phase === 0
          ? "roomControl.kpis.pendingCheckins.noteArrivingSoon"
          : phase === 1
            ? "roomControl.kpis.pendingCheckins.noteArrivingNow"
            : phase === 2
              ? "roomControl.kpis.pendingCheckins.noteCheckedIn"
              : "roomControl.kpis.pendingCheckins.noteAllProcessed",
    },
    {
      label: "Unpaid Bookings",
      labelKey: "roomControl.kpis.unpaidBookings.label",
      value: getUnpaidBookingsValue(phase),
      note:
        phase === 3
          ? "2 overdue"
          : "1 overdue",
      noteKey:
        phase === 3
          ? "roomControl.kpis.unpaidBookings.note2Overdue"
          : "roomControl.kpis.unpaidBookings.note1Overdue",
    },
  ];
}

function buildRooms(currentTotalMinutes: number, phase: DemoPhase): RoomItem[] {
  const roomBArrivalDelta = getRoomBArrivalMinutes(phase);
  const roomBArrivalAbsolute = addMinutes(currentTotalMinutes, roomBArrivalDelta);
  const arrivalDelta = minutesUntil(currentTotalMinutes, roomBArrivalAbsolute);

  return [
    {
      id: "a",
      name: "Room A",
      nameKey: "roomControl.rooms.a",
      status: phase >= 3 ? "reserved" : "occupied",
      note:
        phase >= 3
          ? "Next booking starts in 20 mins"
          : getRoomANote(phase),
      noteKey:
        phase >= 3
          ? "roomControl.rooms.notes.roomANextBooking20"
          : phase === 0
            ? "roomControl.rooms.notes.roomAInUse75"
            : phase === 1
              ? "roomControl.rooms.notes.roomAInUse82"
              : phase === 2
                ? "roomControl.rooms.notes.roomAExtended15"
                : "roomControl.rooms.notes.roomAAwaitingPayment",
    },
    {
      id: "b",
      name: "Room B",
      nameKey: "roomControl.rooms.b",
      status: getRoomBStatus(phase),
      note: getRoomBNote(arrivalDelta, phase),
      noteKey:
        phase >= 2
          ? phase === 2
            ? "roomControl.rooms.notes.roomBCheckedInStarted"
            : "roomControl.rooms.notes.roomBInUsePaymentPending"
          : arrivalDelta > 0
            ? arrivalDelta === 10
              ? "roomControl.rooms.notes.roomBArrivingIn10"
              : arrivalDelta === 4
                ? "roomControl.rooms.notes.roomBArrivingIn4"
                : undefined
            : arrivalDelta === 0
              ? "roomControl.rooms.notes.roomBGuestArrivingNow"
              : undefined,
    },
    {
      id: "c",
      name: "Room C",
      nameKey: "roomControl.rooms.c",
      status: phase === 1 ? "reserved" : "available",
      note:
        phase === 1
          ? "Held for walk-in lead"
          : phase === 2
            ? "Ready after turnover"
            : phase === 3
              ? "Ready for booking"
              : "Ready for booking",
      noteKey:
        phase === 1
          ? "roomControl.rooms.notes.roomCHeldForWalkIn"
          : phase === 2
            ? "roomControl.rooms.notes.roomCReadyAfterTurnover"
            : "roomControl.rooms.notes.roomCReadyForBooking",
    },
  ];
}

function buildActivity(
  currentTotalMinutes: number,
  phase: DemoPhase,
): RoomActivityItem[] {
  const now = toClock(currentTotalMinutes);
  const oneMinuteAgo = toClock(addMinutes(currentTotalMinutes, -1));
  const threeMinutesAgo = toClock(addMinutes(currentTotalMinutes, -3));
  const nineMinutesAgo = toClock(addMinutes(currentTotalMinutes, -9));
  const fifteenMinutesAgo = toClock(addMinutes(currentTotalMinutes, -15));

  switch (phase) {
    case 0:
      return [
        {
          id: "activity-1",
          time: formatTime(now),
          title: "Check-in pending",
          titleKey: "roomControl.activity.phase0.item1.title",
          detail: "Room B · Guest not arrived",
          detailKey: "roomControl.activity.phase0.item1.detail",
          status: "attention",
        },
        {
          id: "activity-2",
          time: formatTime(oneMinuteAgo),
          title: "Arrival in 10 mins",
          titleKey: "roomControl.activity.phase0.item2.title",
          detail: "John Tan · Room B",
          detailKey: "roomControl.activity.phase0.item2.detail",
          status: "watch",
        },
        {
          id: "activity-3",
          time: formatTime(threeMinutesAgo),
          title: "Payment received",
          titleKey: "roomControl.activity.phase0.item3.title",
          detail: "Meeting Room B · $120",
          detailKey: "roomControl.activity.phase0.item3.detail",
          status: "stable",
        },
        {
          id: "activity-4",
          time: formatTime(nineMinutesAgo),
          title: "New booking",
          titleKey: "roomControl.activity.phase0.item4.title",
          detail: "John Tan (Website)",
          detailKey: "roomControl.activity.phase0.item4.detail",
          status: "stable",
        },
        {
          id: "activity-5",
          time: formatTime(fifteenMinutesAgo),
          title: "Invoice overdue",
          titleKey: "roomControl.activity.phase0.item5.title",
          detail: "Booking #1023 · Room A",
          detailKey: "roomControl.activity.phase0.item5.detail",
          status: "attention",
        },
      ];

    case 1:
      return [
        {
          id: "activity-1",
          time: formatTime(now),
          title: "Arrival soon",
          titleKey: "roomControl.activity.phase1.item1.title",
          detail: "John Tan · Room B in 4 mins",
          detailKey: "roomControl.activity.phase1.item1.detail",
          status: "watch",
        },
        {
          id: "activity-2",
          time: formatTime(oneMinuteAgo),
          title: "Front desk alerted",
          titleKey: "roomControl.activity.phase1.item2.title",
          detail: "Prepare check-in for Room B",
          detailKey: "roomControl.activity.phase1.item2.detail",
          status: "stable",
        },
        {
          id: "activity-3",
          time: formatTime(threeMinutesAgo),
          title: "Walk-in lead reserved",
          titleKey: "roomControl.activity.phase1.item3.title",
          detail: "Room C · hold expires in 15 mins",
          detailKey: "roomControl.activity.phase1.item3.detail",
          status: "watch",
        },
        {
          id: "activity-4",
          time: formatTime(nineMinutesAgo),
          title: "Payment received",
          titleKey: "roomControl.activity.phase1.item4.title",
          detail: "Meeting Room B · $120",
          detailKey: "roomControl.activity.phase1.item4.detail",
          status: "stable",
        },
        {
          id: "activity-5",
          time: formatTime(fifteenMinutesAgo),
          title: "Invoice overdue",
          titleKey: "roomControl.activity.phase1.item5.title",
          detail: "Booking #1023 · Room A",
          detailKey: "roomControl.activity.phase1.item5.detail",
          status: "attention",
        },
      ];

    case 2:
      return [
        {
          id: "activity-1",
          time: formatTime(now),
          title: "Check-in completed",
          titleKey: "roomControl.activity.phase2.item1.title",
          detail: "John Tan · Room B now occupied",
          detailKey: "roomControl.activity.phase2.item1.detail",
          status: "stable",
        },
        {
          id: "activity-2",
          time: formatTime(oneMinuteAgo),
          title: "Session started",
          titleKey: "roomControl.activity.phase2.item2.title",
          detail: "Room B · 60-minute booking",
          detailKey: "roomControl.activity.phase2.item2.detail",
          status: "stable",
        },
        {
          id: "activity-3",
          time: formatTime(threeMinutesAgo),
          title: "New booking",
          titleKey: "roomControl.activity.phase2.item3.title",
          detail: "Room A extension approved",
          detailKey: "roomControl.activity.phase2.item3.detail",
          status: "watch",
        },
        {
          id: "activity-4",
          time: formatTime(nineMinutesAgo),
          title: "Walk-in lead expired",
          titleKey: "roomControl.activity.phase2.item4.title",
          detail: "Room C released back to inventory",
          detailKey: "roomControl.activity.phase2.item4.detail",
          status: "stable",
        },
        {
          id: "activity-5",
          time: formatTime(fifteenMinutesAgo),
          title: "Invoice overdue",
          titleKey: "roomControl.activity.phase2.item5.title",
          detail: "Booking #1023 · Room A",
          detailKey: "roomControl.activity.phase2.item5.detail",
          status: "attention",
        },
      ];

    case 3:
      return [
        {
          id: "activity-1",
          time: formatTime(now),
          title: "Payment follow-up needed",
          titleKey: "roomControl.activity.phase3.item1.title",
          detail: "Room B · invoice still unpaid",
          detailKey: "roomControl.activity.phase3.item1.detail",
          status: "attention",
        },
        {
          id: "activity-2",
          time: formatTime(oneMinuteAgo),
          title: "Session extended",
          titleKey: "roomControl.activity.phase3.item2.title",
          detail: "Room A · +15 mins added",
          detailKey: "roomControl.activity.phase3.item2.detail",
          status: "watch",
        },
        {
          id: "activity-3",
          time: formatTime(threeMinutesAgo),
          title: "Check-in completed",
          titleKey: "roomControl.activity.phase3.item3.title",
          detail: "John Tan · Room B now occupied",
          detailKey: "roomControl.activity.phase3.item3.detail",
          status: "stable",
        },
        {
          id: "activity-4",
          time: formatTime(nineMinutesAgo),
          title: "Priority invoice reminder",
          titleKey: "roomControl.activity.phase3.item4.title",
          detail: "Booking #1041 · due now",
          detailKey: "roomControl.activity.phase3.item4.detail",
          status: "attention",
        },
        {
          id: "activity-5",
          time: formatTime(fifteenMinutesAgo),
          title: "Room C ready",
          titleKey: "roomControl.activity.phase3.item5.title",
          detail: "Turnover completed",
          detailKey: "roomControl.activity.phase3.item5.detail",
          status: "stable",
        },
      ];
  }
}

function buildActions(phase: DemoPhase): RoomActionItem[] {
  switch (phase) {
    case 0:
      return [
        {
          id: "1",
          title: "Complete check-in (Room B)",
          titleKey: "roomControl.actions.phase0.item1.title",
          priority: "high",
          note: "Guest arriving shortly",
          noteKey: "roomControl.actions.phase0.item1.note",
        },
        {
          id: "2",
          title: "Verify payment",
          titleKey: "roomControl.actions.phase0.item2.title",
          priority: "medium",
          note: "Invoice still unpaid",
          noteKey: "roomControl.actions.phase0.item2.note",
        },
      ];

    case 1:
      return [
        {
          id: "1",
          title: "Prepare front desk handoff",
          titleKey: "roomControl.actions.phase1.item1.title",
          priority: "high",
          note: "Room B arrival in 4 mins",
          noteKey: "roomControl.actions.phase1.item1.note",
        },
        {
          id: "2",
          title: "Release unused hold",
          titleKey: "roomControl.actions.phase1.item2.title",
          priority: "medium",
          note: "Room C temporary hold expires soon",
          noteKey: "roomControl.actions.phase1.item2.note",
        },
      ];

    case 2:
      return [
        {
          id: "1",
          title: "Confirm booking extension",
          titleKey: "roomControl.actions.phase2.item1.title",
          priority: "high",
          note: "Room A requested +15 mins",
          noteKey: "roomControl.actions.phase2.item1.note",
        },
        {
          id: "2",
          title: "Issue session invoice",
          titleKey: "roomControl.actions.phase2.item2.title",
          priority: "medium",
          note: "Room B just checked in",
          noteKey: "roomControl.actions.phase2.item2.note",
        },
      ];

    case 3:
      return [
        {
          id: "1",
          title: "Collect payment (Room B)",
          titleKey: "roomControl.actions.phase3.item1.title",
          priority: "high",
          note: "Invoice overdue for active session",
          noteKey: "roomControl.actions.phase3.item1.note",
        },
        {
          id: "2",
          title: "Prep next arrival",
          titleKey: "roomControl.actions.phase3.item2.title",
          priority: "medium",
          note: "Room A turns over soon",
          noteKey: "roomControl.actions.phase3.item2.note",
        },
      ];
  }
}

function buildInvoiceModes(): RoomInvoiceMode[] {
  return [
    {
      id: "1",
      title: "Long-Term Rental",
      titleKey: "roomControl.invoice.longTerm",
      note: "Monthly billing · fixed tenant",
      noteKey: "roomControl.invoice.longTermNote",
    },
    {
      id: "2",
      title: "Short-Term Booking",
      titleKey: "roomControl.invoice.shortTerm",
      note: "Per session · ad-hoc booking",
      noteKey: "roomControl.invoice.shortTermNote",
    },
  ];
}

export function useRoomControlVM() {
  const [currentTotalMinutes, setCurrentTotalMinutes] =
    useState<number>(DEMO_START_MINUTES);
  const [phase, setPhase] = useState<DemoPhase>(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTotalMinutes((previous) =>
        addMinutes(previous, CLOCK_STEP_MINUTES),
      );
    }, CLOCK_TICK_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPhase((previous) => {
        const next = (previous + 1) % PHASE_COUNT;
        return next as DemoPhase;
      });
    }, PHASE_TICK_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const kpis = useMemo<RoomKpi[]>(() => {
    return buildKpis(phase);
  }, [phase]);

  const rooms = useMemo<RoomItem[]>(() => {
    return buildRooms(currentTotalMinutes, phase);
  }, [currentTotalMinutes, phase]);

  const activity = useMemo<RoomActivityItem[]>(() => {
    return buildActivity(currentTotalMinutes, phase);
  }, [currentTotalMinutes, phase]);

  const actions = useMemo<RoomActionItem[]>(() => {
    return buildActions(phase);
  }, [phase]);

  const invoiceModes = useMemo<RoomInvoiceMode[]>(() => {
    return buildInvoiceModes();
  }, []);

  return {
    title: "Room Operations",
    subtitle: "Live room operations, bookings, and actions",
    kpis,
    rooms,
    activity,
    actions,
    invoiceModes,
  };
}