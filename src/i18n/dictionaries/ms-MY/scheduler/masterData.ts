const masterData = {
  title: "Data Induk",
  tabs: {
    workers: "Pekerja",
    outlets: "Outlet",
    requirements: "Keperluan",
  },
  outlets: {
    title: "Master Outlet",
    recordsLoaded: "{{count}} rekod LOCATION dimuatkan",
    addOutlet: "+ Tambah Outlet",
    searchPlaceholder: "Cari nama atau ID outlet...",
  },
  requirements: {
    title: "Keperluan",
    recordsLoaded: "{{count}} rekod KEPERLUAN dimuatkan",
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
    fixedOutlet: "Tetap",
    floater: "Floater",
    fourDay: "4 Hari",
    fiveDay: "5 Hari",
    sixDay: "6 Hari",
    columns: {
      workerName: "Nama Pekerja",
      workerId: "ID Pekerja",
      employmentType: "Jenis Pekerjaan",
      assignmentMode: "Penugasan",
      workingPackage: "Pakej",
      status: "Status",
      preferredLocation: "Lokasi Pilihan",
      reliability: "Kebolehpercayaan",
      skills: "Kemahiran",
      actions: "Tindakan",
      worker: "Pekerja",
      name: "nama",
      phoneNumber: "nombor telefon",
      fixedLocation: "lokasi tetap",
      joinDate: "tarikh masuk",
      endDate: "tarikh tamat",
      preferredLanguage: "Bahasa Pilihan",
      gender: "jantina",
      type: "Jenis",
      fixedShifts: "Syif Tetap",
    },
    status: {
      active: "Aktif",
      inactive: "Tidak Aktif",
    },
    readiness: {
      title: "Kesediaan Pekerja",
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
      en: "Inggeris",
      zh: "Cina",
      ms: "Melayu",
    },
    outlets: {
      moreCount: "+{{count}}",
      searchPlaceholder: "Cari outlet...",
      noOutletFound: "Outlet tidak ditemui",
      primary: "Utama",
      noFixedOutlet: "Tiada outlet tetap",
    },
    searchPlaceholder:
      "Cari mengikut nama pekerja, ID, telefon, lokasi atau kemahiran...",
    indexed: "pekerja diindeks",
    filters: {
      title: "Penapis",
      subtitle: "Perincikan rekod pekerja untuk semakan lebih pantas.",
      apply: "Guna",

      collapse: "Tutup penapis",
      expand: "Buka penapis",
      employment: "Pekerjaan",
      status: "Status",
      reliability: "Kebolehpercayaan",
      preferredLocation: "Lokasi Pilihan",

      allTypes: "Semua Jenis",
      fullTime: "Sepenuh masa",
      partTime: "Sambilan",

      allStatuses: "Semua Status",
      allSignals: "Semua Isyarat",
      allLocations: "Semua Lokasi",
      all: "Semua"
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
        "Semak rekod tenaga kerja, kelayakan dan isyarat tadbir urus.",
    },
    noSkillsRecorded: "Tiada kemahiran direkodkan",
    emptyStates: {
      noWorkersTitle: "Belum ada pekerja",
      noWorkersDescription:
        "Data induk pekerja belum tersedia untuk tenant ini. Tambah pekerja pertama untuk mula membina asas tenaga kerja.",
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
      createAvailabilityLinkFailed: "Gagal mencipta pautan ketersediaan.",
      availabilityLinkMissing: "Pautan ketersediaan tidak ditemui.",
      sendAvailabilityRequestFailed: "Gagal menghantar permintaan ketersediaan.",
      phoneMissing: "Nombor telefon belum diisi",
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
      profileOverview: "Gambaran Profil",
      profileOverviewSubtitle:
        "Identiti pekerja utama dan medan rujukan untuk pengurus.",
      employmentMatching: "Pekerjaan & Padanan",
      employmentMatchingSubtitle:
        "Atribut yang digunakan untuk penempatan, semakan admin dan padanan pekerja.",
      workerId: "ID Pekerja",
      employment: "Pekerjaan",
      permitType: "Jenis Permit",
      preferredLanguage: "Bahasa Pilihan",
      employer: "Majikan",
      paymentType: "Jenis Bayaran",
      school: "Sekolah",
      phone: "Telefon",
      preferredLocations: "Lokasi Pilihan",
      joinDate: "Tarikh Masuk",
      endDate: "Tarikh Tamat",
      gender: "Jantina",
      schedulingStatus: "Status Penjadualan",
      reliabilityDiscipline: "Kebolehpercayaan & Disiplin",
      reliabilityScore: "Skor Kebolehpercayaan",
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
      disabling: "Menyahaktifkan...",
      disable: "Nyahaktifkan",
      availability: "Ketersediaan",
      availabilitySubtitle: "Ketersediaan tenaga kerja terkini yang dihantar.",
      loadingAvailability: "Memuatkan ketersediaan...",
      noAvailabilitySubmitted: "Tiada ketersediaan dihantar.",
    },
    form: {
      fixedAssignments: {
        title: "Penugasan Tetap",
        subtitle:
          "Tetapkan outlet, syif dan hari kerja tetap untuk pekerja ini.",

        empty: "Tiada penugasan tetap ditambah lagi.",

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
          "Editor data induk pekerja berstruktur untuk pekerjaan, padanan dan kesediaan komunikasi.",
      },

      sections: {
        fixedAssignmentShifts: {
          title: "Syif Penugasan Tetap",
          subtitle:
            "Konfigurasikan syif outlet tetap berulang untuk pekerja sepenuh masa.",
        },
        basic: {
          title: "Maklumat Asas",
          subtitle: "Identiti pekerja utama dan kawalan admin.",
        },
        employment: {
          title: "Maklumat Pekerjaan",
          subtitle:
            "Identiti pekerjaan, permit, majikan dan medan komunikasi.",
        },
        matching: {
          title: "Maklumat Padanan",
          subtitle:
            "Pilihan outlet, kemahiran dan atribut padanan pekerja.",
        },
        preferences: {
          title: "Keutamaan",
          subtitle: "Keutamaan outlet, kemahiran, dan atribut padanan pekerja.",
        },
        compensation: {
          title: "Maklumat Gaji",
          subtitle: "Profil gaji pekerja untuk data induk penggajian.",
        },
        notes: {
          title: "Nota",
          subtitle:
            "Konteks pengurus sahaja, nota operasi atau catatan khas.",
        },
      },

      fields: {
        workerName: "Nama Pekerja",
        workerId: "ID Pekerja",
        status: "Status",
        employmentType: "Jenis Pekerjaan",
        permitType: "Jenis Pas",
        employer: "Majikan",
        paymentType: "Jenis Bayaran",
        school: "Sekolah",
        phone: "Telefon",
        joinDate: "Tarikh Masuk",
        endDate: "Tarikh Tamat",
        remarks: "Catatan",
        skills: "Kemahiran",
        preferredLocations: "Lokasi Pilihan",
        preferredLanguage: "Bahasa Pilihan",
        assignmentMode: "Mod Penugasan",
        address: "Alamat / Kawasan",
        referral: "Rujukan",
        payType: "Jenis Gaji",
        hourly: "Setiap Jam",
        monthly: "Bulanan",
        daily: "Harian",
        hourlyRate: "Kadar Setiap Jam",
        dailySalary: "Gaji Harian",
        monthlySalary: "Gaji Bulanan",
        workingPackage: "Pakej Kerja",
        annualLeaveEntitlementDays: "Cuti Tahunan",
        medicalLeaveEntitlementDays: "Cuti Sakit",

      },

      hints: {
        lockedInEditMode: "Dikunci dalam mod edit",
        adminOnly: "Hanya kelihatan dalam aliran kerja admin",
        skillsImproveMatching: "Digunakan untuk kualiti padanan penjadualan",
        firstTagPrimary: "Tag pertama menjadi utama",
        autoGenerated: "Dijana Secara Automatik",
      },

      placeholders: {
        workerName: "Masukkan nama pekerja",
        workerId: "Masukkan ID pekerja",
        permitType: "Pilih Jenis Pas",
        employer: "Pilih Majikan",
        paymentType: "Pilih Jenis Pembayaran",
        school: "Pilih sekolah",
        phone: "+65 91234567",
        remarks: "Tambah nota pengurus atau nota pekerja",
        typeLocation: "Taip lokasi dan tekan Enter",
        addAnotherLocation: "Tambah lokasi lain",
        typeSkill: "Taip kemahiran dan tekan Enter",
        addAnotherSkill: "Tambah kemahiran lain",
        selectLanguage: "Pilih Bahasa",
        selectGender: "Pilih Jantina",
        selectPayType: "Pilih Jenis Gaji",
        address: "Pilih Alamat",
        referral: "Contoh: ABC",
        hourlyRate: "Contoh: 7.50",
        dailySalary: "Contoh: 100",
        monthlySalary: "Contoh: 2800",
        workingPackage: "Contoh: 6 hari",
        annualLeaveEntitlementDays: "Contoh: 7",
        medicalLeaveEntitlementDays: "Contoh: 14",
      },

      actions: {
        createWorker: "Cipta Pekerja",
        saveChanges: "Simpan Perubahan",
        addShift: "Tambah Syif",
        removeShift: "Buang syif",
        viewProfile: "Lihat Profil",
        copyAvailabilityLink: "Salin Pautan Ketersediaan",
        requestAvailability: "Minta Ketersediaan",
        enable: "Aktifkan",
      },

      footer: {
        createHint: "Cipta profil pekerja yang bersih sebelum menugaskan syif.",
        editHint: "Perubahan akan mengemas kini profil induk pekerja.",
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
    profile: {
      actions: {
        backToWorkers: "Kembali ke Pekerja",
        more: "Lagi",
      },
      tabs: {
        overview: "Gambaran Keseluruhan",
        availability: "Ketersediaan",
        employment: "Pekerjaan",
        assignments: "Penugasan",
        payroll: "Gaji",
        auditLog: "Log Audit",
        documents: "Dokumen",
        notes: "Nota",
      },
      sections: {
        latestAvailability: "Ketersediaan Terkini (7 Hari Akan Datang)",
        fixedAssignment: "Penugasan Tetap",
        timeline: "Garis Masa (Aktiviti Terkini)",
      },
      fields: {
        workerType: "Jenis Pekerja",
        assignmentMode: "Mod Penugasan",
        workingPackage: "Pakej Kerja",
        phoneNumber: "Nombor Telefon",
        primaryOutlet: "Outlet Utama",
        fixedShifts: "Syif Tetap",
      },
      status: {
        goodReliability: "Kebolehpercayaan Baik",
        canBeScheduled: "Boleh Dijadualkan",
        cannotBeScheduled: "Tidak Boleh Dijadualkan",
        noFixedShifts: "Tiada syif tetap ditetapkan.",
        noSupervisorNotes: "Tiada nota penyelia.",
        mvpPlaceholder: "Tempat letak MVP",
      },
    }
  },
  scheduleGeneration: {
    confirmTitle: "Jana Jadual Automatik",
    confirmWeek: "Minggu",
    confirmDescription:
      "Jana jadual draf menggunakan Keperluan Liputan dan Tugasan Tetap?",
    successTitle: "Jadual Berjaya Dijana",
    failedTitle: "Penjanaan Jadual Gagal",
    failedDescription: "Gagal menjana jadual.",
    tenantOrDateMissing: "Tenant atau minggu jadual tidak ditetapkan.",
    generated: "Dijana",
    fixedWorkerAssignments: "Tugasan Pekerja Tetap",
    miscCrewAssignments: "Tugasan Misc Crew",
    undo: "Buat Asal",
    undoLoading: "Sedang membuat asal...",
    undoConfirm: "Buat asal jadual yang dijana oleh Auto Assign yang terakhir?",
    undoSuccess: "Auto Assign berjaya dibatalkan",
    removed: "Dibuang",
    undoFailed: "Gagal membatalkan Auto Assign",
    skipped: "Dilangkau",
    refreshing: "Sedang Menyegar Semula",
    waitForRefresh: "Penjadual sedang menyegar semula. Sila cuba lagi selepas papan sedia.",
  },
};

export default masterData;
