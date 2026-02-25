"use client";

import { Card } from "@/components/tracey/ui/Card";
import type { ArSection } from "../../types";

type Props = {
  ar: ArSection;
};

export default function ArTopExposureCard({ ar }: Props) {
  if (!ar.top_exposure || ar.top_exposure.length === 0) return null;

  return (
    <Card
      title="Top Customer Exposure (OPEN Outstanding)"
      className="p-3"
    >
      <div className="space-y-2 text-sm">
        {ar.top_exposure.map((c, idx) => (
          <div
            key={`${c.customer}-${idx}`}
            className="flex items-center justify-between"
          >
            <div className="opacity-90">{c.customer}</div>
            <div className="font-mono opacity-90">
              {ar.summary.currency}{" "}
              {c.amount_open.toLocaleString(undefined, {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}