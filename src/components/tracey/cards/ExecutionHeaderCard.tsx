"use client";

import { useMemo } from "react";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { ProgressBar } from "../ui/ProgressBar";
import type { TraceyReport } from "../types";

type Variant = "classic" | "workspace";

function clamp01(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function clamp100(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

function scoreLabel(score: number) {
  if (score >= 85) return "High Confidence";
  if (score >= 70) return "Medium Confidence";
  return "Low Confidence";
}

function statusTone(status?: string) {
  const s = (status ?? "").toLowerCase();
  if (s.includes("complete")) return "success";
  if (s.includes("error") || s.includes("fail")) return "danger";
  if (s.includes("think") || s.includes("run")) return "neutral";
  return "neutral";
}

function normalizeStatus(status?: string) {
  const s = (status ?? "").toUpperCase();
  if (s.includes("THINK") || s.includes("RUN")) return "RUNNING";
  if (s.includes("COMP")) return "COMPLETED";
  if (s.includes("ERR") || s.includes("FAIL")) return "FAILED";
  if (s === "ERROR") return "FAILED";
  return (s as "READY" | "RUNNING" | "COMPLETED" | "FAILED") || "READY";
}

// Small helper: when RUNNING, show a shimmering indeterminate bar
function IndeterminateBar() {
  return (
    <div
      className="ax-indeterminate h-2 rounded-full overflow-hidden border"
      style={{
        borderColor: "var(--ax-border-active)",
        background: "color-mix(in oklab, var(--ax-panel-2) 70%, transparent)",
      }}
      aria-label="Running"
      role="progressbar"
    >
      <div className="ax-indeterminate__fill" />
      <style jsx global>{`
        .ax-indeterminate__fill {
          height: 100%;
          width: 38%;
          border-radius: 999px;
          background: linear-gradient(
            90deg,
            transparent 0%,
            color-mix(in oklab, var(--ax-accent) 60%, white) 50%,
            transparent 100%
          );
          transform: translateX(-120%);
          animation: axIndet 1.05s ease-in-out infinite;
        }
        @keyframes axIndet {
          0% {
            transform: translateX(-120%);
            opacity: 0.65;
          }
          50% {
            opacity: 1;
          }
          100% {
            transform: translateX(280%);
            opacity: 0.65;
          }
        }
      `}</style>
    </div>
  );
}

export function ExecutionHeaderCard({
  header,
  variant = "classic",
  promptOverride,
  statusOverride,

  // ✅ NEW: pass confidenceModel.tcgiScore here (0–100)
  tcgiScoreOverride,
}: {
  header: TraceyReport["header"];
  variant?: Variant;
  promptOverride?: string;
  statusOverride?: string;
  tcgiScoreOverride?: number; // ✅ 0..100
}) {
  const statusText = useMemo(
    () => normalizeStatus(statusOverride ?? header?.status ?? "READY"),
    [statusOverride, header?.status]
  );

  // ✅ HERO SCORE SOURCE OF TRUTH:
  // 1) tcgiScoreOverride (0..100) from confidenceModel
  // 2) fallback: header.confidence (0..1) if override not provided
  const finalScore = useMemo(() => {
    if (typeof tcgiScoreOverride === "number" && Number.isFinite(tcgiScoreOverride)) {
      return Math.round(clamp100(tcgiScoreOverride));
    }
    const conf01 = clamp01(Number(header?.confidence ?? 0));
    return Math.round(conf01 * 100);
  }, [tcgiScoreOverride, header?.confidence]);

  const confLabel = useMemo(() => scoreLabel(finalScore), [finalScore]);

  const promptLine = useMemo(() => {
    const raw = (promptOverride ?? header?.userPrompt ?? header?.query ?? "").trim();
    if (!raw) return "—";
    return raw.length > 140 ? `${raw.slice(0, 140)}…` : raw;
  }, [promptOverride, header?.userPrompt, header?.query]);

  const evidenceCount = header?.evidenceCount ?? 0;

  const signals = useMemo(
    () => [
      { k: "Evidence", v: evidenceCount ? `${evidenceCount} items` : "—" },
      { k: "Policy", v: finalScore >= 80 ? "Aligned" : finalScore >= 70 ? "Review" : "At risk" },
      { k: "Logic", v: finalScore >= 80 ? "Consistent" : finalScore >= 70 ? "Mostly" : "Unclear" },
    ],
    [evidenceCount, finalScore]
  );

  const isRunning = statusText === "RUNNING";
  const isFailed = statusText === "FAILED";

  const displayScoreText = isRunning ? "—" : String(finalScore);
  const displayLabel = isRunning ? "Executing…" : confLabel;

  const Hero = (
    <div
      className="rounded-2xl border px-4 py-3 md:px-5 md:py-4"
      style={{
        borderColor: "var(--ax-border-active)",
        background: "linear-gradient(180deg, var(--ax-panel) 0%, var(--ax-panel-2) 100%)",
        color: "var(--ax-text)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wide" style={{ color: "var(--ax-muted)" }}>
            User question
          </div>

          <div className="mt-1 text-sm font-semibold leading-snug break-words">
            {promptLine}
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            {signals.map((s) => (
              <div
                key={s.k}
                className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1"
                style={{
                  borderColor: "var(--ax-border-active)",
                  background: "var(--ax-panel)",
                }}
              >
                <span className="text-[11px] font-semibold" style={{ color: "var(--ax-text)" }}>
                  {s.k}
                </span>
                <span className="text-[11px]" style={{ color: "var(--ax-muted)" }}>
                  {s.v}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <Badge tone={statusTone(statusText)}>{statusText}</Badge>
        </div>
      </div>

      <div className="mt-3 flex flex-col md:flex-row md:items-end md:justify-between gap-3 md:gap-4">
        <div className="flex items-end gap-3">
          <div
            className="text-4xl md:text-5xl font-semibold leading-none tabular-nums"
            style={{ letterSpacing: "-0.02em" }}
          >
            {displayScoreText}
          </div>
          <div className="pb-1">
            <div className="text-sm font-semibold">
              {isFailed ? "Execution Failed" : displayLabel}
            </div>
            <div className="text-[11px]" style={{ color: "var(--ax-muted)" }}>
              Composite governance reliability score
            </div>
          </div>
        </div>

        <div className="w-full md:w-[52%] md:max-w-[520px]">
          {isRunning ? (
            <>
              <IndeterminateBar />
              <div className="mt-1 flex justify-between text-[11px]" style={{ color: "var(--ax-muted)" }}>
                <span>Running</span>
                <span>—</span>
              </div>
            </>
          ) : (
            <>
              <ProgressBar value={finalScore} />
              <div className="mt-1 flex justify-between text-[11px]" style={{ color: "var(--ax-muted)" }}>
                <span>Low</span>
                <span>High</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (variant === "workspace") return Hero;
  return <Card title="TRACEY™ Trust Assessment">{Hero}</Card>;
}