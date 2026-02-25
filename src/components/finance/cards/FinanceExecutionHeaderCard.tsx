"use client";

import { useMemo } from "react";
import { Card } from "@/components/tracey/ui/Card";
import { Badge } from "@/components/tracey/ui/Badge";
import type { FinanceReport, FinanceMode } from "../types";

function clampScore(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export default function FinanceExecutionHeaderCard({
  report,
  tab,
  onTab,
}: {
  report: FinanceReport;
  tab: FinanceMode;
  onTab: (t: FinanceMode) => void;
}) {
  const score = clampScore(report.fgi?.score ?? 0);
  const titleText = report.title ?? "Finance Control Tower";

  const tabs: Array<{ key: FinanceMode; label: string }> = useMemo(
    () => [
      { key: "ar", label: "AR" },
      { key: "ap", label: "AP" },
    ],
    []
  );

  return (
    <Card title={titleText} className="p-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="text-xs opacity-70">Financial Governance Index</div>
        <Badge>
          FGI™ {score} — {report.fgi.level} Confidence
        </Badge>
      </div>

      {report.fgi?.rationale?.length ? (
        <div className="mt-2 text-sm opacity-80">
          <div className="text-xs font-semibold opacity-70">Why this score</div>
          <ul className="mt-1 space-y-1">
            {report.fgi.rationale.slice(0, 3).map((r, idx) => (
              <li key={idx}>• {r}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-3 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => onTab(t.key)}
            className="px-3 py-1.5 rounded-md text-sm"
            style={{
              background:
                tab === t.key
                  ? "color-mix(in srgb, var(--ax-text) 12%, transparent)"
                  : "transparent",
              border: "1px solid color-mix(in srgb, var(--ax-text) 12%, transparent)",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
    </Card>
  );
}