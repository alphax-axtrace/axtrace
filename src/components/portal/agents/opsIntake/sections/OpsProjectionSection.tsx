// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsProjectionSection.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Screenshot-faithful Projection workspace for Ops Intake.
//
// Responsibilities:
// - render screenshot-faithful Impact Domains panel
// - render screenshot-faithful horizontal Downstream Impact Flow
// - render screenshot-faithful Impact Summary card
// - render screenshot-faithful Affected Workers card
// - render screenshot-faithful Scheduler Impact Details panel
// - render screenshot-faithful Coverage Suggestion panel
// - render screenshot-faithful Impact Confidence progress bar
// - render screenshot-faithful Projection footer
// - consume runtime data from ExtractionDraft[]
// - derive projection display model through selectors.ts
// - preserve opsIntakeDemoData.ts → extractionDrafts → selectors.ts → UI data flow
// - keep Projection UI frontend-only and backend-free
//
// Non-responsibilities:
// - no Operational Pulse KPI rendering
// - no Active Incident Banner rendering
// - no Workspace header rendering
// - no tabs rendering
// - no backend integration
// - no Dify execution
// - no Twilio execution
// - no persistence logic
// - no scheduler mutation
// - no business action execution
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - REFACTOR: replace generic ProjectionRow card board with screenshot-faithful
//   Projection workspace layout
// - ADD: three-column layout matching target screenshot:
//   Impact Domains → Downstream Impact Flow → Scheduler Impact Details
// - ADD: compact Impact Domains cards with severity badges and domain counts
// - ADD: horizontal propagation flow:
//   Root Incident → Scheduler → Payroll → Claims → Attendance
// - ADD: impact propagation legend with severity dots and dashed connector
// - ADD: Impact Summary card
// - ADD: Affected Workers card
// - ADD: Scheduler Impact Details card with outlet / shift / position / staffing
// - ADD: Coverage Suggestion card with suggested replacement and match score
// - ADD: Impact Confidence progress bar with data sources and calculated label
// - ADD: Projection footer with disclaimer and Refresh Projection button
// - UPDATE: visual fidelity pass for spacing, density, borders, typography,
//   badge sizing, icon sizing, and card hierarchy
// - KEEP: runtime data source from ExtractionDraft[]
// - KEEP: selector-driven display model via buildProjectionScreenshotModel()
// - KEEP: opsIntakeDemoData.ts as demo runtime source of truth
// - KEEP: frontend-only projection runtime
// - KEEP: no backend / Dify / Twilio / persistence changes
// - KEEP: additive-only architecture direction
// ==============================================================================
"use client";

import {
  Bell,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileText,
  Info,
  RefreshCcw,
  Users,
  WalletCards,
} from "lucide-react";

import type { ExtractionDraft } from "../types";
import {
  buildProjectionScreenshotModel,
  type ProjectionScreenshotSeverity,
} from "../selectors";

interface OpsProjectionSectionProps {
  drafts: ExtractionDraft[];
  selectedThreadId?: string;
}

function severityBadgeClass(severity: ProjectionScreenshotSeverity): string {
  switch (severity) {
    case "critical":
      return "bg-[#fee2e2] text-[#ef4444]";
    case "high":
      return "bg-[#fee2e2] text-[#ef4444]";
    case "medium":
      return "bg-[#fef3c7] text-[#f59e0b]";
    case "low":
      return "bg-[#dcfce7] text-[#16a34a]";
    default:
      return "bg-[#f1f5f9] text-[#64748b]";
  }
}

function severityBorderClass(severity: ProjectionScreenshotSeverity): string {
  switch (severity) {
    case "critical":
      return "border-[#fecaca] bg-[#fffafa]";
    case "high":
      return "border-[#bfdbfe] bg-[#fbfdff]";
    case "medium":
      return "border-[#fed7aa] bg-[#fffdf8]";
    case "low":
      return "border-[#bbf7d0] bg-[#fbfffc]";
    default:
      return "border-[#e2e8f0] bg-white";
  }
}

function severityDotClass(severity: ProjectionScreenshotSeverity): string {
  switch (severity) {
    case "critical":
      return "bg-[#ef4444]";
    case "high":
      return "bg-[#f97316]";
    case "medium":
      return "bg-[#f59e0b]";
    case "low":
      return "bg-[#10b981]";
    default:
      return "bg-[#94a3b8]";
  }
}

function domainIconClass(domain: string): string {
  switch (domain) {
    case "Scheduler":
      return "bg-[#dbeafe] text-[#2563eb]";
    case "Claims":
      return "bg-[#dcfce7] text-[#16a34a]";
    case "Payroll":
      return "bg-[#ffedd5] text-[#f97316]";
    case "Attendance":
      return "bg-[#ede9fe] text-[#7c3aed]";
    default:
      return "bg-[#fee2e2] text-[#ef4444]";
  }
}

function DomainIcon({ label }: { label: string }) {
  if (label === "Scheduler") return <Users className="h-3.5 w-3.5" />;
  if (label === "Claims") return <FileText className="h-3.5 w-3.5" />;
  if (label === "Payroll") return <WalletCards className="h-3.5 w-3.5" />;
  if (label === "Attendance") return <Clock3 className="h-3.5 w-3.5" />;
  return <Bell className="h-3.5 w-3.5" />;
}

export function OpsProjectionSection({
  drafts,
}: OpsProjectionSectionProps) {
  const model = buildProjectionScreenshotModel(drafts);

  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[300px_minmax(0,1fr)_400px]">
        {/* LEFT */}
        <aside className="rounded-xl border border-[#edf2f7] bg-white p-3">
          <h3 className="text-[13px] font-semibold text-[#0f172a]">
            Impact Domains
          </h3>

          <div className="mt-3 space-y-2.5">
            {model.domains.map((domain) => (
              <button
                key={domain.id}
                type="button"
                className="grid w-full grid-cols-[30px_1fr_auto_12px] items-center gap-2 rounded-xl border border-[#eef2f7] bg-white px-3 py-2.5 text-left transition hover:border-[#dbeafe]"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${domainIconClass(
                    domain.label,
                  )}`}
                >
                  <DomainIcon label={domain.label} />
                </span>

                <span>
                  <span className="block text-[11px] font-semibold text-[#0f172a]">
                    {domain.label}
                  </span>

                  <span className="mt-0.5 block text-[10px] font-medium text-[#94a3b8]">
                    {domain.subtitle}
                  </span>
                </span>

                <span className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${severityBadgeClass(
                      domain.severity,
                    )}`}
                  >
                    {domain.severity === "high"
                      ? "High"
                      : domain.severity === "medium"
                        ? "Medium"
                        : domain.severity === "low"
                          ? "Low"
                          : "Critical"}
                  </span>

                  <span className="text-[12px] font-semibold text-[#0f172a]">
                    {domain.count}
                  </span>
                </span>

                <ChevronRight className="h-3.5 w-3.5 text-[#cbd5e1]" />
              </button>
            ))}
          </div>

          <button
            type="button"
            className="mt-[90px] flex h-9 w-full items-center justify-center rounded-xl border border-[#eef2f7] bg-white text-[11px] font-semibold text-[#0f172a]"
          >
            View all domains
          </button>
        </aside>

        {/* CENTER */}
        <main className="rounded-xl border border-[#edf2f7] bg-white p-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-[13px] font-semibold text-[#0f172a]">
                  Downstream Impact Flow
                </h3>

                <Info className="h-3.5 w-3.5 text-[#cbd5e1]" />
              </div>

              <p className="mt-0.5 text-[10px] font-medium text-[#94a3b8]">
                How this incident affects other systems
              </p>
            </div>

            <button
              type="button"
              className="flex h-7 items-center gap-1 rounded-lg border border-[#eef2f7] bg-white px-2.5 text-[10px] font-semibold text-[#334155]"
            >
              <FileText className="h-3 w-3" />
              Timeline view
            </button>
          </div>

          {/* FLOW */}
          <div className="mt-3 overflow-x-auto pb-2">
            <div className="flex w-fit items-center gap-2 pl-2">
              {model.flowNodes.map((node, index) => (
                <div key={node.id} className="flex shrink-0 items-center gap-3">
                  <article
                    className={`h-[190px] w-[148px] rounded-xl border p-2.5 ${severityBorderClass(
                      node.severity,
                    )}`}
                  >
                    <div
                      className={`mb-2 flex h-7 w-7 items-center justify-center rounded-lg ${domainIconClass(
                        node.label,
                      )}`}
                    >
                      <DomainIcon label={node.label} />
                    </div>

                    <p className="text-[12px] font-semibold text-[#0f172a]">
                      {node.label}
                    </p>

                    <p className="mt-2 text-[11px] font-semibold leading-4 text-[#0f172a]">
                      {node.title}
                    </p>

                    {node.lines.map((line) => (
                      <p
                        key={line}
                        className="mt-1 text-[10px] font-medium leading-4 text-[#475569]"
                      >
                        {line}
                      </p>
                    ))}

                    <span
                      className={`mt-3 inline-flex rounded-md px-2 py-0.5 text-[9px] font-semibold ${severityBadgeClass(
                        node.severity,
                      )}`}
                    >
                      {node.severity === "critical"
                        ? "Critical"
                        : node.severity === "high"
                          ? "High Impact"
                          : node.severity === "medium"
                            ? "Medium Impact"
                            : "Low Impact"}
                    </span>
                  </article>

                  {index < model.flowNodes.length - 1 ? (
                    <div className="flex items-center gap-1 text-[#cbd5e1]">
                      <span className="h-px w-4 border-t border-dashed border-[#cbd5e1]" />
                      <ChevronRight className="h-3 w-3" />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          {/* LEGEND */}
          <div className="mt-2 flex w-fit flex-wrap items-center gap-3 rounded-lg border border-[#eef2f7] bg-[#fafcff] px-3 py-2">
            {[
              ["critical", "Critical"],
              ["high", "High"],
              ["medium", "Medium"],
              ["low", "Low"],
            ].map(([tone, label]) => (
              <span
                key={tone}
                className="flex items-center gap-1 text-[10px] font-medium text-[#475569]"
              >
                <span
                  className={`h-2 w-2 rounded-full ${severityDotClass(
                    tone as ProjectionScreenshotSeverity,
                  )}`}
                />
                {label}
              </span>
            ))}

            <span className="flex items-center gap-1 text-[10px] font-medium text-[#475569]">
              <span className="h-px w-4 border-t border-dashed border-[#cbd5e1]" />
              Impact propagation
            </span>
          </div>

          {/* BOTTOM */}
          <div className="mt-4 grid items-stretch gap-3 lg:grid-cols-[1fr_0.95fr]">
            <section className="flex min-h-[104px] flex-col justify-center rounded-xl border border-[#eef2f7] bg-white p-4">
              <h4 className="text-[12px] font-semibold text-[#0f172a]">
                Impact Summary
              </h4>

              <p className="mt-3 text-[11px] font-medium leading-6 text-[#475569]">
                {model.impactSummary}
              </p>

              <button
                type="button"
                className="mt-4 flex items-center gap-1 text-[11px] font-semibold text-[#2563eb]"
              >
                View full impact analysis
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </section>

            <section className="flex min-h-[104px] flex-col justify-center rounded-xl border border-[#eef2f7] bg-white p-4">
              <h4 className="text-[12px] font-semibold text-[#0f172a]">
                Affected Workers ({model.affectedWorkers.length})
              </h4>

              <div className="mt-4 space-y-3">
                {model.affectedWorkers.map((worker) => (
                  <div
                    key={worker.id}
                    className="grid grid-cols-[32px_1fr_auto] items-center gap-3"
                  >
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#fdba74] to-[#f97316]" />

                    <div>
                      <p className="text-[11px] font-semibold text-[#0f172a]">
                        {worker.name}
                      </p>

                      <p className="mt-0.5 text-[10px] font-medium text-[#94a3b8]">
                        {worker.role}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="rounded-md bg-[#fee2e2] px-1.5 py-0.5 text-[8px] font-semibold text-[#ef4444]">
                        {worker.status}
                      </span>

                      <p className="mt-1 text-[9px] font-medium text-[#94a3b8]">
                        {worker.age}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </main>

        {/* RIGHT */}
        <aside className="rounded-xl border border-[#edf2f7] bg-white p-4">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h3 className="text-[13px] font-semibold text-[#0f172a]">
                Scheduler Impact Details
              </h3>
            </div>

            <button
              type="button"
              className="flex items-center gap-1 text-[10px] font-semibold text-[#2563eb]"
            >
              View in Scheduler
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>

          <div className="mb-3 flex items-center gap-2">
            <p className="text-[11px] font-semibold text-[#1e3a8a]">
              {model.schedulerDetail.title}
            </p>

            <span className="rounded-md bg-[#fee2e2] px-1.5 py-0.5 text-[8px] font-semibold text-[#ef4444]">
              High Impact
            </span>
          </div>

          <div className="rounded-xl border border-[#eef2f7] bg-white p-4">
            {[
              ["Outlet", model.schedulerDetail.outlet],
              ["Shift", model.schedulerDetail.shift],
              ["Position", model.schedulerDetail.position],
              ["Required", String(model.schedulerDetail.required)],
              ["Confirmed", String(model.schedulerDetail.confirmed)],
              ["Unfilled", String(model.schedulerDetail.unfilled)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="grid grid-cols-[82px_1fr] py-1 text-[11px]"
              >
                <span className="font-medium text-[#64748b]">
                  {label}
                </span>

                <span
                  className={[
                    "font-semibold",
                    label === "Unfilled"
                      ? "text-[#ef4444]"
                      : "text-[#0f172a]",
                  ].join(" ")}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>

          {/* COVERAGE */}
          <div className="mt-5 flex items-center justify-between">
            <h4 className="text-[11px] font-semibold text-[#0f172a]">
              Coverage Suggestion
            </h4>

            <button
              type="button"
              className="text-[10px] font-semibold text-[#2563eb]"
            >
              View all options
            </button>
          </div>

          <div className="mt-3 grid grid-cols-[34px_1fr_auto] items-center gap-3 rounded-xl border border-[#eef2f7] bg-white p-3">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#fdba74] to-[#f97316]" />

            <div>
              <p className="text-[11px] font-semibold text-[#0f172a]">
                {model.coverageSuggestion.name}
              </p>

              <p className="mt-0.5 text-[10px] font-medium text-[#94a3b8]">
                {model.coverageSuggestion.status}
              </p>
            </div>

            <div className="text-right">
              <span className="rounded-md bg-[#dcfce7] px-1.5 py-0.5 text-[8px] font-semibold text-[#16a34a]">
                {model.coverageSuggestion.badge}
              </span>

              <p className="mt-1 text-[9px] font-medium text-[#94a3b8]">
                Match
              </p>

              <p className="text-[11px] font-semibold text-[#0f172a]">
                {model.coverageSuggestion.match}%
              </p>
            </div>
          </div>

          {/* CONFIDENCE */}
          <div className="mt-4 border-t border-[#eef2f7] pt-4">
            <div className="flex items-center gap-1">
              <h4 className="text-[11px] font-semibold text-[#0f172a]">
                Impact Confidence
              </h4>

              <Info className="h-3 w-3 text-[#cbd5e1]" />
            </div>

            <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-3">
              <div className="h-1.5 rounded-full bg-[#e2e8f0]">
                <div
                  className="h-1.5 rounded-full bg-[#22c55e]"
                  style={{
                    width: `${model.confidence.percent}%`,
                  }}
                />
              </div>

              <p className="text-[13px] font-semibold text-[#0f172a]">
                {model.confidence.percent}%
              </p>
            </div>

            <p className="mt-3 text-[10px] font-medium text-[#94a3b8]">
              Data sources: {model.confidence.sources.join(", ")}
            </p>

            <div className="mt-1 flex items-center gap-1 text-[10px] font-medium text-[#94a3b8]">
              {model.confidence.calculatedLabel}
              <RefreshCcw className="h-2.5 w-2.5" />
            </div>
          </div>
        </aside>
      </div>

      {/* FOOTER */}
      <footer className="flex items-center justify-between rounded-xl bg-[#f8fafc] px-4 py-3">
        <p className="flex items-center gap-2 text-[11px] font-medium text-[#64748b]">
          <Info className="h-3.5 w-3.5 text-[#2563eb]" />
          Projection is based on current data and rules. Actual impact may vary.
        </p>

        <div className="flex items-center gap-5">
          <p className="text-[10px] font-medium text-[#94a3b8]">
            Last recalculated: 10:34 AM
          </p>

          <button
            type="button"
            className="flex h-8 items-center gap-1.5 rounded-xl border border-[#eef2f7] bg-white px-3 text-[11px] font-semibold text-[#0f172a]"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Refresh Projection
          </button>
        </div>
      </footer>
    </section>
  );
}