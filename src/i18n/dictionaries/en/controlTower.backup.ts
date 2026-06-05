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

qualityPct: "Quality %",
ngPct: "NG %",
totalQty: "Total Qty",

validationSummary: "Validation Summary",
howComputed: "How This Was Computed",
formulaQuality: "Quality % = OK Qty / (OK Qty + NG Qty)",

mesReportDate: "MES Report Date",
extractedAt: "Extracted At",
productionOrder: "Production Order",
productionOrderSummary: "Production Order Summary",
operationSummary: "Operation Summary",
traceFilters: "Trace Filters",
clearFilters: "Clear Filters",
noEvidenceForFilter:
  "No MES evidence found for the selected Product / PO / Date Range.",

rawMesEvidence: "Raw MES Evidence",
rawMesEvidenceDescription:
  "Raw MES rows for auditability and engineering validation.",

exportMesEvidence: "Export MES Evidence",

productFilter: "Product",
poFilter: "PO Filter",
dateRange: "Date Range",

allRecords: "All",
allProducts: "All Products",

rows: "rows",
validationScope: "Validation Scope",
coverage: "Coverage",
evidenceRows: "Evidence Rows",
uniqueMesReports: "MES Reports",
dateFrom: "Date From",
dateTo: "Date To",
poSearch: "PO Search",
productionOrdersShort: "PO",
productionOrders: "Production Orders",

validateInExcel: "Validate in Excel",

productsRequiringValidation: "Products Requiring Validation",

fieldSourceLogic: "Field Source Logic",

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
    title: "Products Requiring Validation",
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
    title: "Quality Validation by Work Center",
    plant: "Plant",
    workCenter: "Work Center",
    output: "Output",
    ngRate: "NG %",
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

dataCoverage: "Data Coverage",
mesReports: "MES reports",
latestMesReport: "Latest MES Report",
lastRefresh: "Last Refresh",
exportEvidenceRoadmap: "Export Evidence · Next",
mvp2: {
  eyebrow: "MVP2 · Manufacturing Intelligence Foundation",

  title: "Operational Readiness & OEE Intelligence",

  subtitle:
    "AxTrace establishes the operational foundation required for scalable, context-aware manufacturing intelligence.",

  quality: "Quality",
  availability: "Availability",
  performance: "Performance",
  fullOee: "Manufacturing Intelligence",

  ready: "Established",
  partial: "Expanding",
  missing: "In Progress",
  notReady: "Foundation Stage",

  high: "High",
  medium: "Medium",
  low: "Emerging",
  blocked: "Roadmap",

  qualityDetail:
    "Product-level quality traceability is operational across work center, process, and operator levels.",

  availabilityDetail:
    "Production runtime and downtime visibility are progressively being operationalized.",

  performanceDetail:
    "Performance intelligence will evolve with standard cycle time and runtime instrumentation.",

  fullOeeDetail:
    "AxTrace progressively establishes Availability, Performance, and Quality intelligence for scalable manufacturing visibility.",

  fullOeeStatus: "Transformation Readiness",

  notTrustworthy: "Foundation Established",

  insight1:
    "AxTrace prioritizes operational explainability before advanced manufacturing intelligence.",

  insight2:
    "Product-aware traceability is operational from work center to process and operator layers.",

  insight3:
    "HMLV operations require context-aware interpretation beyond traditional OEE models.",
},
validationGuide: "How to Validate Quality",

validationStep1Title: "1. Select Work Center or Product",
validationStep1Description:
  "Choose a work center from the validation table. Expand a work center to investigate a specific product.",

validationStep2Title: "2. Apply Validation Filters",
validationStep2Description:
  "Optional filters include Date Range and Production Order (PO) to narrow the investigation scope.",

validationStep3Title: "3. Review Trace Evidence",
validationStep3Description:
  "Review Quality %, OK Qty, NG Qty, MES Reports, Production Orders, and Raw MES Evidence.",

validationStep4Title: "4. Validate Against MES",
validationStep4Description:
  "Compare Production Order Summary, Raw MES Evidence, and exported CSV records.",

validationStep5Title: "5. Export for Audit",
validationStep5Description:
  "Export MES Evidence to CSV for Excel validation, engineering review, and audit purposes.",
};

export default controlTower;