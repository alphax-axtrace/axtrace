import React, { useState } from "react";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import type { TraceyReport } from "../types";

/* =========================
   Helpers
   ========================= */

function isPlaceholderText(v?: string | null) {
  if (!v) return true;
  const s = v.trim();
  if (!s) return true;
  return /execution in progress|please wait|generating|compiles evidence|running|executing/i.test(
    s
  );
}

function Skeleton({ lines = 2 }: { lines?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-3 rounded-md animate-pulse"
          style={{
            background: "color-mix(in srgb, var(--ax-text) 10%, transparent)",
            border: "1px solid color-mix(in srgb, var(--ax-text) 12%, transparent)",
          }}
        />
      ))}
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide"
      style={{
        background: "color-mix(in srgb, var(--ax-text) 6%, transparent)",
        border: "1px solid var(--ax-border-active)",
        color: "var(--ax-text)",
      }}
    >
      {children}
    </span>
  );
}

function MiniMetric({
  label,
  value,
  right,
}: {
  label: string;
  value: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div
      className="rounded-2xl border px-4 py-3 min-w-0"
      style={{
        borderColor: "var(--ax-border-active)",
        background: "var(--ax-panel-2)",
      }}
    >
      <div className="text-[11px] uppercase tracking-wide" style={{ color: "var(--ax-muted)" }}>
        {label}
      </div>

      <div className="mt-1 flex items-center justify-between gap-3 min-w-0">
        <div className="text-sm font-semibold truncate min-w-0">{value}</div>
        {right}
      </div>
    </div>
  );
}

function Row({
  label,
  children,
  emphasize,
}: {
  label: string;
  children: React.ReactNode;
  emphasize?: boolean;
}) {
  return (
    <div className="flex gap-3 px-5 py-4" style={{ borderTop: "1px solid var(--ax-border-active)" }}>
      <div className="shrink-0 w-[120px]">
        <Pill>{label}</Pill>
      </div>

      <div className="min-w-0 flex-1">
        <div
          className={[
            "text-sm leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]",
            emphasize ? "font-semibold" : "",
          ].join(" ")}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function ExpandableText({ text, clampLines = 3 }: { text: string; clampLines?: number }) {
  const [expanded, setExpanded] = useState(false);
  const tooLong = text.trim().length > 220;

  return (
    <div className="space-y-2">
      <div
        style={
          expanded
            ? undefined
            : ({
                display: "-webkit-box",
                WebkitLineClamp: clampLines,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              } as React.CSSProperties)
        }
      >
        {text}
      </div>

      {tooLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-xs font-semibold"
          style={{ color: "var(--ax-link, var(--ax-text))", opacity: 0.9 }}
        >
          {expanded ? "Show less ▲" : "Show more ▼"}
        </button>
      )}
    </div>
  );
}

/* =========================
   Types
   ========================= */

type DecisionBrief = TraceyReport["decisionBrief"];
type TraceyStatus = TraceyReport["header"]["status"];

/* =========================
   Component
   ========================= */

export function DecisionBriefCard({
  brief,
  status,
}: {
  brief?: DecisionBrief;
  status?: TraceyStatus;
}) {
  const safeBrief: DecisionBrief = brief ?? {
    decisionContext: "",
    keyDetermination: "",
    riskWithoutTraceability: { level: "High", note: "" },
    recommendedAction: "",
  };

  const isRunning = status === "RUNNING";

  const context = safeBrief.decisionContext ?? "";
  const determination = safeBrief.keyDetermination ?? "";
  const riskNote = safeBrief.riskWithoutTraceability?.note ?? "";
  const action = safeBrief.recommendedAction ?? "";

  const rawRiskLevel = safeBrief.riskWithoutTraceability?.level ?? "High";
  const displayRisk = isRunning ? "Assessing…" : rawRiskLevel;

  const badgeTone =
    displayRisk === "High" ? "neutral" : displayRisk === "Assessing…" ? "neutral" : "success";

  const actionSummary = isRunning
    ? "Assessing next action…"
    : !isPlaceholderText(action)
    ? action
    : "Generating recommendation + evidence trail…";

  const showOr = (v: string, fallback: React.ReactNode) =>
    isPlaceholderText(v) ? fallback : v;

  if (!brief) {
    return (
      <Card title="Traceable Decision Brief">
        <div className="p-6">
          <Skeleton lines={4} />
        </div>
      </Card>
    );
  }

  return (
    <Card title="Traceable Decision Brief">
      {/* Executive strip */}
      <div className="mt-1 grid grid-cols-1 md:grid-cols-3 gap-2">
        <MiniMetric label="Objective" value="Make AI decisions audit-proof" />

        <MiniMetric
          label="Risk Without Traceability"
          value={displayRisk}
          right={<Badge tone={badgeTone}>{displayRisk}</Badge>}
        />

        <MiniMetric label="Next Action" value={<span className="block truncate">{actionSummary}</span>} />
      </div>

      {/* Body */}
      <div
        className="mt-3 rounded-2xl border overflow-x-hidden overflow-y-visible"
        style={{
          borderColor: "var(--ax-border-active)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--ax-text) 6%, transparent), transparent)",
        }}
      >
        <div
          className="px-5 py-3"
          style={{
            background: "var(--ax-panel)",
            borderBottom: "1px solid var(--ax-border-active)",
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">Executive Brief</div>
              <div className="text-xs mt-0.5" style={{ color: "var(--ax-muted)" }}>
                What happened • Why it matters • What to do next
              </div>
            </div>

            <div className="text-xs" style={{ color: "var(--ax-muted)" }}>
              TRACEY™
            </div>
          </div>
        </div>

        {/* ✅ RUNNING overrides content to avoid “static while executing” */}
        <Row label="Context">
          {isRunning ? <Skeleton lines={2} /> : showOr(context, <Skeleton lines={1} />)}
        </Row>

        <Row label="Determination">
          {isRunning ? (
            <Skeleton lines={4} />
          ) : isPlaceholderText(determination) ? (
            <Skeleton lines={3} />
          ) : (
            <ExpandableText text={determination} clampLines={3} />
          )}
        </Row>

        <Row label="Risk">
          <div className="mb-2">
            <Badge tone={badgeTone}>{displayRisk}</Badge>
          </div>
          {isRunning ? <Skeleton lines={2} /> : showOr(riskNote, <Skeleton lines={2} />)}
        </Row>

        <Row label="Action" emphasize>
          {isRunning ? <Skeleton lines={1} /> : showOr(action, <Skeleton lines={1} />)}
        </Row>
      </div>

      <div className="mt-2 text-xs" style={{ color: "var(--ax-muted)" }}>
        Structured decision summary for governance review and executive clarity.
      </div>
    </Card>
  );
}