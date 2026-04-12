/* ======================================================================
   src/i18n/dictionaries/ms-MY/claims.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: Bahasa Melayu (ms-MY) 1-1 mapping from en/claims.ts
   - KEEP: exact same keys, no structural changes
   - KEEP: aligned with AxTrace i18n strict parity rule
   ====================================================================== */

const claims = {
  /* ===== CORE ===== */
  title: "Ejen Tuntutan",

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
  missingDocuments: "Dokumen Tidak Lengkap",

  /* ===== ACTIONS ===== */
  approve: "Luluskan",
  reject: "Tolak",
  review: "Semak",

  /* ===== META ===== */
  traceability: "Jejak Audit",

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

  new: "Baru",
  save: "Simpan",
  update: "Kemas Kini",
  saving: "Menyimpan...",

  total: "Jumlah",
  mappings: "pemetaan",

  /* ===== PAGINATION ===== */
  page: "Halaman",
  prev: "Sebelum",
  next: "Seterusnya",
  showing: "Memaparkan",
  of: "daripada",

  /* ===== TABLE ===== */
  claimId: "ID Tuntutan",
  employee: "Pekerja",
  submitted: "Dihantar",
  category: "Kategori",
  description: "Penerangan",
  amount: "Jumlah",
  client: "Pelanggan",
  rejectedReason: "Sebab Penolakan",

  /* ===== DRAWER ===== */
  claimDetail: "Butiran Tuntutan",
  summary: "Ringkasan",
  submittedLocal: "Dihantar (Tempatan)",
  submittedBy: "Dihantar Oleh",
  currentApprovalStage: "Tahap Kelulusan Semasa",
  completedStages: "Tahap Selesai",
  financeStage: "Kewangan",
  receipt: "Resit",
  audit: "Audit",
  by: "oleh",

  employeeNamePlaceholder: "Nama pekerja",
  submittedByPlaceholder: "Dihantar oleh",

  noReceiptPreviewUrl: "Tiada URL pratonton resit.",
  noAuditRecords: "Tiada rekod audit.",

  copyFullClaimId: "Salin ID tuntutan penuh",

  markAsPaid: "Tandakan sebagai Dibayar",
  rejectClaim: "Tolak Tuntutan",
  confirmReject: "Sahkan Penolakan",

  rejectReasonHelp: "Sila berikan sebab. Ini akan direkodkan dalam audit.",
  rejectReasonRequired: "Sebab penolakan (wajib)",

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
  failedToLoadEmployeeDirectory: "Gagal memuatkan direktori pekerja",
  failedToSaveEmployeeDirectory: "Gagal menyimpan direktori pekerja",

  noClaimsFound: "Tiada tuntutan ditemui.",
  failedToLoadClaims: "Gagal memuatkan tuntutan",
  failedToLoadClaimDetail: "Gagal memuatkan butiran tuntutan",

  approveFailed: "Gagal meluluskan",
  rejectFailed: "Gagal menolak",
  markPaidFailed: "Gagal tandakan sebagai dibayar",
  saveFailed: "Gagal menyimpan",
};

export default claims;