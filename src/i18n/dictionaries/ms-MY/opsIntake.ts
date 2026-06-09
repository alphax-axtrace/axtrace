const opsIntake = {
  title: "Pusat Situasi",
  subtitle: "Semak situasi operasi yang memerlukan pengesahan atau tindakan.",

  queue: {
    title: "Barisan Pengesahan",
    empty: "Tiada kes pengesahan ditemui.",
    loading: "Memuatkan kes pengesahan...",
    error: "Gagal memuatkan kes pengesahan.",
    allCases: "Semua Kes",
    quality: "Kualiti",
    performance: "Prestasi",
    caseCount: "{count} kes",
  },

  filters: {
    plant: "Loji",
    domain: "Domain",
    status: "Status",
    issueType: "Jenis isu",
    all: "Semua",
    clear: "Kosongkan penapis",
  },

  actions: {
    refresh: "Muat Semula",
    save: "Simpan",
    resolve: "Selesaikan",
    reject: "Tolak",
    generateMissingCases:
      "Jana Kes Pengesahan Yang Hilang",
    loadMore: "Muat Lagi",
    close: "Tutup",
  },

  fields: {
    caseId: "ID Kes",
    component: "Komponen",
    domain: "Domain",
    plant: "Loji",
    issueType: "Jenis Isu",
    severity: "Tahap Kritikal",
    status: "Status",
    validationNotes: "Nota Pengesahan",
    resolutionSummary: "Ringkasan Penyelesaian",
    assignedTo: "Ditugaskan Kepada",
    assignedGroup: "Kumpulan Bertanggungjawab",
    evidenceSnapshot: "Snapshot Bukti",
    sourceTraceability: "Jejak Sumber",
    sourceEntity: "Entiti Sumber",
    sourcePk: "PK Sumber",
    sourceSk: "SK Sumber",
    createdAt: "Dicipta Pada",
    createdBy: "Dicipta Oleh",
    updatedAt: "Dikemas Kini Pada",
    updatedBy: "Dikemas Kini Oleh",
    resolvedAt: "Diselesaikan Pada",
    resolvedBy: "Diselesaikan Oleh",
  },

  status: {
    open: "Terbuka",
    inReview: "Dalam Semakan",
    resolved: "Selesai",
    rejected: "Ditolak",
  },

  severity: {
    low: "Rendah",
    medium: "Sederhana",
    high: "Tinggi",
    critical: "Kritikal",
  },

  domain: {
    quality: "Kualiti",
    performance: "Prestasi",
  },

  empty: {
    noSelection: "Sila pilih satu kes pengesahan.",
    noEvidence: "Tiada snapshot bukti tersedia.",
    noSource: "Tiada maklumat jejak sumber tersedia.",
  },

  messages: {
    saved: "Kes pengesahan berjaya dikemas kini.",
    resolved: "Kes pengesahan berjaya diselesaikan.",
    generated:
      "Kes pengesahan yang hilang berjaya dijana.",
  },
};

export default opsIntake;