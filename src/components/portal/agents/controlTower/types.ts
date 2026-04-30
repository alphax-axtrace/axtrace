/* ======================================================================
   src/components/portal/agents/controlTower/types.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - FIX: add oee to RankingVm (required for live ranking + UI)
   - FIX: normalize status typing (stable | watch | attention)
   - ALIGN: types with live ranking + priority + UI components
   - KEEP: no any
   ====================================================================== */

import type { PlantVm, TrendDirection } from "./map/types";

export type ControlTowerStatus = "stable" | "watch" | "attention";

export type RankingVm = {
  name: string;
  status: ControlTowerStatus;
  trend: TrendDirection;
  oee: number; // 🔥 REQUIRED for live ranking
};

export type InsightVm = {
  text: string;
};

export type PriorityVm = {
  name: string;
  oee: number;
  issue: string;
  impact: number;
};

export type ControlTowerVm = {
  kpis: {
    oee: number;
    output: number;
    downtime: number;
    plants: number;
    atRisk: number;
  };
  plants: PlantVm[];
  priority: PriorityVm;
  ranking: RankingVm[];
  insights: InsightVm[];
};

// 👇 ADD HERE (just before MesOverviewResponse)

export type MesRiskLevel = "low" | "medium" | "high";

export type MesFreshness = {
  latestReportTime: string;
  reportCount: number;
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

export type MesReportLevelRow = {
  reportId: string;
  plantId: string;
  reportDate: string;
  okQty: number;
  ngQty: number;
};

export type MesWorkCenterSourceRow = {
  plantId: string;
  workCenterCode: string;
  outputQty: number;
  ngQty: number;
  ngRatePct: number;
  latestReportTime: string;
};

export type MesWorkCenterRow = MesWorkCenterSourceRow & {
  risk: MesRiskLevel;
};

export type MesActionItem = {
  action: "quality_risk";
  owner: "shift_supervisor";
  plantId: string;
  workCenterCode: string;
  evidence: string;
  impact: string;
  confidence: MesRiskLevel;
  timestamp: string;
  nextStep: "check_process_deviation";
};

// 👇 EXISTING (leave as is)
export type MesOverviewResponse = {
  domain: "mes";
  action: "overview";
  freshness: MesFreshness;
  kpis: MesKpis;
  kpisByPlant: Record<string, MesKpis>;
  actions: MesActionItem[];
  workCenters: MesWorkCenterRow[];
};