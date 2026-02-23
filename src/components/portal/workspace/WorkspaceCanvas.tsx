"use client";

import { useEffect, useMemo, useState } from "react";
import type { AppKey } from "../apps";
import WorkspaceCards from "./WorkspaceCards";

import { TraceyReportView } from "@/components/tracey/TraceyReportView";
import { tryParseTraceyReport } from "@/components/tracey/adapters/tryParseTraceyReport";
import type { TraceyReport, TraceyStatus } from "@/components/tracey/types";

// ✅ HR workspace
import HrReportView from "@/components/hr/HrReportView";
import { tryParseHrReport } from "@/components/hr/adapters/tryParseHrReport";
import { hydrateHrReportForDemo } from "@/components/hr/adapters/hydrateHrReportForDemo";
import type { HrReport } from "@/components/hr/types";

/* =========================================================
   SHA-256 Helper (SAFE) + Deterministic Fallback
========================================================= */

function fallbackHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `fnv1a32-${(h >>> 0).toString(16).padStart(8, "0")}`;
}

async function sha256Safe(input: string): Promise<string> {
  try {
    const c = globalThis.crypto as Crypto | undefined;
    if (!c?.subtle?.digest) return fallbackHash(input);
    if (typeof TextEncoder === "undefined") return fallbackHash(input);

    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const hashBuffer = await c.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return fallbackHash(input);
  }
}

type AuditMeta = {
  executionTimestamp: string;
  decisionHash: string;
} | null;

function normalizeStatusFromLabel(label: string): TraceyStatus {
  const s = (label ?? "").toLowerCase();
  if (s.includes("think") || s.includes("run") || s.includes("execut")) return "RUNNING";
  if (s.includes("fail") || s.includes("error")) return "FAILED";
  if (s.includes("complete") || s.includes("done")) return "COMPLETED";
  return "READY";
}

export default function WorkspaceCanvas({
  appKey,
  appName,
  lastAnswer,
  lastPrompt,
  statusLabel = "Ready",
}: {
  appKey: AppKey;
  appName: string;
  lastAnswer: string;
  lastPrompt: string;
  statusLabel?: string;
}) {
  const trimmedAnswer = (lastAnswer ?? "").trim();
  const trimmedPrompt = (lastPrompt ?? "").trim();

  const statusOverride = useMemo(
    () => normalizeStatusFromLabel(statusLabel),
    [statusLabel]
  );

  // =========================
  // TRACEY parsed report
  // =========================
  const parsedTraceyReport = useMemo(() => {
    if (appKey !== "tracey") return null;
    if (!trimmedAnswer) return null;
    return tryParseTraceyReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  // =========================
  // HR parsed report
  // =========================
  const parsedHrReport = useMemo(() => {
    if (appKey !== "hr") return null;
    if (!trimmedAnswer) return null;
    return tryParseHrReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  /* =========================================================
     Deterministic Audit (Per New Answer)
  ========================================================= */
  const [auditMeta, setAuditMeta] = useState<AuditMeta>(null);

  const auditKey = useMemo(() => {
    if (!trimmedAnswer) return "";
    return `${trimmedPrompt}::${trimmedAnswer}`;
  }, [trimmedAnswer, trimmedPrompt]);

  useEffect(() => {
    if (!auditKey) return;

    let cancelled = false;
    const timestamp = new Date().toISOString();
    const baseString = `${auditKey}::${timestamp}`;

    void sha256Safe(baseString).then((hash) => {
      if (cancelled) return;
      setAuditMeta({ executionTimestamp: timestamp, decisionHash: hash });
    });

    return () => {
      cancelled = true;
    };
  }, [auditKey]);

  const auditTimestamp = trimmedAnswer
    ? auditMeta?.executionTimestamp ?? "computing…"
    : "—";

  const auditHash = trimmedAnswer
    ? auditMeta?.decisionHash ?? "computing…"
    : "—";

  /* =========================================================
     TRACEY FALLBACK (UNCHANGED)
  ========================================================= */

  const fallbackTraceyReport: TraceyReport = useMemo(
    () => ({
      header: {
        title: "TRACEY™ Trust Assessment",
        subtitle: appName,
        status: statusOverride,
        userPrompt: trimmedPrompt || "",
        query: trimmedAnswer ? trimmedAnswer.slice(0, 80) : "",
        confidence: statusOverride === "RUNNING" ? 0.0 : 0.85,
        evidenceCount: statusOverride === "RUNNING" ? 0 : 3,
        generatedAt: new Date().toISOString(),
      },

      decisionBrief: {
        decisionContext:
          statusOverride === "RUNNING"
            ? "Execution in progress"
            : "AI Traceability Inquiry",
        keyDetermination:
          statusOverride === "RUNNING"
            ? "TRACEY is generating a traceable decision brief with evidence linkage."
            : (trimmedAnswer || "").slice(0, 240) ||
              "No decision brief returned.",
        riskWithoutTraceability: {
          level: "High",
          note: "Unverifiable AI decisions create governance exposure.",
        },
        recommendedAction:
          statusOverride === "RUNNING"
            ? "Please wait while TRACEY compiles evidence and governance checks."
            : "Adopt structured AI traceability before scaling enterprise deployment.",
      },

      analysis: {
        governanceAndCompliance:
          statusOverride === "RUNNING"
            ? [
                "Collecting evidence…",
                "Checking policy alignment…",
                "Preparing audit metadata…",
              ]
            : [
                "Improves audit defensibility",
                "Enables structured evidence linkage",
                "Supports regulatory alignment",
              ],
        riskExposure:
          statusOverride === "RUNNING"
            ? [
                "Reducing hallucination risk…",
                "Validating consistency…",
                "Detecting contradictions…",
              ]
            : [
                "Reduces hallucination risk",
                "Improves accountability",
                "Enhances transparency",
              ],
        commercialAdvantage:
          statusOverride === "RUNNING"
            ? [
                "Preparing customer-ready narrative…",
                "Summarizing business impact…",
                "Generating trust score…",
              ]
            : [
                "Builds stakeholder trust",
                "Accelerates enterprise adoption",
                "Strengthens governance positioning",
              ],
      },

      evidence: {
        items:
          statusOverride === "RUNNING"
            ? []
            : [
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

      confidenceModel: {
        tcgiScore: statusOverride === "RUNNING" ? 0 : 85,
        confidenceLabel: statusOverride === "RUNNING" ? "Moderate" : "High",
        breakdown: {
          evidenceCoverage: statusOverride === "RUNNING" ? 0.0 : 0.82,
          citationQuality: statusOverride === "RUNNING" ? 0.0 : 0.86,
          logicalConsistency: statusOverride === "RUNNING" ? 0.0 : 0.84,
          policyAlignment: statusOverride === "RUNNING" ? 0.0 : 0.79,
        },
        contradictions: 0,
        score: statusOverride === "RUNNING" ? 0 : 85,
        evidenceDepth: statusOverride === "RUNNING" ? "Moderate" : "High",
        sourceConsistency:
          statusOverride === "RUNNING" ? "computing…" : "High",
      },

      audit: {
        engine: "tracey-mvp",
        traceMode: statusOverride === "RUNNING" ? "live" : "fallback",
        executionTimestamp: auditTimestamp,
        decisionHash: auditHash,
        evidenceNodesQueried: statusOverride === "RUNNING" ? 0 : 3,
      },
    }),
    [appName, statusOverride, trimmedPrompt, trimmedAnswer, auditTimestamp, auditHash]
  );

  /* =========================================================
     HR FALLBACK (SAFE + WOW MODE)
  ========================================================= */

  const fallbackHrReport: HrReport = useMemo(() => {
    return hydrateHrReportForDemo({
      statusLabel,
      policySummary: trimmedAnswer || undefined,
      audience: "hr",
      confidence: statusOverride === "RUNNING" ? 0 : 88,
    });
  }, [statusLabel, trimmedAnswer, statusOverride]);

const hrReportToRender: HrReport = useMemo(() => {
  // If backend is RUNNING, force live mode visuals.
  if (statusOverride === "RUNNING") {
    // If you want WOW live skeletons, keep data minimal during run:
    const base = parsedHrReport ?? fallbackHrReport;

    return {
      ...base,
      statusLabel,          // runtime label
      confidence: 0,        // ✅ critical: not 88
      // Optional: make cards look "in progress"
      executiveSummary: base.executiveSummary ?? "",
      policySummary: base.policySummary ?? base.rawText ?? "",
      entitlements: [],
      actionItems: [],
      risks: [],
      references: [],
    };
  }

  // Not running — normal behavior
  if (!parsedHrReport) return fallbackHrReport;

  const hasStructured =
    Boolean(parsedHrReport.entitlements?.length) ||
    Boolean(parsedHrReport.actionItems?.length) ||
    Boolean(parsedHrReport.risks?.length) ||
    Boolean(parsedHrReport.references?.length) ||
    Boolean(parsedHrReport.executiveSummary);

  if (!hasStructured) {
    return hydrateHrReportForDemo({
      statusLabel,
      audience: parsedHrReport.audience ?? "hr",
      confidence: 88,
      executiveSummary: parsedHrReport.executiveSummary,
      policySummary: parsedHrReport.policySummary ?? parsedHrReport.rawText,
      rawText: parsedHrReport.rawText,
    });
  }

  return { ...parsedHrReport, statusLabel };
}, [parsedHrReport, fallbackHrReport, statusLabel, statusOverride]);

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div
      className={[
        "mx-auto w-full",
        "max-w-[1400px]",
        "px-3 sm:px-4 lg:px-6",
        "py-3 sm:py-4",
        "space-y-3 sm:space-y-4",
        "pb-28 sm:pb-6",
      ].join(" ")}
    >
      {appKey === "tracey" ? (
        <TraceyReportView
          report={parsedTraceyReport ?? fallbackTraceyReport}
          headerVariant="workspace"
          promptOverride={trimmedPrompt}
          statusOverride={statusOverride}
        />
      ) : appKey === "hr" ? (
        <HrReportView
          report={hrReportToRender}
          title={`${appName} • Workspace`}
          prompt={trimmedPrompt}
        />
      ) : (
        <WorkspaceCards appKey={appKey} text={lastAnswer} />
      )}
    </div>
  );
}