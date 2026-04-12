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

function minutesUntil(currentTotalMinutes: number, targetTotalMinutes: number): number {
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
      value: getTodayBookingsValue(phase),
      note:
        phase >= 2
          ? "+2 since yesterday"
          : "+1 since yesterday",
    },
    {
      label: "Rooms In Use",
      value: getRoomsInUseValue(phase),
      note:
        phase >= 2
          ? "83% occupancy"
          : "75% occupancy",
    },
    {
      label: "Pending Check-ins",
      value: getPendingCheckinsValue(phase),
      note:
        phase === 0
          ? "2 arriving soon"
          : phase === 1
          ? "1 arriving now"
          : phase === 2
          ? "1 just checked in"
          : "All arrivals processed",
    },
    {
      label: "Unpaid Bookings",
      value: getUnpaidBookingsValue(phase),
      note:
        phase === 3
          ? "2 overdue"
          : "1 overdue",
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
      status: phase >= 3 ? "reserved" : "occupied",
      note:
        phase >= 3
          ? "Next booking starts in 20 mins"
          : getRoomANote(phase),
    },
    {
      id: "b",
      name: "Room B",
      status: getRoomBStatus(phase),
      note: getRoomBNote(arrivalDelta, phase),
    },
    {
      id: "c",
      name: "Room C",
      status: phase === 1 ? "reserved" : "available",
      note:
        phase === 1
          ? "Held for walk-in lead"
          : phase === 2
          ? "Ready after turnover"
          : phase === 3
          ? "Ready for booking"
          : "Ready for booking",
    },
  ];
}

function buildActivity(currentTotalMinutes: number, phase: DemoPhase): RoomActivityItem[] {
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
          detail: "Room B · Guest not arrived",
          status: "attention",
        },
        {
          id: "activity-2",
          time: formatTime(oneMinuteAgo),
          title: "Arrival in 10 mins",
          detail: "John Tan · Room B",
          status: "watch",
        },
        {
          id: "activity-3",
          time: formatTime(threeMinutesAgo),
          title: "Payment received",
          detail: "Meeting Room B · $120",
          status: "stable",
        },
        {
          id: "activity-4",
          time: formatTime(nineMinutesAgo),
          title: "New booking",
          detail: "John Tan (Website)",
          status: "stable",
        },
        {
          id: "activity-5",
          time: formatTime(fifteenMinutesAgo),
          title: "Invoice overdue",
          detail: "Booking #1023 · Room A",
          status: "attention",
        },
      ];

    case 1:
      return [
        {
          id: "activity-1",
          time: formatTime(now),
          title: "Arrival soon",
          detail: "John Tan · Room B in 4 mins",
          status: "watch",
        },
        {
          id: "activity-2",
          time: formatTime(oneMinuteAgo),
          title: "Front desk alerted",
          detail: "Prepare check-in for Room B",
          status: "stable",
        },
        {
          id: "activity-3",
          time: formatTime(threeMinutesAgo),
          title: "Walk-in lead reserved",
          detail: "Room C · hold expires in 15 mins",
          status: "watch",
        },
        {
          id: "activity-4",
          time: formatTime(nineMinutesAgo),
          title: "Payment received",
          detail: "Meeting Room B · $120",
          status: "stable",
        },
        {
          id: "activity-5",
          time: formatTime(fifteenMinutesAgo),
          title: "Invoice overdue",
          detail: "Booking #1023 · Room A",
          status: "attention",
        },
      ];

    case 2:
      return [
        {
          id: "activity-1",
          time: formatTime(now),
          title: "Check-in completed",
          detail: "John Tan · Room B now occupied",
          status: "stable",
        },
        {
          id: "activity-2",
          time: formatTime(oneMinuteAgo),
          title: "Session started",
          detail: "Room B · 60-minute booking",
          status: "stable",
        },
        {
          id: "activity-3",
          time: formatTime(threeMinutesAgo),
          title: "New booking",
          detail: "Room A extension approved",
          status: "watch",
        },
        {
          id: "activity-4",
          time: formatTime(nineMinutesAgo),
          title: "Walk-in lead expired",
          detail: "Room C released back to inventory",
          status: "stable",
        },
        {
          id: "activity-5",
          time: formatTime(fifteenMinutesAgo),
          title: "Invoice overdue",
          detail: "Booking #1023 · Room A",
          status: "attention",
        },
      ];

    case 3:
      return [
        {
          id: "activity-1",
          time: formatTime(now),
          title: "Payment follow-up needed",
          detail: "Room B · invoice still unpaid",
          status: "attention",
        },
        {
          id: "activity-2",
          time: formatTime(oneMinuteAgo),
          title: "Session extended",
          detail: "Room A · +15 mins added",
          status: "watch",
        },
        {
          id: "activity-3",
          time: formatTime(threeMinutesAgo),
          title: "Check-in completed",
          detail: "John Tan · Room B now occupied",
          status: "stable",
        },
        {
          id: "activity-4",
          time: formatTime(nineMinutesAgo),
          title: "Priority invoice reminder",
          detail: "Booking #1041 · due now",
          status: "attention",
        },
        {
          id: "activity-5",
          time: formatTime(fifteenMinutesAgo),
          title: "Room C ready",
          detail: "Turnover completed",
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

    case 1:
      return [
        {
          id: "1",
          title: "Prepare front desk handoff",
          priority: "high",
          note: "Room B arrival in 4 mins",
        },
        {
          id: "2",
          title: "Release unused hold",
          priority: "medium",
          note: "Room C temporary hold expires soon",
        },
      ];

    case 2:
      return [
        {
          id: "1",
          title: "Confirm booking extension",
          priority: "high",
          note: "Room A requested +15 mins",
        },
        {
          id: "2",
          title: "Issue session invoice",
          priority: "medium",
          note: "Room B just checked in",
        },
      ];

    case 3:
      return [
        {
          id: "1",
          title: "Collect payment (Room B)",
          priority: "high",
          note: "Invoice overdue for active session",
        },
        {
          id: "2",
          title: "Prep next arrival",
          priority: "medium",
          note: "Room A turns over soon",
        },
      ];
  }
}

function buildInvoiceModes(): RoomInvoiceMode[] {
  return [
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
    title: "Room Control",
    subtitle: "Live room operations, bookings, and actions",
    kpis,
    rooms,
    activity,
    actions,
    invoiceModes,
  };
}