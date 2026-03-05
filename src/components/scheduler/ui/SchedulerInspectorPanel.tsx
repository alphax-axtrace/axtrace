/* ======================================================================
   src/components/agents/scheduler/ui/SchedulerInspectorPanel.tsx
   --------------------------------------------------------------
   CHANGELOG (2026-03-05 +08:00)

   - Fixed prop typing mismatch
   - Accepts insights instead of full SchedulerState
   - No any
   - Mobile + desktop compatible
   ====================================================================== */

"use client";

import type { SchedulerInsights } from "../types";
import { dowLabel } from "../engine/utils";

export default function SchedulerInspectorPanel(props: {
  insights: SchedulerInsights | null;

  onRelaxRule: () => void;
  onRebalance: () => void;
  onRerun: () => void;
}) {
  const { insights } = props;

  if (!insights) {
    return (
      <div className="space-y-3">
        <div className="text-base font-semibold">Insights</div>
        <div className="text-sm text-slate-500">
          Run Auto Assign to generate insights.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">

      {/* Summary */}
      <div>
        <div className="text-base font-semibold">Week Summary</div>

        <div className="text-sm mt-2">
          Full-time: {insights.ft_count}
        </div>

        <div className="text-sm">
          Part-time: {insights.pt_count}
        </div>

        <div className="text-sm">
          Availability: {insights.submissions.received} / {insights.submissions.total}
        </div>

        <div className="text-sm">
          Confidence: {(insights.confidence * 100).toFixed(0)}%
        </div>
      </div>


      {/* Gaps */}
      <div>
        <div className="text-base font-semibold">Gaps</div>

        {insights.gaps.length ? (
          insights.gaps.map((g, i) => (
            <div key={i} className="text-sm mt-1">
              {dowLabel(g.dow)} {g.shift} — {g.outlet_name} (missing {g.missing})
            </div>
          ))
        ) : (
          <div className="text-sm text-slate-500">No gaps</div>
        )}
      </div>


      {/* Conflicts */}
      <div>
        <div className="text-base font-semibold">Conflicts</div>

        {insights.conflicts.length ? (
          insights.conflicts.map((c, i) => (
            <div key={i} className="text-sm mt-1">
              {c.text}
            </div>
          ))
        ) : (
          <div className="text-sm text-slate-500">None</div>
        )}
      </div>


      {/* Fairness */}
      <div>
        <div className="text-base font-semibold">Fairness</div>

        <div className="text-sm">
          Avg PT hours: {insights.fairness.avg_pt_hours}
        </div>
      </div>


      {/* Recommendations */}
      <div>
        <div className="text-base font-semibold">Recommendations</div>

        {insights.recommendations.map((r, i) => (
          <div key={i} className="text-sm mt-1">
            • {r.text}
          </div>
        ))}
      </div>


      {/* Actions */}
      <div className="flex gap-2 pt-2">

        <button
          onClick={props.onRelaxRule}
          className="px-3 py-1 text-sm rounded border"
        >
          Relax Rules
        </button>

        <button
          onClick={props.onRebalance}
          className="px-3 py-1 text-sm rounded border"
        >
          Rebalance
        </button>

        <button
          onClick={props.onRerun}
          className="px-3 py-1 text-sm rounded bg-slate-900 text-white"
        >
          Re-run
        </button>

      </div>

    </div>
  );
}