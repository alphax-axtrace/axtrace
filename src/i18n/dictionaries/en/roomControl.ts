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
   - ADD: floor plan section keys
   - ADD: live activity section keys
   - ADD: floor plan live note keys
   - KEEP: 1-to-1 structure for future zh-CN parity
   ====================================================================== */

const roomControl = {
  title: "Room Control",
  tagline: "Live room operations, bookings, and actions",
  bullets: [
    "Monitor live bookings and arrivals",
    "Track room usage visually",
    "Act on priority tasks instantly",
    "Support flexible invoice models",
  ],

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
  legend: {
  available: "Available",
  reserved: "Reserved",
  occupied: "Occupied",
},
};

export default roomControl;