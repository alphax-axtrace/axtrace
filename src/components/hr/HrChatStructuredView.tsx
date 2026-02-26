/* ======================================================================
   src/components/hr/HrChatStructuredView.tsx
   HR Conversational "WOW" Renderer (NO cards) — Strict Types, ESLint-safe
   ✅ Uses your HrReport shape from src/components/hr/types.ts
   ✅ Backward compatible: all fields optional, safe fallbacks, supports rawText
   ✅ Progressive disclosure: Evidence & References in a slide-over drawer
   ✅ No `any`, no `unknown`, no "..."
   ====================================================================== */

"use client";

import React, { useMemo, useState } from "react";
import type { HrEntitlement, HrReference, HrReport, HrRisk } from "@/components/hr/types";

/* =========================================================
   View Model (strict)
   ========================================================= */

type EvidenceItem = {
  title: string;
  source?: string;
  note?: string;
  url?: string;
};

type MicroRow = {
  label: string;
  value: string;
  tone: "neutral" | "good" | "warn";
};

type BreakdownRow = {
  label: string;
  value: string;
};

type ViewModel = {
  headline: string;
  answer: string;

  confidencePct?: number; // 0..100

  microRows: MicroRow[];
  breakdown: BreakdownRow[];
  evidence: EvidenceItem[];
};

export default function HrChatStructuredView({
  report,
  className = "",
}: {
  report: HrReport;
  className?: string;
}) {
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const vm = useMemo<ViewModel>(() => normalizeReport(report), [report]);

  return (
    <>
      <div
        className={`w-full ${className}`}
        style={{ color: "color-mix(in srgb, var(--ax-text) 88%, transparent)" }}
      >
        {/* Answer-first bubble (NOT a series of cards) */}
        <div
          className="rounded-2xl px-4 py-3 md:px-5 md:py-4"
          style={{
            background: "color-mix(in srgb, var(--ax-panel-2) 82%, transparent)",
            border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
            boxShadow: "0 10px 30px color-mix(in srgb, var(--ax-text) 10%, transparent)",
          }}
        >
          {/* Headline */}
          <div
            className="text-sm md:text-[15px] font-semibold leading-snug"
            style={{ color: "color-mix(in srgb, var(--ax-text) 92%, transparent)" }}
          >
            {vm.headline}
          </div>

          {/* Answer */}
          <div
            className="mt-2 text-sm md:text-[15px] leading-relaxed whitespace-pre-wrap"
            style={{ color: "color-mix(in srgb, var(--ax-text) 86%, transparent)" }}
          >
            {vm.answer}
          </div>

          {/* Micro rows */}
          {vm.microRows.length > 0 ? (
            <div className="mt-3 space-y-2">
              {vm.microRows.map((r) => (
                <MicroLine key={`${r.label}:${r.value}`} row={r} />
              ))}
            </div>
          ) : null}

          {/* Breakdown table (lightweight, still not a card stack) */}
          {vm.breakdown.length > 0 ? (
            <div className="mt-4 overflow-hidden rounded-xl">
              <div
                className="grid grid-cols-12 gap-2 px-3 py-2 text-[11px] md:text-xs font-medium"
                style={{
                  background: "color-mix(in srgb, var(--ax-panel-1) 55%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
                }}
              >
                <div className="col-span-5">Item</div>
                <div className="col-span-7">Value</div>
              </div>

              <div
                style={{
                  border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
                  borderTop: "none",
                  background: "color-mix(in srgb, var(--ax-panel-2) 68%, transparent)",
                }}
              >
                {vm.breakdown.map((row, i) => (
                  <div
                    key={`${row.label}:${row.value}`}
                    className="grid grid-cols-12 gap-2 px-3 py-2 text-[11px] md:text-xs"
                    style={{
                      borderTop:
                        i === 0
                          ? "none"
                          : "1px solid color-mix(in srgb, var(--ax-text) 8%, transparent)",
                      color: "color-mix(in srgb, var(--ax-text) 82%, transparent)",
                    }}
                  >
                    <div className="col-span-5 truncate">{row.label}</div>
                    <div className="col-span-7 whitespace-pre-wrap">{row.value}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Footer actions */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {vm.evidence.length > 0 ? (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs md:text-sm font-medium"
                style={{
                  background: "color-mix(in srgb, var(--ax-accent) 14%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--ax-accent) 34%, transparent)",
                  color: "color-mix(in srgb, var(--ax-text) 92%, transparent)",
                }}
              >
                <span>Evidence & References</span>
                <span
                  className="rounded-lg px-2 py-0.5 text-[11px]"
                  style={{
                    background: "color-mix(in srgb, var(--ax-panel-1) 40%, transparent)",
                    border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
                    color: "color-mix(in srgb, var(--ax-text) 82%, transparent)",
                  }}
                >
                  {vm.evidence.length}
                </span>
              </button>
            ) : null}

            {typeof vm.confidencePct === "number" ? (
              <div
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs md:text-sm"
                style={{
                  background: "color-mix(in srgb, var(--ax-panel-1) 55%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
                  color: "color-mix(in srgb, var(--ax-text) 82%, transparent)",
                }}
                title="Model confidence (reported by HR agent)"
              >
                <span>Confidence</span>
                <span className="font-medium">{Math.round(vm.confidencePct)}%</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <EvidenceDrawer
        open={drawerOpen}
        items={vm.evidence}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}

/* =========================================================
   Micro line (inline, chat-native)
   ========================================================= */

function MicroLine({ row }: { row: MicroRow }) {
  const icon = row.tone === "good" ? "✓" : row.tone === "warn" ? "⚠️" : "ℹ️";

  const chipStyle: React.CSSProperties =
    row.tone === "warn"
      ? {
          background: "color-mix(in srgb, #f59e0b 14%, transparent)",
          border: "1px solid color-mix(in srgb, #f59e0b 30%, transparent)",
        }
      : row.tone === "good"
      ? {
          background: "color-mix(in srgb, var(--ax-accent) 14%, transparent)",
          border: "1px solid color-mix(in srgb, var(--ax-accent) 30%, transparent)",
        }
      : {
          background: "color-mix(in srgb, var(--ax-panel-1) 55%, transparent)",
          border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
        };

  return (
    <div className="flex items-start gap-2 text-xs md:text-sm">
      <span
        className="inline-flex h-5 w-5 items-center justify-center rounded-md border text-xs"
        style={{
          borderColor: "color-mix(in srgb, var(--ax-text) 14%, transparent)",
          background: "color-mix(in srgb, var(--ax-panel-2) 70%, transparent)",
          color: "color-mix(in srgb, var(--ax-text) 86%, transparent)",
        }}
        aria-hidden="true"
      >
        {icon}
      </span>

      <div className="min-w-0">
        <span
          className="inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-medium"
          style={chipStyle}
        >
          {row.label}
        </span>
        <span
          className="ml-2"
          style={{ color: "color-mix(in srgb, var(--ax-text) 78%, transparent)" }}
        >
          {row.value}
        </span>
      </div>
    </div>
  );
}

/* =========================================================
   Drawer
   ========================================================= */

function EvidenceDrawer({
  open,
  items,
  onClose,
}: {
  open: boolean;
  items: EvidenceItem[];
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000]">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close evidence drawer"
        className="absolute inset-0"
        onClick={onClose}
        style={{ background: "rgba(0,0,0,0.45)" }}
      />

      {/* Panel */}
      <div
        className="absolute right-0 top-0 h-full w-full max-w-[520px] overflow-hidden"
        style={{
          background: "color-mix(in srgb, var(--ax-panel-2) 96%, black 4%)",
          borderLeft: "1px solid color-mix(in srgb, var(--ax-text) 12%, transparent)",
          boxShadow: "-20px 0 60px rgba(0,0,0,0.35)",
        }}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-3 px-4 py-4"
          style={{
            borderBottom: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
          }}
        >
          <div className="min-w-0">
            <div
              className="text-sm md:text-base font-semibold"
              style={{ color: "color-mix(in srgb, var(--ax-text) 92%, transparent)" }}
            >
              Evidence & References
            </div>
            <div
              className="mt-0.5 text-xs md:text-sm"
              style={{ color: "color-mix(in srgb, var(--ax-text) 70%, transparent)" }}
            >
              {items.length} source{items.length === 1 ? "" : "s"}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-3 py-2 text-xs md:text-sm font-medium"
            style={{
              background: "color-mix(in srgb, var(--ax-panel-1) 55%, transparent)",
              border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
              color: "color-mix(in srgb, var(--ax-text) 82%, transparent)",
            }}
          >
            Close
          </button>
        </div>

        {/* Body */}
        <div className="h-[calc(100%-64px)] overflow-y-auto px-4 pb-6 pt-3">
          {items.length > 0 ? (
            <div className="space-y-3">
              {items.map((it) => (
                <EvidenceRow key={`${it.title}:${it.source || ""}:${it.url || ""}`} item={it} />
              ))}
            </div>
          ) : (
            <div
              className="text-sm"
              style={{ color: "color-mix(in srgb, var(--ax-text) 76%, transparent)" }}
            >
              No references were provided.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EvidenceRow({ item }: { item: EvidenceItem }) {
  const hasUrl = Boolean(item.url && item.url.trim().length > 0);

  return (
    <div
      className="rounded-2xl px-4 py-3"
      style={{
        background: "color-mix(in srgb, var(--ax-panel-1) 48%, transparent)",
        border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className="text-sm font-semibold"
            style={{ color: "color-mix(in srgb, var(--ax-text) 92%, transparent)" }}
          >
            {item.title}
          </div>

          {item.source ? (
            <div
              className="mt-0.5 text-xs"
              style={{ color: "color-mix(in srgb, var(--ax-text) 72%, transparent)" }}
            >
              {item.source}
            </div>
          ) : null}
        </div>

        {hasUrl ? (
          <button
            type="button"
            className="shrink-0 rounded-xl px-3 py-2 text-xs font-medium"
            style={{
              background: "color-mix(in srgb, var(--ax-accent) 14%, transparent)",
              border: "1px solid color-mix(in srgb, var(--ax-accent) 34%, transparent)",
              color: "color-mix(in srgb, var(--ax-text) 90%, transparent)",
            }}
            onClick={() => {
              window.open(item.url as string, "_blank", "noopener,noreferrer");
            }}
          >
            Open
          </button>
        ) : null}
      </div>

      {item.note ? (
        <div
          className="mt-2 text-xs md:text-sm leading-relaxed whitespace-pre-wrap"
          style={{ color: "color-mix(in srgb, var(--ax-text) 80%, transparent)" }}
        >
          {item.note}
        </div>
      ) : null}
    </div>
  );
}

/* =========================================================
   Normalizer (strict, backward compatible with optional fields)
   ========================================================= */

function normalizeReport(report: HrReport): ViewModel {
  const headline = buildHeadline(report);

  const answer = buildAnswer(report);

  const confidencePct = normalizeConfidence(report.confidence);

  const microRows = buildMicroRows(report);

  const breakdown = buildBreakdown(report.entitlements);

  const evidence = buildEvidence(report.references);

  return {
    headline,
    answer,
    confidencePct,
    microRows,
    breakdown,
    evidence,
  };
}

function buildHeadline(report: HrReport): string {
  const a = report.audience;
  const who =
    a === "employee"
      ? "Employee"
      : a === "manager"
      ? "Manager"
      : a === "hr"
      ? "HR"
      : a === "legal"
      ? "Legal"
      : "General";

  const status = report.statusLabel && report.statusLabel.trim().length > 0 ? ` · ${report.statusLabel}` : "";

  return `HR Copilot · ${who}${status}`;
}

function buildAnswer(report: HrReport): string {
  const exec = report.executiveSummary && report.executiveSummary.trim().length > 0 ? report.executiveSummary.trim() : "";
  const policy = report.policySummary && report.policySummary.trim().length > 0 ? report.policySummary.trim() : "";
  const raw = report.rawText && report.rawText.trim().length > 0 ? report.rawText.trim() : "";

  if (exec && policy) return `${exec}\n\n${policy}`;
  if (exec) return exec;
  if (policy) return policy;
  if (raw) return raw;

  return "I can help with HR policy and entitlements. Ask a question like “How many days annual leave am I entitled to?”";
}

function normalizeConfidence(v: number | undefined): number | undefined {
  if (typeof v !== "number") return undefined;
  if (!Number.isFinite(v)) return undefined;
  if (v < 0) return 0;
  if (v > 100) return 100;
  return v;
}

function buildMicroRows(report: HrReport): MicroRow[] {
  const rows: MicroRow[] = [];

  const topEnt = pickTopEntitlement(report.entitlements);
  if (topEnt) {
    rows.push({
      label: "Entitlement",
      value: formatEntitlementLine(topEnt),
      tone: "good",
    });
  }

  const topRisk = pickTopRisk(report.risks);
  if (topRisk) {
    rows.push({
      label: `Risk (${topRisk.level})`,
      value: topRisk.detail && topRisk.detail.trim().length > 0 ? topRisk.detail.trim() : topRisk.title,
      tone: topRisk.level === "high" ? "warn" : "neutral",
    });
  }

  const next = pickFirstAction(report.actionItems);
  if (next) {
    rows.push({
      label: "Next step",
      value: next,
      tone: "neutral",
    });
  }

  return rows;
}

function buildBreakdown(entitlements: HrEntitlement[] | undefined): BreakdownRow[] {
  if (!entitlements || entitlements.length === 0) return [];

  const top = entitlements[0];
  const rows: BreakdownRow[] = [];

  if (top.rule && top.rule.trim().length > 0) {
    rows.push({ label: "Rule", value: top.rule.trim() });
  }
  if (top.eligibility && top.eligibility.trim().length > 0) {
    rows.push({ label: "Eligibility", value: top.eligibility.trim() });
  }
  if (top.calculation && top.calculation.trim().length > 0) {
    rows.push({ label: "Calculation", value: top.calculation.trim() });
  }
  if (top.caveats && top.caveats.trim().length > 0) {
    rows.push({ label: "Caveats", value: top.caveats.trim() });
  }

  return rows;
}

function buildEvidence(refs: HrReference[] | undefined): EvidenceItem[] {
  if (!refs || refs.length === 0) return [];

  return refs
    .map((r): EvidenceItem | null => {
      const title = r.title && r.title.trim().length > 0 ? r.title.trim() : "";
      const source = r.source && r.source.trim().length > 0 ? r.source.trim() : undefined;
      const note = r.note && r.note.trim().length > 0 ? r.note.trim() : undefined;

      const url = r.url && r.url.trim().length > 0 && isHttpUrl(r.url.trim()) ? r.url.trim() : undefined;

      if (!title && !source && !note && !url) return null;

      return {
        title: title || source || "Reference",
        source,
        note,
        url,
      };
    })
    .filter((x): x is EvidenceItem => x !== null);
}

function pickTopEntitlement(entitlements: HrEntitlement[] | undefined): HrEntitlement | null {
  if (!entitlements || entitlements.length === 0) return null;
  return entitlements[0];
}

function pickTopRisk(risks: HrRisk[] | undefined): HrRisk | null {
  if (!risks || risks.length === 0) return null;

  const score = (lvl: HrRisk["level"]): number => (lvl === "high" ? 3 : lvl === "medium" ? 2 : 1);

  let best = risks[0];
  for (let i = 1; i < risks.length; i += 1) {
    const r = risks[i];
    if (score(r.level) > score(best.level)) best = r;
  }
  return best;
}

function pickFirstAction(items: string[] | undefined): string | null {
  if (!items || items.length === 0) return null;
  for (const s of items) {
    if (s && s.trim().length > 0) return s.trim();
  }
  return null;
}

function formatEntitlementLine(e: HrEntitlement): string {
  const name = e.name && e.name.trim().length > 0 ? e.name.trim() : "Entitlement";
  const calc = e.calculation && e.calculation.trim().length > 0 ? e.calculation.trim() : "";
  const elig = e.eligibility && e.eligibility.trim().length > 0 ? e.eligibility.trim() : "";

  if (calc && elig) return `${name}: ${calc} (Eligibility: ${elig})`;
  if (calc) return `${name}: ${calc}`;
  if (elig) return `${name}: Eligibility: ${elig}`;
  return name;
}

function isHttpUrl(u: string): boolean {
  return /^https?:\/\/\S+$/i.test(u);
}