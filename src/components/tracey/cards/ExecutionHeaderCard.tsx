import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { ProgressBar } from "../ui/ProgressBar";
import { TraceyReport } from "../types";
import { TGCIInfoButton } from "../cards/TGCIInforButton";

type Tone = "neutral" | "success" | "warning" | "danger";

function getTGCIStatus(score: number): { label: string; tone: Tone } {
  if (score < 40) return { label: "Low Confidence", tone: "danger" };
  if (score < 70) return { label: "Moderate Confidence", tone: "warning" };
  if (score < 86) return { label: "High Confidence", tone: "success" };
  return { label: "Verified Trace", tone: "success" };
}

export function ExecutionHeaderCard({
  header,
}: {
  header: TraceyReport["header"];
}) {
  const rawConfidence = header.confidence ?? 0;

  // Normalize once (0–1 → 0–100)
  const confidence =
    rawConfidence <= 1
      ? Math.round(rawConfidence * 100)
      : Math.round(rawConfidence);

  const tgci = getTGCIStatus(confidence);

  return (
    <Card
      title="TRACEY™ Trust Assessment"
      right={
        <div className="flex items-center gap-2">
          <TGCIInfoButton />
          <Badge tone="success">{header.status}</Badge>
        </div>
      }
    >
      <div className="space-y-6">

{/* Query */}
<div className="space-y-1">
  <div className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
    User question - {header.userPrompt}
  </div>
</div>

{/* TGCI Score Section */}
<div className="space-y-3">
  <div className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
    TGCI™ Trust Score
  </div>

  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
    
    {/* Score Block */}
    <div className="shrink-0">
      <div className="text-3xl sm:text-4xl font-bold leading-none">
        {confidence}
      </div>
      <div className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        {tgci.label}
      </div>
    </div>

    {/* Progress Bar */}
    <div className="w-full sm:flex-1 sm:pb-2">
      <ProgressBar value={confidence} tone={tgci.tone} />
    </div>

  </div>
</div>


        {/* Metadata */}
        <div className="flex gap-2 flex-wrap">
          {header.modeLabel && <Badge>{header.modeLabel}</Badge>}
          {header.generatedAt && <Badge>{header.generatedAt}</Badge>}
        </div>

      </div>
    </Card>
  );
}
