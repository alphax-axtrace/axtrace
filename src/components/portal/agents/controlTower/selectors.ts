import type { PlantVm, TrendDirection } from "./map/types";

export type RankingVm = {
  name: string;
  status: string;
  trend: TrendDirection;
};

export type InsightVm = {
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
  plants: PlantVm[];
  priority: {
    name: string;
    oee: number;
    issue: string;
    impact: number;
  };
  ranking: RankingVm[];
  insights: InsightVm[];
};

export function getAttentionPlants(plants: PlantVm[]): PlantVm[] {
  return plants
    .filter((plant) => plant.status === "attention")
    .sort((a, b) => a.oee - b.oee);
}

export function getPriorityPlant(vm: ControlTowerVm): PlantVm | null {
  return vm.plants.find((plant) => plant.name === vm.priority.name) ?? null;
}