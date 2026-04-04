/* ======================================================================
   src/i18n/dictionaries/en/controlTower.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ADD: dedicated Control Tower dictionary split from workspace.ts
   - ADD: KPI, map, ranking, insight, and priority action labels
   - KEEP: OEE terminology for SIRI and manufacturing standard alignment
   ====================================================================== */

const controlTower = {
  /* ===== HEADER / LIVE ===== */
  live: "Live",
  liveOperationsFeed: "Live Operations Feed",
  liveNetworkFeed: "Live Operations Feed",
  feedInterval15m: "15 min interval",

  /* ===== KPI ===== */
  productionHealth: "OEE",
  oee: "OEE",
  outputPerDay: "Output / day",
  downtime: "Downtime",
  activePlants: "Connected Plants",
  connectedPlants: "Connected Plants",
  attentionRequired: "require attention",
  vsPrior: "vs prior",
  throughput: "throughput",
  loss: "loss",

  /* ===== MAP ===== */
  globalPlantStatus: "Global Plant Status",
  factoryPerformanceDistribution: "Factory Performance Distribution",
  mapSubtitle: "Live mapping across China and Southeast Asia",
  liveRegionSubtitle: "Live: East China and Southeast Asia",
  china: "CHINA",
  southeastAsia: "SOUTHEAST\nASIA",
  region: "East China and Southeast Asia",
  plantsRequireAttentionSummary:
    "2 plants require attention · Largest impact: Johor (-1,300 units/day)",

  /* ===== PANELS ===== */
  factoryIntelligence: "Factory Intelligence",
  priorityAction: "Priority Action",
  factoryRanking: "Factory Ranking",

  /* ===== TABLE ===== */
  plant: "Plant",
  status: "Status",
  trend: "Trend",

  /* ===== STATUS ===== */
  stable: "Stable",
  watch: "Watch",
  attention: "Attention",
  atRisk: "At Risk",
  plantsAtRisk: "plants require attention",

  /* ===== PRIORITY / ACTION ===== */
  largestImpact: "Largest impact",
  recommendation: "Recommendation",
  unitsPerDay: "units/day",
  critical: "Critical",
  executiveActionSubtitle:
    "Immediate action recommended based on current operational signals",
  requiresExecutiveAttention: "requires executive attention",
  forecast: "Forecast",
  riskToWeeklyTarget: "Risk to weekly target",
  requiresInterventionWithin24h:
    "Requires intervention within 24 hours",

  johorRecommendation:
    "Shift capacity to alternate line or escalate maintenance review.",
  haiPhongRiskText:
    "High downtime remains above network norm and should be reviewed before it affects downstream commitments.",
haiPhongRecommendation: "Review downtime pattern and stabilize output before downstream commitments are affected.",
watchRecommendation: "Monitor closely and prepare preventive action to avoid escalation in the next cycle.",
stableRecommendation: "Maintain current operating conditions and continue benchmark practices.",
monitorClosely: "Monitor closely",
operatingWithinExpectedRange: "Operating within expected range",
preventEscalationNextCycle: "Prevent escalation in the next cycle",
noImmediateInterventionRequired: "No immediate intervention required",
  /* ===== ISSUES ===== */
  issueTestingBottleneck: "Testing bottleneck limiting output",
  issueHighDowntime: "High downtime",

  /* ===== INSIGHTS ===== */
  insightJohor:
    "Johor: Primary constraint in factory, reducing output by -1,300 units/day",
  insightHefei:
    "Hefei: Operational stability improving over last 2 weeks",
  insightNingbo:
    "Ningbo: Sustained high performance, acting as factory benchmark",
  intelligenceSubtitle: "Priority signals from live plant conditions",
  keySignals: "key signals",

  /* ===== PLANTS ===== */
  plantNingbo: "Ningbo",
  plantWuxi: "Wuxi",
  plantHefei: "Hefei",
  plantChongqing: "Chongqing",
  plantChonburi: "Chonburi",
  plantJohor: "Johor",
  plantHaiPhong: "Hai Phong",
  rankingSubtitle: "Benchmark across active plants",
  topPerformer: "Top performer",
  strongPerformer: "Strong performer",
  stableContributor: "Stable contributor",
benchmark: "Benchmark",
};

export default controlTower;