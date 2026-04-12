/* ======================================================================
   src/i18n/dictionaries/ms-MY/controlTower.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: Bahasa Melayu (ms-MY) 1-to-1 mapping from en/controlTower.ts
   - KEEP: exact same keys, no structural changes
   - KEEP: OEE terminology for SIRI and manufacturing standard alignment
   ====================================================================== */

const controlTower = {
  /* ===== HEADER / LIVE ===== */
  live: "Langsung",
  liveOperationsFeed: "Suapan Operasi Langsung",
  liveNetworkFeed: "Suapan Operasi Langsung",
  feedInterval15m: "Sela 15 minit",

  /* ===== KPI ===== */
  productionHealth: "OEE",
  oee: "OEE",
  outputPerDay: "Output / hari",
  downtime: "Masa henti",
  activePlants: "Kilang Bersambung",
  connectedPlants: "Kilang Bersambung",
  attentionRequired: "memerlukan perhatian",
  vsPrior: "berbanding sebelumnya",
  throughput: "throughput",
  loss: "kerugian",

  /* ===== MAP ===== */
  globalPlantStatus: "Status Kilang Global",
  factoryPerformanceDistribution: "Taburan Prestasi Kilang",
  mapSubtitle: "Pemetaan langsung merentas China dan Asia Tenggara",
  liveRegionSubtitle: "Langsung: China Timur dan Asia Tenggara",
  china: "CHINA",
  southeastAsia: "ASIA\nTENGGARA",
  region: "China Timur dan Asia Tenggara",
  plantsRequireAttentionSummary:
    "2 kilang memerlukan perhatian · Impak terbesar: Johor (-1,300 unit/hari)",

  /* ===== PANELS ===== */
  factoryIntelligence: "Kecerdasan Kilang",
  priorityAction: "Tindakan Keutamaan",
  factoryRanking: "Kedudukan Kilang",

  /* ===== TABLE ===== */
  plant: "Kilang",
  status: "Status",
  trend: "Trend",

  /* ===== STATUS ===== */
  stable: "Stabil",
  watch: "Pantau",
  attention: "Perhatian",
  atRisk: "Berisiko",
  plantsAtRisk: "kilang memerlukan perhatian",

  /* ===== PRIORITY / ACTION ===== */
  largestImpact: "Impak terbesar",
  recommendation: "Cadangan",
  unitsPerDay: "unit/hari",
  critical: "Kritikal",
  executiveActionSubtitle:
    "Tindakan segera disyorkan berdasarkan isyarat operasi semasa",
  requiresExecutiveAttention: "memerlukan perhatian pihak pengurusan",
  forecast: "Ramalan",
  riskToWeeklyTarget: "Risiko kepada sasaran mingguan",
  requiresInterventionWithin24h:
    "Memerlukan campur tangan dalam tempoh 24 jam",

  johorRecommendation:
    "Alihkan kapasiti ke barisan alternatif atau tingkatkan semakan penyelenggaraan.",
  haiPhongRiskText:
    "Masa henti yang tinggi kekal melebihi norma rangkaian dan perlu disemak sebelum menjejaskan komitmen hiliran.",
  haiPhongRecommendation:
    "Semak corak masa henti dan stabilkan output sebelum komitmen hiliran terjejas.",
  watchRecommendation:
    "Pantau dengan rapat dan sediakan tindakan pencegahan untuk mengelakkan peningkatan dalam kitaran seterusnya.",
  stableRecommendation:
    "Kekalkan keadaan operasi semasa dan teruskan amalan penanda aras.",
  monitorClosely: "Pantau dengan rapat",
  operatingWithinExpectedRange: "Beroperasi dalam julat yang dijangka",
  preventEscalationNextCycle: "Cegah peningkatan pada kitaran seterusnya",
  noImmediateInterventionRequired: "Tiada campur tangan segera diperlukan",

  /* ===== ISSUES ===== */
  issueTestingBottleneck: "Bottleneck ujian mengehadkan output",
  issueHighDowntime: "Masa henti tinggi",

  /* ===== INSIGHTS ===== */
  insightJohor:
    "Johor: Kekangan utama di kilang, mengurangkan output sebanyak -1,300 unit/hari",
  insightHefei:
    "Hefei: Kestabilan operasi bertambah baik dalam tempoh 2 minggu lalu",
  insightNingbo:
    "Ningbo: Prestasi tinggi yang berterusan, bertindak sebagai penanda aras kilang",
  intelligenceSubtitle: "Isyarat keutamaan daripada keadaan kilang langsung",
  keySignals: "isyarat utama",

  /* ===== PLANTS ===== */
  plantNingbo: "Ningbo",
  plantWuxi: "Wuxi",
  plantHefei: "Hefei",
  plantChongqing: "Chongqing",
  plantChonburi: "Chonburi",
  plantJohor: "Johor",
  plantHaiPhong: "Hai Phong",
  rankingSubtitle: "Penanda aras merentas kilang aktif",
  topPerformer: "Prestasi terbaik",
  strongPerformer: "Prestasi kukuh",
  stableContributor: "Penyumbang stabil",
  benchmark: "Penanda aras",
};

export default controlTower;