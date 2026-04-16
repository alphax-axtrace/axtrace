/* ======================================================================
   WorkforceInsightView.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - REFINE: responsive outer spacing for mobile / tablet / desktop
   - KEEP: existing loading / drawer / selection logic unchanged

   2026-04-16
   - FIX: KPI strip no longer sticky (reduce hero size)
   - ADD: slim sticky insight banner only
   - REFINE: tighter banner spacing for mobile

   2026-04-16
   - ADD: tap banner to expand full analysis panel
   - ADD: subtle auto-rotating insight summary every 5 seconds
   - ADD: expanded operational analysis using existing overview/workers only
   - KEEP: no API / hook / selection behavior changes
   ====================================================================== */

"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  WorkforceOverview,
  WorkerAggregate,
} from "@/lib/workforceInsight/types";
import { useI18n } from "@/i18n/LanguageProvider";
import { ChevronDown, Sparkles } from "lucide-react";
import { useWorkforceInsightData } from "./hooks/useWorkforceInsightData";
import WorkforceKpiStrip from "./sections/WorkforceKpiStrip";
import WorkforceWorkerRankingSection from "./sections/WorkforceWorkerRankingSection";
import WorkforceScoreDrawer from "./sections/WorkforceScoreDrawer";

export default function WorkforceInsightView() {
  const {
    loading,
    overview,
    selectedWorker,
    selectWorker,
    closeWorker,
  } = useWorkforceInsightData();

  if (loading || !overview) {
    return (
      <div className="px-4 py-4 sm:px-5 sm:py-5 lg:px-6 lg:py-6">
        Loading workforce insight...
      </div>
    );
  }

  return (
    <div className="px-3 py-3 space-y-4 sm:px-5 sm:py-5 sm:space-y-5 lg:px-6 lg:py-6 lg:space-y-6">
      <WorkforceKpiStrip overview={overview} />

      <div className="sticky top-0 z-20 -mx-3 sm:-mx-5 lg:-mx-6">
        <div className="border-y border-slate-200/70 bg-white/90 px-3 py-1.5 backdrop-blur supports-[backdrop-filter]:bg-white/75 sm:px-5 lg:px-6">
          <WorkforceInsightBanner overview={overview} />
        </div>
      </div>

      <WorkforceWorkerRankingSection
        workers={overview.workers}
        onSelectWorker={selectWorker}
      />

      {selectedWorker ? (
        <WorkforceScoreDrawer
          detail={selectedWorker}
          onClose={closeWorker}
        />
      ) : null}
    </div>
  );
}

function WorkforceInsightBanner({
  overview,
}: {
  overview: WorkforceOverview;
}) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const insights = useMemo(() => buildInsightMessages(overview, t), [overview, t]);
  const analysis = useMemo(() => buildExpandedAnalysis(overview, t), [overview, t]);
const [activeIndex, setActiveIndex] = useState(0);

const safeIndex =
  insights.length > 0 ? activeIndex % insights.length : 0;

  useEffect(() => {
    if (expanded || insights.length <= 1) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % insights.length);
    }, 5000);

    return () => {
      window.clearInterval(timer);
    };
  }, [expanded, insights.length]);

  const activeInsight = insights[safeIndex] ?? "";

  return (
    <button
      type="button"
      onClick={() => setExpanded((current) => !current)}
      className="w-full text-left"
      aria-expanded={expanded}
    >
      <div className="rounded-xl border border-slate-200/80 bg-gradient-to-r from-slate-50 to-white px-3 py-2 shadow-sm transition hover:border-slate-300 hover:shadow-md">
        <div className="flex items-start gap-2">
          <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-semibold text-white">
            <Sparkles size={10} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                {t("workforceInsight.title")}
              </div>

              <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">
                <span>{expanded ? "Hide" : "Expand"}</span>
                <ChevronDown
                  size={12}
                  className={`transition-transform duration-200 ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </div>
            </div>

            <div className="mt-0.5 min-h-[20px]">
              <div className="text-sm font-medium leading-5 text-slate-900 transition-opacity duration-300">
                {activeInsight}
              </div>
            </div>

            <div className="mt-1 flex items-center gap-1.5">
{insights.map((_, index) => (
  <span
    key={`insight-dot-${index}`}
    className={`h-1.5 rounded-full ${
      index === safeIndex ? "w-4 bg-slate-900" : "w-1.5 bg-slate-300"
    }`}
  />
))}
            </div>

            {expanded ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <AnalysisCard
                  title="Top performer"
                  value={analysis.topPerformer}
                />
                <AnalysisCard
                  title="Status mix"
                  value={analysis.statusMix}
                />
                <AnalysisCard
                  title="Discipline"
                  value={analysis.discipline}
                />
                <AnalysisCard
                  title="Shift load"
                  value={analysis.shiftLoad}
                />
                <div className="sm:col-span-2">
                  <AnalysisCard
                    title="Recommendation"
                    value={analysis.recommendation}
                    tone="highlight"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </button>
  );
}

type AnalysisCardProps = {
  title: string;
  value: string;
  tone?: "default" | "highlight";
};

function AnalysisCard({
  title,
  value,
  tone = "default",
}: AnalysisCardProps) {
  return (
    <div
      className={`rounded-lg border px-3 py-2 ${
        tone === "highlight"
          ? "border-slate-300 bg-slate-50"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
        {title}
      </div>
      <div className="mt-1 text-sm font-medium leading-5 text-slate-900">
        {value}
      </div>
    </div>
  );
}

function buildInsightMessages(
  overview: WorkforceOverview,
  t: (key: string) => string
): string[] {
  const workers = overview.workers ?? [];
  const topWorker = getTopWorker(workers);
  const attentionCount = workers.filter((worker) => worker.operationalScore < 60).length;
  const watchCount = workers.filter(
    (worker) => worker.operationalScore >= 60 && worker.operationalScore < 75
  ).length;
  const stableCount = workers.filter((worker) => worker.operationalScore >= 75).length;

  const messages: string[] = [];

  if (topWorker) {
    messages.push(
      `Top performer: ${topWorker.workerName || topWorker.workerId} scored ${topWorker.operationalScore} with ${topWorker.totalHours.toFixed(1)}h logged.`
    );
  }

  messages.push(
    `${stableCount} ${pluralize(stableCount, "worker is", "workers are")} stable, ${watchCount} in watch, ${attentionCount} in attention this week.`
  );

  if (overview.disciplineEvents > 0) {
    messages.push(
      `${overview.disciplineEvents} ${t("workforceInsight.kpi.discipline").toLowerCase()} recorded this week.`
    );
  } else {
    messages.push("No discipline incidents detected this week.");
  }

  messages.push(
    `${overview.totalShifts} shifts assigned across ${overview.totalWorkers} active ${pluralize(
      overview.totalWorkers,
      "worker",
      "workers"
    )}.`
  );

  messages.push(
    `Average shift load is ${overview.avgHoursPerShift.toFixed(2)}h per shift.`
  );

  return messages;
}

function buildExpandedAnalysis(
  overview: WorkforceOverview,
  t: (key: string) => string
): {
  topPerformer: string;
  statusMix: string;
  discipline: string;
  shiftLoad: string;
  recommendation: string;
} {
  const workers = overview.workers ?? [];
  const topWorker = getTopWorker(workers);
  const attentionWorkers = workers.filter((worker) => worker.operationalScore < 60);
  const watchWorkers = workers.filter(
    (worker) => worker.operationalScore >= 60 && worker.operationalScore < 75
  );
  const stableWorkers = workers.filter((worker) => worker.operationalScore >= 75);

  const underUtilizedWorkers = workers.filter((worker) => worker.totalHours < 20);
  const heavilyLoadedWorkers = workers.filter((worker) => worker.totalHours >= 60);

  const topPerformer = topWorker
    ? `${topWorker.workerName || topWorker.workerId} leads with score ${topWorker.operationalScore} and ${topWorker.totalHours.toFixed(1)}h worked.`
    : "No top performer data available.";

  const statusMix = `${stableWorkers.length} stable, ${watchWorkers.length} watch, ${attentionWorkers.length} attention.`;

  const discipline =
    overview.disciplineEvents > 0
      ? `${overview.disciplineEvents} ${t("workforceInsight.kpi.discipline").toLowerCase()} recorded across the current week.`
      : "No discipline incidents recorded in the current week.";

  const shiftLoad = `${overview.totalShifts} shifts assigned with ${overview.avgHoursPerShift.toFixed(
    2
  )}h average per shift and ${overview.totalHours.toFixed(1)}h total logged.`;

  let recommendation = "Workforce distribution looks healthy overall.";

  if (attentionWorkers.length > 0) {
    recommendation = `Review ${attentionWorkers.length} ${pluralize(
      attentionWorkers.length,
      "worker",
      "workers"
    )} in attention status first.`;
  } else if (heavilyLoadedWorkers.length > 0) {
    recommendation = `${heavilyLoadedWorkers.length} ${pluralize(
      heavilyLoadedWorkers.length,
      "worker is",
      "workers are"
    )} carrying high load. Consider balancing future allocation.`;
  } else if (underUtilizedWorkers.length > 0) {
    recommendation = `${underUtilizedWorkers.length} ${pluralize(
      underUtilizedWorkers.length,
      "worker appears",
      "workers appear"
    )} under-utilized. Consider redistribution.`;
  }

  return {
    topPerformer,
    statusMix,
    discipline,
    shiftLoad,
    recommendation,
  };
}

function getTopWorker(workers: WorkerAggregate[]): WorkerAggregate | null {
  if (!workers.length) {
    return null;
  }

  return workers.reduce<WorkerAggregate>((best, current) => {
    if (current.operationalScore > best.operationalScore) {
      return current;
    }

    if (
      current.operationalScore === best.operationalScore &&
      current.totalHours > best.totalHours
    ) {
      return current;
    }

    return best;
  }, workers[0]);
}

function pluralize(
  count: number,
  singular: string,
  plural: string
): string {
  return count === 1 ? singular : plural;
}