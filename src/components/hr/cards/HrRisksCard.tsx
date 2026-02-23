// src/components/hr/cards/HrRisksCard.tsx
"use client";

import { Card } from "@/components/tracey/ui/Card";
import { Badge } from "@/components/tracey/ui/Badge";
import type { HrRisk } from "../types";

type BadgeTone = "neutral" | "success" | "warning" | "danger";

function tone(level: HrRisk["level"]): BadgeTone {
  if (level === "high") return "danger";
  if (level === "medium") return "warning";
  return "neutral";
}

export default function HrRisksCard({ risks }: { risks?: HrRisk[] }) {
  if (!risks?.length) return null;

  return (
    <Card title="Risks & Controls" className="p-3 sm:p-4 space-y-3">
      <div className="space-y-2">
        {risks.map((r, idx) => (
          <div
            key={`${r.title}-${idx}`}
            className="rounded-lg border border-[color-mix(in_srgb,var(--ax-text)_12%,transparent)] p-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="font-medium">{r.title}</div>
              <Badge tone={tone(r.level)}>{r.level.toUpperCase()}</Badge>
            </div>

            {r.detail ? (
              <div className="mt-2 text-sm opacity-90">{r.detail}</div>
            ) : null}

            {r.mitigation ? (
              <div className="mt-2 text-sm">
                <span className="text-xs opacity-70">Mitigation: </span>
                <span className="opacity-90">{r.mitigation}</span>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  );
}