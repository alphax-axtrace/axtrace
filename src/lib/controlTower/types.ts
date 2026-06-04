// =============================
// CORE DOMAIN TYPES
// =============================

export type ControlTowerDomain = "mes" | "erp" | "ot";

export type ControlTowerAction = "overview" | "trace" | "refresh";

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

  fallbackAdapter?: Exclude<
    ControlTowerAdapterKey,
    "control_tower_cru"
  >;
};

// =============================
// REQUEST / RESPONSE
// =============================

export type ControlTowerRunInput = {
  tenantId: string;
  domain: ControlTowerDomain;
  action: Extract<ControlTowerAction, "overview" | "trace">;
filters?: {
  plantId?: string;
  workCenterCode?: string;
  mitemCode?: string;

  // MVP2.1A — trace validation filters
  dateFrom?: string;
  dateTo?: string;
  moCode?: string;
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
  poCount?: number;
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

export type ControlTowerResponse = MesOverviewResponse | MesTraceResponse;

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

  getTrace: (
    params: ControlTowerTraceParams
  ) => Promise<MesTraceResponse>;
};