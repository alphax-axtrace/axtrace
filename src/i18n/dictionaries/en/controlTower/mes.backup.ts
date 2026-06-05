const controlTowerMes = {
  /* ============================================================
     MES CONTROL TOWER
     ============================================================ */

  qualityPct: "Quality %",
  ngPct: "NG %",
  totalQty: "Total Qty",

  validationSummary: "Validation Summary",

  howComputed: "How This Was Computed",

  formulaQuality:
    "Quality % = OK Qty / (OK Qty + NG Qty)",

  mesReportDate: "MES Report Date",

  extractedAt: "Extracted At",

  productionOrder: "Production Order",

  productionOrderSummary:
    "Production Order Summary",

  operationSummary:
    "Operation Summary",

  traceFilters:
    "Trace Filters",

  clearFilters:
    "Clear Filters",

  noEvidenceForFilter:
    "No MES evidence found for the selected Product / PO / Date Range.",

  rawMesEvidence:
    "Raw MES Evidence",

  rawMesEvidenceDescription:
    "Raw MES rows for auditability and engineering validation.",

  exportMesEvidence:
    "Export MES Evidence",

  productFilter:
    "Product",

  poFilter:
    "PO Filter",

  dateRange:
    "Date Range",

  allRecords:
    "All",

  allProducts:
    "All Products",

  rows:
    "rows",

  validationScope:
    "Validation Scope",

  coverage:
    "Coverage",

  evidenceRows:
    "Evidence Rows",

  uniqueMesReports:
    "MES Reports",

  dateFrom:
    "Date From",

  dateTo:
    "Date To",

  poSearch:
    "PO Search",

  productionOrdersShort:
    "PO",

  productionOrders:
    "Production Orders",

  validateInExcel:
    "Validate in Excel",

  productsRequiringValidation:
    "Products Requiring Validation",

  fieldSourceLogic:
    "Field Source Logic",

  /* ===== Freshness ===== */

  freshness: {
    status: "Data Status",
    coverage: "Coverage",
    latest: "Latest",
    lastRefreshed: "Last refreshed",
  },

  /* ===== KPI ===== */

  kpi: {
    activePlants:
      "Active Plants",

    reportCount:
      "MES Reports Analyzed",

    qualityRate:
      "First Pass Quality",

    latestReportTime:
      "Latest MES Activity",
  },

  /* ===== Actions ===== */

  actions: {
    title:
      "Products Requiring Validation",

    owner:
      "Owner",

    evidence:
      "Evidence",

    impact:
      "Impact",

    nextStep:
      "Recommended Action",

    priority:
      "Priority",

    ngQty:
      "NG Qty",

    ngRate:
      "NG Rate",
  },

  /* ===== Table ===== */

  table: {
    title:
      "Quality Validation by Work Center",

    plant:
      "Plant",

    workCenter:
      "Work Center",

    output:
      "Output",

    ngRate:
      "NG %",

    latest:
      "Latest MES Activity",

    product:
      "Product",
  },

  /* ===== Trace ===== */

  trace: {
    title:
      "Trace Evidence",

    empty:
      "Select a work center to view trace evidence.",

    clickToLoad:
      "Trace API wiring is next.",

    process:
      "Process",

    operator:
      "Operator",

    okQty:
      "OK Qty",

    ngQty:
      "NG Qty",

    status:
      "Status",
  },

  /* ===== Action Text ===== */

  actionInvestigateNgSpike:
    "Investigate quality issue at",

  actionOwnerShiftSupervisor:
    "Shift Supervisor",

  actionNextStepProcessDeviation:
    "Review process deviation and operator reporting details",

  /* ===== Trace Summary ===== */

  traceSummary:
    "reports found across",

  traceSummaryProcesses:
    "processes with total NG",

  /* ===== Filters ===== */

  plantFilterAll:
    "All Plants",

  plantFilterATS:
    "ATS",

  plantFilterAOT:
    "AOT",

  /* ===== Status ===== */

  statusComplete:
    "Complete",

  statusPartial:
    "Partial",

  statusDelayed:
    "Delayed",

  statusReported:
    "Reported",

  /* ===== Executive Bar ===== */

  executiveSignal:
    "Executive Signal",

  executiveSignalSubtitle:
    "From MES reporting data to quality risk, traceability, and actionable decisions.",

  selectedPlant:
    "Selected Plant",

  mesReportsAnalyzed:
    "MES Reports Analyzed",

  firstPassQuality:
    "First Pass Quality",

  latestMesActivity:
    "Latest MES Activity",

  dataCoverage:
    "Data Coverage",

  mesReports:
    "MES reports",

  latestMesReport:
    "Latest MES Report",

  lastRefresh:
    "Last Refresh",

  exportEvidenceRoadmap:
    "Export Evidence · Next",
};

export default controlTowerMes;