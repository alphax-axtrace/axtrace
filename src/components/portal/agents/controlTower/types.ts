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