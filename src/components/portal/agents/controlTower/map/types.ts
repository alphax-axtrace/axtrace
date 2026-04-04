export type TrendDirection = "up" | "down" | "flat";
export type PlantStatus = "stable" | "watch" | "attention";
export type ViewMode = "overview" | "attention";

export type PlantVm = {
  name: string;
  oee: number;
  status: PlantStatus;
  x: number;
  y: number;
  issue?: string;
};

export type LabelPlacement = {
  dx: number;
  dy: number;
  width: number;
  issueOnMobile?: boolean;
};