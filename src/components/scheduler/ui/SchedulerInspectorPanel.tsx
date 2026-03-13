/* ======================================================================
   src/components/scheduler/ui/SchedulerInspectorPanel.tsx
   --------------------------------------------------------------
   CHANGELOG (2026-03-05 +08:00)

   - Fixed prop typing mismatch
   - Accepts insights instead of full SchedulerState
   - No any
   - Mobile + desktop compatible

   CHANGELOG (2026-03-12 +08:00)

   - UPDATE: restructure inspector into activity-first operational panel
   - ADD: placeholder Activity section for future scheduler audit trail
   - UPDATE: compact insights layout for better right-rail readability
   - FIX: support string-based DayOfWeek values in inspector gap rendering
   - ADD: typed auditItems prop for Activity rendering
   - UPDATE: Activity section now renders recent audit entries
   ====================================================================== */

"use client";

import type { SchedulerInsights } from "../types";
import { dowLabel } from "../engine/utils";

export type SchedulerAuditItem = {
  id: string;
  timeLabel: string;
  title: string;
  detail?: string;
};

function safeDowLabel(value: string | number): string {
  if (typeof value === "number") {
    return dowLabel(value);
  }

  return value;
}

function SectionCard(props: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 p-3">
      <div className="text-sm font-semibold">{props.title}</div>
      <div className="mt-2">{props.children}</div>
    </section>
  );
}

export default function SchedulerInspectorPanel(props: {
  insights: SchedulerInsights | null;
  auditItems?: SchedulerAuditItem[];
  onRelaxRule: () => void;
  onRebalance: () => void;
  onRerun: () => void;
}) {
  const { insights, auditItems = [] } = props;

  return (
    <div className="space-y-3">
      <SectionCard title="Activity">
        {auditItems.length ? (
          <div className="space-y-2">
            {auditItems.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/30 px-3 py-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium leading-5">
                      {item.title}
                    </div>
                    {item.detail ? (
                      <div className="mt-1 text-xs text-slate-500 leading-5">
                        {item.detail}
                      </div>
                    ) : null}
                  </div>

                  <div className="shrink-0 text-[11px] text-slate-400">
                    {item.timeLabel}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="text-sm text-slate-500">
              No recent activity yet.
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Publish, Auto Assign, and Notifications will appear here.
            </div>
          </>
        )}
      </SectionCard>

      {!insights ? (
        <SectionCard title="Insights">
          <div className="text-sm text-slate-500">
            Run Auto Assign to generate insights.
          </div>
        </SectionCard>
      ) : (
        <>
          <SectionCard title="Week Summary">
            <div className="space-y-1.5 text-sm">
              <div>Full-time: {insights.ft_count}</div>
              <div>Part-time: {insights.pt_count}</div>
              <div>
                Availability: {insights.submissions.received} /{" "}
                {insights.submissions.total}
              </div>
              <div>
                Confidence: {(insights.confidence * 100).toFixed(0)}%
              </div>
              <div>Avg PT hours: {insights.fairness.avg_pt_hours}</div>
            </div>
          </SectionCard>

          <SectionCard title="Gaps">
            {insights.gaps.length ? (
              <div className="space-y-1.5">
                {insights.gaps.map((g, i) => (
                  <div key={i} className="text-sm">
                    {safeDowLabel(g.dow)} {g.shift} — {g.outlet_name}{" "}
                    <span className="text-slate-500">(missing {g.missing})</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-500">No gaps</div>
            )}
          </SectionCard>

          <SectionCard title="Conflicts">
            {insights.conflicts.length ? (
              <div className="space-y-1.5">
                {insights.conflicts.map((c, i) => (
                  <div key={i} className="text-sm">
                    {c.text}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-500">None</div>
            )}
          </SectionCard>

          <SectionCard title="Recommendations">
            {insights.recommendations.length ? (
              <div className="space-y-1.5">
                {insights.recommendations.map((r, i) => (
                  <div key={i} className="text-sm">
                    • {r.text}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-500">No recommendations</div>
            )}
          </SectionCard>
        </>
      )}

      <SectionCard title="Actions">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={props.onRelaxRule}
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40"
          >
            Relax Rules
          </button>

          <button
            onClick={props.onRebalance}
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40"
          >
            Rebalance
          </button>

          <button
            onClick={props.onRerun}
            className="px-3 py-1.5 text-sm rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
          >
            Re-run
          </button>
        </div>
      </SectionCard>
    </div>
  );
}