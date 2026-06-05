const controlTower = {
  /* ===== HEADER / LIVE ===== */
  live: "Langsung",
  liveOperationsFeed: "Aliran Operasi Langsung",
  liveNetworkFeed: "Aliran Operasi Langsung",
  feedInterval15m: "Kemas kini setiap 15 minit",

  /* ===== KPI (HQ DEMO) ===== */
  productionHealth: "OEE",
  oee: "OEE",
  outputPerDay: "Output / hari",
  downtime: "Masa Henti",
  activePlants: "Loji Terhubung",
  connectedPlants: "Loji Terhubung",
  attentionRequired: "memerlukan perhatian",
  vsPrior: "berbanding sebelumnya",
  throughput: "pengeluaran",
  loss: "kerugian",

  /* ===== MAP ===== */
  globalPlantStatus: "Status Loji Global",
  factoryPerformanceDistribution: "Agihan Prestasi Loji",
  mapSubtitle: "Pemetaan langsung di China dan Asia Tenggara",
  liveRegionSubtitle: "Langsung: China Timur & Asia Tenggara",
  china: "CHINA",
  southeastAsia: "ASIA\nTENGGARA",
  region: "China Timur & Asia Tenggara",
  plantsRequireAttentionSummary:
    "2 loji memerlukan perhatian · Impak terbesar: Johor (-1,300 unit/hari)",

  /* ===== PANELS ===== */
  factoryIntelligence: "Kepintaran Loji",
  priorityAction: "Tindakan Keutamaan",
  factoryRanking: "Kedudukan Loji",

  /* ===== TABLE (HQ) ===== */
  plant: "Loji",
  status: "Status",
  trend: "Trend",

  /* ===== STATUS ===== */
  stable: "Stabil",
  watch: "Pantau",
  attention: "Perlu Perhatian",
  atRisk: "Berisiko",
  plantsAtRisk: "loji memerlukan perhatian",

  /* ===== PRIORITY / ACTION ===== */
  largestImpact: "Impak terbesar",
  recommendation: "Cadangan",
  unitsPerDay: "unit/hari",
  critical: "Kritikal",
  executiveActionSubtitle:
    "Tindakan segera disyorkan berdasarkan isyarat operasi semasa",
  requiresExecutiveAttention: "memerlukan perhatian pengurusan",
  forecast: "Ramalan",
  riskToWeeklyTarget: "Risiko kepada sasaran mingguan",
  requiresInterventionWithin24h:
    "Memerlukan intervensi dalam 24 jam",

  johorRecommendation:
    "Alihkan kapasiti ke barisan alternatif atau tingkatkan semakan penyelenggaraan.",
  haiPhongRiskText:
    "Masa henti tinggi melebihi purata dan perlu ditangani sebelum menjejaskan operasi hiliran.",
  haiPhongRecommendation:
    "Semak corak masa henti dan stabilkan output sebelum menjejaskan komitmen hiliran.",
  watchRecommendation:
    "Pantau rapat dan sediakan tindakan pencegahan.",
  stableRecommendation:
    "Kekalkan operasi semasa dan teruskan amalan terbaik.",
  monitorClosely: "Pantau dengan teliti",
  operatingWithinExpectedRange: "Dalam julat jangkaan",
  preventEscalationNextCycle: "Elakkan peningkatan risiko pada kitaran seterusnya",
  noImmediateInterventionRequired:
    "Tiada tindakan segera diperlukan",

  /* ===== ISSUES ===== */
  issueTestingBottleneck: "Bottleneck ujian menjejaskan output",
  issueHighDowntime: "Masa henti tinggi",

  /* ===== INSIGHTS ===== */
  insightJohor:
    "Johor: Kekangan utama, mengurangkan output sebanyak -1,300 unit/hari",
  insightHefei:
    "Hefei: Kestabilan operasi semakin baik dalam 2 minggu lepas",
  insightNingbo:
    "Ningbo: Prestasi tinggi berterusan, sebagai penanda aras",
  intelligenceSubtitle: "Isyarat utama daripada keadaan loji semasa",
  keySignals: "isyarat utama",

  /* ===== PLANTS ===== */
  plantNingbo: "Ningbo",
  plantWuxi: "Wuxi",
  plantHefei: "Hefei",
  plantChongqing: "Chongqing",
  plantChonburi: "Chonburi",
  plantJohor: "Johor",
  plantHaiPhong: "Hai Phong",
  rankingSubtitle: "Penanda aras antara loji aktif",
  topPerformer: "Prestasi terbaik",
  strongPerformer: "Prestasi kukuh",
  stableContributor: "Penyumbang stabil",
  benchmark: "Penanda aras",

  /* ============================================================
     🆕 MES CONTROL TOWER
     ============================================================ */

  /* General */
  loading: "Memuatkan...",
  error: "Ralat",
  empty: "Tiada data tersedia",
  title: "Menara Kawalan",
  traceableOperationsLayer: "Lapisan Kawalan Operasi Boleh Jejak",
  refresh: "Muat Semula",
qualityPct: "Kualiti %",
ngPct: "NG %",
totalQty: "Jumlah Kuantiti",

validationSummary: "Ringkasan Validasi",
howComputed: "Cara Pengiraan",
formulaQuality:
  "Kualiti % = Kuantiti OK / (Kuantiti OK + Kuantiti NG)",

mesReportDate: "Masa Laporan MES",
extractedAt: "Masa Ekstrak",
productionOrder: "Pesanan Pengeluaran",
productionOrderSummary: "Ringkasan Pesanan Pengeluaran",
operationSummary: "Ringkasan Operasi",
traceFilters: "Penapis Carian",
clearFilters: "Kosongkan Penapis",
noEvidenceForFilter:
  "Tiada rekod MES dijumpai untuk Produk / PO / Julat Tarikh yang dipilih.",

rawMesEvidence: "Bukti MES Mentah",
rawMesEvidenceDescription:
  "Rekod MES mentah untuk audit dan pengesahan kejuruteraan.",

exportMesEvidence: "Eksport Bukti MES",

productFilter: "Produk",
poFilter: "Penapis PO",
dateRange: "Julat Tarikh",

allRecords: "Semua",
allProducts: "Semua Produk",
rows: "baris",

validationScope: "Skop Pengesahan",
coverage: "Liputan Data",
evidenceRows: "Baris Bukti",
uniqueMesReports: "Laporan MES",
dateFrom: "Tarikh Mula",
dateTo: "Tarikh Tamat",
poSearch: "Carian PO",
productionOrders: "Pesanan Pengeluaran",

validateInExcel: "Sahkan Dalam Excel",

productsRequiringValidation: "Produk Perlu Disahkan",

fieldSourceLogic: "Logik Sumber Medan",

  /* Freshness */
  freshness: {
    status: "Status Data",
    coverage: "Liputan",
    latest: "Terkini",
    lastRefreshed: "Kemas kini terakhir",
  },

  /* KPI (MES) */
  kpi: {
    activePlants: "Loji Aktif",
    reportCount: "Rekod Laporan MES",
    qualityRate: "Kadar Lulus Kali Pertama",
    latestReportTime: "Masa Laporan Terkini",
  },

  /* Actions */
  actions: {
    title: "Produk Perlu Disahkan",
    owner: "Pemilik",
    evidence: "Bukti",
    impact: "Impak",
    nextStep: "Tindakan Disyorkan",
    priority: "Keutamaan",
    ngQty: "Kuantiti NG",
    ngRate: "Kadar NG",
  },

  /* Table (MES) */
  table: {
    title: "Validasi Kualiti Mengikut Work Center",
    plant: "Loji",
    workCenter: "Work Center",
    output: "Output",
    ngRate: "NG %",
    latest: "Masa Laporan Terkini",
    product: "Produk",
  },

  /* Trace */
  trace: {
    title: "Bukti Jejak",
    empty: "Pilih work center untuk lihat data jejak",
    clickToLoad: "Integrasi API akan datang",
    process: "Proses",
    operator: "Operator",
    okQty: "Kuantiti OK",
    ngQty: "Kuantiti NG",
    status: "Status",
  },

  actionInvestigateNgSpike: "Siasat isu kualiti di",
  actionOwnerShiftSupervisor: "Penyelia Syif",
  actionNextStepProcessDeviation:
    "Semak penyimpangan proses dan rekod laporan operator",

  traceSummary: "rekod ditemui merangkumi",
  traceSummaryProcesses: "proses dengan jumlah NG",

  plantFilterAll: "Semua Loji",
  plantFilterATS: "ATS",
  plantFilterAOT: "AOT",

  statusComplete: "Lengkap",
  statusPartial: "Sebahagian",
  statusDelayed: "Tertangguh",
  statusReported: "Dilaporkan",

  close: "Tutup",

  /* Executive Bar */
  executiveSignal: "Isyarat Operasi Utama",
  executiveSignalSubtitle:
    "Daripada data laporan MES, kenal pasti risiko kualiti, jejak punca dan dorong tindakan.",
  selectedPlant: "Loji Semasa",
  mesReportsAnalyzed: "Rekod Laporan MES",
  firstPassQuality: "Kadar Lulus Kali Pertama",
  latestMesActivity: "Masa Laporan MES Terkini",
expandAll: "Buka Semua",
collapseAll: "Tutup Semua",

oeeLens: "Paparan OEE",
oeeLensQuality: "Kualiti",
oeeLensAvailability: "Ketersediaan",
oeeLensPerformance: "Prestasi",
oeeLensFullOee: "OEE Penuh",

oeeQualityComponent: "Komponen Kualiti OEE",
oeeAvailabilityComponent: "Komponen Ketersediaan OEE",
oeePerformanceComponent: "Komponen Prestasi OEE",
overallOee: "OEE Keseluruhan",

oeeNotReady: "OEE belum sedia",
oeePartial: "Data separa tersedia",
productNgRate: "Kadar NG Produk",
actionNextStepProductProcessOperatorTrace:
  "Jejak Produk → Proses → Operator untuk kenal pasti punca",

dataCoverage: "Liputan Data",
mesReports: "rekod MES",
latestMesReport: "Laporan MES Terkini",
lastRefresh: "Muat Semula Terakhir",
exportEvidenceRoadmap: "Eksport Bukti · Seterusnya",
mvp2: {
  eyebrow: "MVP2 · Asas Kecerdasan Pembuatan",

  title: "Kesiapsiagaan Operasi & Kecerdasan OEE",

  subtitle:
    "AxTrace membina asas operasi untuk kecerdasan pembuatan yang boleh diskalakan dan memahami konteks operasi.",

  quality: "Kualiti",
  availability: "Ketersediaan",
  performance: "Prestasi",
  fullOee: "Kecerdasan Pembuatan",

  ready: "Telah Dibina",
  partial: "Sedang Dikembangkan",
  missing: "Dalam Kemajuan",
  notReady: "Peringkat Asas",

  high: "Tinggi",
  medium: "Sederhana",
  low: "Berkembang",
  blocked: "Pelan Hala Tuju",

  qualityDetail:
    "Kebolehkesanan kualiti peringkat produk tersedia merentasi pusat kerja, proses, dan operator.",

  availabilityDetail:
    "Keterlihatan masa operasi dan downtime pengeluaran sedang diperkukuhkan secara berperingkat.",

  performanceDetail:
    "Kecerdasan prestasi akan berkembang bersama standard cycle time dan instrumentasi runtime.",

  fullOeeDetail:
    "AxTrace membina kecerdasan Availability, Performance, dan Quality secara progresif untuk keterlihatan pembuatan yang boleh diskalakan.",

  fullOeeStatus: "Kesiapsiagaan Transformasi",

  notTrustworthy: "Asas Telah Dibina",

  insight1:
    "AxTrace mengutamakan kebolehjelasan operasi sebelum kecerdasan pembuatan lanjutan.",

  insight2:
    "Kebolehkesanan berasaskan produk tersedia dari pusat kerja ke proses dan operator.",

  insight3:
    "Operasi HMLV memerlukan interpretasi berasaskan konteks melebihi model OEE tradisional.",
},
validationGuide: "Panduan Pengesahan Kualiti",

validationStep1Title: "1. Pilih Work Center atau Produk",
validationStep1Description:
  "Pilih work center daripada jadual pengesahan. Kembangkan work center untuk menyiasat produk tertentu.",

validationStep2Title: "2. Gunakan Penapis Pengesahan",
validationStep2Description:
  "Penapis pilihan termasuk Julat Tarikh dan Production Order (PO) untuk mengecilkan skop siasatan.",

validationStep3Title: "3. Semak Bukti Jejak",
validationStep3Description:
  "Semak Kualiti %, Kuantiti OK, Kuantiti NG, Laporan MES, Production Order dan Bukti MES Mentah.",

validationStep4Title: "4. Sahkan Dengan MES",
validationStep4Description:
  "Bandingkan Ringkasan Production Order, Bukti MES Mentah dan rekod CSV yang dieksport.",

validationStep5Title: "5. Eksport Untuk Audit",
validationStep5Description:
  "Eksport Bukti MES ke CSV untuk pengesahan Excel, semakan kejuruteraan dan tujuan audit.",
  productionOrdersShort: "PO",
};

export default controlTower;