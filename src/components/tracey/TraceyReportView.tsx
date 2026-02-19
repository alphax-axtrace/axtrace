import { TraceyReport } from "./types";
import { ExecutionHeaderCard } from "./cards/ExecutionHeaderCard";
import { DecisionBriefCard } from "./cards/DecisionBriefCard";
import { AnalyticalBreakdownCard } from "./cards/AnalyticalBreakdownCard";
import { EvidenceLedgerCard } from "./cards/EvidenceLedgerCard";
import { ConfidenceModelCard } from "./cards/ConfidenceModelCard";
import { AuditMetadataCard } from "./cards/AuditMetadataCard";

export function TraceyReportView({ report }: { report: TraceyReport }) {
  return (
    <div className="space-y-3 sm:space-y-4">
      <ExecutionHeaderCard header={report.header} />
      <DecisionBriefCard brief={report.decisionBrief} />
      <AnalyticalBreakdownCard analysis={report.analysis} />
      <EvidenceLedgerCard evidence={report.evidence} />
      <ConfidenceModelCard model={report.confidenceModel} />
      <AuditMetadataCard audit={report.audit} />
    </div>
  );
}
