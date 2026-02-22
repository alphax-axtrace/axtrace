import type { TraceyReport } from "../types";

function nonEmpty(s?: string | null) {
  return String(s ?? "").trim();
}

function pickQuery(r: TraceyReport) {
  return nonEmpty(r.header.query) || nonEmpty(r.header.userPrompt) || "—";
}

/**
 * Demo-only hydrator:
 * Fills missing / empty fields so UI looks complete while backend is being fixed.
 * Safe: only fills when values are missing/empty.
 */
export function hydrateTraceyReportForDemo(report: TraceyReport): TraceyReport {
  const q = pickQuery(report);

  const decisionContext =
    nonEmpty(report.decisionBrief.decisionContext) ||
    `Inquiry: ${q}`;

  const keyDetermination =
    nonEmpty(report.decisionBrief.keyDetermination) ||
    "Tracey is compiling an audit-ready determination from evidence and policy.";

  // Risk: keep backend level if present, else default High for governance demo
  const riskLevel = report.decisionBrief.riskWithoutTraceability?.level ?? "High";
  const riskNote =
    nonEmpty(report.decisionBrief.riskWithoutTraceability?.note) ||
    "Unverifiable AI decisions create governance exposure (audit, dispute, regulatory review).";

  const recommendedAction =
    nonEmpty(report.decisionBrief.recommendedAction) ||
    "Adopt structured AI traceability (evidence ledger + decision brief) before scaling enterprise deployment.";

  const gov = report.analysis.governanceAndCompliance?.length
    ? report.analysis.governanceAndCompliance
    : [
        "Maintain decision logs (who/what/when/why) for audit replay",
        "Ensure policy alignment and documented rationale for approvals",
        "Support regulator-ready traceability for AI-assisted decisions",
      ];

  const riskExposure = report.analysis.riskExposure?.length
    ? report.analysis.riskExposure
    : [
        "Audit failure risk due to missing evidence linkage",
        "Dispute escalation risk without replayable rationale",
        "Vendor/compliance risk from unverifiable model outputs",
      ];

  const commercialAdvantage = report.analysis.commercialAdvantage?.length
    ? report.analysis.commercialAdvantage
    : [
        "Faster approvals with standardized decision briefs",
        "Higher confidence adoption across teams (governance-ready)",
        "Lower compliance overhead via reusable evidence ledger",
      ];

  return {
    ...report,
    header: {
      ...report.header,
      title: report.header.title ?? "TRACEY™",
      subtitle: report.header.subtitle ?? "Traceable decision brief + evidence ledger",
      evidenceCount: report.header.evidenceCount ?? report.evidence.items.length,
    },
    decisionBrief: {
      ...report.decisionBrief,
      decisionContext,
      keyDetermination,
      riskWithoutTraceability: {
        level: riskLevel,
        note: riskNote,
      },
      recommendedAction,
    },
    analysis: {
      ...report.analysis,
      governanceAndCompliance: gov,
      riskExposure,
      commercialAdvantage,
    },
  };
}