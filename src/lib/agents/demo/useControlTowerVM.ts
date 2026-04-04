/* ======================================================================
   src/lib/agents/demo/useControlTowerVM.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-03
   - ADD: Control Tower demo VM for HQ MVP
   - ADD: typed KPI, map plant, ranking, and insight data
   - KEEP: local deterministic demo source
   - KEEP: hybrid-ready adapter pattern (can swap to API later)
   - KEEP: no any

   2026-04-04
   - FIX: align ranking status with lowercase plant status typing
   - FIX: add OEE into ranking rows for ranking panel display
   - FIX: keep ranking data consistent with plant data
   ====================================================================== */

export type ControlTowerTrendDirection = "up" | "down" | "flat";
export type ControlTowerPlantStatus = "stable" | "watch" | "attention";

export type ControlTowerPlantVm = {
  name: string;
  oee: number;
  status: ControlTowerPlantStatus;
  x: number;
  y: number;
  issue?: string;
};

export type ControlTowerRankingVm = {
  name: string;
  status: ControlTowerPlantStatus;
  trend: ControlTowerTrendDirection;
  oee: number;
};

export type ControlTowerInsightVm = {
  text: string;
};

export type ControlTowerVm = {
  kpis: {
    oee: number;
    output: number;
    downtime: number;
    plants: number;
    atRisk: number;
  };
  plants: ControlTowerPlantVm[];
  priority: {
    name: string;
    oee: number;
    issue: string;
    impact: number;
  };
  ranking: ControlTowerRankingVm[];
  insights: ControlTowerInsightVm[];
};

const CONTROL_TOWER_VM: ControlTowerVm = {
  kpis: {
    oee: 78.2,
    output: 72450,
    downtime: 12.4,
    plants: 7,
    atRisk: 2,
  },

  plants: [
    {
      name: "Ningbo",
      oee: 85.1,
      status: "stable",
      x: 41,
      y: 20,
    },
    {
      name: "Wuxi",
      oee: 83.4,
      status: "stable",
      x: 39,
      y: 45,
    },
    {
      name: "Hefei",
      oee: 80.2,
      status: "watch",
      x: 44,
      y: 25,
    },
    {
      name: "Chongqing",
      oee: 77.3,
      status: "watch",
      x: 24,
      y: 35,
    },
    {
      name: "Chonburi",
      oee: 79.0,
      status: "watch",
      x: 36,
      y: 56,
    },
    {
      name: "Hai Phong",
      oee: 70.1,
      status: "attention",
      x: 57,
      y: 41,
      issue: "High downtime",
    },
    {
      name: "Johor",
      oee: 72.4,
      status: "attention",
      x: 41,
      y: 66,
      issue: "Testing bottleneck",
    },
  ],

  priority: {
    name: "Johor",
    oee: 72.4,
    issue: "Testing bottleneck limiting output",
    impact: -1300,
  },

  ranking: [
    {
      name: "Ningbo",
      status: "stable",
      trend: "up",
      oee: 85.1,
    },
    {
      name: "Wuxi",
      status: "stable",
      trend: "up",
      oee: 83.4,
    },
    {
      name: "Hefei",
      status: "watch",
      trend: "flat",
      oee: 80.2,
    },
    {
      name: "Chonburi",
      status: "watch",
      trend: "flat",
      oee: 79.0,
    },
    {
      name: "Chongqing",
      status: "watch",
      trend: "flat",
      oee: 77.3,
    },
    {
      name: "Johor",
      status: "attention",
      trend: "down",
      oee: 72.4,
    },
    {
      name: "Hai Phong",
      status: "attention",
      trend: "down",
      oee: 70.1,
    },
  ],

  insights: [
    {
      text: "Johor: Primary constraint in network, reducing output by -1,300 units/day",
    },
    {
      text: "Hefei: Operational stability improving over last 2 weeks",
    },
    {
      text: "Ningbo: Sustained high performance, acting as network benchmark",
    },
  ],
};

export function useControlTowerVM(): ControlTowerVm {
  return CONTROL_TOWER_VM;
}