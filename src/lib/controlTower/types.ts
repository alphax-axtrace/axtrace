// =============================
// CORE DOMAIN TYPES
// =============================

export type ControlTowerDomain = "mes" | "erp" | "ot";

export type ControlTowerAction =
  | "overview"
  | "trace"
  | "refresh"
  | "performance_overview"
  | "performance_work_center"
  | "mo_performance_risk"
  | "performance_trace";

export type ControlTowerAdapterKey =
  | "mes_json_snapshot"
  | "erp_json_snapshot"
  | "ot_json_snapshot"
  | "control_tower_cru";

export type ControlTowerTenantConfig = {
  tenantId: string;
  domain: ControlTowerDomain;

  adapter: ControlTowerAdapterKey;

  snapshotPath?: string;

  fallbackAdapter?: Exclude<ControlTowerAdapterKey, "control_tower_cru">;
};

// =============================
// REQUEST / RESPONSE
// =============================

export type ControlTowerRunInput = {
  tenantId: string;
  domain: ControlTowerDomain;
  action: Exclude<ControlTowerAction, "refresh">;
  filters?: {
    plantId?: string;
    workCenterCode?: string;
    mitemCode?: string;

    // MVP2.1A — trace validation filters
    dateFrom?: string;
    dateTo?: string;
    moCode?: string;

    // Performance MVP1 — pagination / list controls
    limit?: number;
    cursor?: string;
  };
};

export type ControlTowerRunResult =
  | {
      ok: true;
      data: ControlTowerResponse;
    }
  | {
      ok: false;
      error: string;
    };

// =============================
// MES DATA STRUCTURE
// =============================

export type MesReportLevelRow = {
  reportId: string;
  plantId: string;
  plantName?: string;
  workCenterCode: string;
  workCenterName?: string;
  reportDate: string;
  okQty: number;
  ngQty: number;
};

export type MesRawDetailRow = {
  reportId: string;
  plantId: string;
  plantName?: string;
  workCenterCode: string;
  workCenterName?: string;
  reportDate: string;

  moCode?: string;
  mitemCode?: string;
  mitemName?: string;

  processCode?: string;
  processName: string;

  personCode?: string;
  personName?: string;
  personName_raw?: string;
  personName_clean?: string;

  okQty: number;
  ngQty: number;

  personHour?: number;
  equipmentHour?: number;
  reportBillNo?: string | null;
  reportType?: string;

  status?: string;
  reportStatus?: string;
};

export type MesWorkCenterSourceRow = {
  plantId: string;
  plantName?: string;
  workCenterCode: string;
  workCenterName?: string;
  outputQty: number;
  ngQty: number;
  ngRatePct: number;
  latestReportTime: string;
};

export type MesProductRow = {
  plantId: string;
  plantName?: string;
  workCenterCode: string;
  workCenterName?: string;
  mitemCode: string;
  mitemName?: string;
  outputQty: number;
  okQty: number;
  ngQty: number;
  ngRatePct: number;
  poCount: number;
  moList: string[];
  latestReportTime?: string;
};

export type MesRiskLevel = "high" | "medium" | "low";

export type MesWorkCenterRow = MesWorkCenterSourceRow & {
  risk: MesRiskLevel;
  products?: MesProductRow[];
};

// =============================
// MES VIEW MODEL
// =============================

export type MesFreshness = {
  latestReportTime: string;
  reportCount: number;

  status?: "complete" | "partial" | "delayed";
  coverageStart?: string;
  coverageEnd?: string;
  latest?: string;
  source?: string;
  lastRefreshed?: string;
};

export type MesKpis = {
  activePlants: number;
  reportCount: number;
  outputQty: number;
  okQty: number;
  ngQty: number;
  qualityRatePct: number;
  latestReportTime: string;
};

export type MesActionItem = {
  action: string;
  owner: string;
  plantId: string;
  workCenterCode: string;
  evidence: string;
  impact: string;
  confidence: MesRiskLevel;
  timestamp: string;
  nextStep: string;

  productCode?: string;
  productName?: string;
  productNgRatePct?: number;
  productOutputQty?: number;
  productNgQty?: number;
};

export type MesTraceResult = {
  plantId: string;
  workCenterCode: string;
  summary: string;
  rows: MesRawDetailRow[];
};

export type MesOverviewResponse = {
  domain: "mes";
  action: "overview";
  freshness: MesFreshness;
  kpis: MesKpis;
  kpisByPlant: Record<string, MesKpis>;
  actions: MesActionItem[];
  workCenters: MesWorkCenterRow[];
};

export type MesTraceResponse = {
  domain: "mes";
  action: "trace";
  trace: MesTraceResult;
};

// =============================
// PERFORMANCE MVP1 VIEW MODEL
// =============================

export type PerformanceMappingStatus =
  | "READY"
  | "NEEDS_REVIEW"
  | "MISSING"
  | string;

export type PerformanceRiskLevel =
  | "high"
  | "medium"
  | "low"
  | "review"
  | string;

export type PerformanceOverviewRow = {
  plant: string;
  plantName?: string;

  actualOutputQty: number;
  runtimeHours: number;

  expectedOutputQty: number;
  earnedStandardHours?: number;
  idealProductionTimeHours?: number;

  performancePct: number;
  performanceCappedPct?: number;
  performanceFormula?: string;

  reviewRequiredPct: number;
  readyRows: number;
  rowCount: number;

  runtimeSource?: string;
  standardUphSource?: string;
  standardOutputPerHour?: number;

  mappingStatus?: PerformanceMappingStatus;
  mappingConfidence?: string;
  performanceStatus?: PerformanceRiskLevel;

  latestActivityTime?: string;
};

export type PerformanceWorkCenterRow = {
  plant: string;
  plantName?: string;

  workCenterCode: string;
  workCenterName?: string;

  actualOutputQty: number;
  actualGoodQty?: number;
  actualNgQty?: number;

  runtimeHours: number;
  actualWorkTime?: number;

  expectedOutputQty: number;
  earnedStandardHours?: number;
  idealProductionTimeHours?: number;

  actualOutputPerHour?: number;

  performancePct: number;
  performanceCappedPct?: number;
  performanceFormula?: string;

  reviewRequiredPct: number;
  readyRows: number;
  rowCount: number;

  moCount?: number;
  mitemCount?: number;
  workstationCount?: number;
  processCount?: number;

  runtimeSource?: string;
  standardUphSource?: string;

  mappingStatus: PerformanceMappingStatus;
  mappingConfidence?: string;
  performanceStatus?: PerformanceRiskLevel;

  latestActivityTime?: string;
};

export type MoPerformanceRiskRow = {
  plant: string;
  workCenterCode?: string;
  workCenterName?: string;
  moCode: string;
  mitemCode?: string;
  mitemName?: string;

  actualOutputQty: number;
  expectedOutputQty: number;
  runtimeHours: number;

  earnedStandardHours?: number;
  idealProductionTimeHours?: number;

  performancePct?: number;
  performanceCappedPct?: number;
  performanceFormula?: string;

  riskLevel: PerformanceRiskLevel;
  reviewRequiredPct: number;

  mappingStatus: PerformanceMappingStatus;
  mappingConfidence?: string;
  performanceStatus?: PerformanceRiskLevel;

  runtimeSource?: string;
  standardUphSource?: string;
  standardOutputPerHour?: number;

  readyRows: number;
  rowCount: number;
};

export type PerformanceTraceRow = {
  plant: string;
  moCode: string;

  mesProcessName?: string;
  mesWorkcenterCode?: string;
  mesWorkcenterName?: string;
  mesWorkstationCode?: string;
  mesWorkstationName?: string;

  erpProcessCode?: string;
  erpProcessName?: string;
  erpWorkcenterCode?: string;
  erpWorkcenterName?: string;

  standardOutputPerHour?: number;
  runtimeHours: number;
  actualOutputQty: number;
  expectedOutputQty: number;

  earnedStandardHours?: number;
  idealProductionTimeHours?: number;

  performancePct?: number;
  performanceCappedPct?: number;
  performanceFormula?: string;

  runtimeSource?: string;
  standardUphSource?: string;

  mappingConfidence?: string;
  mappingStatus?: PerformanceMappingStatus;
  performanceStatus?: PerformanceRiskLevel;
};

export type PerformanceOverviewResponse = {
  domain: "mes";
  action: "performance_overview";
  items: PerformanceOverviewRow[];
  cursor?: string;
};

export type PerformanceWorkCenterResponse = {
  domain: "mes";
  action: "performance_work_center";
  items: PerformanceWorkCenterRow[];
  cursor?: string;
};

export type MoPerformanceRiskResponse = {
  domain: "mes";
  action: "mo_performance_risk";
  items: MoPerformanceRiskRow[];
  cursor?: string;
};

export type PerformanceTraceResponse = {
  domain: "mes";
  action: "performance_trace";
  items: PerformanceTraceRow[];
  cursor?: string;
};

export type ControlTowerResponse =
  | MesOverviewResponse
  | MesTraceResponse
  | PerformanceOverviewResponse
  | PerformanceWorkCenterResponse
  | MoPerformanceRiskResponse
  | PerformanceTraceResponse;

// =============================
// VALIDATION MVP2
// =============================

export type ValidationDomain = "quality" | "performance" | "availability";

export type ValidationStatus = "open" | "in_review" | "resolved" | "closed";

export type ValidationSeverity = "low" | "medium" | "high" | "critical";

export type ValidationCursor = {
  pk: string;
  sk: string;
};

export type ValidationCase = {
  case_id: string;
  domain: ValidationDomain;
  component: string;
  plant: string;
  status: ValidationStatus;
  severity: ValidationSeverity;
  issue_type: string;

  source_entity: string;
  source_pk: string;
  source_sk: string;

  evidence_snapshot: Record<string, unknown>;
  correction_payload: Record<string, unknown>;

  validation_notes: string;
  resolution_summary: string;

  assigned_to: string;
  assigned_group: string;

  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
  resolved_at: string;
  resolved_by: string;
};

export type ValidationCaseUpdate = Partial<
  Pick<
    ValidationCase,
    | "status"
    | "severity"
    | "assigned_to"
    | "assigned_group"
    | "resolution_summary"
    | "correction_payload"
    | "validation_notes"
    | "evidence_snapshot"
  >
>;

export type ValidationCaseListResponse = {
  items: ValidationCase[];
  count: number;
  next_cursor?: ValidationCursor;
};

export type ValidationCaseGetResponse = {
  item: ValidationCase;
};

export type ValidationGenerationDomain = "all" | ValidationDomain;

export type ValidationGenerationResponse = {
  ok: boolean;
  domain: ValidationGenerationDomain;
  plant: string;
  created: number;
  skipped_existing: number;
  total_candidates: number;
  quality_candidates?: number;
  performance_candidates?: number;
};

export type ControlTowerTraceParams = {
  plantId: string;
  workCenterCode: string;
  mitemCode?: string;
  dateFrom?: string;
  dateTo?: string;
  moCode?: string;
  maskOperator: boolean;
};

export type ControlTowerAdapter = {
  getOverview: () => Promise<MesOverviewResponse>;

  getTrace: (params: ControlTowerTraceParams) => Promise<MesTraceResponse>;
};
