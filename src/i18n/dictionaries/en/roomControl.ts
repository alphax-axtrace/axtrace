/* ======================================================================
   src/i18n/dictionaries/en/roomControl.ts

   PURPOSE
   ----------------------------------------------------------------------
   English dictionary for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: initial Room Control EN dictionary

   2026-04-12
   - ADD: full KPI note variants (phase-based)
   - ADD: room notes, activity phase keys, priority keys, action phase keys,
     and invoice note keys
   - KEEP: existing liveActivity block
   - FIX: preserve previous working Room Control key paths
   - KEEP: 1-to-1 structure for future zh-CN / ms-MY parity
   ====================================================================== */

const roomControl = {
  /* ===== CORE ===== */
  title: "Room Control",
  tagline: "Live room operations, bookings, and actions",
  bullets: [
    "Monitor live bookings and arrivals",
    "Track room usage visually",
    "Act on priority tasks instantly",
    "Support flexible invoice models",
  ],

  /* ===== KPI ===== */
  kpis: {
    todayBookings: {
      label: "Today's Bookings",
      note: "+1 since yesterday",
      noteUp1: "+1 since yesterday",
      noteUp2: "+2 since yesterday",
    },
    roomsInUse: {
      label: "Rooms In Use",
      note: "75% occupancy",
      note75: "75% occupancy",
      note83: "83% occupancy",
    },
    pendingCheckins: {
      label: "Pending Check-ins",
      note: "Arrivals in progress",
      noteArrivingSoon: "2 arriving soon",
      noteArrivingNow: "1 arriving now",
      noteCheckedIn: "1 just checked in",
      noteAllProcessed: "All arrivals processed",
    },
    unpaidBookings: {
      label: "Unpaid Bookings",
      note: "Outstanding invoices",
      note1Overdue: "1 overdue",
      note2Overdue: "2 overdue",
    },
  },

  /* ===== ROOMS ===== */
  rooms: {
    a: "Room A",
    b: "Room B",
    c: "Room C",

    notes: {
      roomAInUse75: "In use · 75%",
      roomAInUse82: "In use · 82%",
      roomAExtended15: "Extended · +15 mins",
      roomAAwaitingPayment: "Awaiting payment",
      roomANextBooking20: "Next booking starts in 20 mins",

      roomBCheckedInStarted: "Checked in · session started",
      roomBInUsePaymentPending: "In use · payment pending",
      roomBArrivingIn10: "Arriving in 10 mins",
      roomBArrivingIn4: "Arriving in 4 mins",
      roomBGuestArrivingNow: "Guest arriving now",

      roomCHeldForWalkIn: "Held for walk-in lead",
      roomCReadyAfterTurnover: "Ready after turnover",
      roomCReadyForBooking: "Ready for booking",
    },
  },

  /* ===== FLOOR PLAN ===== */
  floorPlan: {
    title: "Floor Plan",
    subtitle: "Live room availability and in-use status",
    signal: "Signal",
    empty: "No room layout available.",
    availableAction: "Tap to assign / book",
    inUseSuffix: "in use",
    toArrivalSuffix: "to arrival",
    lateByPrefix: "Late by",
    paymentPending: "payment pending",
    extended: "extended",
    hoverBookedBy: "Booked by",
    hoverGuest: "Guest",
    hoverSource: "Source",
    hoverTime: "Time",
    hoverPayment: "Payment",
    hoverNote: "Note",
    hoverAvailableTitle: "Available",
    hoverAvailableSubtitle: "Ready for booking",
    paymentPaid: "Paid",
    paymentPendingLabel: "Pending",
    live: "Live",
  },

  /* ===== LEGEND ===== */
  legend: {
    available: "Available",
    reserved: "Reserved",
    occupied: "Occupied",
  },

  /* ===== ACTIVITY ===== */
  activity: {
    checkinPending: {
      title: "Check-in pending",
      detail: "Room B · Guest not arrived",
    },
    paymentReceived: {
      title: "Payment received",
      detail: "Meeting Room B · $120",
    },

    phase0: {
      item1: {
        title: "Check-in pending",
        detail: "Room B · Guest not arrived",
      },
      item2: {
        title: "Arrival in 10 mins",
        detail: "John Tan · Room B",
      },
      item3: {
        title: "Payment received",
        detail: "Meeting Room B · $120",
      },
      item4: {
        title: "New booking",
        detail: "John Tan (Website)",
      },
      item5: {
        title: "Invoice overdue",
        detail: "Booking #1023 · Room A",
      },
    },

    phase1: {
      item1: {
        title: "Arrival soon",
        detail: "John Tan · Room B in 4 mins",
      },
      item2: {
        title: "Front desk alerted",
        detail: "Prepare check-in for Room B",
      },
      item3: {
        title: "Walk-in lead reserved",
        detail: "Room C · hold expires in 15 mins",
      },
      item4: {
        title: "Payment received",
        detail: "Meeting Room B · $120",
      },
      item5: {
        title: "Invoice overdue",
        detail: "Booking #1023 · Room A",
      },
    },

    phase2: {
      item1: {
        title: "Check-in completed",
        detail: "John Tan · Room B now occupied",
      },
      item2: {
        title: "Session started",
        detail: "Room B · 60-minute booking",
      },
      item3: {
        title: "New booking",
        detail: "Room A extension approved",
      },
      item4: {
        title: "Walk-in lead expired",
        detail: "Room C released back to inventory",
      },
      item5: {
        title: "Invoice overdue",
        detail: "Booking #1023 · Room A",
      },
    },

    phase3: {
      item1: {
        title: "Payment follow-up needed",
        detail: "Room B · invoice still unpaid",
      },
      item2: {
        title: "Session extended",
        detail: "Room A · +15 mins added",
      },
      item3: {
        title: "Check-in completed",
        detail: "John Tan · Room B now occupied",
      },
      item4: {
        title: "Priority invoice reminder",
        detail: "Booking #1041 · due now",
      },
      item5: {
        title: "Room C ready",
        detail: "Turnover completed",
      },
    },
  },

  /* ===== LIVE ACTIVITY PANEL ===== */
  liveActivity: {
    title: "Live Activity",
    subtitle: "Latest room operations and booking events",
    live: "Live",
    latest: "Latest",
    moreSingle: "more activity item",
    morePlural: "more activity items",
    drawerTitle: "All Activity",
    drawerSubtitle: "Full room operations timeline",
    closeDrawerAriaLabel: "Close activity drawer",
    closeButtonAriaLabel: "Close",
  },

  /* ===== PRIORITY ===== */
  priority: {
    title: "Priority Actions",
    subtitle: "Recommended next steps based on current room signals",
    live: "Live",
    nextCritical: "Next critical:",
    noCritical: "No critical action right now",
    high: "High",
    medium: "Medium",
    low: "Low",
  },

  /* ===== ACTIONS ===== */
  actions: {
    completeCheckin: "Complete check-in",
    verifyPayment: "Verify payment",

    phase0: {
      item1: {
        title: "Complete check-in (Room B)",
        note: "Guest arriving shortly",
      },
      item2: {
        title: "Verify payment",
        note: "Invoice still unpaid",
      },
    },

    phase1: {
      item1: {
        title: "Prepare front desk handoff",
        note: "Room B arrival in 4 mins",
      },
      item2: {
        title: "Release unused hold",
        note: "Room C temporary hold expires soon",
      },
    },

    phase2: {
      item1: {
        title: "Confirm booking extension",
        note: "Room A requested +15 mins",
      },
      item2: {
        title: "Issue session invoice",
        note: "Room B just checked in",
      },
    },

    phase3: {
      item1: {
        title: "Collect payment (Room B)",
        note: "Invoice overdue for active session",
      },
      item2: {
        title: "Prep next arrival",
        note: "Room A turns over soon",
      },
    },
  },

  /* ===== INVOICE ===== */
  invoice: {
    title: "Invoice Modes",
    selectMode: "Select mode",
    longTerm: "Long-Term Rental",
    longTermNote: "Monthly billing · fixed tenant",
    shortTerm: "Short-Term Booking",
    shortTermNote: "Per session · ad-hoc booking",
  },
  demo: {
  todayRooms:
    "Today’s room operations: 24 occupied, 6 arrivals, 3 departures, 2 cleaning in progress, and 1 maintenance issue pending.",

  attention:
    "Rooms requiring attention: Room 1203 pending deep cleaning, Room 1508 has a maintenance ticket, and Room 908 has delayed checkout.",

  arrivals:
    "Upcoming arrivals: 6 check-ins today, including 2 early arrivals and 1 VIP guest requiring priority preparation.",

  invoice:
    "Invoice insight: Long-term stays provide stable recurring revenue, while short-term stays drive higher turnover and operational load.",

  default:
    "Room Control demo is ready. Ask about room operations, arrivals, attention items, housekeeping, maintenance, or invoice insights.",
},
};

export default roomControl;