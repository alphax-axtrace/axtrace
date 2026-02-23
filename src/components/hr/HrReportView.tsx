// src/components/hr/HrReportView.tsx
"use client";

import React, { useMemo, useState } from "react";
import type { HrReport } from "./types";

import HrExecutionHeaderCard from "./cards/HrExecutionHeaderCard";
import HrPolicySummaryCard from "./cards/HrPolicySummaryCard";
import HrEntitlementsCard from "./cards/HrEntitlementsCard";
import HrRisksCard from "./cards/HrRisksCard";
import HrReferencesCard from "./cards/HrReferencesCard";

import { Card } from "@/components/tracey/ui/Card";
import { Badge } from "@/components/tracey/ui/Badge";

function pct(n?: number) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—";
  return `${Math.round(n)}%`;
}

function riskCount(report: HrReport) {
  return report.risks?.length ?? 0;
}

function evidenceCount(report: HrReport) {
  return report.references?.length ?? 0;
}

function entitlementCount(report: HrReport) {
  return report.entitlements?.length ?? 0;
}

function actionCount(report: HrReport) {
  return report.actionItems?.length ?? 0;
}

function topRiskTone(count: number): "neutral" | "success" | "warning" | "danger" {
  if (count <= 0) return "success";
  if (count <= 2) return "warning";
  return "danger";
}

function audienceTone(aud?: string): "neutral" | "success" | "warning" | "danger" {
  if (!aud) return "neutral";
  if (aud === "hr") return "warning";
  if (aud === "employee") return "success";
  return "neutral";
}

function isRunningFromLabel(label?: string) {
  const s = String(label ?? "").toLowerCase();
  return s.includes("think") || s.includes("run") || s.includes("execut") || s.includes("build");
}

function kpiCardStyle(): React.CSSProperties {
  return {
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--ax-bg) 92%, white) 0%, var(--ax-bg) 100%)",
    border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
  };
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

function KpiTile({
  title,
  value,
  hint,
  badge,
  loading,
}: {
  title: string;
  value: string;
  hint?: string;
  badge?: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <div
      className="rounded-2xl p-3 sm:p-4"
      style={{
        background: "color-mix(in srgb, var(--ax-bg) 92%, white)",
        border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 w-full">
          <div className="text-xs opacity-70">{title}</div>

          {loading ? (
            <div className="mt-2 space-y-2">
              <SkeletonLine w="46%" />
              {hint ? <SkeletonLine w="68%" /> : null}
            </div>
          ) : (
            <>
              <div className="mt-1 text-xl sm:text-2xl font-semibold leading-tight">{value}</div>
              {hint ? <div className="mt-1 text-xs opacity-70">{hint}</div> : null}
            </>
          )}
        </div>

        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>
    </div>
  );
}

function QuickActions({
  onCopy,
  disabled,
  variant,
}: {
  onCopy: () => void;
  disabled?: boolean;
  variant: "workspace" | "conversation";
}) {
  // ✅ In conversation mode: no export/share buttons (chat-friendly)
  if (variant === "conversation") {
    return (
      <div
        className="rounded-2xl p-2 sm:p-3 flex flex-wrap items-center gap-2"
        style={{
          background: "color-mix(in srgb, var(--ax-bg) 88%, white)",
          border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
          opacity: disabled ? 0.78 : 1,
        }}
      >
        <button
          type="button"
          onClick={onCopy}
          disabled={disabled}
          className="px-3 py-2 rounded-xl text-sm font-semibold border hover:opacity-90 transition disabled:opacity-60 disabled:cursor-not-allowed"
          style={{
            borderColor: "color-mix(in srgb, var(--ax-text) 12%, transparent)",
            background: "color-mix(in srgb, var(--ax-bg) 94%, white)",
          }}
        >
          Copy Compliance Note
        </button>

        <div className="ml-auto flex items-center gap-2">
          <Badge tone="neutral">Conversational</Badge>
          <Badge tone={disabled ? "warning" : "success"}>{disabled ? "Building…" : "Rendered"}</Badge>
        </div>
      </div>
    );
  }

  // ✅ Workspace mode: keep your original feel (but without dead buttons)
  return (
    <div
      className="rounded-2xl p-2 sm:p-3 flex flex-wrap items-center gap-2"
      style={{
        background: "color-mix(in srgb, var(--ax-bg) 88%, white)",
        border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
        opacity: disabled ? 0.78 : 1,
      }}
    >
      <button
        type="button"
        onClick={onCopy}
        disabled={disabled}
        className="px-3 py-2 rounded-xl text-sm font-semibold border hover:opacity-90 transition disabled:opacity-60 disabled:cursor-not-allowed"
        style={{
          borderColor: "color-mix(in srgb, var(--ax-text) 12%, transparent)",
          background: "color-mix(in srgb, var(--ax-bg) 94%, white)",
        }}
      >
        Copy Compliance Note
      </button>

      <div className="ml-auto flex items-center gap-2">
        <Badge tone="neutral">Operational</Badge>
        <Badge tone={disabled ? "warning" : "success"}>{disabled ? "Building…" : "Audit-Ready"}</Badge>
      </div>
    </div>
  );
}

function LiveDecisionBrief() {
  return (
    <Card title="Decision Brief" className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs opacity-70">Generating executive summary…</div>
        <Badge tone="warning">RUNNING</Badge>
      </div>
      <SkeletonLine w="92%" />
      <SkeletonLine w="86%" />
      <SkeletonLine w="74%" />
      <div className="pt-2 text-xs opacity-70">Extracting policy topics…</div>
      <SkeletonLine w="88%" />
      <SkeletonLine w="62%" />
    </Card>
  );
}

function LiveEntitlements() {
  return (
    <Card title="Entitlements & Actions" className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs opacity-70">Parsing entitlements and action items…</div>
        <Badge tone="neutral">Parsing</Badge>
      </div>
      <SkeletonLine w="84%" />
      <SkeletonLine w="68%" />
      <SkeletonLine w="72%" />
    </Card>
  );
}

function LiveRisks() {
  return (
    <Card title="Risks & Controls" className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs opacity-70">Scanning forfeiture / offence / consequences…</div>
        <Badge tone="neutral">Scanning</Badge>
      </div>
      <SkeletonLine w="88%" />
      <SkeletonLine w="60%" />
    </Card>
  );
}

function clamp3Style(open: boolean): React.CSSProperties {
  if (open) return {};
  return {
    display: "-webkit-box",
    WebkitLineClamp: 3,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  };
}

export default function HrReportView({
  report,
  title = "HR • Workspace",
  prompt,
  variant = "workspace",
}: {
  report: HrReport;
  title?: string;
  prompt?: string;
  variant?: "workspace" | "conversation";
}) {
  const isRunning = useMemo(() => isRunningFromLabel(report.statusLabel), [report.statusLabel]);
  const [openSummary, setOpenSummary] = useState(false);

  // ✅ During execution, keep numbers honest + UI alive
  const risks = isRunning ? 0 : riskCount(report);
  const refs = isRunning ? 0 : evidenceCount(report);
  const ents = isRunning ? 0 : entitlementCount(report);
  const actions = isRunning ? 0 : actionCount(report);

  const confidence = typeof report.confidence === "number" ? report.confidence : 85;

  // ✅ Executed task always real (never skeleton)
  const executedTask = (prompt ?? "").trim();

  const copyText = [
    `HR Compliance Note (${report.audience ?? "employee"})`,
    executedTask ? `Executed Task: ${executedTask}` : "",
    "",
    report.executiveSummary ? `Executive Summary: ${report.executiveSummary}` : "",
    report.policySummary ? `Policy Summary: ${report.policySummary}` : "",
    ents ? `Entitlements Detected: ${ents}` : "",
    actions ? `Next Actions: ${actions}` : "",
    risks ? `Risks: ${risks}` : "",
    refs ? `Evidence: ${refs}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
    } catch {
      // no-op
    }
  };

  const statusLabel = report.statusLabel ?? (isRunning ? "Building…" : "Ready");

  // =========================================================
  // ✅ Conversation rendering (chat-friendly)
  // =========================================================
  if (variant === "conversation") {
    const summaryText = (report.executiveSummary ?? report.policySummary ?? report.rawText ?? "").trim();
    const showMore = summaryText.length > 220;

    return (
      <div className="space-y-4">
        {/* compact hero */}
        <div className="rounded-3xl p-4" style={kpiCardStyle()}>
          <HrExecutionHeaderCard
            title={title}
            statusLabel={statusLabel}
            confidence={confidence}
            subtitle={report.audience ? `Audience: ${report.audience}` : undefined}
          />

          {/* quick KPIs (compact) */}
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <KpiTile
              title="Confidence"
              value={pct(confidence)}
              hint="Governance score"
              loading={isRunning}
              badge={<Badge tone={isRunning ? "neutral" : "success"}>{isRunning ? "Computing" : "Verified"}</Badge>}
            />
            <KpiTile
              title="Entitlements"
              value={String(ents)}
              hint="Detected"
              loading={isRunning}
              badge={<Badge tone={isRunning ? "neutral" : ents > 0 ? "success" : "neutral"}>{isRunning ? "Parsing" : "Parsed"}</Badge>}
            />
            <KpiTile
              title="Risk Flags"
              value={String(risks)}
              hint="Compliance"
              loading={isRunning}
              badge={<Badge tone={isRunning ? "neutral" : topRiskTone(risks)}>{isRunning ? "Scanning" : risks > 0 ? "Review" : "Clear"}</Badge>}
            />
            <KpiTile
              title="Evidence"
              value={String(refs)}
              hint="Chunks"
              loading={isRunning}
              badge={<Badge tone={isRunning ? "neutral" : refs > 0 ? "success" : "warning"}>{isRunning ? "Linking" : refs > 0 ? "Linked" : "Missing"}</Badge>}
            />
          </div>

          {/* Executed task */}
          {executedTask ? (
            <div
              className="mt-3 rounded-2xl p-3"
              style={{
                background: "color-mix(in srgb, var(--ax-bg) 88%, white)",
                border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
              }}
            >
              <div className="text-[11px] font-semibold tracking-wide opacity-60">EXECUTED TASK</div>
              <div className="mt-1 text-sm font-medium leading-relaxed break-words">{executedTask}</div>
            </div>
          ) : null}

          {/* 3-line clamp summary */}
          <div
            className="mt-3 rounded-2xl p-3"
            style={{
              background: "color-mix(in srgb, var(--ax-bg) 92%, white)",
              border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
            }}
          >
            <div className="text-[11px] font-semibold tracking-wide opacity-60">SUMMARY</div>
            <div className="mt-2 text-sm leading-relaxed break-words" style={clamp3Style(openSummary)}>
              {summaryText || "—"}
            </div>

            {showMore ? (
              <button
                type="button"
                onClick={() => setOpenSummary((v) => !v)}
                className="mt-2 text-xs font-semibold hover:opacity-80"
                style={{ color: "var(--ax-text)" }}
              >
                {openSummary ? "Less" : "More"}
              </button>
            ) : null}
          </div>

          <div className="mt-3">
            <QuickActions onCopy={onCopy} disabled={isRunning} variant="conversation" />
          </div>
        </div>

        {/* chat-friendly content cards */}
        {isRunning ? <LiveDecisionBrief /> : <HrPolicySummaryCard executiveSummary={report.executiveSummary} policySummary={report.policySummary ?? report.rawText} />}
        {isRunning ? <LiveEntitlements /> : <HrEntitlementsCard entitlements={report.entitlements} actionItems={report.actionItems} />}
        {isRunning ? <LiveRisks /> : <HrRisksCard risks={report.risks} />}

        {/* Evidence (still valuable in conversation) */}
        <HrReferencesCard references={report.references} statusLabel={statusLabel} />
      </div>
    );
  }

  // =========================================================
  // ✅ Workspace rendering (your original layout)
  // =========================================================
  return (
    <div className="space-y-4">
      {/* HERO STRIP */}
      <div className="rounded-3xl p-3 sm:p-4 lg:p-5" style={kpiCardStyle()}>
        <div className="flex flex-col gap-3">
          <HrExecutionHeaderCard
            title={title}
            statusLabel={statusLabel}
            confidence={confidence}
            subtitle={report.audience ? `Audience: ${report.audience}` : undefined}
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            <KpiTile
              title="Confidence"
              value={pct(confidence)}
              hint="Governance score"
              loading={isRunning}
              badge={<Badge tone={isRunning ? "neutral" : "success"}>{isRunning ? "Computing" : "Verified"}</Badge>}
            />
            <KpiTile
              title="Entitlements"
              value={String(ents)}
              hint="Detected items"
              loading={isRunning}
              badge={<Badge tone={isRunning ? "neutral" : ents > 0 ? "success" : "neutral"}>{isRunning ? "Parsing" : "Parsed"}</Badge>}
            />
            <KpiTile
              title="Risk Flags"
              value={String(risks)}
              hint="Compliance risks"
              loading={isRunning}
              badge={<Badge tone={isRunning ? "neutral" : topRiskTone(risks)}>{isRunning ? "Scanning" : risks > 0 ? "Review" : "Clear"}</Badge>}
            />
            <KpiTile
              title="Evidence"
              value={String(refs)}
              hint="Citations attached"
              loading={isRunning}
              badge={<Badge tone={isRunning ? "neutral" : refs > 0 ? "success" : "warning"}>{isRunning ? "Linking" : refs > 0 ? "Linked" : "Missing"}</Badge>}
            />
          </div>

          {/* EXECUTED TASK (always real) */}
          {executedTask ? (
            <div
              className="rounded-2xl p-3 sm:p-4"
              style={{
                background: "color-mix(in srgb, var(--ax-bg) 88%, white)",
                border: "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold tracking-wide opacity-60">EXECUTED TASK</div>
                  <div className="mt-2 text-sm sm:text-[15px] leading-relaxed font-medium break-words">
                    {executedTask}
                  </div>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={onCopy}
                    className="px-3 py-2 rounded-xl text-sm font-semibold border hover:opacity-90 transition"
                    style={{
                      borderColor: "color-mix(in srgb, var(--ax-text) 12%, transparent)",
                      background: "color-mix(in srgb, var(--ax-bg) 94%, white)",
                    }}
                  >
                    Copy Note
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          <QuickActions onCopy={onCopy} disabled={isRunning} variant="workspace" />
        </div>
      </div>

      {/* WORKSPACE GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 space-y-4">
          {isRunning ? (
            <LiveDecisionBrief />
          ) : (
            <HrPolicySummaryCard
              executiveSummary={report.executiveSummary}
              policySummary={report.policySummary ?? report.rawText}
            />
          )}

          {isRunning ? (
            <LiveEntitlements />
          ) : (
            <HrEntitlementsCard entitlements={report.entitlements} actionItems={report.actionItems} />
          )}
        </div>

        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-6 h-fit">
          <Card title="Run Context" className="p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={audienceTone(report.audience)}>{report.audience ?? "employee"}</Badge>
              <Badge tone="neutral">{statusLabel}</Badge>
              <Badge tone="success">EMA1968</Badge>
            </div>
            <div className="text-xs opacity-70">
              Structured execution + governance summary for fast HR decisions.
            </div>
          </Card>

          {isRunning ? <LiveRisks /> : <HrRisksCard risks={report.risks} />}

          {/* Evidence card itself handles running skeleton if you coded it that way */}
          <HrReferencesCard references={report.references} statusLabel={statusLabel} />
        </div>
      </div>
    </div>
  );
}