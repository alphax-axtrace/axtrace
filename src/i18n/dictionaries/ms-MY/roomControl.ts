/* ======================================================================
   src/i18n/dictionaries/ms-MY/roomControl.ts

   PURPOSE
   ----------------------------------------------------------------------
   Bahasa Melayu dictionary for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: full 1-to-1 parity with current en/roomControl.ts
   - KEEP: exact structure parity for Room Control VM and UI
   ====================================================================== */

const roomControl = {
  /* ===== CORE ===== */
  title: "Kawalan Bilik",
  tagline: "Operasi bilik, tempahan dan tindakan secara langsung",
  bullets: [
    "Pantau tempahan dan ketibaan secara langsung",
    "Jejak penggunaan bilik secara visual",
    "Ambil tindakan keutamaan dengan segera",
    "Sokong model invois yang fleksibel",
  ],

  /* ===== KPI ===== */
  kpis: {
    todayBookings: {
      label: "Tempahan Hari Ini",
      note: "+1 berbanding semalam",
      noteUp1: "+1 berbanding semalam",
      noteUp2: "+2 berbanding semalam",
    },
    roomsInUse: {
      label: "Bilik Sedang Digunakan",
      note: "75% penggunaan",
      note75: "75% penggunaan",
      note83: "83% penggunaan",
    },
    pendingCheckins: {
      label: "Daftar Masuk Tertunda",
      note: "Ketibaan sedang diproses",
      noteArrivingSoon: "2 akan tiba tidak lama lagi",
      noteArrivingNow: "1 sedang tiba sekarang",
      noteCheckedIn: "1 baru sahaja daftar masuk",
      noteAllProcessed: "Semua ketibaan telah diproses",
    },
    unpaidBookings: {
      label: "Tempahan Belum Dibayar",
      note: "Invois tertunggak",
      note1Overdue: "1 tertunggak",
      note2Overdue: "2 tertunggak",
    },
  },

  /* ===== ROOMS ===== */
  rooms: {
    a: "Bilik A",
    b: "Bilik B",
    c: "Bilik C",

    notes: {
      roomAInUse75: "Sedang digunakan · 75%",
      roomAInUse82: "Sedang digunakan · 82%",
      roomAExtended15: "Dilanjutkan · +15 minit",
      roomAAwaitingPayment: "Menunggu bayaran",
      roomANextBooking20: "Tempahan seterusnya bermula dalam 20 minit",

      roomBCheckedInStarted: "Sudah daftar masuk · sesi bermula",
      roomBInUsePaymentPending: "Sedang digunakan · bayaran tertunda",
      roomBArrivingIn10: "Tiba dalam 10 minit",
      roomBArrivingIn4: "Tiba dalam 4 minit",
      roomBGuestArrivingNow: "Tetamu sedang tiba",

      roomCHeldForWalkIn: "Ditahan untuk pelanggan walk-in",
      roomCReadyAfterTurnover: "Sedia selepas turnover",
      roomCReadyForBooking: "Sedia untuk tempahan",
    },
  },

  /* ===== FLOOR PLAN ===== */
  floorPlan: {
    title: "Pelan Lantai",
    subtitle: "Ketersediaan bilik dan status penggunaan secara langsung",
    signal: "Isyarat",
    empty: "Tiada susun atur bilik tersedia.",
    availableAction: "Tekan untuk tetapkan / tempah",
    inUseSuffix: "sedang digunakan",
    toArrivalSuffix: "menunggu ketibaan",
    lateByPrefix: "Lewat",
    paymentPending: "bayaran tertunda",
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
    paymentPendingLabel: "Tertunda",
    live: "Langsung",
  },

  /* ===== LEGEND ===== */
  legend: {
    available: "Tersedia",
    reserved: "Ditempah",
    occupied: "Sedang Digunakan",
  },

  /* ===== ACTIVITY ===== */
  activity: {
    checkinPending: {
      title: "Daftar masuk tertunda",
      detail: "Bilik B · Tetamu belum tiba",
    },
    paymentReceived: {
      title: "Bayaran diterima",
      detail: "Bilik Mesyuarat B · $120",
    },

    phase0: {
      item1: {
        title: "Daftar masuk tertunda",
        detail: "Bilik B · Tetamu belum tiba",
      },
      item2: {
        title: "Tiba dalam 10 minit",
        detail: "John Tan · Bilik B",
      },
      item3: {
        title: "Bayaran diterima",
        detail: "Bilik Mesyuarat B · $120",
      },
      item4: {
        title: "Tempahan baharu",
        detail: "John Tan (Laman Web)",
      },
      item5: {
        title: "Invois tertunggak",
        detail: "Tempahan #1023 · Bilik A",
      },
    },

    phase1: {
      item1: {
        title: "Akan tiba tidak lama lagi",
        detail: "John Tan · Bilik B dalam 4 minit",
      },
      item2: {
        title: "Kaunter hadapan dimaklumkan",
        detail: "Sediakan daftar masuk untuk Bilik B",
      },
      item3: {
        title: "Walk-in lead ditempah",
        detail: "Bilik C · tahanan tamat dalam 15 minit",
      },
      item4: {
        title: "Bayaran diterima",
        detail: "Bilik Mesyuarat B · $120",
      },
      item5: {
        title: "Invois tertunggak",
        detail: "Tempahan #1023 · Bilik A",
      },
    },

    phase2: {
      item1: {
        title: "Daftar masuk selesai",
        detail: "John Tan · Bilik B kini digunakan",
      },
      item2: {
        title: "Sesi bermula",
        detail: "Bilik B · tempahan 60 minit",
      },
      item3: {
        title: "Tempahan baharu",
        detail: "Lanjutan Bilik A diluluskan",
      },
      item4: {
        title: "Walk-in lead tamat",
        detail: "Bilik C dilepaskan semula ke inventori",
      },
      item5: {
        title: "Invois tertunggak",
        detail: "Tempahan #1023 · Bilik A",
      },
    },

    phase3: {
      item1: {
        title: "Susulan bayaran diperlukan",
        detail: "Bilik B · invois masih belum dibayar",
      },
      item2: {
        title: "Sesi dilanjutkan",
        detail: "Bilik A · +15 minit ditambah",
      },
      item3: {
        title: "Daftar masuk selesai",
        detail: "John Tan · Bilik B kini digunakan",
      },
      item4: {
        title: "Peringatan invois keutamaan",
        detail: "Tempahan #1041 · perlu dibayar sekarang",
      },
      item5: {
        title: "Bilik C sedia",
        detail: "Turnover selesai",
      },
    },
  },

  /* ===== LIVE ACTIVITY PANEL ===== */
  liveActivity: {
    title: "Aktiviti Langsung",
    subtitle: "Operasi bilik dan acara tempahan terkini",
    live: "Langsung",
    latest: "Terkini",
    moreSingle: "lagi aktiviti",
    morePlural: "lagi aktiviti",
    drawerTitle: "Semua Aktiviti",
    drawerSubtitle: "Garis masa penuh operasi bilik",
    closeDrawerAriaLabel: "Tutup panel aktiviti",
    closeButtonAriaLabel: "Tutup",
  },

  /* ===== PRIORITY ===== */
  priority: {
    title: "Tindakan Keutamaan",
    subtitle: "Langkah seterusnya yang disyorkan berdasarkan isyarat bilik semasa",
    live: "Langsung",
    nextCritical: "Kritikal seterusnya:",
    noCritical: "Tiada tindakan kritikal buat masa ini",
    high: "Tinggi",
    medium: "Sederhana",
    low: "Rendah",
  },

  /* ===== ACTIONS ===== */
  actions: {
    completeCheckin: "Selesaikan daftar masuk",
    verifyPayment: "Sahkan bayaran",

    phase0: {
      item1: {
        title: "Selesaikan daftar masuk (Bilik B)",
        note: "Tetamu akan tiba sebentar lagi",
      },
      item2: {
        title: "Sahkan bayaran",
        note: "Invois masih belum dibayar",
      },
    },

    phase1: {
      item1: {
        title: "Sediakan serahan kaunter hadapan",
        note: "Ketibaan Bilik B dalam 4 minit",
      },
      item2: {
        title: "Lepaskan tahanan yang tidak digunakan",
        note: "Tahanan sementara Bilik C akan tamat tidak lama lagi",
      },
    },

    phase2: {
      item1: {
        title: "Sahkan lanjutan tempahan",
        note: "Bilik A meminta tambahan +15 minit",
      },
      item2: {
        title: "Keluarkan invois sesi",
        note: "Bilik B baru sahaja daftar masuk",
      },
    },

    phase3: {
      item1: {
        title: "Kutip bayaran (Bilik B)",
        note: "Invois tertunggak untuk sesi aktif",
      },
      item2: {
        title: "Sedia untuk ketibaan seterusnya",
        note: "Bilik A akan selesai turnover tidak lama lagi",
      },
    },
  },

  /* ===== INVOICE ===== */
    invoice: {
    title: "Mod Invois",
    selectMode: "Pilih mod",

    longTerm: "Sewaan Jangka Panjang",
    longTermNote: "Bil bulanan · penyewa tetap",

    shortTerm: "Tempahan Jangka Pendek",
    shortTermNote: "Setiap sesi · tempahan ad-hoc",
    },
  demo: {
    todayRooms:
      "Operasi bilik hari ini: 24 ditempah, 6 ketibaan, 3 berlepas, 2 sedang dibersihkan, dan 1 isu penyelenggaraan tertunggak.",

    attention:
      "Bilik yang memerlukan perhatian: Bilik 1203 perlu pembersihan mendalam, Bilik 1508 mempunyai tiket penyelenggaraan, dan Bilik 908 lewat daftar keluar.",

    arrivals:
      "Ketibaan akan datang: 6 daftar masuk hari ini, termasuk 2 ketibaan awal dan 1 tetamu VIP yang memerlukan persiapan keutamaan.",

    invoice:
      "Wawasan invois: Penginapan jangka panjang memberikan pendapatan stabil, manakala jangka pendek meningkatkan kadar pusingan dan beban operasi.",

    default:
      "Demo Kawalan Bilik sedia digunakan. Anda boleh tanya tentang operasi bilik, ketibaan, perkara yang perlu perhatian, pembersihan, penyelenggaraan atau wawasan invois.",
  },
};

export default roomControl;