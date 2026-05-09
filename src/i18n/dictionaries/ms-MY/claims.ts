/* ======================================================================
   src/i18n/dictionaries/ms/claims.ts
   ====================================================================== */

const claims = {
  /* ===== CORE ===== */
  title: "Semakan Tuntutan",

  /* ===== STATUS ===== */
  pending: "Menunggu",
  pendingHod: "Menunggu HOD",
  pendingCeo: "Menunggu CEO",
  approved: "Diluluskan",
  rejected: "Ditolak",
  paid: "Dibayar",
  incomplete: "Tidak Lengkap",
  anomaly: "Anomali",

  /* ===== VALIDATION ===== */
  policyValidation: "Pengesahan Polisi",
  missingDocuments: "Dokumen Hilang",

  /* ===== ACTIONS ===== */
  approve: "Luluskan",
  reject: "Tolak",
  review: "Semak",

  /* ===== META ===== */
  traceability: "Kebolehkesanan",

  /* ===== EMPLOYEE DIRECTORY ===== */
  employeeDirectoryConfig: "Konfigurasi Direktori Pekerja",
  addNewEmployeeMapping: "Tambah pemetaan pekerja baharu",
  editSelectedEmployeeMapping: "Edit pemetaan pekerja dipilih",
  employeeListing: "Senarai Pekerja",

  phone: "Telefon",
  employeeId: "ID Pekerja",
  employeeName: "Nama Pekerja",
  status: "Status",
  active: "Aktif",

  new: "Baharu",
  save: "Simpan",
  update: "Kemas kini",
  saving: "Menyimpan...",

  total: "Jumlah",
  mappings: "pemetaan",

  /* ===== PAGINATION ===== */
  page: "Halaman",
  prev: "Sebelumnya",
  next: "Seterusnya",
  showing: "Menunjukkan",
  of: "daripada",

  /* ===== TABLE ===== */
  claimId: "ID Tuntutan",
  employee: "Pekerja",
  submitted: "Dihantar",
  category: "Kategori",
  description: "Penerangan",
  amount: "Jumlah",
  client: "Klien",
  rejectedReason: "Sebab Penolakan",

  /* ===== DRAWER ===== */
  claimDetail: "Butiran Tuntutan",
  summary: "Ringkasan",
  submittedLocal: "Dihantar (Tempatan)",
  submittedBy: "Dihantar Oleh",
  currentApprovalStage: "Peringkat Kelulusan Semasa",
  completedStages: "Peringkat Selesai",
  financeStage: "Kewangan",
  receipt: "Resit",
  audit: "Audit",
  by: "oleh",

  employeeNamePlaceholder: "Nama pekerja",
  submittedByPlaceholder: "Dihantar oleh",

  noReceiptPreviewUrl: "Tiada URL pratonton resit.",
  noAuditRecords: "Tiada rekod audit.",

  copyFullClaimId: "Salin ID tuntutan penuh",

  markAsPaid: "Tandakan sebagai dibayar",
  rejectClaim: "Tolak Tuntutan",
  confirmReject: "Sahkan Penolakan",

  rejectReasonHelp:
    "Sila berikan sebab. Ini akan direkodkan dalam audit.",
  rejectReasonRequired: "Sebab penolakan (diperlukan)",

  approving: "Meluluskan...",
  rejecting: "Menolak...",
  marking: "Menandakan...",

  /* ===== AUDIT ACTION LABELS ===== */
  submittedAction: "Dihantar",
  caseUpserted: "Kes Dikemas Kini",
  remarkAdded: "Catatan Ditambah",
  categorySelected: "Kategori Dipilih",

  /* ===== CATEGORY DISPLAY ===== */
  categoryOthers: "Lain-lain",
  categoryMeal: "Makanan",
  categoryTransport: "Pengangkutan",
  categoryHotel: "Hotel",
  categoryWear: "Pakaian",

  /* ===== ERRORS / STATES ===== */
  noEmployeeMappingsFound: "Tiada pemetaan pekerja ditemui.",
  failedToLoadEmployeeDirectory:
    "Gagal memuatkan direktori pekerja",
  failedToSaveEmployeeDirectory:
    "Gagal menyimpan direktori pekerja",

  noClaimsFound: "Tiada tuntutan ditemui.",
  failedToLoadClaims: "Gagal memuatkan tuntutan",
  failedToLoadClaimDetail:
    "Gagal memuatkan butiran tuntutan",

  approveFailed: "Kelulusan gagal",
  rejectFailed: "Penolakan gagal",
  markPaidFailed: "Tanda bayar gagal",
  saveFailed: "Simpan gagal",
};

export default claims;