"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/ControlTowerHQView.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ADD: live ranking reorder for WOW demo
   - FIX: priority and ranking use live-simulated ordering
   - KEEP: compact single-monitor layout
   - KEEP: extracted sections and hooks
   - KEEP: no any

   2026-05-06
   - FIX: tighten mobile demo layout
   - FIX: prevent plant map card overflow on mobile
   - FIX: reduce mobile spacing without removing content
   - KEEP: all existing data, sections, hooks, and behavior
   ====================================================================== */

import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import { useControlTowerVM } from "@/lib/agents/demo/useControlTowerVM";

import HQPlantMap from "../map/HQPlantMap";
import ControlTowerHeader from "../sections/ControlTowerHeader";
import ControlTowerKpiStrip from "../sections/ControlTowerKpiStrip";
import ControlTowerInsightsPanel from "../sections/ControlTowerInsightsPanel";
import ControlTowerRankingPanel from "../sections/ControlTowerRankingPanel";
import ControlTowerPriorityPanel from "../sections/ControlTowerPriorityPanel";

import { useControlTowerClock } from "../hooks/useControlTowerClock";
import { useActivePlant } from "../hooks/useActivePlant";
import { useLiveRanking } from "../hooks/useLiveRanking";

import { getAttentionPlants } from "../selectors";

import type { ViewMode } from "../map/types";
import type { ControlTowerVm } from "../types";

type SelectedPriorityVm = {
  name: string;
  oee: number;
  issue: string;
  impact: number;
  status: "stable" | "watch" | "attention";
  recommendationKey: string;
};

export default function DemoControlTowerHQView() {
  const vm = useControlTowerVM() as ControlTowerVm;
  const { t } = useI18n();

  const time = useControlTowerClock();
  const [viewMode, setViewMode] = useState<ViewMode>("overview");

  const { activePlantName, activatePlant, clearActivePlant } = useActivePlant();

  const attentionPlants = useMemo(
    () => getAttentionPlants(vm.plants),
    [vm.plants]
  );

  const liveRanking = useLiveRanking(vm.ranking, 3200);

  const selectedPriority = useMemo<SelectedPriorityVm>(() => {
    if (!activePlantName) {
      return {
        name: vm.priority.name,
        oee: vm.priority.oee,
        issue: vm.priority.issue,
        impact: vm.priority.impact,
        status: "attention",
        recommendationKey: "controlTower.johorRecommendation",
      };
    }

    const activePlant = vm.plants.find(
      (plant) => plant.name === activePlantName
    );

    if (!activePlant) {
      return {
        name: vm.priority.name,
        oee: vm.priority.oee,
        issue: vm.priority.issue,
        impact: vm.priority.impact,
        status: "attention",
        recommendationKey: "controlTower.johorRecommendation",
      };
    }

    const liveMatch = liveRanking.find(
      (item) => item.name === activePlant.name
    );

    const liveOee = liveMatch?.oee ?? activePlant.oee;

    const recommendationKey =
      activePlant.name === "Johor"
        ? "controlTower.johorRecommendation"
        : activePlant.name === "Hai Phong"
        ? "controlTower.haiPhongRecommendation"
        : activePlant.status === "watch"
        ? "controlTower.watchRecommendation"
        : "controlTower.stableRecommendation";

    const fallbackIssue =
      activePlant.status === "stable"
        ? "Performance stable and operating within expected range"
        : activePlant.status === "watch"
        ? "Requires monitoring to prevent escalation"
        : vm.priority.issue;

    const impact =
      activePlant.status === "attention"
        ? activePlant.name === "Johor"
          ? vm.priority.impact
          : -800
        : activePlant.status === "watch"
        ? -250
        : 0;

    return {
      name: activePlant.name,
      oee: liveOee,
      issue: activePlant.issue ?? fallbackIssue,
      impact,
      status: activePlant.status,
      recommendationKey,
    };
  }, [activePlantName, liveRanking, vm.plants, vm.priority]);

  return (
    <div className="h-full w-full min-h-0 overflow-auto bg-[#f6f8fc] text-[#0f172a]">
      <div className="mx-auto w-full max-w-[1920px] px-2 pb-3 pt-2 sm:px-3 md:px-4 xl:px-5">
        <ControlTowerHeader
          title={`AxTrace ${t("workspace.smartFactory")} ${t("workspace.controlTower")}`}
          tagline={t("welcome.control_tower.tagline")}
          liveLabel={t("controlTower.liveOperationsFeed")}
          lastUpdatedLabel={t("workspace.lastUpdated")}
          feedIntervalLabel={t("controlTower.feedInterval15m")}
          time={time}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          overviewLabel={t("workspace.overview")}
          attentionLabel={t("workspace.attentionView")}
        />

        <section className="grid grid-cols-1 gap-2 sm:gap-3 xl:grid-cols-[minmax(0,1.64fr)_minmax(340px,0.96fr)] 2xl:grid-cols-[minmax(0,1.7fr)_minmax(380px,0.94fr)]">
          <div className="min-w-0 space-y-2 sm:space-y-2.5">
            <ControlTowerKpiStrip
              hero={{
                label: t("controlTower.productionHealth"),
                value: `${vm.kpis.oee.toFixed(1)}%`,
                signal: `▲ +2.1% ${t("controlTower.vsPrior")}`,
                signalClassName: "text-[#16a34a]",
                live: {
                  mode: "fluctuate",
                  minDelta: -0.8,
                  maxDelta: 0.8,
                  intervalMs: 2800,
                  decimals: 1,
                  suffix: "%",
                  useGrouping: false,
                },
              }}
              items={[
                {
                  label: t("controlTower.outputPerDay"),
                  value: vm.kpis.output.toLocaleString(),
                  signal: `▲ +4.8% ${t("controlTower.throughput")}`,
                  signalClassName: "text-[#16a34a]",
                  live: {
                    mode: "daily_incremental_reset",
                    intervalMs: 2500,
                    decimals: 0,
                    useGrouping: true,
                    resetHour: 18,
                    stepPerTick: 18,
                  },
                },
                {
                  label: t("controlTower.downtime"),
                  value: `${vm.kpis.downtime.toFixed(1)}%`,
                  signal: `▲ +1.0% ${t("controlTower.loss")}`,
                  signalClassName: "text-[#dc2626]",
                  live: {
                    mode: "fluctuate",
                    minDelta: -0.5,
                    maxDelta: 0.5,
                    intervalMs: 3000,
                    decimals: 1,
                    suffix: "%",
                    useGrouping: false,
                  },
                },
                {
                  label: t("controlTower.activePlants"),
                  value: String(vm.kpis.plants),
                  signal: `${vm.kpis.atRisk} ${t("controlTower.attentionRequired")}`,
                  signalClassName: "text-[#ca8a04]",
                },
              ]}
            />

            <section className="overflow-hidden rounded-[18px] border border-[rgba(148,163,184,0.14)] bg-white p-2 shadow-[0_8px_18px_rgba(15,23,42,0.045)] sm:p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
                  <h2 className="text-[15px] font-semibold sm:text-[18px]">
                    {t("controlTower.globalPlantStatus")}
                  </h2>
                  <span className="hidden text-[11px] text-[#64748b] sm:inline">
                    ({t("controlTower.liveRegionSubtitle")})
                  </span>
                </div>

                <div className="text-[10px] font-medium text-[#1d4ed8] sm:text-[11px]">
                  {vm.kpis.plants} {t("controlTower.activePlants")} •{" "}
                  {vm.kpis.atRisk} {t("controlTower.attentionRequired")}
                </div>
              </div>

              <div className="max-h-[300px] overflow-hidden sm:max-h-none">
                <HQPlantMap
                  plants={vm.plants}
                  viewMode={viewMode}
                  activePlantName={activePlantName}
                  onPlantHover={activatePlant}
                  onPlantLeave={clearActivePlant}
                />
              </div>
            </section>

            <ControlTowerInsightsPanel insights={vm.insights} t={t} />
          </div>

          <div className="min-w-0 space-y-2 sm:space-y-2.5">
            <ControlTowerPriorityPanel
              viewMode={viewMode}
              attentionPlants={attentionPlants}
              priority={selectedPriority}
              activePlantName={activePlantName}
              t={t}
            />

            <ControlTowerRankingPanel
              ranking={liveRanking}
              activePlantName={activePlantName}
              onPlantHover={activatePlant}
              onPlantLeave={clearActivePlant}
              t={t}
            />
          </div>
        </section>
      </div>
    </div>
  );
}