import type { TraceyReport } from "./types";
import { ExecutionHeaderCard } from "./cards/ExecutionHeaderCard";
import { DecisionBriefCard } from "./cards/DecisionBriefCard";
import { AnalyticalBreakdownCard } from "./cards/AnalyticalBreakdownCard";
import { EvidenceLedgerCard } from "./cards/EvidenceLedgerCard";
import { ConfidenceModelCard } from "./cards/ConfidenceModelCard";
import { AuditMetadataCard } from "./cards/AuditMetadataCard";

// ✅ Demo hydrator (fills missing fields while backend is being fixed)
import { hydrateTraceyReportForDemo } from "./adapters/hydrateTraceyReportForDemo";

export function TraceyReportView({
  report,
  headerVariant = "classic",
  promptOverride,
  statusOverride,
}: {
  report: TraceyReport;
  headerVariant?: "classic" | "workspace";
  promptOverride?: string;
  statusOverride?: string;
}) {
  const isWorkspace = headerVariant === "workspace";

  // 1) Hydrate for demo (only fills missing/empty fields)
  const hydrated = hydrateTraceyReportForDemo(report);

  // 2) Apply overrides so downstream cards see the effective values
  const effectivePrompt = promptOverride ?? hydrated.header.userPrompt;
  const effectiveStatus = (statusOverride ?? hydrated.header.status) as TraceyReport["header"]["status"];

  const viewReport: TraceyReport = {
    ...hydrated,
    header: {
      ...hydrated.header,
      userPrompt: effectivePrompt,
      query: hydrated.header.query ?? effectivePrompt,
      status: effectiveStatus,
    },
  };

  return (
    <div className={isWorkspace ? "space-y-3 sm:space-y-4" : "space-y-5 sm:space-y-6"}>
      {/* =========================================================
         1) HERO — Compact, unified strip
         ========================================================= */}
      <div className={isWorkspace ? "rounded-2xl overflow-hidden" : ""}>
        <ExecutionHeaderCard
          header={viewReport.header}
          variant={headerVariant}
          promptOverride={promptOverride}
          statusOverride={statusOverride}
          tcgiScoreOverride={viewReport.confidenceModel?.tcgiScore ?? viewReport.confidenceModel?.score}
        />
      </div>

      {/* =========================================================
         2) PRIMARY ROW — Narrative + Proof (WOW)
         Decision Brief dominates, Evidence is “Proof Panel”
         ========================================================= */}
      <div className="grid grid-cols-12 gap-3 sm:gap-4 lg:gap-6">
        {/* Decision Brief (primary narrative) */}
        <div className="col-span-12 lg:col-span-7">
          {/* ✅ pass status for “Assessing…” during RUNNING (update card to accept it) */}
          <DecisionBriefCard brief={viewReport.decisionBrief} status={viewReport.header.status} />
        </div>

        {/* Evidence Ledger (proof panel) */}
        <div className="col-span-12 lg:col-span-5">
          {/* ✅ pass status for ledger header during RUNNING (update card to accept it) */}
          <EvidenceLedgerCard evidence={viewReport.evidence} status={viewReport.header.status} />
        </div>
      </div>

      {/* =========================================================
         3) SECONDARY ROW — Insights + Confidence
         Keep strong alignment, slightly tighter gaps
         ========================================================= */}
      <div className="grid grid-cols-12 gap-3 sm:gap-4 lg:gap-6">
        <div className="col-span-12 lg:col-span-7">
          <AnalyticalBreakdownCard analysis={viewReport.analysis} />
        </div>

        <div className="col-span-12 lg:col-span-5">
          <ConfidenceModelCard model={viewReport.confidenceModel} status={viewReport.header.status} />
        </div>
      </div>

      {/* =========================================================
         4) AUDIT — Footer block
         ========================================================= */}
      <div className={isWorkspace ? "pt-1" : ""}>
        <AuditMetadataCard audit={viewReport.audit} status={viewReport.header.status} />
      </div>
    </div>
  );
}