import { Card } from "../ui/Card";
import { ProgressBar } from "../ui/ProgressBar";
import { TraceyReport } from "../types";

export function ConfidenceModelCard({
  model,
}: {
  model?: TraceyReport["confidenceModel"];
}) {
  if (!model) return null;

  return (
    <Card title="Decision Confidence Model">
      <div className="space-y-3 text-sm">
        <div>Source Consistency: {model.sourceConsistency}</div>
        <div>Contradictions: {model.contradictions}</div>
        <div>Evidence Depth: {model.evidenceDepth}</div>
        <ProgressBar value={model.score ?? 0} />
      </div>
    </Card>
  );
}
