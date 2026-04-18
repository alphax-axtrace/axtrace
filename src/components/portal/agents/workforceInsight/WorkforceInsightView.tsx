/* ======================================================================
   WorkforceInsightView.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-17
   - REFINE: switch mobile filters to 1 + 2 layout for better density
   - REFINE: reduce mobile page spacing between controls, KPI, banner, and ranking
   - REFINE: slim insight banner on mobile to avoid stacked-card feel
   - KEEP: existing loading / drawer / selection logic unchanged

   2026-04-17
   - REFINE: flatten filter area into compact control bar
   - REMOVE: heavy filter card styling and stacked form feel
   - REMOVE: filter field labels to improve mobile density
   - REFINE: tighter select sizing for desktop and mobile
   - KEEP: existing loading / drawer / selection logic unchanged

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
import SchedulerDateRangePicker from "@/components/scheduler/ui/SchedulerDateRangePicker";

export default function WorkforceInsightView() {
  const { t } = useI18n();
  const {
    loading,
    overview,
    selectedWorker,
    startDate,
    endDate,
    setDateRange,
    employmentFilter,
    setEmploymentFilter,
    statusFilter,
    setStatusFilter,
    selectWorker,
    closeWorker,
  } = useWorkforceInsightData();

const [kpiFilter, setKpiFilter] = useState<
  "all" | "discipline" | "attention" | "watch"
>("all");

const filteredWorkers = useMemo(() => {
  if (!overview) {
    return [];
  }

  if (kpiFilter === "discipline") {
    return overview.workers.filter((worker) => worker.disciplineCount > 0);
  }

  if (kpiFilter === "attention") {
    return overview.workers.filter((worker) => worker.operationalScore < 60);
  }

  if (kpiFilter === "watch") {
    return overview.workers.filter(
      (worker) =>
        worker.operationalScore >= 60 && worker.operationalScore < 75
    );
  }

  return overview.workers;
}, [kpiFilter, overview]);

if (loading || !overview) {
  return (
    <div className="px-4 py-4 sm:px-5 sm:py-5 lg:px-6 lg:py-6">
      Loading workforce insight...
    </div>
  );
}

  return (
    <div className="space-y-3 px-3 py-3 sm:space-y-5 sm:px-5 sm:py-5 lg:space-y-6 lg:px-6 lg:py-6">
      {/* FILTER BAR */}
      <div className="space-y-2 lg:space-y-0">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3">
          <div className="min-w-0 lg:w-[270px]">
            <SchedulerDateRangePicker
              startDate={startDate}
              endDate={endDate}
              onChange={(nextStart, nextEnd) => {
                setDateRange(nextStart, nextEnd);
              }}
              variant="default"
              presetMode="weekly"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center lg:gap-3">
            <div className="min-w-0 lg:w-[160px]">
              <select
                value={employmentFilter}
                onChange={(e) =>
                  setEmploymentFilter(
                    e.target.value as "all" | "full-time" | "part-time"
                  )
                }
                className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-700"
              >
                <option value="all">{t("scheduler.workspace.workerType")}</option>
                <option value="full-time">{t("scheduler.admin.fullTime")}</option>
                <option value="part-time">{t("scheduler.admin.partTime")}</option>
              </select>
            </div>

            <div className="min-w-0 lg:w-[140px]">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "active" | "inactive" | "all"
                  )
                }
                className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-700"
              >
                <option value="active">{t("scheduler.admin.active")}</option>
                <option value="inactive">{t("scheduler.admin.inactive")}</option>
                <option value="all">{t("scheduler.workspace.all")}</option>
              </select>
            </div>
          </div>
        </div>
      </div>

<WorkforceKpiStrip
  overview={overview}
  activeFilter={kpiFilter}
  onDisciplineClick={() =>
    setKpiFilter((current) =>
      current === "discipline" ? "all" : "discipline"
    )
  }
  onAttentionClick={() =>
    setKpiFilter((current) =>
      current === "attention" ? "all" : "attention"
    )
  }
  onWatchClick={() =>
    setKpiFilter((current) =>
      current === "watch" ? "all" : "watch"
    )
  }
/>

      <div className="sticky top-0 z-20 -mx-3 sm:-mx-5 lg:-mx-6">
        <div className="border-y border-slate-200/70 bg-white/90 px-3 py-1 backdrop-blur supports-[backdrop-filter]:bg-white/75 sm:px-5 lg:px-6">
          <WorkforceInsightBanner overview={overview} t={t} />
        </div>
      </div>

{kpiFilter !== "all" && (
  <div className="flex items-center gap-2 text-xs">
    <span className="rounded-full bg-slate-100 px-2 py-1 font-medium text-slate-700">
      {kpiFilter === "discipline" && "⚠ Discipline filter active"}
      {kpiFilter === "attention" && "🔴 Attention filter active"}
      {kpiFilter === "watch" && "🟠 Watch filter active"}
    </span>

    <button
      type="button"
      className="text-slate-500 underline hover:text-slate-700"
      onClick={() => setKpiFilter("all")}
    >
      Clear
    </button>
  </div>
)}
<WorkforceWorkerRankingSection
  workers={filteredWorkers}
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
  t,
}: {
  overview: WorkforceOverview;
  t: (key: string) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const insights = useMemo(() => buildInsightMessages(overview, t), [overview, t]);
  const analysis = useMemo(() => buildExpandedAnalysis(overview, t), [overview, t]);
  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex = insights.length > 0 ? activeIndex % insights.length : 0;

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
      <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:rounded-xl sm:bg-gradient-to-r sm:from-slate-50 sm:to-white sm:px-3 sm:py-2">
        <div className="flex items-start gap-2">
          <div className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-semibold text-white sm:h-5 sm:w-5">
            <Sparkles size={9} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500 sm:text-[10px]">
                {t("workforceInsight.title")}
              </div>

              <div className="flex items-center gap-1 text-[9px] font-medium uppercase tracking-[0.08em] text-slate-400 sm:text-[10px]">
                <span>{expanded ? "Hide" : "Expand"}</span>
                <ChevronDown
                  size={12}
                  className={`transition-transform duration-200 ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </div>
            </div>

            <div className="mt-0.5 min-h-[18px]">
              <div className="text-[13px] font-medium leading-4.5 text-slate-900 sm:text-sm sm:leading-5">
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
  const attentionCount = workers.filter(
    (worker) => worker.operationalScore < 60
  ).length;
  const watchCount = workers.filter(
    (worker) => worker.operationalScore >= 60 && worker.operationalScore < 75
  ).length;
  const stableCount = workers.filter(
    (worker) => worker.operationalScore >= 75
  ).length;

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
  const attentionWorkers = workers.filter(
    (worker) => worker.operationalScore < 60
  );
  const watchWorkers = workers.filter(
    (worker) => worker.operationalScore >= 60 && worker.operationalScore < 75
  );
  const stableWorkers = workers.filter(
    (worker) => worker.operationalScore >= 75
  );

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