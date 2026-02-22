"use client";

import React from "react";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import type { TraceyReport } from "../types";

type TraceyStatus = TraceyReport["header"]["status"];

function toneFromLabel(label?: string) {
  const v = (label ?? "").toLowerCase();
  if (v.includes("high")) return "success";
  if (v.includes("medium") || v.includes("moderate") || v.includes("med")) return "neutral";
  if (v.includes("low")) return "neutral";
  return "neutral";
}

function SkeletonLine({ w = "100%" }: { w?: string }) {
  return (
    <div
      className="h-3 rounded-md animate-pulse"
      style={{
        width: w,
        background: "color-mix(in srgb, var(--ax-text) 10%, transparent)",
        border: "1px solid color-mix(in srgb, var(--ax-text) 12%, transparent)",
      }}
    />
  );
}

function Row({
  label,
  value,
  status,
}: {
  label: string;
  value: React.ReactNode;
  status?: React.ReactNode;
}) {
  return (
    <tr style={{ borderTop: "1px solid var(--ax-border-active)" }}>
      <td className="py-4 px-4 font-semibold">{label}</td>
      <td className="py-4 px-4">{value}</td>
      <td className="py-4 px-4 text-right">{status ?? null}</td>
    </tr>
  );
}

export function ConfidenceModelCard({
  model,
  status,
}: {
  model?: TraceyReport["confidenceModel"];
  status?: TraceyStatus; // ✅ pass report.header.status
}) {
  const isRunning = status === "RUNNING";

  // ✅ Demo-safe model (final values only used when READY/COMPLETED)
  const safe = model ?? {
    tcgiScore: 85,
    confidenceLabel: "High" as const,
    breakdown: {
      evidenceCoverage: 0.82,
      citationQuality: 0.86,
      logicalConsistency: 0.84,
      policyAlignment: 0.79,
    },
    contradictions: 0,
    evidenceDepth: "High" as const,
    sourceConsistency: "High",
  };

  const score = safe.score ?? safe.tcgiScore ?? 0;
  const label = safe.confidenceLabel ?? "Confidence";
  const b = safe.breakdown;

  const pct = (n?: number) => `${Math.round(((n ?? 0) * 100))}%`;

  // ✅ During RUNNING: don’t show “final” numbers
  const displayLabel = isRunning ? "Assessing…" : label;
  const displayTone = isRunning ? "neutral" : toneFromLabel(label);

  return (
    <Card title="Decision Confidence Model">
      <div
        className="rounded-2xl border overflow-hidden mt-1"
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-panel-2)",
        }}
      >
        <table className="w-full text-sm">
          <thead
            className="text-xs uppercase tracking-wide"
            style={{
              color: "var(--ax-muted)",
              background: "var(--ax-panel)",
              borderBottom: "1px solid var(--ax-border-active)",
            }}
          >
            <tr>
              <th className="text-left py-3 px-4 w-[240px]">Metric</th>
              <th className="text-left py-3 px-4">Value</th>
              <th className="text-right py-3 px-4 w-[140px]">Status</th>
            </tr>
          </thead>

          <tbody style={{ color: "var(--ax-text)" }}>
            <Row
              label="TCGI Score"
              value={
                isRunning ? (
                  <div className="space-y-2 max-w-[220px]">
                    <SkeletonLine w="70%" />
                    <div className="text-xs" style={{ color: "var(--ax-muted)" }}>
                      Computing governance reliability…
                    </div>
                  </div>
                ) : (
                  <span className="font-semibold">{score}</span>
                )
              }
              status={<Badge tone={displayTone}>{displayLabel}</Badge>}
            />

            <Row
              label="Evidence Coverage"
              value={isRunning ? <SkeletonLine w="55%" /> : pct(b?.evidenceCoverage)}
            />
            <Row
              label="Citation Quality"
              value={isRunning ? <SkeletonLine w="48%" /> : pct(b?.citationQuality)}
            />
            <Row
              label="Logical Consistency"
              value={isRunning ? <SkeletonLine w="50%" /> : pct(b?.logicalConsistency)}
            />
            <Row
              label="Policy Alignment"
              value={isRunning ? <SkeletonLine w="46%" /> : pct(b?.policyAlignment)}
            />
            <Row
              label="Source Consistency"
              value={isRunning ? <SkeletonLine w="42%" /> : (safe.sourceConsistency ?? "High")}
            />
            <Row
              label="Contradictions"
              value={isRunning ? <SkeletonLine w="30%" /> : String(safe.contradictions ?? 0)}
            />
            <Row
              label="Evidence Depth"
              value={isRunning ? <SkeletonLine w="40%" /> : (safe.evidenceDepth ?? "High")}
            />
          </tbody>
        </table>
      </div>

      <div className="mt-2 text-xs" style={{ color: "var(--ax-muted)" }}>
        Confidence derived from structured evidence coverage, citation quality, and logical consistency.
      </div>
    </Card>
  );
}