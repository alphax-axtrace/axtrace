/* ======================================================================
   src/i18n/dictionaries/ms-MY/common.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: Bahasa Melayu (ms-MY) 1-1 mapping from en/common.ts
   - KEEP: exact same keys, no structural changes
   - KEEP: aligned with AxTrace i18n strict parity rule
   ====================================================================== */

const common = {
  /* ===== CORE ACTIONS ===== */
  language: "Bahasa",
  save: "Simpan",
  cancel: "Batal",
  close: "Tutup",
  clear: "Kosongkan",
  open: "Buka",
  loading: "Memuatkan...",
  settings: "Tetapan",
  search: "Cari",
  available: "Tersedia",
  reload: "Muat Semula",
  confirm: "Sahkan",
  notify: "Maklumkan",
  generate: "Jana",
  publish: "Terbitkan",
  run: "Jalankan",
  back: "Kembali",
  next: "Seterusnya",
  prev: "Sebelumnya",
  edit: "Edit",
  update: "Kemas Kini",
  delete: "Padam",
  add: "Tambah",

  /* ===== STATUS ===== */
  ready: "Sedia",
  thinking: "Berfikir...",
  saving: "Menyimpan...",
  copied: "Disalin",

  /* ===== MODE ===== */
  conversational: "Perbualan",
  operational: "Operasi",

  /* ===== MODE (UI LABELS) ===== */
  interactionMode: "Mod Interaksi",
  structuredExecution: "Pelaksanaan berstruktur + tadbir urus",
  mode: "Mod",

  /* ===== DESCRIPTIVE TEXT ===== */
  guidedDialogue: "Dialog berpandu untuk mendapatkan wawasan",

  /* ===== CHAT / PANEL ===== */
  jumpToLatest: "Lompat ke terkini",
  tip: "Petua",
  appLabel: "Aplikasi",
  newLabel: "baru",
  noAnswerReturned: "Tiada jawapan dikembalikan.",
  errorOccurred: "Ralat berlaku.",
  assetInsight: "Wawasan Aset",
  confidence: "Tahap Keyakinan",
  copyJson: "Salin JSON",
  keyFindings: "Penemuan utama",
  recommendedActions: "Tindakan yang disyorkan",
  copyMessage: "Salin mesej",
  copy: "Salin",
  executeTaskPlaceholder: "Jalankan tugasan…",
  sendHelperText:
    "Tekan Enter untuk hantar • Shift+Enter baris baharu • ↑ panggil semula tugasan terakhir",

  /* ===== COMPOSER ===== */
  collapse: "Runtuhkan",
  expand: "Kembangkan",
  executing: "Sedang menjalankan…",
  running: "Sedang berjalan",
  runningSelected: "Sedang menjalankan arahan dipilih…",
  runPinnedTask: "Jalankan tugasan dipin",
  unpin: "Nyahpin",
  unpinTask: "Nyahpin tugasan",
  rerunTask: "Jalankan semula tugasan",
  pin: "Pin",
  pinTask: "Pin tugasan",
  sharedTasksHint:
    "Tugasan dikongsi • tekan untuk jalankan • Pin memastikan satu tugasan sentiasa kelihatan • ↑ panggil semula",
  send: "Hantar",

  /* ===== INSPECTOR / PAGING ===== */
  showMore: "Tunjukkan lagi",
  showing: "Memaparkan",
  showLessReset: "Tunjukkan kurang (tetapkan semula)",
  updating: "Mengemas kini…",
  page: "Halaman",
  total: "Jumlah",
  of: "daripada",

  /* ===== GENERIC META ===== */
  by: "Oleh",

  cruDocuments: {
    attachments: "Dokumen",

    attachmentsHelp: "Lampirkan dokumen invois sebelum menyimpan draf.",

    addFiles: "Tambah fail",

    dropzoneTitle: "Pilih dokumen",

    dropzoneHelp: "Pilih beberapa fail dan pratontonnya semasa mengisi borang.",

    preview: "Pratonton",

    previewPanel: "Pratonton",

    noDocumentSelected: "Tiada dokumen dipilih",

    selectDocumentToPreview: "Pilih dokumen untuk pratonton di sini.",

    document: "Dokumen",

    open: "Buka",

    openDocument: "Buka Dokumen",

    previewUnavailable: "Pratonton tidak tersedia.",

    pdfPreviewUnavailable: "Pratonton PDF tidak tersedia.",

    previewNotSupported: "Jenis fail ini tidak disokong untuk pratonton.",

    loadingPreview: "Memuatkan pratonton...",

    uploadInvoiceDocuments: "Muat naik dokumen invois",

    uploadInvoiceDocumentsHelp:
      "Seret dan lepaskan fail di sini, atau pilih fail secara manual.",
  },
  select: "Pilih",
  expandAll: "Kembangkan Semua",
  collapseAll: "Tutup Semua",
  apply: "Guna",
  axQueue: {
    reviewQueueTitle: "Barisan Semakan AI",
    filtersTitle: "Penapis",

    expandAll: "Kembangkan Semua",
    collapseAll: "Lipat Semua",
    clearAll: "Kosongkan Semua",
    statsTitle: "Statistik",
    filters: {
      intentAll: "Niat: Semua",
      outletAll: "Outlet: Semua",
      workerAll: "Pekerja: Semua",
      sourceAll: "Sumber: Semua",
    },

    type: {
      finance: "Kewangan",
      ops: "Operasi",
      control: "Menara Kawalan",
      system: "Sistem",
    },

    status: {
      open: "Terbuka",
      pending: "Dalam Semakan",
      resolved: "Selesai",
    },

    empty: "Tiada item dalam barisan.",
    clearFilters: "Kosongkan penapis",
    activeFilters: "Penapis aktif",
  },

  sortBy: "Susun Mengikut",

  sortNewest: "Terbaharu Dahulu",
  sortOldest: "Terlama Dahulu",
  sortRecentlyUpdated: "Dikemas Kini Terkini",

  sortPriority: "Keutamaan",
  sortStatus: "Status",

  sortAmount: "Jumlah",
  sortDueDate: "Tarikh Tamat Bayaran",
  sortStage: "Peringkat Kelulusan",
};

export default common;
