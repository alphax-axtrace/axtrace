export type OeeMetricLens = "quality" | "performance" | "availability";

export type OeeMetricTone = "default" | "good" | "warning" | "bad";

export type OeeMetric = {
  label: string;
  value: string;
  tone?: OeeMetricTone;
};

export type OeeMetricChildRow = {
  id: string;
  label: string;
  sublabel?: string;
  meta?: string;
  metrics: OeeMetric[];
  source?: Record<string, string>;
};

export type OeeMetricWorkCenterRow = {
  id: string;
  plantId: string;
  workCenterCode: string;
  workCenterName?: string;
  latestActivityTime?: string;
  metrics: OeeMetric[];
  children: OeeMetricChildRow[];
  source?: Record<string, string>;
};
