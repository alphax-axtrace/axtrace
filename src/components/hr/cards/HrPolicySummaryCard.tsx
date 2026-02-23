// src/components/hr/cards/HrPolicySummaryCard.tsx
"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Card } from "@/components/tracey/ui/Card";
import { Badge } from "@/components/tracey/ui/Badge";

function splitLines(s?: string) {
  if (!s) return [];
  return s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function stripBulletPrefix(line: string) {
  return line.replace(/^[-*•]\s+/, "").trim();
}

function looksLikeList(s?: string) {
  if (!s) return false;
  const lines = splitLines(s);
  if (lines.length < 2) return false;

  const bulletLike = lines.filter((l) => /^[-*•]\s+/.test(l)).length;
  const shortTopicLike = lines.filter((l) => l.length <= 60 && !l.includes(".")) // "Public Holiday Pay"
    .length;

  // treat as list if mostly bullets OR mostly short topics
  return bulletLike >= Math.ceil(lines.length * 0.5) || shortTopicLike >= Math.ceil(lines.length * 0.6);
}

function chipStyle(): React.CSSProperties {
  return {
    background: "color-mix(in srgb, var(--ax-bg) 92%, white)",
    border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
  };
}

export default function HrPolicySummaryCard({
  executiveSummary,
  policySummary,
}: {
  executiveSummary?: string;
  policySummary?: string;
}) {
  if (!executiveSummary && !policySummary) return null;

  const policyIsList = looksLikeList(policySummary);
  const policyLines = policyIsList ? splitLines(policySummary).map(stripBulletPrefix) : [];
  const policyCount = policyIsList ? policyLines.length : 0;

  return (
    <Card title="Decision Brief" className="p-3 sm:p-4 space-y-3">
      {/* ===============================
          Executive Summary (Hero Block)
          =============================== */}
      {executiveSummary ? (
        <div
          className="rounded-2xl border p-3 sm:p-4"
          style={{
            borderColor: "color-mix(in srgb, var(--ax-text) 12%, transparent)",
            background: "linear-gradient(180deg, color-mix(in srgb, var(--ax-bg) 88%, white) 0%, var(--ax-bg) 100%)",
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-semibold tracking-wide opacity-70">Executive Summary</div>
            <div className="flex items-center gap-2">
              <Badge tone="success">Policy-grounded</Badge>
            </div>
          </div>

          <div className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">
            {executiveSummary}
          </div>
        </div>
      ) : null}

      {/* ===============================
          Policy Summary (Different Visual)
          - If list-like => chips
          - else => markdown paragraph
          =============================== */}
      {policySummary ? (
        policyIsList ? (
          <div
            className="rounded-2xl border p-3 sm:p-4"
            style={{
              borderColor: "color-mix(in srgb, var(--ax-text) 12%, transparent)",
              background: "color-mix(in srgb, var(--ax-bg) 94%, white)",
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-semibold tracking-wide opacity-70">Sections Covered</div>
              <Badge tone="neutral">{policyCount ? `${policyCount} topics` : "Topics"}</Badge>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {policyLines.slice(0, 18).map((t, i) => (
                <span key={`${t}-${i}`} className="px-3 py-1.5 rounded-full text-xs font-semibold" style={chipStyle()}>
                  {t}
                </span>
              ))}

              {policyLines.length > 18 ? (
                <span className="px-3 py-1.5 rounded-full text-xs font-semibold" style={chipStyle()}>
                  +{policyLines.length - 18} more
                </span>
              ) : null}
            </div>

            <div className="mt-3 text-xs opacity-70">
              Structured topics for quick navigation.
            </div>
          </div>
        ) : (
          <div
            className="rounded-2xl border p-3 sm:p-4"
            style={{
              borderColor: "color-mix(in srgb, var(--ax-text) 12%, transparent)",
              background: "color-mix(in srgb, var(--ax-bg) 96%, white)",
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-semibold tracking-wide opacity-70">Policy Summary</div>
              <Badge tone="neutral">Condensed</Badge>
            </div>

            <div className="mt-2 prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{policySummary}</ReactMarkdown>
            </div>
          </div>
        )
      ) : null}
    </Card>
  );
}