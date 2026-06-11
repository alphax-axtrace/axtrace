export type OeeMetricLens = "quality" | "performance" | "availability";

export type OeeMetricChildRow = {
  id: string;
  label: string;
  sublabel?: string;
  meta?: string;
  metrics: Array<{
    label: string;
    value: string;
    tone?: "default" | "good" | "warning" | "bad";
  }>;
};

export type OeeMetricWorkCenterRow = {
  id: string;
  plantId: string;
  workCenterCode: string;
  workCenterName?: string;
  latestActivityTime?: string;
  metrics: Array<{
    label: string;
    value: string;
    tone?: "default" | "good" | "warning" | "bad";
  }>;
  children: OeeMetricChildRow[];
};
