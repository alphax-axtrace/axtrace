// =============================
// CORE DOMAIN TYPES
// =============================

export type ControlTowerDomain = "mes" | "erp" | "ot";

export type ControlTowerAction = "overview" | "trace" | "refresh";

export type ControlTowerAdapterKey =
  | "mes_json_snapshot"
  | "erp_json_snapshot"
  | "ot_json_snapshot";

export type ControlTowerTenantConfig = {
  tenantId: string;
  domain: ControlTowerDomain;
  adapter: ControlTowerAdapterKey;
  snapshotPath: string;
};

// =============================
// REQUEST / RESPONSE
// =============================

export type ControlTowerRunInput = {
  tenantId: string;
  domain: ControlTowerDomain; // ✅ FIXED
  action: Extract<ControlTowerAction, "overview" | "trace">;
  filters?: {
    plantId?: string;
    workCenterCode?: string;
  };
};

export type ControlTowerRunResult =
  | {
      ok: true;
      data: unknown;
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
  processName: string;
  personName?: string;
  okQty: number;
  ngQty: number;
  status?: string;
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

export type MesRiskLevel = "high" | "medium" | "low";

export type MesWorkCenterRow = MesWorkCenterSourceRow & {
  risk: MesRiskLevel;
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

export type ControlTowerResponse =
  | MesOverviewResponse
  | MesTraceResponse;