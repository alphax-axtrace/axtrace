const controlTower = {
  /* ===== HEADER / LIVE ===== */
  live: "Langsung",
  liveOperationsFeed: "Aliran Operasi Langsung",
  liveNetworkFeed: "Aliran Operasi Langsung",
  feedInterval15m: "Selang 15 minit",

  /* ===== KPI (HQ DEMO) ===== */
  productionHealth: "OEE",
  oee: "OEE",
  outputPerDay: "Output / hari",
  downtime: "Masa Henti",
  activePlants: "Loji Disambung",
  connectedPlants: "Loji Disambung",
  attentionRequired: "perlu perhatian",
  vsPrior: "berbanding sebelumnya",
  throughput: "kapasiti",
  loss: "kerugian",

  /* ===== MAP ===== */
  globalPlantStatus: "Status Loji Global",
  factoryPerformanceDistribution: "Taburan Prestasi Loji",
  mapSubtitle: "Pemetaan langsung China dan Asia Tenggara",
  liveRegionSubtitle: "Langsung: China Timur & Asia Tenggara",
  china: "CHINA",
  southeastAsia: "ASIA\nTENGGARA",
  region: "China Timur & Asia Tenggara",
  plantsRequireAttentionSummary:
    "2 loji perlu perhatian · Impak terbesar: Johor (-1,300 unit/hari)",

  /* ===== PANELS ===== */
  factoryIntelligence: "Kecerdasan Loji",
  priorityAction: "Tindakan Keutamaan",
  factoryRanking: "Kedudukan Loji",

  /* ===== TABLE (HQ) ===== */
  plant: "Loji",
  status: "Status",
  trend: "Trend",

  /* ===== STATUS ===== */
  stable: "Stabil",
  watch: "Pantau",
  attention: "Perhatian",
  atRisk: "Berisiko",
  plantsAtRisk: "loji perlu perhatian",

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
    "Memerlukan tindakan dalam 24 jam",

  johorRecommendation:
    "Alih kapasiti ke barisan lain atau tingkatkan semakan penyelenggaraan.",
  haiPhongRiskText:
    "Masa henti tinggi melebihi norma rangkaian dan perlu disemak sebelum menjejaskan komitmen hiliran.",
  haiPhongRecommendation:
    "Semak corak masa henti dan stabilkan output sebelum menjejaskan komitmen hiliran.",
  watchRecommendation:
    "Pantau rapat dan sediakan tindakan pencegahan untuk elak peningkatan.",
  stableRecommendation:
    "Kekalkan operasi semasa dan teruskan amalan terbaik.",
  monitorClosely: "Pantau rapat",
  operatingWithinExpectedRange:
    "Beroperasi dalam julat dijangka",
  preventEscalationNextCycle:
    "Cegah peningkatan pada kitaran seterusnya",
  noImmediateInterventionRequired:
    "Tiada tindakan segera diperlukan",

  /* ===== ISSUES ===== */
  issueTestingBottleneck:
    "Kekangan ujian mengehadkan output",
  issueHighDowntime: "Masa henti tinggi",

  /* ===== INSIGHTS ===== */
  insightJohor:
    "Johor: Kekangan utama, mengurangkan output sebanyak -1,300 unit/hari",
  insightHefei:
    "Hefei: Kestabilan operasi meningkat dalam 2 minggu terakhir",
  insightNingbo:
    "Ningbo: Prestasi tinggi berterusan, menjadi penanda aras",
  intelligenceSubtitle:
    "Isyarat keutamaan daripada keadaan loji langsung",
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
  strongPerformer: "Prestasi kuat",
  stableContributor: "Penyumbang stabil",
  benchmark: "Penanda aras",

  /* ================= MES CONTROL TOWER ================= */

  loading: "Memuatkan...",
  error: "Ralat",
  empty: "Tiada data",
  title: "Menara Kawalan",
  traceableOperationsLayer:
    "Lapisan Kawalan Operasi Boleh Jejak",
  refresh: "Segar Semula",

  freshness: {
    status: "Status Data",
    coverage: "Liputan",
    latest: "Terkini",
    lastRefreshed: "Kemaskini terakhir",
  },

  kpi: {
    activePlants: "Loji Aktif",
    reportCount: "Bilangan Laporan",
    qualityRate: "Kadar Kualiti",
    latestReportTime: "Masa Laporan Terkini",
  },

  actions: {
    title: "Tindakan Utama",
    owner: "Pemilik",
    evidence: "Bukti",
    impact: "Impak",
    nextStep: "Langkah Seterusnya",
priority: "优先级",
ngQty: "不良数量",
ngRate: "不良率",
  },

  table: {
    title: "Kedudukan Work Center",
    plant: "Loji",
    workCenter: "Work Center",
    output: "Output",
    ngRate: "Kadar NG",
    latest: "Masa Terkini",
  },

  trace: {
    title: "Panel Jejak",
    empty: "Pilih work center untuk lihat jejak",
    clickToLoad: "Integrasi API jejak seterusnya",
process: "Proses",
operator: "Operator",
okQty: "Kuantiti OK",
ngQty: "Kuantiti NG",
status: "Status",
  },
actionInvestigateNgSpike: "Siasat lonjakan NG di",
actionOwnerShiftSupervisor: "Penyelia Syif",
actionNextStepProcessDeviation: "Semak sisihan proses dan butiran laporan operator",
traceSummary: "laporan ditemui merentasi",
traceSummaryProcesses: "proses dengan jumlah NG",
plantFilterAll: "Semua",
plantFilterATS: "ATS",
plantFilterAOT: "AOT",
statusComplete: "Lengkap",
statusPartial: "Sebahagian",
statusDelayed: "Tertunda",
statusReported: "Dilaporkan",
close: "Tutup",
};

export default controlTower;