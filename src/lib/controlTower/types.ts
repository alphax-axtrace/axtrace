// =============================
// CORE DOMAIN TYPES
// =============================

export type ControlTowerDomain =
  | "mes"
  | "erp"
  | "ot"
  | "quality_work_center"
  | "availability";

export type ControlTowerAction =
  | "overview"
  | "trace"
  | "refresh"
  | "quality_work_center"
  | "performance_overview"
  | "performance_work_center"
  | "mo_performance_risk"
  | "performance_trace"
  | "availability_overview"
  | "availability_work_center"
  | "availability_trace"
  | "availability_validation";

type ControlTowerAdapterKey =
  | "mes_json_snapshot"
  | "erp_json_snapshot"
  | "ot_json_snapshot"
  | "control_tower_cru"
  | "control_tower_quality_cru"
  | "control_tower_performance_cru"
  | "control_tower_availability_cru";

export type ControlTowerTenantConfig = {
  tenantId: string;
  domain: ControlTowerDomain;

  adapter: ControlTowerAdapterKey;

  snapshotPath?: string;

  fallbackAdapter?: ControlTowerAdapterKey;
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

  source?: "RAW_EVIDENCE" | string;
  sourceType?: "TRACE_QUALITY_DETAIL" | string;

  sourceFile?: string;
  sourceRowIndex?: number;

  jobId?: string;
  lastIngestedAt?: string;

  rawEvidenceSk?: string;
  sqlDefinitionSk?: string;
  sqlChecksumSha256?: string;
  checksumSha256?: string;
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
  mitemCode: string;
  mitemName?: string;

  moCode: string;

  outputQty: number;
  okQty: number;
  ngQty: number;

  ngRatePct: number;

  poCount?: number;

  moList?: string[];

  latestReportTime?: string;
};

export type MesRiskLevel = "high" | "medium" | "low";

export type MesWorkCenterRow = MesWorkCenterSourceRow & {
  risk: MesRiskLevel;
  products?: MesProductRow[];
};

// =============================
// QUALITY ELT VIEW MODEL
// =============================

export type QualityProductRow = {
  entityType: "WORK_CENTER_PRODUCT";
  recordStatus: "ACTIVE";

  rawEvidenceSk: string;
  sqlDefinitionSk: string;
  sqlChecksumSha256: string;
  checksumSha256: string;

  mitemCode: string;
  mitemName?: string;

  moCode: string;
  processCode?: string;
  processName?: string;

  okQty: number;
  ngQty: number;
  outputQty: number;

  qualityRatePct: number;
  ngRatePct: number;

  poCount: number;
  moList: string[];
  latestReportTime?: string;
};

export type QualityWorkCenterRow = {
  pk: string;
  sk: string;

  tenant_id: string;
  agent: "control_tower";
  entity_type: "WORK_CENTER_RISK";
  record_status: "ACTIVE";

  plant: string;
  plant_name?: string;

  work_center_code: string;
  work_center_name?: string;

  report_count: number;
  ok_qty: number;
  ng_qty: number;
  total_output_qty: number;

  quality_rate_pct: number;
  ng_rate_pct: number;

  latest_report_time?: string;

  products: QualityProductRow[];
  po_list: string[];

  source: "RAW_EVIDENCE";
  source_type: "FACT_QUALITY_PO_LEVEL";

  job_id: string;
  last_ingested_at: string;

  raw_evidence_sk: string;
  sql_definition_sk: string;
  sql_checksum_sha256: string;
  checksum_sha256: string;
};

export type QualityWorkCenterResponse = {
  domain: "quality_work_center";
  action: "quality_work_center";
  items: QualityWorkCenterRow[];
  cursor?: string;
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

// =============================
// AVAILABILITY MVP1 VIEW MODEL
// =============================

export type AvailabilityOverviewRow = {
  plant: string;
  plantCode?: string;
  plantName?: string;

  kpiLabel?: string;
  formula?: string;
  availabilityFormula?: string;

  runtimeHours: number;
  holdHour: number;
  trackedHour: number;

  plannedProductionHour: number;
  productionUtilizationPct: number;
  availabilityPct: number;

  runtimeCount: number;
  noRuntimeCount: number;
  calculatedRuntimeCount: number;
  longRuntimeReviewCount: number;
  masterDataReviewCount: number;
  openRuntimeReviewCount: number;
  reviewRequiredCount: number;

  rawEvidenceCount: number;
  latestActivityTime?: string;

  source?: string;
  sourceType?: string;
  jobId?: string;

  createdAt?: string;
  updatedAt?: string;
  lastIngestedAt?: string;
};

export type AvailabilityWorkCenterRow = AvailabilityOverviewRow & {
  workCenterId?: string;
  workCenterCode: string;
  workCenterName?: string;

  workcenterMasterOkCount: number;
  workcenterMasterReviewCount: number;
};

export type AvailabilityTraceRow = {
  plant: string;
  plantCode?: string;
  plantName?: string;

  runtimeId?: string;
  reportId?: string;
  workDate?: string;

  runtimeWorkstationId?: string;
  runtimeWorkstationCode?: string;

  workStartTime?: string;
  workEndTime?: string;

  runtimeHours: number;
  holdHour: number;

  reportWipQty: number;
  totalRuntimeWipQty: number;

  allocatedRuntimeHour: number;
  allocatedHoldHour: number;

  reportBillNo?: string;
  reportDate?: string;

  cMoId?: string;
  joNo?: string;
  moCode?: string;
  erpNo?: string;
  soNo?: string;
  moState?: string;

  mMitemId?: string;
  productCode?: string;
  productName?: string;
  mitemCode?: string;
  mitemName?: string;

  processCode?: string;
  processName?: string;

  workCenterCode?: string;
  workCenterName?: string;

  workstationCode?: string;
  workstationName?: string;

  okQty: number;
  ngQty: number;
  totalQty: number;

  matchStatus?: string;

  rawEvidenceSk?: string;
  sourceFile?: string;
  sourceRowIndex?: number;

  source?: string;
  sourceType?: string;
  sourceTable?: string;
  jobId?: string;

  createdAt?: string;
  updatedAt?: string;
  lastIngestedAt?: string;
};

export type AvailabilityValidationRow = {
  runtimeId?: string;
  workDate?: string;

  workstationId?: string;
  workstationCode?: string;

  workStartTime?: string;
  workEndTime?: string;

  runtimeHours: number;
  holdHour: number;

  matchedWipCount: number;
  matchedReportCount: number;

  minDiffSeconds: number;
  avgDiffSeconds: number;
  maxDiffSeconds: number;

  validationStatus?: string;
  severity?: string;
  queueStatus?: string;
  createValidationCase: boolean;

  rawEvidenceSk?: string;
  sourceFile?: string;
  sourceRowIndex?: number;

  source?: string;
  sourceType?: string;
  sourceTable?: string;
  jobId?: string;

  createdAt?: string;
  updatedAt?: string;
  lastIngestedAt?: string;
};

export type AvailabilityOverviewResponse = {
  domain: "mes";
  action: "availability_overview";
  items: AvailabilityOverviewRow[];
  cursor?: string;
};

export type AvailabilityWorkCenterResponse = {
  domain: "mes";
  action: "availability_work_center";
  items: AvailabilityWorkCenterRow[];
  cursor?: string;
};

export type AvailabilityTraceResponse = {
  domain: "mes";
  action: "availability_trace";
  items: AvailabilityTraceRow[];
  cursor?: string;
};

export type AvailabilityValidationResponse = {
  domain: "mes";
  action: "availability_validation";
  items: AvailabilityValidationRow[];
  cursor?: string;
};

export type ControlTowerResponse =
  | MesOverviewResponse
  | MesTraceResponse
  | QualityWorkCenterResponse
  | PerformanceOverviewResponse
  | PerformanceWorkCenterResponse
  | MoPerformanceRiskResponse
  | PerformanceTraceResponse
  | AvailabilityOverviewResponse
  | AvailabilityWorkCenterResponse
  | AvailabilityTraceResponse
  | AvailabilityValidationResponse;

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
  availability_candidates?: number;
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

  getQualityWorkCenters?: (params: {
    plant?: string;
    limit?: number;
  }) => Promise<QualityWorkCenterResponse>;

  getAvailabilityOverview?: (params: {
    plant?: string;
    limit?: number;
    cursor?: string;
  }) => Promise<AvailabilityOverviewResponse>;

  getAvailabilityWorkCenters?: (params: {
    plant?: string;
    limit?: number;
    cursor?: string;
  }) => Promise<AvailabilityWorkCenterResponse>;

  getAvailabilityTrace?: (
    params: ControlTowerTraceParams,
  ) => Promise<AvailabilityTraceResponse>;

  getAvailabilityValidation?: (params: {
    plant?: string;
    limit?: number;
    cursor?: string;
  }) => Promise<AvailabilityValidationResponse>;
};
