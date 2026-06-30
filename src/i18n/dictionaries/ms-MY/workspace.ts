/* ======================================================================
   src/i18n/dictionaries/ms-MY/workspace.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: Bahasa Melayu (ms-MY) 1-to-1 mapping from en/workspace.ts
   - KEEP: exact same keys, no structural changes
   - KEEP: workspace dictionary focused on shared shell / cross-agent labels
   ====================================================================== */

const workspace = {
  /* ===== SHARED ===== */
  confidence: "Tahap Keyakinan",
  executiveSummary: "Ringkasan Eksekutif",
  findings: "Penemuan",
  nextActions: "Tindakan Seterusnya",
  viewGeneratedJson: "Lihat JSON yang dijana",
  hideGeneratedJson: "Sembunyikan JSON yang dijana",
  noFindingsReturned: "Tiada penemuan dikembalikan.",
  mobileDesktopJsonHint:
    "Kad mudah alih pada skrin kecil • jadual penuh pada desktop • JSON tersedia di bawah",
  computing: "mengira…",

  /* ===== ASSET ===== */
  assetAgentOutput: "Output Ejen Aset",
  prompt: "Arahan",
  revenueExposure: "Pendedahan Hasil",
  exposure: "Pendedahan",
  opportunityValue: "Nilai Peluang",
  opportunity: "Peluang",
  generateOutreachEmail: "Jana e-mel outreach",
  createServiceSchedule: "Cipta jadual servis",
  exportCsv: "Eksport CSV",
  expiringUnder6m: "Tamat tempoh < 6 bulan",
  atRiskCustomers: "Pelanggan berisiko",
  potentialValue: "Nilai potensi",
  dataConfidence: "Tahap keyakinan data",
  installedAssetsNearExpiry: "Aset dipasang hampir tamat tempoh",
  inventoryItemsAging: "Item inventori menua",
  asset: "Aset",
  customer: "Pelanggan",
  country: "Negara",
  model: "Model",
  install: "Pemasangan",
  warrantyExpiry: "Tamat Tempoh Waranti",
  lastService: "Servis Terakhir",
  sku: "SKU",
  qty: "Kuantiti",
  aging: "Penuaan",
  agingDays: "Hari Penuaan",
  unitCost: "Kos Seunit",
  stockValue: "Nilai Stok",

  /* ===== SCHEDULER ===== */
  week: "Minggu",
  unassigned: "Belum ditugaskan",
  filled: "Diisi",
  totalSlots: "Jumlah Slot",
  unassignedSlotsSample: "Slot Belum Ditugaskan (contoh)",
  openBoardInspectAssign: "Buka Papan → Semak → Tugaskan untuk menutup jurang",
  noUnassignedListReturned: "Tiada senarai belum ditugaskan dikembalikan.",
  topRuleConflicts: "Konflik Peraturan Utama",
  ruleConflictsHint: "Halangan biasa dikesan daripada output penjadual",
  blocker: "Halangan",
  affected: "Terjejas",
  noBlockersReturned: "Tiada halangan dikembalikan.",
  openBoard: "Buka Papan",
  showGapsNextWeek: "Tunjukkan jurang minggu hadapan",
  inspectConflicts: "Semak konflik",
  autofillWithFairness: "Isi automatik dengan keadilan",

  /* ===== TRACEY / FALLBACK NARRATIVE ===== */
  executionInProgress: "Pelaksanaan sedang berjalan",
  aiTraceabilityInquiry: "Pertanyaan Kebolehkesanan AI",
  traceyGeneratingDecisionBrief:
    "TRACEY sedang menjana ringkasan keputusan yang boleh dijejaki dengan pautan bukti.",
  noDecisionBriefReturned: "Tiada ringkasan keputusan dikembalikan.",
  unverifiableAiDecisionsRisk:
    "Keputusan AI yang tidak boleh disahkan mewujudkan pendedahan tadbir urus.",
  waitWhileTraceyCompiles:
    "Sila tunggu sementara TRACEY mengumpulkan bukti dan semakan tadbir urus.",
  adoptStructuredAiTraceability:
    "Gunakan kebolehkesanan AI berstruktur sebelum menskalakan pelaksanaan perusahaan.",
  collectingEvidence: "Mengumpulkan bukti…",
  checkingPolicyAlignment: "Menyemak penjajaran dasar…",
  preparingAuditMetadata: "Menyediakan metadata audit…",
  improvesAuditDefensibility: "Meningkatkan kebolehpertahanan audit",
  enablesStructuredEvidenceLinkage: "Membolehkan pautan bukti berstruktur",
  supportsRegulatoryAlignment: "Menyokong penjajaran kawal selia",
  reducingHallucinationRisk: "Mengurangkan risiko halusinasi…",
  validatingConsistency: "Mengesahkan konsistensi…",
  detectingContradictions: "Mengesan percanggahan…",
  reducesHallucinationRisk: "Mengurangkan risiko halusinasi",
  improvesAccountability: "Meningkatkan akauntabiliti",
  enhancesTransparency: "Meningkatkan ketelusan",
  preparingCustomerReadyNarrative: "Menyediakan naratif sedia pelanggan…",
  summarizingBusinessImpact: "Merumuskan impak perniagaan…",
  generatingTrustScore: "Menjana skor kepercayaan…",
  buildsStakeholderTrust: "Membina kepercayaan pihak berkepentingan",
  acceleratesEnterpriseAdoption: "Mempercepatkan penerimaan perusahaan",
  strengthensGovernancePositioning: "Mengukuhkan kedudukan tadbir urus",

  /* ===== SHARED WORKSPACE / SHELL ===== */
  controlTower: "Menara Kawalan",
  smartFactory: "Kilang Pintar",
  overview: "Gambaran Keseluruhan",
  attentionView: "Perhatian",
  lastUpdated: "Terakhir dikemas kini",

  access: {
    deniedTitle: "Akses Ditolak",
    checking: "Sedang menyemak akses ruang kerja...",
    provisionedHint:
      "Sila log masuk menggunakan akaun yang telah diperuntukkan untuk penyewa ini.",
    reason: {
      loginRequired: "Log masuk diperlukan.",
      userNotProvisioned:
        "Akaun anda belum diperuntukkan untuk ruang kerja ini.",
      userInactive: "Akaun anda tidak aktif.",
      tenantMismatch: "Akaun anda bukan milik penyewa ini.",
      accessCheckFailed:
        "Tidak dapat mengesahkan akses ruang kerja buat masa ini.",
      default: "Anda tidak mempunyai akses ke ruang kerja ini.",
    },
    actions: {
      retry: "Cuba Lagi",
      returnToLogin: "Kembali ke Log Masuk",
    },
  },
};

export default workspace;
