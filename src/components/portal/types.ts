export type ChartDatum = {
  label: string;
  value: number;
};

export type BarChartSpec = {
  type: "bar";
  title: string;
  xKey: "label";
  yKey: "value";
  data: ChartDatum[];
};
