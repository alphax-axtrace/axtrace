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
import { BarChartSpec } from "./types";

type Props = {
  charts: BarChartSpec[];
};

export default function ChartsBlock({ charts }: Props) {
  if (!charts.length) return null;

  return (
    <div className="mt-4 space-y-6">
      {charts.map((chart, idx) => (
        <div key={idx} className="rounded border p-3">
          <div className="mb-2 text-sm font-semibold">{chart.title}</div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart.data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey={chart.xKey} />
                <YAxis />
                <Tooltip />
                <Bar dataKey={chart.yKey} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ))}
    </div>
  );
}
