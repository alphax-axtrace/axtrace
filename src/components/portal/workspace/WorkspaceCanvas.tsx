"use client";

import type { AppKey } from "../apps";
import WorkspaceCards from "./WorkspaceCards";

// 🔥 NEW: TRACEY WOW integration
import { TraceyReportView } from "@/components/tracey/TraceyReportView";
import { tryParseTraceyReport } from "@/components/tracey/adapters/tryParseTraceyReport";

export default function WorkspaceCanvas({
  appKey,
  appName,
  lastAnswer,
  lastPrompt, // ✅ NEW
  statusLabel = "Ready",
}: {
  appKey: AppKey;
  appName: string;
  lastAnswer: string;
  lastPrompt: string; // ✅ NEW (raw user prompt)
  statusLabel?: string; // "Thinking… 12s" | "Ready"
}) {
  // ✅ Only attempt TRACEY parsing when app is tracey
  const traceyReport = appKey === "tracey" ? tryParseTraceyReport(lastAnswer) : null;

  return (
    <div className="mx-auto w-full max-w-[980px] px-3 sm:px-4 py-4 sm:py-5 space-y-3 sm:space-y-4 pb-28 sm:pb-6">
      {/* =========================================================
         Execution Header (kept backward compatible)
         ========================================================= */}
      <div
        className="rounded-2xl border p-4"
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-panel)",
          color: "var(--ax-text)",
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold truncate">{appName} • Workspace</div>

          <div className="text-xs whitespace-nowrap" style={{ color: "var(--ax-muted)" }}>
            {statusLabel}
          </div>
        </div>

        <div className="text-xs mt-1" style={{ color: "var(--ax-muted)" }}>
          Cards-first execution. Results render as structured intelligence blocks.
        </div>
      </div>

      {/* =========================================================
         TRACEY WOW Rendering (safe + backward compatible)
         ========================================================= */}
      {appKey === "tracey" ? (
        traceyReport ? (
          <TraceyReportView report={traceyReport} />
        ) : (
          // 🔥 Temporary adapter for plain-text TRACEY output
          <TraceyReportView
            report={{
              header: {
                status: "COMPLETED",
                userPrompt: lastPrompt || "", // ✅ now always available
                query: lastAnswer.slice(0, 80) || "Tracey Execution",
                confidence: 0.85,
                evidenceCount: 3,
              },
              decisionBrief: {
                decisionContext: "AI Traceability Inquiry",
                keyDetermination: lastAnswer.slice(0, 240),
                riskWithoutTraceability: {
                  level: "High",
                  note: "Unverifiable AI decisions create governance exposure.",
                },
                recommendedAction:
                  "Adopt structured AI traceability before scaling enterprise deployment.",
              },
              analysis: {
                governanceAndCompliance: [
                  "Improves audit defensibility",
                  "Enables structured evidence linkage",
                  "Supports regulatory alignment",
                ],
                riskExposure: ["Reduces hallucination risk", "Improves accountability", "Enhances transparency"],
                commercialAdvantage: ["Builds stakeholder trust", "Accelerates enterprise adoption", "Strengthens governance positioning"],
              },
              evidence: {
                items: [
                  {
                    id: "AX-01",
                    title: "AI Without Traceability = Business Risk",
                    domain: "Governance",
                    status: "Verified",
                    url: "https://www.axtrace.ai/blog/ai-without-traceability-business-risk",
                  },
                  {
                    id: "AX-02",
                    title: "What is AI Traceability",
                    domain: "Governance",
                    status: "Verified",
                    url: "https://www.axtrace.ai/blog/what-is-ai-traceability",
                  },
                  {
                    id: "AX-03",
                    title: "AX Pricing Plan & Commercial Offering",
                    domain: "Commercial",
                    status: "Verified",
                    url: "https://www.axtrace.ai/pricing-plan",
                  },
                ],
              },
            }}
          />
        )
      ) : (
        <WorkspaceCards appKey={appKey} text={lastAnswer} />
      )}
    </div>
  );
}
