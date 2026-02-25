"use client";

import { Card } from "@/components/tracey/ui/Card";
import type { ArSection } from "../../types";

type Props = {
  ar: ArSection;
};

function barForCount(bucket: string) {
  if (bucket === "Current") return "█████████";
  return "-----------";
}

function barForAmount(bucket: string) {
  if (bucket === "61–90") return "██████████";
  if (bucket === "Current") return "█████████";
  if (bucket === "31–60") return "█████";
  return "-----------";
}

export default function ArAgingChartsCard({ ar }: Props) {
  if (!ar.aging || ar.aging.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      <Card title="AR Aging Distribution (Invoice Count)" className="p-3">
        <div className="space-y-1 text-sm font-mono">
          {ar.aging.map((a) => (
            <div key={a.bucket} className="flex gap-2 items-center">
              <div className="w-28 opacity-80">{a.bucket}</div>
              <div className="flex-1">
                <span className="opacity-90">{barForCount(a.bucket)}</span>
                <span className="opacity-70 ml-2">{a.count}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Amount at Risk by Aging Bucket (OPEN)" className="p-3">
        <div className="space-y-1 text-sm font-mono">
          {ar.aging.map((a) => (
            <div key={a.bucket} className="flex gap-2 items-center">
              <div className="w-28 opacity-80">{a.bucket}</div>
              <div className="flex-1">
                <span className="opacity-90">{barForAmount(a.bucket)}</span>
                <span className="opacity-70 ml-2">
                  {Math.round(a.amount_open).toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="text-xs opacity-60 mt-2">Unit: {ar.summary.currency}</div>
      </Card>
    </div>
  );
}