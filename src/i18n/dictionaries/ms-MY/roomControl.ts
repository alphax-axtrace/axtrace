/* ======================================================================
   src/i18n/dictionaries/ms-MY/roomControl.ts

   PURPOSE
   ----------------------------------------------------------------------
   Bahasa Melayu dictionary for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: initial Room Control ms-MY dictionary
   - KEEP: 1-to-1 structure with en/roomControl.ts
   ====================================================================== */

const roomControl = {
  title: "Kawalan Bilik",
  tagline: "Operasi bilik langsung, tempahan, dan tindakan",
  bullets: [
    "Pantau tempahan dan ketibaan secara langsung",
    "Jejaki penggunaan bilik secara visual",
    "Ambil tindakan pada tugasan keutamaan dengan segera",
    "Sokong model invois yang fleksibel",
  ],

  floorPlan: {
    title: "Pelan Lantai",
    subtitle: "Ketersediaan bilik langsung dan status sedang digunakan",
    signal: "Isyarat",
    empty: "Tiada susun atur bilik tersedia.",
    availableAction: "Tekan untuk tetapkan / tempah",
    inUseSuffix: "sedang digunakan",
    toArrivalSuffix: "menuju ketibaan",
    lateByPrefix: "Lewat sebanyak",
    paymentPending: "bayaran belum selesai",
    extended: "dilanjutkan",
    hoverBookedBy: "Ditempah oleh",
    hoverGuest: "Tetamu",
    hoverSource: "Sumber",
    hoverTime: "Masa",
    hoverPayment: "Bayaran",
    hoverNote: "Nota",
    hoverAvailableTitle: "Tersedia",
    hoverAvailableSubtitle: "Sedia untuk tempahan",
    paymentPaid: "Dibayar",
    paymentPendingLabel: "Belum selesai",
    live: "Langsung",
  },

  liveActivity: {
    title: "Aktiviti Langsung",
    subtitle: "Operasi bilik dan acara tempahan terkini",
    live: "Langsung",
    latest: "Terkini",
    moreSingle: "lagi item aktiviti",
    morePlural: "lagi item aktiviti",
    drawerTitle: "Semua Aktiviti",
    drawerSubtitle: "Garis masa penuh operasi bilik",
    closeDrawerAriaLabel: "Tutup panel aktiviti",
    closeButtonAriaLabel: "Tutup",
  },
  legend: {
  available: "Tersedia",
  reserved: "Ditempah",
  occupied: "Digunakan",
},
};

export default roomControl;