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

   CHANGELOG (2026-03-17 +08:00)

   - UPDATE: refresh Inspector Panel visual hierarchy for product-grade mobile/desktop UX
   - UPDATE: improve section cards, summary metrics, activity feed, and insight lists
   - UPDATE: align action buttons with latest scheduler workspace visual system
   - KEEP: props, typed auditItems, and interaction behavior unchanged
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
  description?: string;
  children: React.ReactNode;
}) {
  const { title, description, children } = props;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
          {title}
        </div>
        {description ? (
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </div>
        ) : null}
      </div>

      <div className="p-4">{children}</div>
    </section>
  );
}

function EmptyState(props: {
  title: string;
  detail?: string;
}) {
  const { title, detail } = props;

  return (
    <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 dark:border-slate-800">
      <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
        {title}
      </div>
      {detail ? (
        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {detail}
        </div>
      ) : null}
    </div>
  );
}

function MetricCard(props: {
  label: string;
  value: string;
}) {
  const { label, value } = props;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/30">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
        {value}
      </div>
    </div>
  );
}

function ListItemCard(props: {
  title: string;
  detail?: string;
  tone?: "default" | "amber" | "red";
}) {
  const { title, detail, tone = "default" } = props;

  const toneClass =
    tone === "amber"
      ? "border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20"
      : tone === "red"
      ? "border-red-200 bg-red-50/60 dark:border-red-900/40 dark:bg-red-950/20"
      : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950";

  return (
    <div className={["rounded-xl border px-3 py-3", toneClass].join(" ")}>
      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
        {title}
      </div>
      {detail ? (
        <div className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
          {detail}
        </div>
      ) : null}
    </div>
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
    <div className="space-y-4">
      <SectionCard
        title="Activity"
        description="Recent scheduling actions and operational events."
      >
        {auditItems.length ? (
          <div className="space-y-2">
            {auditItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </div>

                    {item.detail ? (
                      <div className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                        {item.detail}
                      </div>
                    ) : null}
                  </div>

                  <div className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                    {item.timeLabel}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No recent activity yet."
            detail="Publish, Auto Assign, and Notifications will appear here."
          />
        )}
      </SectionCard>

      {!insights ? (
        <SectionCard
          title="Insights"
          description="Summary and quality indicators for the current schedule."
        >
          <EmptyState
            title="No insights available yet."
            detail="Run Auto Assign to generate scheduler insights."
          />
        </SectionCard>
      ) : (
        <>
          <SectionCard
            title="Week Summary"
            description="Operational snapshot for the current scheduling week."
          >
            <div className="grid grid-cols-2 gap-3">
              <MetricCard label="Full-time" value={String(insights.ft_count ?? 0)} />
              <MetricCard label="Part-time" value={String(insights.pt_count ?? 0)} />
              <MetricCard
                label="Availability"
                value={`${insights.submissions?.received ?? 0}/${insights.submissions?.total ?? 0}`}
              />
              <MetricCard
                label="Confidence"
                value={`${((insights.confidence ?? 0) * 100).toFixed(0)}%`}
              />
              <div className="col-span-2">
                <MetricCard
                  label="Avg PT Hours"
                  value={String(insights.fairness?.avg_pt_hours ?? 0)}
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Gaps"
            description="Open coverage issues that still need attention."
          >
            {insights.gaps.length ? (
              <div className="space-y-2">
                {insights.gaps.map((g, i) => (
                  <ListItemCard
                    key={i}
                    tone="amber"
                    title={`${safeDowLabel(g.dow)} ${g.shift} — ${g.outlet_name}`}
                    detail={`Missing ${g.missing}`}
                  />
                ))}
              </div>
            ) : (
              <EmptyState title="No gaps." detail="All visible gaps are currently covered." />
            )}
          </SectionCard>

          <SectionCard
            title="Conflicts"
            description="Detected scheduling conflicts and assignment issues."
          >
            {insights.conflicts.length ? (
              <div className="space-y-2">
                {insights.conflicts.map((c, i) => (
                  <ListItemCard
                    key={i}
                    tone="red"
                    title={c.text}
                  />
                ))}
              </div>
            ) : (
              <EmptyState title="No conflicts." detail="No scheduling conflicts detected." />
            )}
          </SectionCard>

          <SectionCard
            title="Recommendations"
            description="Suggested actions to improve schedule quality."
          >
            {insights.recommendations.length ? (
              <div className="space-y-2">
                {insights.recommendations.map((r, i) => (
                  <ListItemCard
                    key={i}
                    title={r.text}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No recommendations."
                detail="No additional recommendations for the current view."
              />
            )}
          </SectionCard>
        </>
      )}

      <SectionCard
        title="Actions"
        description="Quick operational actions for rebalancing and rerun."
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={props.onRelaxRule}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900/40"
          >
            Relax Rules
          </button>

          <button
            type="button"
            onClick={props.onRebalance}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900/40"
          >
            Rebalance
          </button>

          <button
            type="button"
            onClick={props.onRerun}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
          >
            Re-run
          </button>
        </div>
      </SectionCard>
    </div>
  );
}