const payroll = {
  title: "Ejen Penggajian",
  subtitle: "Semak kitaran gaji, pengesahan, pratonton dan eksport Excel.",
  placeholder:
    "Rangka ruang kerja penggajian telah sedia. Bahagian kitaran, pengesahan, pratonton dan eksport akan disambungkan seterusnya.",

  actions: {
    refresh: "Muat Semula",
    createCycle: "Cipta Kitaran Gaji",
    generateSnapshot: "Jana Snapshot",
    validate: "Jalankan Pengesahan",
    generatePreview: "Jana Pratonton",
    export: "Eksport",
    exportExcel: "Eksport Excel",
    close: "Tutup",
    retry: "Cuba Lagi",
  },

  cycle: {
    title: "Kitaran Gaji",
    selected: "Kitaran Dipilih",
    noCycle: "Tiada kitaran gaji dipilih",
    noCycleDescription: "Cipta atau pilih kitaran gaji untuk bermula.",
    startDate: "Tarikh Mula",
    endDate: "Tarikh Tamat",
    status: "Status",
    currency: "Mata Wang",
  },

  toolbar: {
    status: "Status",
    payType: "Jenis Gaji",
    search: "Cari pekerja, ID, pakej, amaran...",
    all: "Semua",
  },

  filters: {
    all: "Semua",
    ready: "Sedia",
    warning: "Amaran",
    blocked: "Disekat",
    monthly: "Bulanan",
    hourly: "Setiap Jam",
    daily: "Harian",
  },

  summary: {
    ready: "Sedia",
    warning: "Amaran",
    blocked: "Disekat",
    readiness: "Kesediaan Penggajian",
    noSummary: "Tiada ringkasan pengesahan lagi",
  },

  validation: {
    title: "Ringkasan Pengesahan",
    issues: "Isu Pengesahan",
    issueCount: "Isu",
    blockerCount: "Sekatan",
    snapshotCount: "Pekerja dalam Snapshot",
    canGeneratePreview: "Boleh Jana Pratonton",
  },

  preview: {
    title: "Pratonton Gaji",
    emptyTitle: "Tiada pratonton gaji dijana",
    emptyDescription: "Jalankan pengesahan dan jana pratonton.",
  },

  table: {
    worker: "Pekerja",
    workerId: "ID Pekerja",
    payrollPackage: "Pakej Gaji",
    payType: "Jenis Gaji",
    workedHours: "Jam Bekerja",
    workedDays: "Hari Bekerja",
    assignmentCount: "Penugasan",
    grossPay: "Gaji Kasar",
    netPay: "Gaji Bersih",
    status: "Status",
    warnings: "Amaran",
    actions: "Tindakan",
    view: "Lihat",
  },

  drawer: {
    title: "Gaji Pekerja",
    overview: "Gambaran Keseluruhan",
    earnings: "Pendapatan",
    deductions: "Potongan",
    details: "Butiran",
    history: "Sejarah",
    noWorker: "Tiada pekerja dipilih",
  },

  export: {
    title: "Eksport",
    history: "Sejarah Eksport",
    filename: "Nama Fail",
    createdAt: "Dicipta Pada",
    createdBy: "Dicipta Oleh",
    workerCount: "Pekerja",
    readyCount: "Sedia",
    warningCount: "Amaran",
    blockedCount: "Disekat",
    grossTotal: "Jumlah Gaji Kasar",
    netTotal: "Jumlah Gaji Bersih",
    status: "Status",
    format: "Format",
    downloadReady: "Sedia Dimuat Turun",
    exportedWithIssues: "Dieksport dengan isu pengesahan",
    noHistory: "Tiada sejarah eksport lagi",
    noHistoryDescription: "Eksport akan dipaparkan di sini selepas penggajian dijana.",
  },

  state: {
    loading: "Memuatkan data penggajian...",
    exporting: "Sedang mengeksport...",
    errorTitle: "Tidak dapat memuatkan data penggajian",
  },
};

export default payroll;