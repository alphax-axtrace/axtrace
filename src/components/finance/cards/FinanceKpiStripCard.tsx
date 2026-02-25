"use client";

import { Card } from "@/components/tracey/ui/Card";
import type { FinanceKpi } from "../types";

type Props = {
  kpis?: FinanceKpi[];
};

export default function FinanceKpiStripCard({ kpis }: Props) {
  if (!kpis || kpis.length === 0) return null;

  return (
    <Card title="Finance KPIs" className="p-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {kpis.map((k, idx) => (
          <div
            key={`${k.label}-${idx}`}
            className="rounded-lg p-2"
            style={{
              background: "color-mix(in srgb, var(--ax-text) 6%, transparent)",
              border:
                "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
            }}
          >
            <div className="text-xs opacity-70">{k.label}</div>
            <div className="text-sm font-semibold">{k.value}</div>
            {k.hint ? (
              <div className="text-xs opacity-70 mt-1">{k.hint}</div>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  );
}