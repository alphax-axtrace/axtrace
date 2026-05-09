/* ======================================================================
   src/i18n/dictionaries/ms-MY/platform.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: Bahasa Melayu (ms-MY) 1-1 mapping from en/platform.ts
   - KEEP: exact same keys, no structural changes
   - KEEP: aligned with AxTrace i18n strict parity rule
   ====================================================================== */

const platform = {
  /* ===== CORE ===== */
  dashboard: "Papan Pemuka",
  workspace: "Ruang Kerja",
  settings: "Tetapan",
  logout: "Log keluar",

  /* ===== NAV ===== */
  apps: "Aplikasi",
  newChat: "Perbualan baharu",

  /* ===== DOMAIN ===== */
  claims: "Tuntutan",
  scheduler: "Penjadual",
  controlTower: "Menara Kawalan",
  replay: "Main Semula",
  roomControl: "Kawalan Bilik",
  workforceInsight: "Wawasan Tenaga Kerja",

  /* ===== SHORT LABELS ===== */
  tracey: "TRACEY",
  asset: "Aset",
  hr: "HR",
  finance: "Kewangan",
  seo: "AI SEO",
  controlTowerShort: "Menara",
  workforceInsightShort: "Tenaga Kerja",

  /* ===== AGENT LABELS (PRIMARY DISPLAY SOURCE) ===== */
  traceyAgent: "Ejen TRACEY",
  assetAgent: "Ejen Aset",
  hrAgent: "Ejen HR",
  financeAgent: "Ejen Kewangan",
  aiSeoAgent: "Ejen AI SEO",
  schedulerAgent: "Ejen Penjadual",
  opsIntakeAgent: "Ejen Pengurusan Operasi",
  claimsAgent: "Ejen Tuntutan",
  controlTowerAgent: "Menara Kawalan",
  replayAgent: "Main Semula",
  roomControlAgent: "Kawalan Bilik",
  workforceInsightAgent: "Wawasan Tenaga Kerja",

  group: {
    core: "Teras",
    workforce: "Operasi Tenaga Kerja",
    finance: "Operasi Kewangan",
    facility: "Operasi Fasiliti",
    tools: "Alat",
    platform: "Platform",
    pinned: "Dipinkan",
  },

  actions: {
    reset: "Tetapkan Semula",
    pin: "Pin",
    unpin: "Nyahpin",
    resetPinnedConfirm: "Tetapkan semula aplikasi pin?",
    expandAll: "Buka semua",
    collapseAll: "Tutup semua",
  },
};

export default platform;