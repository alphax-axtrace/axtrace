const controlTower = {
  /* ===== HEADER / LIVE ===== */
  live: "Live",
  liveOperationsFeed: "Live Operations Feed",
  liveNetworkFeed: "Live Operations Feed",
  feedInterval15m: "15 min interval",

  /* ===== KPI (HQ DEMO) ===== */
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

  /* ===== TABLE (HQ) ===== */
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
  haiPhongRecommendation:
    "Review downtime pattern and stabilize output before downstream commitments are affected.",
  watchRecommendation:
    "Monitor closely and prepare preventive action to avoid escalation in the next cycle.",
  stableRecommendation:
    "Maintain current operating conditions and continue benchmark practices.",
  monitorClosely: "Monitor closely",
  operatingWithinExpectedRange: "Operating within expected range",
  preventEscalationNextCycle: "Prevent escalation in the next cycle",
  noImmediateInterventionRequired:
    "No immediate intervention required",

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

  /* ============================================================
     🆕 MES CONTROL TOWER
     ============================================================ */

  /* General */
  loading: "Loading...",
  error: "Error",
  empty: "No data available",
  title: "Control Tower",
  traceableOperationsLayer: "Traceable Operations Control Layer",
  refresh: "Refresh",

  /* Freshness */
  freshness: {
    status: "Data Status",
    coverage: "Coverage",
    latest: "Latest",
    lastRefreshed: "Last refreshed",
  },

  /* KPI (MES) */
  kpi: {
    activePlants: "Active Plants",
    reportCount: "MES Reports Analyzed",
    qualityRate: "First Pass Quality",
    latestReportTime: "Latest MES Activity",
  },

  /* Actions */
  actions: {
    title: "Priority Actions",
    owner: "Owner",
    evidence: "Evidence",
    impact: "Impact",
    nextStep: "Recommended Action",
    priority: "Priority",
    ngQty: "NG Qty",
    ngRate: "NG Rate",
  },

  /* Table (MES) */
  table: {
    title: "Quality Risk by Work Center",
    plant: "Plant",
    workCenter: "Work Center",
    output: "Output",
    ngRate: "NG Rate",
    latest: "Latest MES Activity",
    product: "Product",
  },

  /* Trace */
  trace: {
    title: "Trace Evidence",
    empty: "Select a work center to view trace evidence.",
    clickToLoad: "Trace API wiring is next.",
    process: "Process",
    operator: "Operator",
    okQty: "OK Qty",
    ngQty: "NG Qty",
    status: "Status",
  },

  /* Action Text */
  actionInvestigateNgSpike: "Investigate quality issue at",
  actionOwnerShiftSupervisor: "Shift Supervisor",
  actionNextStepProcessDeviation:
    "Review process deviation and operator reporting details",

  /* Trace Summary */
  traceSummary: "reports found across",
  traceSummaryProcesses: "processes with total NG",

  /* Filters */
  plantFilterAll: "All Plants",
  plantFilterATS: "ATS",
  plantFilterAOT: "AOT",

  /* Status */
  statusComplete: "Complete",
  statusPartial: "Partial",
  statusDelayed: "Delayed",
  statusReported: "Reported",

  /* Common */
  close: "Close",

  /* Executive Bar */
  executiveSignal: "Executive Signal",
  executiveSignalSubtitle:
    "From MES reporting data to quality risk, traceability, and actionable decisions.",
  selectedPlant: "Selected Plant",
  mesReportsAnalyzed: "MES Reports Analyzed",
  firstPassQuality: "First Pass Quality",
  latestMesActivity: "Latest MES Activity",
  expandAll: "Expand All",
collapseAll: "Collapse All",

oeeLens: "OEE Lens",
oeeLensQuality: "Quality",
oeeLensAvailability: "Availability",
oeeLensPerformance: "Performance",
oeeLensFullOee: "Full OEE",

oeeQualityComponent: "OEE Quality Component",
oeeAvailabilityComponent: "OEE Availability Component",
oeePerformanceComponent: "OEE Performance Component",
overallOee: "Overall OEE",

oeeNotReady: "OEE not ready",
oeePartial: "Partial data available",
productNgRate: "Product NG Rate",
actionNextStepProductProcessOperatorTrace:
  "Trace Product → Process → Operator to identify root cause",
};

export default controlTower;