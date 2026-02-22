import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { ProgressBar } from "../ui/ProgressBar";
import type { TraceyReport } from "../types";

function toneFromLabel(label?: string) {
  const v = (label ?? "").toLowerCase();
  if (v.includes("high")) return "success";
  if (v.includes("medium") || v.includes("med")) return "neutral";
  if (v.includes("low")) return "neutral";
  return "neutral";
}

export function ConfidenceModelCard({
  model,
}: {
  model?: TraceyReport["confidenceModel"];
}) {
  if (!model) return null;

  const score = model.score ?? model.tcgiScore ?? 0;
  const label = model.confidenceLabel ?? "Confidence";

  return (
    <Card title="Decision Confidence Model">
      {/* =========================
         MOBILE VIEW (Ledger Tile)
         ========================= */}
      <div className="md:hidden space-y-3">
        <div
          className="rounded-xl border p-4 transition-all active:scale-[0.99]"
          style={{
            borderColor: "var(--ax-border-active)",
            background: "var(--ax-panel-2)",
            color: "var(--ax-text)",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">
                TCGI Score: {score}
              </div>
              <div className="text-xs mt-0.5" style={{ color: "var(--ax-muted)" }}>
                {model.sourceConsistency} • Evidence {model.evidenceDepth}
              </div>
            </div>

            <Badge tone={toneFromLabel(label)}>{label}</Badge>
          </div>

          <div className="mt-3">
            <ProgressBar value={score} />
          </div>

          <div className="text-xs mt-3 space-y-1" style={{ color: "var(--ax-muted)" }}>
            <div>Source Consistency: {model.sourceConsistency}</div>
            <div>Contradictions: {model.contradictions}</div>
            <div>Evidence Depth: {model.evidenceDepth}</div>
          </div>
        </div>
      </div>

      {/* =========================
         DESKTOP VIEW (Table – EvidenceLedger style)
         ========================= */}
      <div
        className="hidden md:block rounded-2xl border overflow-hidden mt-1"
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-panel-2)",
        }}
      >
        <div className="overflow-x-auto">
          <table className="min-w-[560px] w-full text-sm">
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
                <th className="text-left py-3 px-4 w-[140px]">Status</th>
              </tr>
            </thead>

            <tbody style={{ color: "var(--ax-text)" }}>
              <tr
                className="transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                style={{ borderTop: "1px solid var(--ax-border-active)" }}
              >
                <td className="py-3 px-4 font-semibold">TCGI Score</td>
                <td className="py-3 px-4">
                  <div className="max-w-[360px]">
                    <div className="mb-2 font-medium">{score}</div>
                    <ProgressBar value={score} />
                  </div>
                </td>
                <td className="py-3 px-4">
                  <Badge tone={toneFromLabel(label)}>{label}</Badge>
                </td>
              </tr>

              <tr
                className="transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                style={{ borderTop: "1px solid var(--ax-border-active)" }}
              >
                <td className="py-3 px-4 font-semibold">Source Consistency</td>
                <td className="py-3 px-4">{model.sourceConsistency}</td>
                <td className="py-3 px-4" />
              </tr>

              <tr
                className="transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                style={{ borderTop: "1px solid var(--ax-border-active)" }}
              >
                <td className="py-3 px-4 font-semibold">Contradictions</td>
                <td className="py-3 px-4">{model.contradictions}</td>
                <td className="py-3 px-4" />
              </tr>

              <tr
                className="transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                style={{ borderTop: "1px solid var(--ax-border-active)" }}
              >
                <td className="py-3 px-4 font-semibold">Evidence Depth</td>
                <td className="py-3 px-4">{model.evidenceDepth}</td>
                <td className="py-3 px-4" />
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-2 text-xs" style={{ color: "var(--ax-muted)" }}>
        Confidence derived from structured evidence coverage, citation quality, and logical consistency.
      </div>
    </Card>
  );
}