"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/sections/ControlTowerPriorityPanel.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - WOW: add executive urgency line
   - WOW: amplify impact number for CEO focus
   - WOW: add subtle glow for critical state
   - KEEP: compact single-monitor layout
   - KEEP: no any
   ====================================================================== */

import {
  translateIssueText,
  translatePlantName,
  translateStatus,
} from "../helpers";
import type { PlantVm, ViewMode } from "../map/types";

type PriorityVm = {
  name: string;
  oee: number;
  issue: string;
  impact: number;
  status: "stable" | "watch" | "attention";
  recommendationKey: string;
};

type ControlTowerPriorityPanelProps = {
  viewMode: ViewMode;
  attentionPlants: PlantVm[];
  priority: PriorityVm;
  activePlantName?: string | null;
  t: (key: string) => string;
};

export default function ControlTowerPriorityPanel({
  viewMode,
  attentionPlants,
  priority,
  activePlantName,
  t,
}: ControlTowerPriorityPanelProps) {
  return (
    <section className="rounded-[22px] border border-[rgba(148,163,184,0.14)] bg-white p-3 shadow-[0_10px_22px_rgba(15,23,42,0.05)]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[#0f172a] sm:text-[18px]">
            {viewMode === "attention"
              ? t("controlTower.attention")
              : t("controlTower.priorityAction")}
          </h2>

          {viewMode !== "attention" && (
            <>
              <div className="mt-0.5 text-[11px] text-[#64748b]">
                {activePlantName
                  ? `${translatePlantName(activePlantName, t)} ${t("controlTower.requiresExecutiveAttention")}`
                  : t("controlTower.executiveActionSubtitle")}
              </div>

              {/* 🔥 NEW: Executive urgency */}
              {priority.status === "attention" && (
                <div className="mt-1 text-[11px] font-semibold text-[#b91c1c]">
                  Immediate executive action required
                </div>
              )}
            </>
          )}
        </div>

        <span className={severityPillClass(priority.status)}>
          {severityLabel(priority.status, t)}
        </span>
      </div>

      {viewMode === "attention" ? (
        <div className="space-y-2">
          {attentionPlants.map((plant) => (
            <AttentionCard key={plant.name} plant={plant} t={t} />
          ))}
        </div>
      ) : (
        <OverviewPriorityCard priority={priority} t={t} />
      )}
    </section>
  );
}

function OverviewPriorityCard({
  priority,
  t,
}: {
  priority: PriorityVm;
  t: (key: string) => string;
}) {
  const isCritical = priority.status === "attention";

  const accentClass =
    priority.status === "attention"
      ? "bg-[#dc2626]"
      : priority.status === "watch"
      ? "bg-[#d97706]"
      : "bg-[#16a34a]";

  const borderClass =
    priority.status === "attention"
      ? "border-[#fecaca]"
      : priority.status === "watch"
      ? "border-[#fed7aa]"
      : "border-[#bbf7d0]";

  const shellClass =
    priority.status === "attention"
      ? "bg-[linear-gradient(180deg,#fff8f8_0%,#fffefe_100%)]"
      : priority.status === "watch"
      ? "bg-[linear-gradient(180deg,#fffaf5_0%,#fffefe_100%)]"
      : "bg-[linear-gradient(180deg,#f7fcf8_0%,#ffffff_100%)]";

  const impactTone =
    priority.status === "attention"
      ? "text-[#dc2626]"
      : priority.status === "watch"
      ? "text-[#d97706]"
      : "text-[#16a34a]";

  return (
    <div
      className={[
        "relative rounded-[18px] border p-3",
        borderClass,
        shellClass,
        isCritical &&
          "shadow-[0_0_0_1px_rgba(239,68,68,0.08),0_8px_24px_rgba(239,68,68,0.08)]",
      ].join(" ")}
    >
      <div className={`absolute bottom-3 left-0 top-3 w-[4px] rounded-full ${accentClass}`} />

      <div className="pl-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-[#0f172a]">
              {translatePlantName(priority.name, t)} —{" "}
              {severityLabel(priority.status, t)}
            </div>

            <div className="mt-0.5 text-[12px] text-[#475569]">
              {translateIssueText(priority.issue, t)}
            </div>
          </div>

          <div className="rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-semibold text-[#334155]">
            OEE {priority.oee.toFixed(1)}%
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          {/* 🔥 IMPACT (WOW) */}
          <div className={`rounded-[14px] border ${borderClass} bg-white px-3 py-2`}>
            <div className="text-[10px] text-[#64748b]">
              {t("controlTower.largestImpact")}
            </div>

            <div
              className={`mt-1 text-[30px] font-bold tracking-tight leading-none ${impactTone}`}
            >
              {priority.impact.toLocaleString()}
            </div>

            <div className={`text-[11px] font-medium ${impactTone}`}>
              {t("controlTower.unitsPerDay")}
            </div>
          </div>

          {/* FORECAST */}
          <div className={`rounded-[14px] border ${borderClass} bg-white px-3 py-2`}>
            <div className="text-[10px] text-[#64748b]">
              {t("controlTower.forecast")}
            </div>

            <div className="mt-1 text-[12px] font-semibold text-[#334155]">
              {forecastLabel(priority.status, t)}
            </div>

            <div className="mt-1 text-[10px] text-[#64748b]">
              {forecastSupport(priority.status, t)}
            </div>
          </div>
        </div>

        {/* RECOMMENDATION */}
        <div className="mt-2 flex items-start gap-2 rounded-[14px] border border-[#dbeafe] bg-[#f8fbff] px-3 py-2">
          <div className="text-[#2563eb]">→</div>

          <div>
            <div className="text-[10px] text-[#64748b]">
              {t("controlTower.recommendation")}
            </div>

            <div className="mt-0.5 text-[12px] font-semibold text-[#1e40af]">
              {t(priority.recommendationKey)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AttentionCard({
  plant,
  t,
}: {
  plant: PlantVm;
  t: (key: string) => string;
}) {
  return (
    <div className="rounded-[16px] border border-[#fecaca] bg-[linear-gradient(180deg,#fff8f8_0%,#fffefe_100%)] px-3 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold text-[#b42318]">
            {translatePlantName(plant.name, t)}
          </div>

          {plant.issue && (
            <div className="mt-0.5 text-[11px] text-[#475569]">
              {translateIssueText(plant.issue, t)}
            </div>
          )}
        </div>

        <div className="text-[13px] font-semibold text-[#ef4444]">
          {plant.oee.toFixed(1)}%
        </div>
      </div>
    </div>
  );
}

/* ================= HELPERS ================= */

function severityLabel(
  status: PriorityVm["status"],
  t: (key: string) => string
) {
  if (status === "attention") return t("controlTower.critical");
  return translateStatus(status, t);
}

function severityPillClass(status: PriorityVm["status"]) {
  if (status === "attention")
    return "rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[10px] font-semibold text-[#b91c1c]";
  if (status === "watch")
    return "rounded-full bg-[#fff7ed] px-2.5 py-0.5 text-[10px] font-semibold text-[#c2410c]";
  return "rounded-full bg-[#ecfdf3] px-2.5 py-0.5 text-[10px] font-semibold text-[#15803d]";
}

function forecastLabel(status: PriorityVm["status"], t: (key: string) => string) {
  if (status === "attention") return t("controlTower.riskToWeeklyTarget");
  if (status === "watch") return t("controlTower.monitorClosely");
  return t("controlTower.operatingWithinExpectedRange");
}

function forecastSupport(
  status: PriorityVm["status"],
  t: (key: string) => string
) {
  if (status === "attention")
    return t("controlTower.requiresInterventionWithin24h");
  if (status === "watch")
    return t("controlTower.preventEscalationNextCycle");
  return t("controlTower.noImmediateInterventionRequired");
}