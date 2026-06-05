/* ======================================================================
   src/i18n/dictionaries/ms-MY/scheduler.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: Bahasa Melayu (ms-MY) 1-1 mapping from en/scheduler.ts
   - KEEP: exact structure parity with en/scheduler.ts
   - KEEP: placeholders and nested keys unchanged
   - KEEP: dictionary-only update, no logic impact
   ====================================================================== */

const scheduler = {
  /* ===== LEGACY ===== */
  title: "Penjadual",
  weeklySchedule: "Jadual Mingguan",
  coverage: "Liputan",
  confidence: "Keyakinan",
  rerun: "Jalankan Semula",
  autoAssign: "Auto Tugaskan",
  publish: "Terbitkan",
  confirmNotify: "Sahkan & Maklumkan",
  noShift: "Tiada Syif",
  board: "Papan",
  shifts: "Syif",
  workers: "Pekerja",
  fairness: "Keadilan",
  conflicts: "Konflik",
  insights: "Wawasan",

  /* ===== SHELL / HEADER ===== */
  calendar: "Kalendar Penjadual",
  masterDataLabel: "Data Induk",
  backToWorkspace: "Kembali ke Ruang Kerja",
  masterDataDescription: "Data induk penjadual untuk tenant semasa:",
  workspaceDescription: "Ruang kerja penjadualan mingguan untuk tenant semasa:",
  reloadData: "Muat Semula Data",

  /* ===== COMMON ===== */
common: {
  hours: "jam",
  hourShort: "j",
  tenant: "Tenant",
  edit: "Edit",
  disable: "Nyahaktifkan",
  previous: "Sebelumnya",
  next: "Seterusnya",
  moreActions: "Lagi tindakan",
  close: "Tutup",
  cancel: "Batal",
  saving: "Menyimpan...",
    enable: "Aktifkan",
    enabling: "Sedang aktifkan...",
},

  /* ===== DEMO ===== */
  demo: {
    default: {
      badge: "Demo",
      title: "Gambaran keseluruhan penjadualan mingguan",
      subtitle:
        "Lihat dan urus peruntukan tenaga kerja mingguan dengan keterlihatan penuh.",
      kpi: {
        primary: {
          label: "Liputan",
          value: "Seimbang",
        },
        secondary: {
          label: "Keterlihatan",
          value: "Minggu Penuh",
        },
        highlight: {
          label: "Fokus",
          value: "Kejelasan operasi",
        },
      },
      microcopy: "",
      cards: {
        coverage: {
          label: "Liputan",
          hint: "Ditugaskan berbanding jumlah syif",
        },
        openShift: {
          label: "Syif Terbuka",
          hint: "Baki belum ditugaskan",
        },
        attention: {
          label: "Perlu Perhatian",
          hint: "Jurang mendesak atau berisiko",
        },
        confidence: {
          label: "Keyakinan",
          hint: "Anggaran AI",
        },
      },
    },

    coverage: {
      badge: "Cerita Liputan",
      title: "Liputan tenaga kerja mingguan yang seimbang",
      subtitle:
        "Tunjukkan bagaimana penjadual memberikan pandangan liputan mingguan yang jelas kepada perancang dengan pengenalpastian jurang dan lebihan yang lebih mudah.",
      kpi: {
        primary: {
          label: "Kesihatan Liputan",
          value: "Seimbang",
        },
        secondary: {
          label: "Keterlihatan Perancang",
          value: "Minggu Penuh",
        },
        highlight: {
          label: "Fokus",
          value: "Kejelasan peruntukan mingguan",
        },
      },
      microcopy: "Fahami liputan mingguan sepintas lalu",
      cards: {
        coverage: {
          label: "Kesihatan Liputan",
          hint: "Keseimbangan tenaga kerja",
        },
        openShift: {
          label: "Jurang Terbuka",
          hint: "Jurang liputan",
        },
        attention: {
          label: "Risiko",
          hint: "Kurang / lebih peruntukan",
        },
        confidence: {
          label: "Kestabilan",
          hint: "Keyakinan perancangan",
        },
      },
    },

    dispatch: {
      badge: "Dispatch",
      title: "Respons syif hari sama yang lebih pantas",
      subtitle:
        "Tunjukkan bagaimana syif terbuka, penugasan semula pantas, dan keterlihatan operator mengurangkan kelewatan penyelarasan.",
      kpi: {
        primary: {
          label: "Kelajuan Respons",
          value: "< 10 min",
        },
        secondary: {
          label: "Keterlihatan Syif Terbuka",
          value: "Langsung",
        },
        highlight: {
          label: "Fokus",
          value: "Penugasan semula pantas",
        },
      },
      microcopy: "Fokus pada pemulihan syif masa nyata",
      cards: {
        coverage: {
          label: "Kelajuan Respons",
          hint: "Masa untuk tugaskan",
        },
        openShift: {
          label: "Terbuka Sekarang",
          hint: "Jurang segera",
        },
        attention: {
          label: "Mendesak",
          hint: "Memerlukan tindakan",
        },
        confidence: {
          label: "Keyakinan Dispatch",
          hint: "Kesiapsiagaan masa nyata",
        },
      },
    },

    fulfillment: {
      badge: "Pemenuhan",
      title: "Keyakinan pemenuhan syif yang lebih kukuh",
      subtitle:
        "Tunjukkan bagaimana keterlihatan perancang dan liputan pekerja berstruktur meningkatkan keyakinan kadar pengisian sepanjang minggu.",
      kpi: {
        primary: {
          label: "Keyakinan Pengisian",
          value: "Tinggi",
        },
        secondary: {
          label: "Konsistensi Liputan",
          value: "Stabil",
        },
        highlight: {
          label: "Fokus",
          value: "Jaminan penyempurnaan",
        },
      },
      microcopy: "Pastikan semua syif dipenuhi",
      cards: {
        coverage: {
          label: "Kadar Pengisian",
          hint: "Kelengkapan tugasan",
        },
        openShift: {
          label: "Belum Diisi",
          hint: "Baki slot",
        },
        attention: {
          label: "Jurang",
          hint: "Perlu dipenuhi",
        },
        confidence: {
          label: "Keyakinan Pemenuhan",
          hint: "Kebarangkalian penyempurnaan",
        },
      },
    },
  },

  /* ===== WORKFLOW ===== */
  workflow: {
    generate: "Jana",
    fix: "Laraskan",
    publish: "Terbitkan",
    confirm: "Sahkan",
  },

  /* ===== BOARD ===== */
  boardUI: {
    addShift: "Tambah Syif",
    moveHere: "Pindah Sini",
    showingWorkersTotal: "{{shown}} daripada {{total}} jumlah pekerja dipaparkan",
    shift: "Syif",
    outlet: "Outlet",
    worker: "Pekerja",
    workers: "Pekerja",

    assign: "Tugaskan",
    assigned: "Ditugaskan",
    unassigned: "Belum Ditugaskan",

    openShift: "Syif Terbuka",
    openShifts: "Syif Terbuka",

    off: "OFF",
    noShift: "Tiada Syif",

    dragHint: "Seret untuk pindah atau tukar (hari yang sama)",
    dropHere: "Lepaskan di sini untuk tugaskan",
    sameDayOnly: "Hari yang sama sahaja",
    differentDay: "Hari berbeza",

    drawerTitle: "Tugaskan Syif Terbuka",
    drawerSubtitle: "Pilih pekerja terbaik dan teruskan ke syif seterusnya.",
    nextShift: "Syif Seterusnya",

    focusedDay: "Hari Fokus",

    empty: {
      noWorkers: "Tiada pekerja sepadan dengan carian semasa",
      noShifts: "Tiada syif terbuka",
      noMatch: "Tiada syif sepadan",
      noWorkersFilter: "Tiada pekerja sepadan dengan penapis semasa",
      tryAdjust: "Cuba laraskan carian atau penapis",
      noFixedShifts: "Tiada syif tetap",
    },

    status: {
      allCovered: "Semua Diliputi",
      needAttention: "Perlu Perhatian",
      noUrgentIssues: "Tiada isu mendesak",
    },

    today: "Hari Ini",
    focused: "Fokus",
  },

  /* ===== NAV ===== */
  navigation: {
    previousWeek: "Minggu Sebelumnya",
    nextWeek: "Minggu Seterusnya",
    thisWeek: "Minggu Ini",
    today: "Hari Ini",
  },

  /* ===== HEADER / META ===== */
  header: {
    worker: "Pekerja",
    assignedSlots: "Slot Ditugaskan",
    openShifts: "Syif Terbuka",
    page: "Halaman",
    of: "daripada",
  },

  /* ===== FILTER ===== */
  filters: {
    searchWorker: "Cari nama atau ID pekerja",
    searchShift: "Cari outlet / syif",
  },

  /* ===== PAGINATION ===== */
  pagination: {
    previous: "Sebelumnya",
    next: "Seterusnya",
    showing: "Memaparkan",
    loadingMore: "Memuat lagi...",
  },

  /* ===== ACTION LABELS ===== */
  actions: {
    assignOpenShift: "Tugaskan Syif",
    rerun: "Jalankan Semula",
  },

  /* ===== STATUS ===== */
  status: {
    ready: "Sedia",
    unavailable: "Tidak Tersedia",
    assigning: "Sedang menugaskan...",
    publishing: "Sedang menerbitkan...",
    sending: "Sedang menghantar...",
    rerunning: "Sedang menjalankan semula...",
    loadingPreview: "Sedang memuat pratonton...",
  },

  /* ===== WORKSPACE ===== */
  workspace: {
    config: "Konfigurasi",
    week: "Minggu",
    cutoff: "Had Tamat",
    remaining: "Baki Belum Ditugaskan",

    dateRange: "Julat Tarikh",
    dateRangeDescription: "Pilih julat minggu penjadualan",
    range: "Julat",
    rangeHelper: "Pilih mengikut minggu (Isn–Ahd)",
    displayOnlyMode: "Mod Paparan Sahaja",

    tenant: "Tenant",
    locked: "Dikunci",

    filters: "Penapis",
    filterDescription: "Tapis papan dan syif terbuka",

    workerType: "Jenis Pekerja",
    zone: "Zon",
    outlet: "Outlet",
    status: "Status",
    all: "Semua",

    rules: "Peraturan",
    rulesDescription: "Kekangan penjadualan",

    enforceTrainedOutlet: "Outlet Terlatih Sahaja",
    enforceTrainedOutletHelper: "Tugaskan pekerja terlatih sahaja",

    enforceBannedOutlet: "Peraturan Outlet Dilarang",
    enforceBannedOutletHelper: "Elakkan outlet yang dilarang",

    enforceHalalRule: "Peraturan Halal",
    enforceHalalRuleHelper: "Ikut kekangan halal",

    enforceStudentCap: "Had Pelajar",
    enforceStudentCapHelper: "Hadkan tugasan pelajar",

    weights: "Pemberat",
    weightsDescription: "Laraskan keutamaan pemarkahan",

    fairnessHelper: "Seimbangkan beban kerja",
    distance: "Jarak",
    distanceHelper: "Pertimbangkan jarak pekerja",
    discipline: "Disiplin",
    disciplineHelper: "Utamakan skor disiplin",

    actions: "Tindakan",
    actionsDescription: "Laksanakan tindakan penjadualan",

    loadDemo: "Muat Data Demo",
    generateSlots: "Jana Slot",

    aiModelEstimate: "Anggaran AI",
    unassigned: "Belum Ditugaskan",

    messages: {
      highRisk: "Syif belum ditugaskan berisiko tinggi",
      remaining: "Syif masih belum ditugaskan",
      ready: "Jadual sedia untuk diterbitkan",
    },

    notify: {
      description: "Anda akan memaklumkan pekerja.",
      ready: "Sedia (pekerja)",
      skipped: "Dilangkau (pekerja)",
      sent: "Dihantar",
      failed: "Gagal",
      warning: "Notifikasi hanya akan dihantar selepas pengesahan.",
      none: "Tiada penerima",
      noPhone: "Tiada nombor telefon",
      reason: "Sebab",
      missingTenantOrDate: "Tenant atau tarikh tiada",
      previewFailed: "Pratonton gagal",
    },

    datePicker: {
      selectWeek: "Pilih Minggu",
      selectedRange: "Julat Dipilih",
      quickSelect: "Pilih Pantas",
      clickDateToSelectWeek: "Klik mana-mana tarikh untuk pilih Isn–Ahd",
      openWeeklyDatePicker: "Buka pemilih mingguan",
      weeklySelectionHelper: "Pilih mengikut minggu",

      thisWeek: "Minggu Ini",
      thisWeekHelper: "Isn–Ahd semasa",

      nextWeek: "Minggu Seterusnya",
      nextWeekHelper: "Isn–Ahd akan datang",

      previousWeek: "Minggu Sebelumnya",
      previousWeekHelper: "Minggu penuh terakhir",

      thisMonth: "Bulan Ini",
      thisMonthHelper: "Bulan semasa",

      lastMonth: "Bulan Lepas",
      lastMonthHelper: "Bulan sebelumnya",
      selectedWeek: "Minggu Dipilih",
    },

    admin: {
      title: "Admin Penjadual",
      description: "Lihat data induk dan jana jadual",
      workspaceTitle: "Ruang Kerja Penjadual",
      workspaceDescription: "Rancang, lihat dan laraskan jadual",
      backToAdmin: "Kembali ke Admin",

      loading: "Sedang memuatkan...",
      generating: "Sedang menjana...",
      generateSchedule: "Jana Jadual",

      scheduleStatus: "Status Jadual",

      masterData: "Data Induk",
      schedulesTable: "Jadual Penjadualan",

      viewMasterData: "Lihat Data Induk",
      viewSchedulesTable: "Lihat Jadual",

      searchMasterData: "Cari Data Induk",
      searchWorkersOutlet: "Cari Pekerja / Outlet",

      pending: "Menunggu",
      confirmed: "Disahkan",
      declined: "Ditolak",
      allResponse: "Semua Respons",

      addWorker: "Tambah Pekerja",
      editSelected: "Edit Dipilih",
      delete: "Padam",

      save: "Simpan",
      cancel: "Batal",

      active: "Aktif",
      inactive: "Tidak Aktif",

      fullTime: "Sepenuh Masa",
      partTime: "Separuh Masa",

      na: "-",

      workerLabel: "Label Pekerja",
      workerLabelAutoGenerated: "Dijana Secara Automatik",
      workerNo: "ID Pekerja",
      workerName: "Nama Pekerja",

      employer: "Majikan",
      permitType: "Jenis Permit",
      paymentType: "Jenis Bayaran",
      preferredLocation: "Lokasi Pilihan",

      phone: "Telefon",
      remark: "Catatan",

      selectEmployer: "Pilih Majikan",
      selectPermitType: "Pilih Jenis Permit",
      selectPaymentType: "Pilih Jenis Bayaran",
      selectPreferredLocation: "Pilih Lokasi Pilihan",

      workerNameRequired: "Nama pekerja diperlukan",
      workerTypeRequired: "Jenis pekerja diperlukan",

      workerNoExists: "ID pekerja wujud: {code}",

      deleteWorkerConfirm: "Padam {name}?",
      failedToDeleteWorker: "Gagal memadam pekerja",
      failedToSaveWorker: "Gagal menyimpan pekerja",

      failedToLoadMasterData: "Gagal memuatkan data induk",
      failedToLoadResults: "Gagal memuatkan hasil jadual",
      failedToGenerateSchedule: "Gagal menjana jadual",

      noMasterDataMatch: "Tiada padanan data induk",
      noAssignmentsMatch: "Tiada padanan tugasan",

      defaultRangeHelper: "Lalai ialah minggu semasa (Isn–Ahd)",

      outlets: "Outlet",
      requirements: "Keperluan",
      availability: "Ketersediaan",

      schedules: "Jadual",

      restaurant: "Restoran",
      response: "Respons",

      resend: "Hantar Semula",
      change: "Ubah",

      yes: "Ya",
      no: "Tidak",

      date: "Tarikh",
      name: "Nama",
      id: "ID",
      priority: "Keutamaan",
      headcount: "Bilangan",
      skill: "Kemahiran",
      available: "Tersedia",
      preferredShift: "Syif Pilihan",
      availabilityRecords: "rekod",

      zone: "Zon",
      type: "Jenis",
    },
  },

  /* ===== DATE RANGE PICKER ===== */
  datePicker: {
    selectWeek: "Pilih Minggu",
    selectedRange: "Julat Dipilih",
    quickSelect: "Pilih Pantas",
    clickDateToSelectWeek: "Klik mana-mana tarikh untuk pilih Isn–Ahd",
    openWeeklyDatePicker: "Buka pemilih mingguan",
    weeklySelectionHelper: "Pilih mengikut minggu (Isn–Ahd)",

    thisWeek: "Minggu Ini",
    thisWeekHelper: "Isn–Ahd semasa",

    nextWeek: "Minggu Seterusnya",
    nextWeekHelper: "Isn–Ahd akan datang",

    previousWeek: "Minggu Sebelumnya",
    previousWeekHelper: "Minggu penuh terakhir",

    thisMonth: "Bulan Ini",
    thisMonthHelper: "Bulan semasa",

    lastMonth: "Bulan Lepas",
    lastMonthHelper: "Bulan sebelumnya",
  },

  /* ===== ADMIN ===== */
  admin: {
    title: "Admin Penjadual",
    description: "Lihat data induk dan jana jadual",
    workspaceTitle: "Ruang Kerja Penjadual",
    workspaceDescription: "Rancang, lihat dan laraskan jadual",
    backToAdmin: "Kembali ke Admin",

    loading: "Sedang memuatkan...",
    generating: "Sedang menjana...",
    generateSchedule: "Jana Jadual",

    scheduleStatus: "Status Jadual",

    masterData: "Data Induk",
    schedulesTable: "Jadual Penjadualan",

    viewMasterData: "Lihat Data Induk",
    viewSchedulesTable: "Lihat Jadual Penjadualan",

    searchMasterData: "Cari Data Induk",
    searchWorkersOutlet: "Cari Pekerja / Outlet",

    pending: "Menunggu",
    confirmed: "Disahkan",
    declined: "Ditolak",
    allResponse: "Semua Respons",

    addWorker: "Tambah Pekerja",
    editSelected: "Edit Dipilih",
    delete: "Padam",

    save: "Simpan",
    cancel: "Batal",

    active: "Aktif",
    inactive: "Tidak Aktif",

    fullTime: "Sepenuh Masa",
    partTime: "Separuh Masa",

    na: "-",

    workerLabel: "Label Pekerja",
    workerLabelAutoGenerated: "Dijana Secara Automatik",
    workerNo: "ID Pekerja",
    workerName: "Nama Pekerja",

    employer: "Majikan",
    permitType: "Jenis Permit",
    paymentType: "Jenis Bayaran",
    preferredLocation: "Lokasi Pilihan",

    phone: "Telefon",
    remark: "Catatan",

    selectEmployer: "Pilih Majikan",
    selectPermitType: "Pilih Jenis Permit",
    selectPaymentType: "Pilih Jenis Bayaran",
    selectPreferredLocation: "Pilih Lokasi Pilihan",

    workerNameRequired: "Nama pekerja diperlukan",
    workerTypeRequired: "Jenis pekerja diperlukan",

    workerNoExists: "ID pekerja wujud: {code}",

    deleteWorkerConfirm: "Padam {name}?",
    failedToDeleteWorker: "Gagal memadam pekerja",
    failedToSaveWorker: "Gagal menyimpan pekerja",

    failedToLoadMasterData: "Gagal memuatkan data induk",
    failedToLoadResults: "Gagal memuatkan hasil jadual",
    failedToGenerateSchedule: "Gagal menjana jadual",

    noMasterDataMatch: "Tiada padanan data induk",
    noAssignmentsMatch: "Tiada padanan tugasan",

    defaultRangeHelper: "Lalai ialah minggu semasa (Isn–Ahd)",

    outlets: "Outlet",
    requirements: "Keperluan",
    availability: "Ketersediaan",

    schedules: "Jadual",

    restaurant: "Restoran",
    response: "Respons",

    resend: "Hantar Semula",
    change: "Ubah",

    yes: "Ya",
    no: "Tidak",

    date: "Tarikh",
    name: "Nama",
    id: "ID",
    priority: "Keutamaan",
    headcount: "Bilangan",
    skill: "Kemahiran",
    available: "Tersedia",
    preferredShift: "Syif Pilihan",
    availabilityRecords: "rekod",

    zone: "Zon",
    type: "Jenis",
  },

  /* ===== TOOLTIPS ===== */
  tooltips: {
    jumpToNextUnassigned: "Lompat ke tugasan belum ditugaskan seterusnya",
    noOtherUnassignedSlot: "Tiada slot belum ditugaskan lain",
    movedToNextOpenShift: "Dipindahkan ke syif terbuka seterusnya",
    jumpedToCriticalIssue: "Melompat ke isu kritikal",
    focusMode: "Mod fokus",
    exitFocusMode: "Keluar mod fokus",
    expandConfigPanel: "Kembangkan panel konfigurasi",
    collapseConfigPanel: "Runtuhkan panel konfigurasi",
    expandOpenShiftsPanel: "Kembangkan panel syif terbuka",
    collapseOpenShiftsPanel: "Runtuhkan panel syif terbuka",
    openScheduleConfig: "Buka konfigurasi jadual",
    openShiftsPanel: "Buka panel syif",
    noScheduleChangesToPublish: "Tiada perubahan jadual untuk diterbitkan",
    publishBeforeNotificationConfirmation:
      "Terbitkan sebelum pengesahan notifikasi",
    noWorkersEligibleToNotify: "Tiada pekerja yang layak dimaklumkan",
    reviewAndConfirmWorkerNotifications: "Semak notifikasi pekerja",
    jumpToFirstCriticalIssue: "Lompat ke isu kritikal pertama",
  },

  /* ===== TOAST ===== */
  toast: {
    autoAssignCompleted: "Auto tugaskan selesai",
    publishedSuccessfully: "Berjaya diterbitkan",
    prePublishCheck: "Semakan pra-terbit",
    whatsAppDispatchCompleted: "WhatsApp dihantar",
    assignedRecommendedWorker: "Pekerja yang disyorkan telah ditugaskan",
    manualOverrideApplied: "Override manual diterapkan",
    highRiskOverride: "Override berisiko tinggi",
    movedToNextOpenShift: "Dipindahkan ke syif terbuka seterusnya",
    jumpedToCriticalIssue: "Melompat ke isu kritikal",
  },

  /* ===== AUDIT ===== */
  audit: {
    scheduleUpdated: "Jadual dikemas kini",
    manualAssignmentUpdated: "Tugasan manual dikemas kini",
    manualUnassignmentUpdated: "Nyah-tugasan manual dikemas kini",
    boardMoveSwapUpdated: "Pergerakan/pertukaran papan dikemas kini",
    sourceSlot: "Slot Sumber",
    targetWorker: "Pekerja Sasaran",
    day: "Hari",
    autoAssign: "Auto Tugaskan",
    prePublishCheck: "Semakan pra-terbit",
    publishBlocked: "Penerbitan disekat",
    publishSchedule: "Terbitkan jadual",
    whatsAppDispatch: "Penghantaran WhatsApp",
    manualAssign: "Tugasan manual",
    manualUnassign: "Nyah-tugasan manual",
  },

  /* ===== ERRORS ===== */
  errors: {
    tenantRequiredForAutoAssign: "Tenant diperlukan untuk auto tugaskan",
    autoAssignFailed: "Auto tugaskan gagal",
    cannotPublishSchedule: "Tidak dapat menerbitkan jadual",
    tenantRequiredForPublish: "Tenant diperlukan untuk terbitkan",
    publishFailed: "Penerbitan gagal",
    tenantDateRequiredForWhatsApp: "Tenant + tarikh diperlukan",
    whatsAppSendFailed: "Penghantaran WhatsApp gagal",
    whatsAppDispatchFailed: "Penghantaran WhatsApp gagal",
    loadMasterFailed: "Gagal memuatkan data induk",
    loadScheduleFailed: "Gagal memuatkan jadual",
    loadWorkspaceFailed: "Gagal memuatkan ruang kerja",
    tenantResolutionFailed: "Tidak dapat menentukan tenant",
  },

  /* ===== DAYS ===== */
  days: {
    mon: "Isn",
    tue: "Sel",
    wed: "Rab",
    thu: "Kha",
    fri: "Jum",
    sat: "Sab",
    sun: "Ahd",
  },

  /* ===== ADMIN SUMMARY ===== */
  adminSummary: {
    pagination: {
      showing: "Memaparkan",
      of: "daripada",
      page: "Halaman",
    },
    actions: {
      prev: "Sebelumnya",
      next: "Seterusnya",
    },
    common: {
      yes: "Ya",
      no: "Tidak",
    },
    sections: {
      workers: "Pekerja",
      outlets: "Outlet",
      requirements: "Keperluan",
      availability: "Ketersediaan",
locationSubtitle: "Maklumat alamat, negara, zon masa dan poskod.",
operatingSubtitle: "Hari operasi, waktu operasi dan slot operasi.",
requirementSubtitle: "Keperluan kemahiran, bilangan pekerja dan nota keperluan.",
    },
    workers: {
      id: "ID",
      name: "Nama",
      type: "Jenis",
      zone: "Zon",
      maxHours: "Jam Maksimum",
    },
    outlets: {
      id: "ID",
      name: "Nama",
      zone: "Zon",
      halal: "Halal",
    },
    requirements: {
      outlet: "Outlet",
      dow: "Hari",
      shift: "Syif",
      start: "Mula",
      end: "Tamat",
      headcount: "Bilangan",
    },
    availability: {
      workerId: "ID Pekerja",
      date: "Tarikh",
      available: "Tersedia",
      preferredShift: "Syif Pilihan",
    },
    empty: {
      workers: "Tiada rekod pekerja.",
      outlets: "Tiada rekod outlet.",
      requirements: "Tiada rekod keperluan.",
      availability: "Tiada rekod ketersediaan.",
    },
  },

  /* ===== MASTER DATA ===== */
  masterData: {
    tabs: {
      workers: "Pekerja",
      outlets: "Cawangan",
      requirements: "Keperluan",
    },
    outlets: {
      title: "Data Induk Cawangan",
      recordsLoaded: "{{count}} rekod cawangan dimuatkan",
      addOutlet: "+ Tambah Cawangan",
      searchPlaceholder: "Cari nama atau ID outlet...",
    },
    badges: {
      masterData: "Data Induk",
      requiresReview: "Perlu Semakan",
    },
    workers: {
      title: "Pekerja",
      subtitle: "Data induk pekerja baca sahaja untuk pengesahan shell MVP.",
      addWorker: "+ Tambah Pekerja",
      empty: "Tiada pekerja ditemui.",
fixedOutlet: "Outlet Tetap",
floater: "Pekerja Bergerak",
fourDay: "4 Hari",
fiveDay: "5 Hari",
sixDay: "6 Hari",
      columns: {
        workerName: "Nama Pekerja",
        workerId: "ID Pekerja",
        employmentType: "Jenis Pekerjaan",
assignmentMode: "Mod Tugasan",
workingPackage: "Pakej Kerja",
        status: "Status",
        preferredLocation: "Lokasi Pilihan",
        reliability: "Kebolehpercayaan",
        skills: "Kemahiran",
        actions: "Tindakan",
        worker: "Pekerja",
        name: "Nama",
        phoneNumber: "Nombor telefon",
        fixedLocation: "Lokasi tetap",
        joinDate: "Tarikh mula",
        endDate: "Tarikh tamat",
        preferredLanguage: "Bahasa pilihan",
        gender: "Jantina",
type: "Jenis",
fixedShifts: "Syif Tetap",
      },
      status: {
        active: "Aktif",
        inactive: "Tidak Aktif",
      },
      readiness: {
        title: "Kesiapsiagaan Pekerja",
        activeWorkers: "Pekerja aktif",
        requireReview: "pekerja memerlukan semakan sebelum penjadualan.",
        filterRisk: "Tapis pekerja berisiko →",
      },
      kpis: {
        active: "Aktif",
        inactive: "Tidak Aktif",
        watch: "Pantau",
        risk: "Risiko",
      },
languages: {
  en: "English",
  zh: "Chinese",
  ms: "Malay",
},
outlets: {
  moreCount: "+{{count}}",
  searchPlaceholder: "Cari outlet...",
  noOutletFound: "Tiada outlet dijumpai",
  primary: "Utama",
  noFixedOutlet: "Tiada outlet tetap",
},
      searchPlaceholder:
        "Cari mengikut nama pekerja, ID, telefon, lokasi, atau kemahiran...",
      indexed: "pekerja diindeks",
      filters: {
        title: "Penapis",
        subtitle: "Perhalusi rekod pekerja untuk semakan lebih pantas",
        apply: "Guna Penapis",

        collapse: "Tutup penapis",
        expand: "Buka penapis",
        employment: "Jenis Pekerjaan",
        status: "Status",
        reliability: "Kebolehpercayaan",
        preferredLocation: "Lokasi Pilihan",

        allTypes: "Semua Jenis",
        fullTime: "Sepenuh Masa",
        partTime: "Separuh Masa",

        allStatuses: "Semua Status",
        allSignals: "Semua Isyarat",
        allLocations: "Semua Lokasi",
      },

      quickFilters: {
        title: "Penapis Pantas",
        activeOnly: "Aktif Sahaja",
        inactiveOnly: "Tidak Aktif Sahaja",
        riskOnly: "Risiko Sahaja",
      },
      reliability: {
        good: "Boleh Dipercayai",
        warning: "Pantau",
        risk: "Risiko",
      },
      records: {
        title: "Rekod Pekerja",
        subtitle:
          "Semak rekod tenaga kerja, kelayakan, dan isyarat tadbir urus.",
      },
      noSkillsRecorded: "Tiada kemahiran direkodkan",
      emptyStates: {
        noWorkersTitle: "Belum ada pekerja",
        noWorkersDescription:
          "Tiada data induk pekerja tersedia buat masa ini untuk tenant ini. Tambah pekerja pertama untuk mula membina asas tenaga kerja anda.",
        noMatchingTitle: "Tiada pekerja sepadan",
        noMatchingDescription:
          "Tiada pekerja sepadan dengan carian dan penapis semasa. Cuba luaskan carian atau kosongkan penapis aktif.",
        clearFilters: "Kosongkan Penapis",
      },
      errors: {
        load: "Gagal memuatkan pekerja.",
        save: "Gagal menyimpan pekerja.",
        disable: "Gagal menyahaktifkan pekerja.",
        requiredNameAndId: "Nama Pekerja dan ID Pekerja diperlukan.",
      },
      drawer: {
        profile: "Profil Pekerja",
        profileSubtitle:
          "Paparan butiran pekerja berstruktur untuk tadbir urus tenaga kerja.",
        scheduling: "Penjadualan",
        eligible: "Layak untuk penjadualan",
        excluded: "Dikecualikan daripada penjadualan",
        governance: "Tadbir Urus",
        skillsRecorded: "Kemahiran Direkodkan",
        profileOverview: "Gambaran Keseluruhan Profil",
        profileOverviewSubtitle:
          "Identiti pekerja teras dan medan rujukan untuk pengurus.",
        employmentMatching: "Pekerjaan & Pemadanan",
        employmentMatchingSubtitle:
          "Atribut yang digunakan untuk penempatan, semakan admin, dan pemadanan pekerja.",
        workerId: "ID Pekerja",
        employment: "Pekerjaan",
        permitType: "Jenis Permit",
        preferredLanguage: "Bahasa Pilihan",
        employer: "Majikan",
        paymentType: "Jenis Bayaran",
        school: "Sekolah",
        phone: "Telefon",
        preferredLocations: "Lokasi Pilihan",
        joinDate: "Tarikh Sertai",
        endDate: "Tarikh Tamat",
        gender: "Jantina",
        schedulingStatus: "Status Penjadualan",
        reliabilityDiscipline: "Kebolehpercayaan & Disiplin",
        reliabilityDisciplineSubtitle:
          "Ringkasan tadbir urus untuk kawalan dan semakan tenaga kerja.",
        complaints: "Aduan",
        noResponse: "Tiada Respons",
        attendance: "Kehadiran",
        notes: "Nota",
        notesSubtitle:
          "Catatan pengurus dan nota konteks untuk pengendalian tenaga kerja.",
        noRemarks: "Tiada catatan pengurus direkodkan.",
        timeline: "Garis Masa Aktiviti",
        timelineSubtitle:
          "Isyarat tadbir urus pekerja terkini untuk semakan pantas pengurus.",
        editWorker: "Edit Pekerja",
        disabling: "Sedang menyahaktifkan...",
        disable: "Nyahaktifkan",
availability: "Ketersediaan",
availabilitySubtitle: "Ketersediaan kerja terkini yang dihantar pekerja.",
loadingAvailability: "Memuatkan ketersediaan...",
noAvailabilitySubmitted: "Tiada ketersediaan dihantar.",
      },

form: {
fixedAssignments: {
  title: "Penugasan Tetap",
  subtitle:
    "Tetapkan outlet, syif dan hari bekerja tetap untuk pekerja ini.",

  empty: "Belum ada penugasan tetap ditambah.",

  add: "Tambah penugasan",
  remove: "Buang penugasan",

  fields: {
    outlet: "Outlet",
    shift: "Syif",
    day: "Hari",
    manualTime: "Masa manual",
  },

  placeholders: {
    outlet: "Pilih outlet",
  },
},
  header: {
    newWorker: "Pekerja Baharu",
    workerProfile: "Profil Pekerja",
    createTitle: "Cipta Profil Pekerja",
    editTitle: "Edit Profil Pekerja",
    subtitle:
      "Editor data induk pekerja berstruktur untuk pekerjaan, padanan, dan kesiapsiagaan komunikasi.",
  },

  sections: {
fixedAssignmentShifts: {
  title: "Syif Tugasan Tetap",
  subtitle: "Tetapkan syif outlet tetap untuk pekerja sepenuh masa.",
},
    basic: {
      title: "Maklumat Asas",
      subtitle: "Identiti teras pekerja dan kawalan pentadbiran.",
    },
    employment: {
      title: "Maklumat Pekerjaan",
      subtitle: "Identiti pekerjaan, permit, majikan, dan medan komunikasi.",
    },
    matching: {
      title: "Maklumat Padanan",
      subtitle: "Keutamaan outlet, kemahiran, dan atribut padanan pekerja.",
    },
    preferences: {
      title: "Keutamaan Tambahan",
      subtitle: "Atribut pekerja pilihan untuk konteks perancangan yang lebih baik.",
    },
    notes: {
      title: "Nota",
      subtitle: "Konteks untuk pengurus, nota operasi, atau catatan khas.",
    },
  },

  fields: {
    workerName: "Nama Pekerja",
    workerId: "ID Pekerja",
    status: "Status",
    employmentType: "Jenis Pekerjaan",
    permitType: "Jenis Permit",
    employer: "Majikan",
    paymentType: "Jenis Pembayaran",
    school: "Sekolah",
    phone: "Telefon",
    joinDate: "Tarikh Mula",
    endDate: "Tarikh Tamat",
    remarks: "Catatan",
    skills: "Kemahiran",
    preferredLocations: "Lokasi Pilihan",
    preferredLanguage: "Bahasa Pilihan",
    gender: "Jantina",
  },

  hints: {
    lockedInEditMode: "Dikunci dalam mod edit",
    adminOnly: "Hanya kelihatan dalam aliran kerja admin",
    skillsImproveMatching: "Digunakan untuk kualiti padanan jadual",
    firstTagPrimary: "Tag pertama menjadi lokasi utama",
  },

  placeholders: {
    workerName: "Masukkan nama pekerja",
    workerId: "Masukkan ID pekerja",
    permitType: "Pilih atau tambah jenis permit",
    employer: "Pilih atau tambah majikan",
    paymentType: "Pilih atau tambah jenis pembayaran",
    school: "Pilih atau tambah sekolah",
    phone: "+65 91234567",
    remarks: "Tambah nota pengurus atau catatan pekerja",
    typeLocation: "Taip lokasi dan tekan Enter",
    addAnotherLocation: "Tambah lokasi lain",
    typeSkill: "Taip kemahiran dan tekan Enter",
    addAnotherSkill: "Tambah kemahiran lain",
    selectLanguage: "Pilih bahasa",
    selectGender: "Pilih jantina",
  },

  actions: {
    createWorker: "Cipta Pekerja",
    saveChanges: "Simpan Perubahan",

    addShift: "Tambah Syif",
    removeShift: "Buang Syif",
  },

  footer: {
    createHint: "Cipta profil pekerja yang jelas sebelum menetapkan syif.",
    editHint: "Perubahan akan mengemas kini profil data induk pekerja.",
  },

  language: {
    english: "Inggeris",
    chinese: "Cina",
    malay: "Melayu",
    tamil: "Tamil",
  },

  gender: {
    male: "Lelaki",
    female: "Perempuan",
  },

  primary: "Utama",
  add: "Tambah",
  addMore: "Tambah lagi...",
  preferredLocationsHelp:
    "Tag pertama akan digunakan sebagai lokasi pilihan utama untuk keserasian backend.",
  skillsHelp:
    "Kemahiran meningkatkan kualiti padanan pekerja-ke-syif dan ketepatan cadangan masa depan.",
  removeItemAria: "Buang {{item}}",
},
    },
  },

  /* ===== MINI (WECHAT / DOUBAO UI) ===== */
  mini: {
    title: "Kalendar Penjadual",
    subtitle: "Pengalaman mini WeChat",

    back: "Kembali",
    toggleLanguage: "Tukar bahasa",

    tools: "Alat",
    close: "Tutup",
    closeToolsSheet: "Tutup helaian alat",

    toolsTitle: "Alat",
    toolsSubtitle: "Tindakan pantas dan pintu masuk ruang kerja",

    chooseWeek: "Pilih Minggu",
    chooseWeekDescription:
      "Tukar minggu penjadualan semasa dan julat tarikh",

    filters: "Penapis",
    filtersDescription: "Semak penapis pekerja, outlet, dan jadual",

    masterData: "Data Induk",
    masterDataDescription: "Buka ruang kerja data induk",

    insights: "Wawasan",
    insightsDescription: "Semak liputan, risiko, dan cadangan",

    scheduleConfig: "Konfigurasi",
    scheduleConfigDescription:
      "Semak peraturan dan tetapan penjadualan aktif",

    refresh: "Muat Semula",
    refreshDescription: "Muat semula paparan ruang kerja semasa",
  },

  /* ===== MINI DETAIL (WECHAT / DOUBAO UI) ===== */
  miniDetail: {
    title: "Butiran Syif",
    subtitle: "Semak cadangan, keyakinan, dan tindakan seterusnya",

    close: "Tutup",
    closeSheet: "Tutup helaian butiran",

    emptyTitle: "Tiada butiran dipilih",
    emptyDescription: "Pilih syif atau kad untuk semak butiran",

    shiftDetail: "Butiran Syif",
    outlet: "Outlet",
    recommendedWorker: "Pekerja Disyorkan",

    aiRecommendation: "Cadangan AI",
    confidence: "Keyakinan",
    remarks: "Catatan",

    keyInsights: "Wawasan Utama",
    constraints: "Kekangan",

    assign: "Tugaskan",
    swap: "Tukar",
    override: "Override",

    noRecommendation: "Tiada cadangan tersedia",
    noRecommendationReason: "Tiada sebab cadangan tersedia",
    noInsights: "Tiada wawasan tersedia",
    noConstraints: "Tiada kekangan ditemui",
    notAvailable: "T/A",
  },

  week: {
    this: "Minggu Ini",
    next: "Minggu Seterusnya",
    last: "Minggu Lepas",
  },

  quickAdd: {
    title: "Tambah Pantas",
    subtitle: "Cipta syif, off, atau isu disiplin dengan cepat",
    editTitle: "Edit Syif",
    editSubtitle: "Kemas kini syif, off, atau isu disiplin dengan cepat",
    workerSummaryMode: "Mod tambah pantas",

    modeLabel: "Jenis",
    modeShift: "Syif",
    modeOff: "OFF",
    modeDisciplineIssue: "Disiplin",

    outletLabel: "Outlet",
    outletRequiredSuffix: "*",
    outletSearchPlaceholder: "Cari outlet mengikut nama atau kod",
    outletNotRequired: "Tidak diperlukan untuk isu disiplin",
    outletDisabledPlaceholder: "Outlet tidak diperlukan",
    outletSelected: "Dipilih",

    startLabel: "Masa mula",
    endLabel: "Masa tamat",

    durationLabel: "Tempoh pantas",
    durationHint: "Tekan untuk isi masa tamat secara automatik",
    duration3: "+3j",
    duration5: "+5j",
    duration7: "+7j",
    duration75: "+7.5j",
    duration8: "+8j",
    duration9: "+9j",
    duration11: "+11j",
    duration12: "+12j",

    remarksLabel: "Catatan",
    remarksPlaceholder: "Nota pilihan",

    footerHint: "Tambah pantas mengemas kini papan dengan segera",
    cancelButton: "Batal",
    saveButton: "Simpan",
    savingButton: "Menyimpan...",

    validationRequiredSummary: "Sila lengkapkan medan yang diperlukan.",
    validationStartRequired: "Masa mula diperlukan.",
    validationEndRequired: "Masa tamat diperlukan.",
    validationEndAfterStart:
      "Masa tamat mesti lebih lewat daripada masa mula.",
    validationOutletRequiredForShift: "Outlet diperlukan untuk syif.",
    validationSaveFailed:
      "Tidak dapat menyimpan sekarang. Sila cuba lagi.",

    quickBadge: "Pantas",
    recentLabel: "Terkini",
    recentLoading: "Memuatkan terkini...",
    bestMatches: "Padanan terbaik",
    enterBadge: "Enter",
    aiBadge: "AI",
  categoryShift: "Syif",
  categoryStandby: "Standby",
  categorySchool: "Sekolah",
  categoryOff: "Cuti",
  categoryDiscipline: "Disiplin",
  },
  quickload: {
exportWhatsapp: "Eksport WhatsApp",
exportWhatsappCopied: "Disalin",

availabilityExport: {
  fullDay: "Sepanjang hari",
  after: "Selepas",
  before: "Sebelum",
  off: "Cuti",
  leave: "Cuti",
  school: "Sekolah",
  needHelp: "Perlu bantuan",
},
employmentAll: "Semua Kru",
employmentFullTime: "Sepenuh Masa",
employmentPartTime: "Separuh Masa",
workers: "Pekerja",
outlets: "Outlet",
copyAvailabilityLink: "Salin pautan ketersediaan",
movingShift: "Memindahkan syif",
    title: "Paparan Cepat",
    month: "Bulan",
    week: "Minggu",
    year: "Tahun",
    groupBy: "Kumpulan",
    worker: "Pekerja",
    outlet: "Cawangan",
    allWorkers: "Semua pekerja",
    allOutlets: "Semua cawangan",
    off: "Cuti",
    unassigned: "Belum ditugaskan",
    noData: "Tiada data",
    totalHours: "Jumlah jam",
    totalShifts: "Bilangan syif",
  boardView: "Perancangan",
  quickLoadView: "Operasi",
clear: "Kosongkan",
selected: "dipilih",
searchPlaceholder: "Cari...",
availabilityPrefix: "BOLEH KERJA",
misc: "kekosongan",
availability: "Paparan Ketersediaan",

responseFilter: "Status Respons",
responseAll: "Semua",
responseResponded: "Telah Balas",
responseNoResponse: "Tiada Respons",
  },
  copiedBadge: "Disalin",
  recentUsage: "Digunakan {count}×",

  deleteSlotConfirm: "Soft delete slot ini?",
  deleteSlotSuccess: "Slot dipadam",
  deleteSlotFailed: "Padam slot gagal.",
  deleteAction: "Padam",
  deletingAction: "Sedang memadam...",

  copyPrevWeekFailed: "Salin minggu sebelumnya gagal.",
  copyAllNoWorkers: "Tiada pekerja untuk disalin.",
  copyAllFailed: "Salin pukal gagal.",

  addShift: "+ Syif",

  quickAddSpecialOff: "OFF",
  quickAddSpecialDisciplineIssue: "ISU DISIPLIN",
  copyWorkerSkippedCount: "dilangkau",
  copyWorkerSuccess: "disalin",
  copyWorkerSkipped: "semua dilangkau",
  copyWorkerNothing: "tiada apa untuk disalin",

  copyAllSuccess: "Minggu sebelumnya disalin",
  copyAllSkipped: "Semua dilangkau",
  copyAllNothing: "Tiada apa untuk disalin",
  copyAllPartial: "Salinan separa",

  copyProgressLabel: "Menggunakan semula jadual minggu lepas",
  undoProgressLabel: "Membalikkan perubahan",
  undoSuccess: "Salinan terakhir dibatalkan",
  undoPartial: "Rollback separa",
  undoFailed: "Rollback gagal",
  copyPrevWeek: "Salin Minggu Lepas",
  copyPrevWeekLoading: "Menyalin...",
  copyPrevWeekAll: "Salin Minggu Lepas (Semua)",
  copyPrevWeekAllLoading: "Menyalin...",
  copyPrevWeekAllProgress:
    "Menyalin minggu sebelumnya... {current} / {total} pekerja",
  copyPrevWeekAllSuccess:
    "Minggu sebelumnya disalin • {copied} slot • {skipped} dilangkau",

  undoCopy: "Buat Asal",
  undoCopyLoading: "Sedang buat asal...",

  sendWhatsapp: "Hantar Whatsapp",
mdm: {
  outlets: {
    modal: {
      createTitle: "Cipta Outlet",
      editTitle: "Edit Outlet",
      eyebrow: "Master Outlet",
      subtitle:
        "Menyelenggara data LOCATION untuk kegunaan Scheduler, WhatsApp, Payroll dan Control Tower.",
      close: "Tutup",
      cancel: "Batal",
      save: "Simpan Outlet",
    },

    sections: {
      basic: "Maklumat Asas",
      location: "Alamat / Maklumat Geo",
      locationSubtitle: "Alamat, negara, zon masa dan rujukan poskod.",
      operating: "Maklumat Operasi",
      operatingSubtitle:
        "Hari operasi, masa dan slot operasi berdasarkan Excel.",
      requirement: "Maklumat Keperluan",
      requirementSubtitle:
        "Kemahiran, jumlah pekerja dan nota keperluan dari sumber.",
      alias: "Alias Carian",
      requirementSubtitleMatching:
  "Keutamaan outlet, kemahiran dan atribut padanan pekerja",
coverage: "Keperluan Liputan",
coverageSubtitle: "Konfigurasi liputan tenaga kerja operasi.",
    },
coverage: {
          "add": "Tambah Liputan",
          "remove": "Buang",
          "startTime": "Masa Mula",
          "endTime": "Masa Tamat",
          "skill": "Kemahiran",
          "gender": "Keperluan Jantina",
          "requiredWorkers": "Keperluan Pekerja",
          "days": "Hari Operasi",
          "notConfigured": "Keperluan liputan belum dikonfigurasi.",
          "selectSkill": "Pilih kemahiran",
},
    fields: {
      outletName: "Nama Outlet",
      outletId: "ID Outlet",
      status: "Status",
      rawName: "Nama Asal",
      country: "Negara",
      timeZone: "Zon Masa",
      postalCode: "Kod Pos",
      postalLabel: "Label Pos",
      address: "Alamat",
      operatingDays: "Hari Operasi",
      startTime: "Masa Mula",
      endTime: "Masa Tamat",
      operatingSlots: "Slot Operasi",
      requiredWorkers: "Jumlah Pekerja",
      requiredSkill: "Kemahiran Utama",
      requiredSkills: "Senarai Kemahiran",
      genderRequirement: "Keperluan Jantina",
      rawRequirementNotes: "Nota Keperluan Asal",
      searchAliases: "Alias Carian",
outlet: "Outlet",
start: "Mula",
end: "Tamat",
days: "Hari",
skill: "Kemahiran",
    },

    placeholders: {
      address: "Contoh: 19 Purvis St, Singapore 188598",
      requiredSkill: "Contoh: DW",
      requiredSkills: "DW, KH, CS",
      operatingDays: "Isnin hingga Ahad",
      genderRequirement: "lelaki & perempuan",
      startTime: "10:00",
      endTime: "22:00",
      searchAliases: "IFM, Chin Chin, nama restoran",
      operatingSlots: "Isnin-Ahad | 10:00-22:00 | DW | lelaki & perempuan",
      rawRequirementNotes:
        "Contoh: cuci pinggan, juruwang, keperluan lelaki/perempuan",
      typeSkill: "Taip kemahiran dan tekan Enter",
      addAnotherSkill: "Tambah kemahiran lain",
    },

    hints: {
      lockedInEditMode: "Tidak boleh diubah dalam mod edit",
      preserveExcelRows: "Kekalkan maklumat baris Excel",
      numberOnly: "Hanya isi nombor",
      freeTextFromExcel: "Sokong teks asal dari Excel",
      skillsImproveMatching: "Digunakan untuk meningkatkan kualiti padanan jadual",
    },

    footer: {
      createHint: "Cipta profil outlet untuk kegunaan penjadualan.",
      editHint: "Perubahan akan dikemas kini dalam master outlet.",
    },
  table: {
  outlet: "Outlet",
  address: "Alamat",
  operating: "Operasi",
  requirement: "Keperluan",
  status: "Status",
  actions: "Tindakan",
},
help: {
  skills:
    "Kemahiran meningkatkan padanan pekerja dengan outlet dan ketepatan cadangan masa depan",
},  
  },

  status: {
    active: "Aktif",
    inactive: "Tidak Aktif",
  },

  country: {
    sg: "Singapura",
    my: "Malaysia",
    cn: "China",
  },

  timezone: {
    sg: "Asia/Singapore",
    my: "Asia/Kuala_Lumpur",
    cn: "Asia/Shanghai",
  },

  gender: {
    any: "Sebarang",
    male: "Lelaki",
    female: "Perempuan",
  },

  skills: {
    dw: "Cuci Pinggan",
    kh: "Pembantu Dapur",
    cc: "Pembersihan Kedai Kopi",
    sc: "Kru Servis",
    gw: "Cuci Gelas",
  },

},
runtime: {
  liveRuntime: "RUNTIME LANGSUNG",
  title: "Penyelarasan Runtime",
  updatedJustNow: "Dikemas kini sebentar tadi",
  awaiting: "Menunggu Respon",
  accepted: "Diterima",
  rejected: "Ditolak",
  sent: "Dihantar",
  offline: "Luar Talian",
  noResponse: "Tiada Respon",
  noWorkersFound: "Tiada pekerja ditemui",
  off: "CUTI",
  workedThisWeek: "jam bekerja minggu ini",
  searchWorker: "Cari pekerja...",
  unknownOutlet: "Outlet Tidak Diketahui",
  today: "Hari ini",
  selected: "Dipilih",
  clear: "Kosongkan",
  
  filterLabels: {
    outlet: "Outlet",
    type: "Jenis",
    workers: "Pekerja",
  },
  filters: {
    pt: "PT",
    ft: "FT",
    floater: "Floater",
    awaiting: "Menunggu",
    rejected: "Ditolak",
    all: "Semua",
    accepted: "Diterima",
  },
  notifyState: {
    sendable: "Boleh Hantar",
    pending: "Menunggu",
    accepted: "Diterima",
    unavailable: "Tidak Tersedia",
  },
  tabs: {
    runtime: "Runtime",
    staffing: "Penugasan",
  },
  workerType:{
    fullTime:"FT",
    partTime:"PT",
    floater:"FL",
    workPermit:"WP",
    relief:"Ganti",
  },
},

shiftAction: {
  title: "Tindakan Syif",
  subtitle: "Semak dan urus respons pekerja",
  waitingForWorkerResponse: "Menunggu respons pekerja",
  waitingForWorkerResponseHelp: "Notifikasi WhatsApp telah dihantar. Menunggu respons pekerja.",
  workerConfirmed: "Pekerja telah mengesahkan",
  workerConfirmedHelp: "Pekerja telah mengesahkan tugasan ini melalui WhatsApp.",
  readyToNotify: "Sedia untuk dimaklumkan",
  readyToNotifyHelp: "Tugasan telah ditetapkan dan sedia untuk pemberitahuan pekerja.",
  retryingWorkerResponse: "Mencuba semula respons pekerja",
  retryingWorkerResponseHelp: "Menghantar semula notifikasi WhatsApp selepas percubaan sebelumnya gagal.",
  attempt: "Percubaan",
  attemptOf: "Percubaan {current} daripada {total}",
  noAttempt: "Tiada percubaan",
  pending: "Menunggu",
  confirmed: "Disahkan",
  ready: "Sedia",
  retrying: "Mencuba semula",
  unknown: "Tidak diketahui",
  acceptShift: "Terima Syif",
  acceptShiftHelp: "Sahkan pekerja ini untuk syif tersebut",
  rejectShift: "Tolak Syif",
  rejectShiftHelp: "Pekerja tidak tersedia",
  resendMessage: "Hantar Semula Mesej",
  replaceWorker: "Ganti Pekerja",
  replaceWorkerHelp: "Pilih pekerja lain yang layak untuk menggantikan tugasan semasa",
  replaceWorkerExpandedHelp: "Memilih pekerja baharu akan menggantikan tugasan semasa.",
  expand: "Kembangkan",
  close: "Tutup",
  expanded: "Dikembangkan",
  collapsed: "Dikecilkan",
  cancelReplace: "Batal Gantian",
  replacingCurrentWorker: "Menggantikan (Pekerja Semasa)",
  bestMatch: "Padanan Terbaik",
  recommended: "Disyorkan",
  available: "Tersedia",
  score: "Skor",
  closestMatchToRoleSkills: "Padanan paling hampir dengan peranan dan kemahiran",
  availableForEntireShift: "Tersedia untuk keseluruhan syif",
  selectAsReplacement: "Pilih Sebagai Pengganti",
  alternativeWorkers: "Pekerja Alternatif",
  blockedWorkers: "Pekerja Disekat",
  select: "Pilih",
  viewAllAlternatives: "Lihat semua {count} alternatif",
  viewAllBlocked: "Lihat semua {count} yang disekat",
  shiftTimeline: "Garis Masa Syif",
  planned: "Dirancang",
  assigned: "Ditugaskan",
  whatsappSent: "WhatsApp Dihantar",
  waitingForResponse: "Menunggu Respons",
  now: "Sekarang",
  accepted: "Diterima",
  completed: "Selesai",
  currentAssignment: "Tugasan Semasa",
  currentWorker: "Pekerja Semasa",
  shiftContext: "Konteks Syif",
  outlet: "Outlet",
  role: "Peranan",
  date: "Tarikh",
  time: "Masa",
  slotId: "ID Syif",
  zone: "Zon",
  actionsInfo: "Maklumat Tindakan",
  maxAttempts: "Maksimum percubaan",
  currentAttempt: "Percubaan semasa",
  dispatchState: "Status penghantaran",
  allowedActions: "Tindakan dibenarkan",
  assignedBy: "Ditugaskan oleh",
  lastUpdated: "Kemas kini terakhir",
  auditTrail: "Jejak Audit",
  viewAll: "Lihat Semua",
  whatsappSentAttempt: "WhatsApp dihantar (Percubaan {attempt})",
  assignedToWorker: "Ditugaskan kepada {worker}",
  manualSlotCreated: "Syif manual dicipta",
  bySystem: "oleh Sistem",
  bySupervisor: "oleh Penyelia",
  removeShift: "Buang Syif",
  removeShiftHelp: "Buang syif ini daripada jadual",
  tip: "Terima / Tolak akan mengemas kini syif secara automatik berdasarkan tindakan anda.",
  searchWorkerPlaceholder: "Cari ID pekerja, nama, majikan, jenis permit...",
  completedAutoRemark: "Ditandakan selesai secara automatik selepas waktu tamat syif",
  needsSupervisorFollowUp: "Perlu tindakan susulan penyelia",
  needsSupervisorFollowUpHelp: "Syif ini memerlukan semakan penyelia sebelum tindakan seterusnya.",
  workerRejected: "Pekerja menolak",
  workerRejectedHelp: "Pekerja menolak tugasan ini. Tindakan susulan penyelia diperlukan.",
  alreadyNotified: "Telah dimaklumkan",
  alreadyNotifiedHelp: "Tugasan ini telah dimaklumkan kepada pekerja.",
  actionUnavailable: "Tindakan tidak tersedia",
  actionUnavailableHelp: "Tindakan ini disekat oleh peraturan penghantaran.",
  dispatchUnavailable: "Penghantaran tidak tersedia",
  dispatchUnavailableHelp: "Status penghantaran tidak tersedia untuk tugasan ini.",
  needsReview: "Perlu Semakan",
  rejected: "Ditolak",
  alreadyNotifiedBadge: "Telah Dimaklumkan",
  blocked: "Disekat",
  notCompleted: "Belum Selesai",
  offDisplayOnly: "Hari Cuti",
  offDisplayOnlyHelp: "Ini adalah syif OFF. Untuk paparan sahaja.",
  offDisplayOnlyBadge: "OFF",
  displayOnly: "Paparan Sahaja",
  displayOnlyBadge: "Paparan Sahaja",
  displayOnlyShift: "Syif Paparan Sahaja",
  displayOnlyShiftHelp: "Syif ini tidak memerlukan respons pekerja.",
},
};

export default scheduler;