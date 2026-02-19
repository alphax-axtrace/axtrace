import { Card } from "../ui/Card";
import { SectionLabel } from "../ui/SectionLabel";
import { TraceyReport } from "../types";

export function DecisionBriefCard({
  brief,
}: {
  brief: TraceyReport["decisionBrief"];
}) {
  return (
    <Card title="Traceable Decision Brief">
      <div className="space-y-4 text-sm" style={{ color: "var(--ax-text)" }}>
        <div>
          <SectionLabel>Decision Context</SectionLabel>
          {brief.decisionContext}
        </div>

        <div>
          <SectionLabel>Key Determination</SectionLabel>
          {brief.keyDetermination}
        </div>

        <div>
          <SectionLabel>Risk Without Traceability</SectionLabel>
          {brief.riskWithoutTraceability.note}
        </div>

        <div>
          <SectionLabel>Recommended Action</SectionLabel>
          {brief.recommendedAction}
        </div>
      </div>
    </Card>
  );
}
