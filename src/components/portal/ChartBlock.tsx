"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export type ChartSpec = {
  type: "bar";
  title: string;
  xKey: string;
  yKey: string;
  data: Array<Record<string, unknown>>;
};

export default function ChartBlock({ chart }: { chart: ChartSpec }) {
  if (!chart?.data?.length) return null;

  return (
    <div className="rounded border p-3">
      <div className="mb-2 text-sm font-semibold">{chart.title}</div>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart.data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={chart.xKey} tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey={chart.yKey} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
