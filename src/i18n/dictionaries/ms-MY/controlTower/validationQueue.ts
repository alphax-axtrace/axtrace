const controlTowerValidationQueue = {
  validationQueue: {
    title: "Barisan Pengesahan",
    subtitle: "Semak kes pengesahan yang memerlukan pengesahan manusia.",

    queue: {
      empty: "Tiada kes pengesahan ditemui.",
      loading: "Memuatkan kes pengesahan...",
      error: "Gagal memuatkan kes pengesahan.",
      allCases: "Semua Kes",
      caseCount: "{count} kes",
    },

    stats: {
      all: "Semua",
      open: "Belum Diproses",
      inReview: "Dalam Semakan",
      resolved: "Selesai",
      closed: "Ditutup",
      critical: "Kritikal",
      high: "Tinggi",
      medium: "Sederhana",
      low: "Rendah",
    },

    domain: {
      quality: "Kualiti",
      performance: "Prestasi",
      availability: "Ketersediaan",
    },

    status: {
      open: "Terbuka",
      inReview: "Dalam Semakan",
      resolved: "Selesai",
      closed: "Ditutup",
    },

    severity: {
      low: "Rendah",
      medium: "Sederhana",
      high: "Tinggi",
      critical: "Kritikal",
    },
    issueType: {
      MISSING_STANDARD_UPH: "UPH Standard Tiada",
      ERP_MAPPING_REVIEW_REQUIRED: "Semakan Pemetaan ERP Diperlukan",
      LOW_MAPPING_CONFIDENCE: "Keyakinan Pemetaan Rendah",
      QUALITY_REASON_REQUIRED: "Sebab Kualiti Diperlukan",
    },
    type: {
      control: "Menara Kawalan",
      system: "Sistem",
      finance: "Kewangan",
      ops: "Operasi",
    },

    fields: {
      status: "Status",
      domain: "Domain",
      severity: "Tahap Kritikal",
      plant: "Loji",
      issueType: "Jenis isu",
      component: "Komponen",
      validationNotes: "Nota Pengesahan",
      assignedTo: "Ditugaskan Kepada",
      createdAt: "Dicipta Pada",
      mo: "MO",
      product: "Produk",
      workCenter: "Pusat Kerja",
      process: "Proses",
      output: "Kuantiti Output",
      runtime: "Masa Operasi",
      uph: "UPH",
      selectedCase: "Kes Dipilih",
    },

    actions: {
      refresh: "Muat Semula",
      loadMore: "Muat Lagi",
      clearFilters: "Kosongkan penapis",
      generatePerformanceCases: "Jana Kes Validasi Prestasi",
      generating: "Menjana...",
    },

    performance: {
      inlineFix: "Pembetulan Prestasi",
      enterUph: "Masukkan UPH",
      previewPerformance: "Pratonton Prestasi",
      applyScope: "Skop Aplikasi",
      scopeGroup: "Produk + Proses + Pusat Kerja",
      scopeMo: "PO Ini Sahaja",
      affectedCases: "Kes Terlibat",
      apply: "Sahkan & Gantikan",
      resolutionGroup:
        "UPH standard telah disahkan untuk kumpulan Produk / Proses / Pusat Kerja.",
      resolutionMo: "UPH standard telah disahkan untuk PO ini sahaja.",
    },
  },
};

export default controlTowerValidationQueue;
