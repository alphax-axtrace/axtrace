"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/ControlTowerHQView.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - FIX: selected priority now derives hovered plant status correctly
   - FIX: prevent non-risk plants from appearing as Critical
   - KEEP: compact single-monitor layout
   - KEEP: extracted sections and hooks
   - KEEP: no any
   ====================================================================== */

import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import { useControlTowerVM } from "@/lib/agents/demo/useControlTowerVM";

import HQPlantMap from "./map/HQPlantMap";

import ControlTowerHeader from "./sections/ControlTowerHeader";
import ControlTowerKpiStrip from "./sections/ControlTowerKpiStrip";
import ControlTowerInsightsPanel from "./sections/ControlTowerInsightsPanel";
import ControlTowerRankingPanel from "./sections/ControlTowerRankingPanel";
import ControlTowerPriorityPanel from "./sections/ControlTowerPriorityPanel";

import { useControlTowerClock } from "./hooks/useControlTowerClock";
import { useActivePlant } from "./hooks/useActivePlant";

import { getAttentionPlants } from "./selectors";

import type { ViewMode } from "./map/types";
import type { ControlTowerVm } from "./types";

export default function ControlTowerHQView() {
  const vm = useControlTowerVM() as ControlTowerVm;
  const { t } = useI18n();

  const time = useControlTowerClock();
  const [viewMode, setViewMode] = useState<ViewMode>("overview");

  const { activePlantName, activatePlant, clearActivePlant } = useActivePlant();

  const attentionPlants = useMemo(
    () => getAttentionPlants(vm.plants),
    [vm.plants]
  );

  const selectedPriority = useMemo(() => {
    if (!activePlantName) {
      return {
        ...vm.priority,
        status: "attention" as const,
        recommendationKey: "controlTower.johorRecommendation",
      };
    }

    const activePlant = vm.plants.find(
      (plant) => plant.name === activePlantName
    );

    if (!activePlant) {
      return {
        ...vm.priority,
        status: "attention" as const,
        recommendationKey: "controlTower.johorRecommendation",
      };
    }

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
      oee: activePlant.oee,
      issue: activePlant.issue ?? fallbackIssue,
      impact,
      status: activePlant.status,
      recommendationKey,
    };
  }, [activePlantName, vm.plants, vm.priority]);

  return (
    <div className="h-full w-full min-h-0 overflow-auto bg-[#f6f8fc] text-[#0f172a]">
      <div className="mx-auto w-full max-w-[1920px] px-3 pb-3 pt-3 md:px-4 xl:px-5">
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

        <section className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.64fr)_minmax(340px,0.96fr)] 2xl:grid-cols-[minmax(0,1.7fr)_minmax(380px,0.94fr)]">
          <div className="min-w-0 space-y-2.5">
            <ControlTowerKpiStrip
              hero={{
                label: t("controlTower.productionHealth"),
                value: `${vm.kpis.oee.toFixed(1)}%`,
                signal: `▲ +2.1% ${t("controlTower.vsPrior")}`,
                signalClassName: "text-[#16a34a]",
              }}
              items={[
                {
                  label: t("controlTower.outputPerDay"),
                  value: vm.kpis.output.toLocaleString(),
                  signal: `▲ +4.8% ${t("controlTower.throughput")}`,
                  signalClassName: "text-[#16a34a]",
                },
                {
                  label: t("controlTower.downtime"),
                  value: `${vm.kpis.downtime.toFixed(1)}%`,
                  signal: `▲ +1.0% ${t("controlTower.loss")}`,
                  signalClassName: "text-[#dc2626]",
                },
                {
                  label: t("controlTower.activePlants"),
                  value: String(vm.kpis.plants),
                  signal: `${vm.kpis.atRisk} ${t("controlTower.attentionRequired")}`,
                  signalClassName: "text-[#ca8a04]",
                },
              ]}
            />

            <section className="rounded-[18px] border border-[rgba(148,163,184,0.14)] bg-white p-2 shadow-[0_8px_18px_rgba(15,23,42,0.045)] sm:p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-[16px] font-semibold sm:text-[18px]">
                    {t("controlTower.globalPlantStatus")}
                  </h2>
                  <span className="text-[11px] text-[#64748b]">
                    ({t("controlTower.liveRegionSubtitle")})
                  </span>
                </div>

                <div className="text-[10px] font-medium text-[#1d4ed8] sm:text-[11px]">
                  {vm.kpis.plants} {t("controlTower.activePlants")} •{" "}
                  {vm.kpis.atRisk} {t("controlTower.attentionRequired")}
                </div>
              </div>

              <HQPlantMap
                plants={vm.plants}
                viewMode={viewMode}
                activePlantName={activePlantName}
                onPlantHover={activatePlant}
                onPlantLeave={clearActivePlant}
              />
            </section>

            <ControlTowerInsightsPanel insights={vm.insights} t={t} />
          </div>

          <div className="min-w-0 space-y-2.5">
            <ControlTowerPriorityPanel
              viewMode={viewMode}
              attentionPlants={attentionPlants}
              priority={selectedPriority}
              activePlantName={activePlantName}
              t={t}
            />

            <ControlTowerRankingPanel
              ranking={vm.ranking}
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