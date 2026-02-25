"use client";

import { Card } from "@/components/tracey/ui/Card";
import type { FinanceChart } from "../../types";

type Props = {
  chart: FinanceChart;
};

export default function ApExceptionsChartCard({ chart }: Props) {
  if (!chart || !chart.rows || chart.rows.length === 0) return null;

  return (
    <Card title={chart.title} className="p-3">
      <div className="space-y-1 text-sm font-mono">
        {chart.rows.map((r, idx) => (
          <div
            key={`${r.label}-${idx}`}
            className="flex gap-2 items-center"
          >
            <div className="w-28 opacity-80">{r.label}</div>
            <div className="flex-1">
              <span className="opacity-90">
                {r.bar ?? "█".repeat(Math.min(10, Math.max(1, r.value)))}
              </span>
              <span className="opacity-70 ml-2">{r.value}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}