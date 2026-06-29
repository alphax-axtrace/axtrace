const finance = {
  title: "Operasi Kewangan",
  subtitle: "Semak invois AP, kelulusan, dokumen dan status pembayaran.",

  searchPlaceholder: "Cari invois, vendor, penerima bayaran, jabatan",

  invoice: "Invois",
  invoices: "Invois",

  filters: {
    allStatuses: "Semua status",
    allStages: "Semua peringkat",
    allCurrencies: "Semua mata wang",
    allEntities: "Semua Entiti",
    allDepartments: "Semua Jabatan",
  },
  create: {
    title: "Invois AP Baharu",
    subtitle: "Cipta draf invois dan lampirkan dokumen sokongan.",
    saveDraft: "Simpan Draf",
    savingDraft: "Menyimpan draf...",
    requiredError: "Sila lengkapkan semua medan wajib.",
  },
  sections: {
    actions: "Tindakan",
    details: "Butiran Invois",
    workflow: "Aliran Kelulusan",
    documents: "Dokumen",
    timeline: "Sejarah Kelulusan",
    createFields: "Maklumat Invois",
    invoiceBasics: "Maklumat Invois",
    datesAndAmounts: "Tarikh & Jumlah",
    accounting: "Perakaunan",
    notes: "Catatan",
  },

  fields: {
    invoiceRef: "Rujukan Invois",
    invoiceNumber: "Nombor Invois",
    vendor: "Vendor",
    payee: "Penerima Bayaran",
    status: "Status",
    currentStage: "Peringkat Semasa",
    amount: "Jumlah",
    currency: "Mata Wang",
    dueDate: "Tarikh Tamat Tempoh",
    plannedPaymentDate: "Tarikh Bayaran Dirancang",
    billingDate: "Tarikh Bil",
    department: "Jabatan",
    group: "Kumpulan",
    accountCode: "Kod Akaun",
    accountCategory: "Kategori Akaun",
    costCategory: "Kategori Kos",
    description: "Penerangan",
    createdBy: "Dicipta Oleh",
    updatedBy: "Dikemaskini Oleh",
    submittedAt: "Dihantar Pada",
    updatedAt: "Dikemaskini Pada",
    entity: "Entiti",
    subtotal: "Jumlah Kecil",
    tax: "Cukai",
    totalAmount: "Jumlah Keseluruhan",
    gstClaimable: "GST Boleh Dituntut",
    project: "Projek",
    itemisationMode: "Mod Pecahan",
    taxAmount: "Amaun Cukai",
  },
  itemisation: {
    simple: "Invois Ringkas",
    multiLine: "Invois Berbilang Baris",
    multiLineEnabled:
      "Pecahan berbilang baris diaktifkan. Jadual baris akan dipaparkan di sini.",
    lineItems: "Baris Item",
    description: "Penerangan",
    category: "Kategori",
    department: "Jabatan",
    amount: "Amaun",
  },
  actions: {
    submit: "Hantar",
    approve: "Luluskan",
    reject: "Tolak",
    clarify: "Minta Penjelasan",
    mark_paid: "Tandakan Dibayar",
    noActions: "Tiada tindakan tersedia untuk peranan anda.",
  },

  status: {
    DRAFT: "Draf",
    APPROVED: "Diluluskan",
    PAID: "Dibayar",
    REJECTED: "Ditolak",
    CLARIFICATION_REQUIRED: "Penjelasan Diperlukan",
    PENDING_HOD: "Menunggu Kelulusan Ketua Jabatan",
    PENDING_EXECUTIVE: "Menunggu Kelulusan Pengurusan",
    PENDING_COMMITTEE_CALL: "Menunggu Kelulusan Jawatankuasa",
    PENDING_FINANCE_REVIEW: "Menunggu Semakan Kewangan",
    PENDING_FINANCE_AUTHORISATION: "Menunggu Kebenaran Kewangan",
    unknown: "Tidak Diketahui",
  },

  documents: {
    upload: "Muat Naik Dokumen",
    noDocuments: "Tiada dokumen.",
    previewEnabled: "Klik dokumen untuk pratonton.",
  },

  timeline: {
    noEvents: "Tiada rekod kelulusan.",
  },

  empty: {
    noInvoices: "Tiada invois ditemui.",
    selectInvoice: "Pilih satu invois.",
  },

  processing: "Sedang diproses...",
  loadingPreview: "Memuat pratonton...",
  uploadInvoiceDocuments: "Muat Naik Dokumen Invois",
  uploadInvoiceDocumentsHelp:
    "Muat naik invois, pesanan belian, nota penghantaran atau dokumen sokongan lain.",

  workflowStages: {
    DRAFT: "Draf",
    HOD: "Kelulusan Ketua Jabatan",
    EXECUTIVE: "Kelulusan Eksekutif",
    COMMITTEE_CALL: "Semakan Jawatankuasa",
    FINANCE_REVIEW: "Semakan Kewangan",
    FINANCE_AUTHORISATION: "Kelulusan Kewangan",
    PAID: "Dibayar",
  },

  validation: {
    invoiceDocumentRequired: "Dokumen invois diperlukan",

    invoiceDocumentRequiredHelp:
      "Sila muat naik dokumen invois sebelum menghantar invois ini.",

    missingRequiredDocuments: "Dokumen wajib tidak lengkap",

    uploadRequiredDocuments:
      "Sila muat naik semua dokumen wajib sebelum penghantaran.",
    requiredBeforeSubmission: "Diperlukan sebelum penghantaran",
  },
};

export default finance;
