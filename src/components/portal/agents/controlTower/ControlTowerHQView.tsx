"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/ControlTowerHQView.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-03
   - REWORK: single-monitor WOW layout closer to approved mockup
   - REWORK: compact KPI strip with lower visual weight
   - REWORK: balanced map / priority rail composition
   - REWORK: compact intelligence + ranking blocks to avoid inner scroll
   - FIX: localized plant names and issue text
   - KEEP: overview / attention toggle
   - KEEP: no any

   2026-04-04
   - FIX: responsive layout for different monitor sizes and widths
   - FIX: reduce excessive white space on larger screens
   - FIX: title sizing and spacing away from sidebar
   - FIX: mobile layout stacking and map/card sizing
   - FIX: remove animations to avoid map rendering issues
   - FIX: reduce map label overlap with explicit label placements
   - FIX: right rail now scales more naturally across breakpoints
   - FIX: desktop layout switches to two-column earlier at xl breakpoint
   - FIX: attention panel now renders for desktop as well, not only mobile
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import { useControlTowerVM } from "@/lib/agents/demo/useControlTowerVM";

type TrendDirection = "up" | "down" | "flat";
type PlantStatus = "stable" | "watch" | "attention";
type ViewMode = "overview" | "attention";

type PlantVm = {
  name: string;
  oee: number;
  status: PlantStatus;
  x: number;
  y: number;
  issue?: string;
};

type RankingVm = {
  name: string;
  status: string;
  trend: TrendDirection;
};

type InsightVm = {
  text: string;
};

type ControlTowerVm = {
  kpis: {
    oee: number;
    output: number;
    downtime: number;
    plants: number;
    atRisk: number;
  };
  plants: PlantVm[];
  priority: {
    name: string;
    oee: number;
    issue: string;
    impact: number;
  };
  ranking: RankingVm[];
  insights: InsightVm[];
};

type LabelPlacement = {
  dx: number;
  dy: number;
  width: number;
  issueOnMobile?: boolean;
};

const LABEL_PLACEMENTS: Record<string, LabelPlacement> = {
  Ningbo: { dx: 10, dy: -48, width: 92 },
  Wuxi: { dx: 10, dy: 8, width: 82 },
  Hefei: { dx: 20, dy: -8, width: 82 },
  Chongqing: { dx: 10, dy: -6, width: 92 },
  Chonburi: { dx: -10, dy: 14, width: 90 },
  Johor: { dx: 4, dy: 16, width: 88, issueOnMobile: true },
  "Hai Phong": { dx: 14, dy: 0, width: 96, issueOnMobile: true },
};

export default function ControlTowerHQView() {
  const vm = useControlTowerVM() as ControlTowerVm;
  const { t } = useI18n();
  const [time, setTime] = useState<string>("");
  const [viewMode, setViewMode] = useState<ViewMode>("overview");

  useEffect(() => {
    const update = () =>
      setTime(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );

    update();
    const interval = window.setInterval(update, 3000);
    return () => window.clearInterval(interval);
  }, []);

  const johor = useMemo(
    () => vm.plants.find((plant) => plant.name === "Johor") ?? null,
    [vm.plants]
  );

  const attentionPlants = useMemo(
    () =>
      vm.plants
        .filter((plant) => plant.status === "attention")
        .sort((a, b) => a.oee - b.oee),
    [vm.plants]
  );

  return (
    <div className="h-full w-full min-h-0 overflow-auto bg-[#f6f8fc] text-[#0f172a]">
      <style jsx>{`
        .ct-shell {
          padding: 12px 12px 20px;
        }

        @media (min-width: 768px) {
          .ct-shell {
            padding: 14px 16px 24px;
          }
        }

        @media (min-width: 1280px) {
          .ct-shell {
            padding: 14px 18px 28px;
          }
        }

        .ct-card {
          background: rgba(255, 255, 255, 0.98);
          border: 1px solid rgba(148, 163, 184, 0.14);
          border-radius: 18px;
          box-shadow: 0 8px 18px rgba(15, 23, 42, 0.045);
        }

        .ct-muted {
          color: #64748b;
        }

        .ct-live-dot {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: #2563eb;
          display: inline-block;
          box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.12);
        }
      `}</style>

      <div className="ct-shell mx-auto w-full max-w-[1800px]">
        <header className="mb-3 flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0 pr-1">
            <h1 className="text-[18px] leading-[1.05] tracking-[-0.04em] text-[#0f172a] sm:text-[22px] md:text-[26px] xl:text-[30px] 2xl:text-[32px] font-semibold">
              <span className="text-[#2563eb]">AxTrace</span>
              <span> Smart Factory {t("workspace.controlTower")}</span>
            </h1>

            <div className="mt-1.5 max-w-[980px] text-[12px] leading-[1.35] text-[#475569] sm:text-[13px] md:text-[14px]">
              {t("welcome.control_tower.tagline")}
            </div>
          </div>

          <div className="flex flex-col gap-2 xl:items-end">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#475569] sm:text-[12px] md:text-[13px]">
              <span className="ct-live-dot" />
              <span className="font-semibold text-[#334155]">
                {t("workspace.liveNetworkFeed")}
              </span>
              <span>
                {t("workspace.lastUpdated")} {time}
              </span>
              <span>• {t("workspace.feedInterval15m")}</span>
            </div>

            <div className="ct-card inline-flex w-fit items-center p-1">
              <button
                type="button"
                onClick={() => setViewMode("overview")}
                className={[
                  "rounded-full px-3 py-1 text-[12px] font-medium transition sm:text-[13px]",
                  viewMode === "overview"
                    ? "bg-[#0f172a] text-white"
                    : "text-[#475569] hover:bg-[#f1f5f9]",
                ].join(" ")}
              >
                {t("workspace.overview")}
              </button>
              <button
                type="button"
                onClick={() => setViewMode("attention")}
                className={[
                  "rounded-full px-3 py-1 text-[12px] font-medium transition sm:text-[13px]",
                  viewMode === "attention"
                    ? "bg-[#0f172a] text-white"
                    : "text-[#475569] hover:bg-[#f1f5f9]",
                ].join(" ")}
              >
                {t("workspace.attentionView")}
              </button>
            </div>
          </div>
        </header>

        <section className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.92fr)] 2xl:grid-cols-[minmax(0,1.6fr)_minmax(360px,0.94fr)]">
          <div className="min-w-0 space-y-3">
            <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              <KpiCard
                label={t("workspace.networkOee")}
                value={`${vm.kpis.oee.toFixed(1)}%`}
                signal={`▲ +2.1% ${t("workspace.vsPrior")}`}
                signalClassName="text-[#16a34a]"
              />
              <KpiCard
                label={t("workspace.outputPerDay")}
                value={vm.kpis.output.toLocaleString()}
                signal={`▲ +4.8% ${t("workspace.throughput")}`}
                signalClassName="text-[#16a34a]"
              />
              <KpiCard
                label={t("workspace.downtime")}
                value={`${vm.kpis.downtime.toFixed(1)}%`}
                signal={`▲ +1.0% ${t("workspace.loss")}`}
                signalClassName="text-[#dc2626]"
              />
              <KpiCard
                label={t("workspace.connectedPlants")}
                value={String(vm.kpis.plants)}
                signal={`${vm.kpis.atRisk} ${t("workspace.attentionRequired")}`}
                signalClassName="text-[#ca8a04]"
              />
            </section>

            <section className="ct-card p-2 sm:p-3">
              <div className="mb-2 flex flex-wrap items-center gap-2.5">
                <h2 className="text-[16px] font-semibold tracking-[-0.02em] sm:text-[17px] md:text-[18px]">
                  {t("workspace.globalPlantStatus")}
                </h2>
                <span className="text-[10px] text-[#64748b] sm:text-[11px] md:text-[12px]">
                  ({t("workspace.liveRegionSubtitle")})
                </span>
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#10b981]/15 text-[10px] font-bold text-[#10b981]">
                  ✓
                </span>
              </div>

              <div className="relative overflow-hidden rounded-[16px] border border-[#dbe5f1]">
                <div className="relative h-[290px] bg-[linear-gradient(135deg,#f8fbff_0%,#eef5ff_52%,#dceeff_100%)] sm:h-[330px] lg:h-[360px] xl:h-[390px] 2xl:h-[420px]">
                  <MapBackdrop />
                  <MapConnections plants={vm.plants} mode={viewMode} />
                  <MapSoftRegionHighlights />

                  <div className="absolute left-[14px] top-[10px] text-[11px] tracking-[0.06em] text-[#475569] sm:left-[18px] sm:text-[12px]">
                    {t("workspace.china")}
                  </div>

                  <div className="absolute right-[10%] top-[66%] hidden text-center text-[10px] leading-[1.1] tracking-[0.04em] text-[#475569] sm:block xl:text-[11px]">
                    {t("workspace.southeastAsia")}
                  </div>

                  {vm.plants.map((plant) => (
                    <PlantNode
                      key={plant.name}
                      plant={plant}
                      mode={viewMode}
                      t={t}
                    />
                  ))}

                  {johor ? (
                    <>
                      <div
                        className="absolute rounded-full border-[4px] border-[#ef4444]/28"
                        style={{
                          left: `${johor.x}%`,
                          top: `${johor.y}%`,
                          width: 40,
                          height: 40,
                          transform: "translate(-50%, -50%)",
                        }}
                      />
                      <div
                        className="absolute rounded-full border-[8px] border-[#ef4444]/10"
                        style={{
                          left: `${johor.x}%`,
                          top: `${johor.y}%`,
                          width: 70,
                          height: 70,
                          transform: "translate(-50%, -50%)",
                        }}
                      />
                    </>
                  ) : null}

                  <div className="absolute inset-x-0 bottom-0 border-t border-[#dbe5f1] bg-white/92 px-3 py-2 backdrop-blur-sm">
                    <div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex flex-wrap items-center gap-3 text-[11px] sm:text-[12px]">
                        <LegendDot color="#22c55e" label={t("workspace.stable")} />
                        <LegendDot color="#f4b731" label={t("workspace.watch")} />
                        <LegendDot color="#ef4444" label={t("workspace.attention")} />
                      </div>
                      <div className="text-[11px] font-medium text-[#334155] sm:text-[12px]">
                        {t("workspace.plantsRequireAttentionSummary")}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="ct-card p-2 sm:p-3">
              <div className="mb-1.5 flex items-center gap-2">
                <h2 className="text-[16px] font-semibold tracking-[-0.02em] sm:text-[17px] md:text-[18px]">
                  {t("workspace.factoryIntelligence")}
                </h2>
              </div>

              <div className="divide-y divide-[#e5edf6]">
                {vm.insights.map((item, index) => (
                  <div
                    key={`${item.text}-${index}`}
                    className="flex items-start gap-2.5 py-2.5"
                  >
                    <span
                      className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                        index === 0
                          ? "bg-[#ef4444]/12 text-[#dc2626]"
                          : index === 1
                          ? "bg-[#f59e0b]/12 text-[#ca8a04]"
                          : "bg-[#10b981]/12 text-[#059669]"
                      }`}
                    >
                      {index === 0 ? "!" : index === 1 ? "•" : "✓"}
                    </span>

                    <div className="min-w-0 text-[12px] leading-[1.48] text-[#0f172a] sm:text-[13px] md:text-[14px]">
                      {renderInsightText(translateInsightText(item.text, t))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="min-w-0 space-y-3">
            {viewMode === "attention" ? (
              <section className="ct-card p-2 sm:p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold tracking-[-0.02em] sm:text-[16px] md:text-[18px]">
                    {t("workspace.attention")}
                  </h2>
                  <span className="rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[10px] font-semibold text-[#b91c1c]">
                    {attentionPlants.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {attentionPlants.map((plant) => (
                    <AttentionCard key={`attention-${plant.name}`} plant={plant} t={t} />
                  ))}
                </div>
              </section>
            ) : (
              <section className="ct-card p-2 sm:p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold tracking-[-0.02em] sm:text-[16px] md:text-[18px]">
                    {t("workspace.priorityAction")}
                  </h2>
                  <span className="rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[10px] font-semibold text-[#b91c1c]">
                    {t("workspace.critical")}
                  </span>
                </div>

                <div className="rounded-[18px] border border-[#fecaca] bg-[linear-gradient(180deg,#fff8f8_0%,#fffefe_100%)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[14px] font-semibold text-[#991b1b] sm:text-[15px]">
                      {translatePlantName("Johor", t)} — {t("workspace.critical")}
                    </div>
                    <div className="text-[11px] font-semibold text-[#991b1b] sm:text-[12px]">
                      OEE {vm.priority.oee.toFixed(1)}%
                    </div>
                  </div>

                  <div className="mt-1.5 text-[12px] leading-[1.4] text-[#0f172a] sm:text-[13px] md:text-[14px]">
                    {translateIssueText(vm.priority.issue, t)}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#fee2e2] bg-white px-3 py-3">
                      <div className="text-[10px] text-[#64748b] sm:text-[11px]">
                        {t("workspace.largestImpact")}
                      </div>
                      <div className="mt-1 text-[22px] font-semibold tracking-[-0.035em] text-[#dc2626] sm:text-[24px] md:text-[28px]">
                        {vm.priority.impact.toLocaleString()} {t("workspace.unitsPerDay")}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#f1d5d5] bg-white px-3 py-3">
                      <div className="text-[10px] font-semibold text-[#7f1d1d] sm:text-[11px]">
                        {t("workspace.recommendation")}
                      </div>
                      <div className="mt-1 text-[11px] leading-[1.45] text-[#334155] sm:text-[12px] md:text-[13px]">
                        {t("workspace.johorRecommendation")}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section className="ct-card overflow-hidden">
              <div className="border-b border-[#e5edf6] px-3 py-2">
                <h2 className="text-[15px] font-semibold tracking-[-0.02em] sm:text-[16px] md:text-[18px]">
                  {t("workspace.factoryRanking")}
                </h2>
              </div>

              <div className="grid grid-cols-[32px_1fr_86px_36px] bg-[#f8fbff] px-3 py-2 text-[11px] font-semibold text-[#64748b] md:grid-cols-[36px_1fr_96px_40px]">
                <div>#</div>
                <div>{t("workspace.plant")}</div>
                <div>{t("workspace.status")}</div>
                <div className="text-right">{t("workspace.trend")}</div>
              </div>

              <div>
                {vm.ranking.map((row, index) => (
                  <div
                    key={`${row.name}-${index}`}
                    className="grid grid-cols-[32px_1fr_86px_36px] items-center border-t border-[#edf2f7] px-3 py-2 text-[12px] md:grid-cols-[36px_1fr_96px_40px] md:text-[13px]"
                  >
                    <div className="font-semibold text-[#334155]">{index + 1}</div>
                    <div className="min-w-0 truncate font-medium text-[#0f172a]">
                      {translatePlantName(row.name, t)}
                    </div>
                    <div className={statusTextClass(row.status)}>
                      {translateStatus(row.status, t)}
                    </div>
                    <div className="flex justify-end">{renderTrend(row.trend)}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </section>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  signal,
  signalClassName,
}: {
  label: string;
  value: string;
  signal: string;
  signalClassName?: string;
}) {
  return (
    <div className="ct-card min-h-[84px] px-3 py-2 sm:min-h-[90px] sm:px-4">
      <div className="text-[10px] text-[#64748b] sm:text-[11px]">{label}</div>
      <div className="mt-1 text-[20px] leading-none font-semibold tracking-[-0.035em] text-[#0f172a] sm:text-[24px] xl:text-[26px]">
        {value}
      </div>
      <div
        className={`mt-1 text-[10px] font-medium sm:text-[11px] ${signalClassName ?? "text-[#64748b]"}`}
      >
        {signal}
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
    <div className="rounded-[18px] border border-[#fecaca] bg-[linear-gradient(180deg,#fff8f8_0%,#fffefe_100%)] px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-[#b42318] sm:text-[15px]">
            {translatePlantName(plant.name, t)}
          </div>
          {plant.issue ? (
            <div className="mt-1 text-[12px] leading-[1.35] text-[#475569] sm:text-[13px]">
              {translateIssueText(plant.issue, t)}
            </div>
          ) : null}
        </div>

        <div className="shrink-0 text-[14px] font-semibold text-[#ef4444] sm:text-[15px]">
          {plant.oee.toFixed(1)}%
        </div>
      </div>
    </div>
  );
}

function PlantNode({
  plant,
  mode,
  t,
}: {
  plant: PlantVm;
  mode: ViewMode;
  t: (key: string) => string;
}) {
  const isJohor = plant.name === "Johor";
  const isHaiPhong = plant.name === "Hai Phong";
  const isAttention = plant.status === "attention";
  const isSoftened = mode === "attention" && !isAttention;

  const placement = LABEL_PLACEMENTS[plant.name] ?? {
    dx: 10,
    dy: -8,
    width: 84,
  };

  const labelTone =
    plant.status === "stable"
      ? "text-[#166534]"
      : plant.status === "watch"
      ? "text-[#92400e]"
      : "text-[#991b1b]";

  const borderTone =
    plant.status === "stable"
      ? "border-[#d9f2e3]"
      : plant.status === "watch"
      ? "border-[#f7dfb0]"
      : "border-[#f8caca]";

  const bgTone =
    plant.status === "stable"
      ? "bg-white/92"
      : plant.status === "watch"
      ? "bg-white/92"
      : "bg-white/94";

  const issueClassName = placement.issueOnMobile
    ? "mt-1 text-[9px] leading-[1.15] text-[#475569] sm:text-[10px]"
    : "mt-1 hidden text-[9px] leading-[1.15] text-[#475569] md:block";

  return (
    <div
      className="absolute"
      style={{
        left: `${plant.x}%`,
        top: `${plant.y}%`,
        transform: "translate(-50%, -50%)",
        opacity: isSoftened ? 0.42 : 1,
      }}
    >
      <div
        className={`absolute rounded-full ${
          isJohor ? "shadow-[0_0_14px_rgba(239,68,68,0.22)]" : ""
        }`}
        style={{
          width: isJohor ? 14 : isHaiPhong ? 12 : 9,
          height: isJohor ? 14 : isHaiPhong ? 12 : 9,
          background:
            plant.status === "stable"
              ? "#22c55e"
              : plant.status === "watch"
              ? "#f4b731"
              : "#ef4444",
          border: "2px solid rgba(255,255,255,0.96)",
        }}
      />

      <div
        className="absolute"
        style={{
          left: placement.dx,
          top: placement.dy,
          width: placement.width,
        }}
      >
        <div
          className={`rounded-[16px] border px-2 py-1.5 shadow-[0_8px_16px_rgba(15,23,42,0.08)] backdrop-blur-sm ${borderTone} ${bgTone}`}
        >
          <div
            className={`text-[11px] font-semibold leading-none sm:text-[12px] ${labelTone}`}
          >
            {translatePlantName(plant.name, t)}
          </div>
          <div
            className={`mt-1 text-[11px] font-semibold leading-none sm:text-[12px] ${labelTone}`}
          >
            {plant.oee.toFixed(1)}%
          </div>

          {plant.issue ? (
            <div className={issueClassName}>
              {translateIssueText(plant.issue, t)}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-[#334155] sm:text-[12px]">
      <span
        className="inline-flex h-3 w-3 rounded-full border border-white/70"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </div>
  );
}

function MapBackdrop() {
  return (
    <div className="absolute inset-0">
      <svg
        viewBox="0 0 1200 700"
        className="h-full w-full"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ocean-base" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f9fbff" />
            <stop offset="45%" stopColor="#edf5ff" />
            <stop offset="100%" stopColor="#dceefe" />
          </linearGradient>
          <linearGradient id="land-base" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.54)" />
            <stop offset="100%" stopColor="rgba(241,245,249,0.82)" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="1200" height="700" fill="url(#ocean-base)" />

        <path
          d="M0 150 C140 118 248 138 356 124 C468 110 592 142 710 132 C860 120 1010 144 1200 172 L1200 0 L0 0 Z"
          fill="rgba(255,255,255,0.26)"
        />

        <path
          d="M0 700 L0 180 C120 146 252 176 370 158 C490 142 620 194 740 178 C848 164 950 204 1046 242 C1108 266 1158 278 1200 288 L1200 700 Z"
          fill="url(#land-base)"
        />

        <path
          d="M70 182 L128 158 L190 186 L262 166 L338 190 L422 166 L510 198 L596 188 L688 214 L780 188 L874 222 L968 198 L1088 228"
          fill="none"
          stroke="rgba(148,163,184,.24)"
          strokeWidth="2"
        />
        <path
          d="M86 270 L152 300 L240 278 L328 300 L420 292 L520 330 L630 308 L742 342 L852 326 L962 354"
          fill="none"
          stroke="rgba(148,163,184,.16)"
          strokeWidth="2"
        />
        <path
          d="M176 514 L282 476 L380 490 L486 456 L590 482 L700 448 L798 494"
          fill="none"
          stroke="rgba(148,163,184,.12)"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

function MapSoftRegionHighlights() {
  return (
    <>
      <div className="absolute left-[44%] top-[60%] h-[72px] w-[72px] rounded-full bg-[#ef4444]/8 blur-[2px] sm:h-[84px] sm:w-[84px]" />
      <div className="absolute left-[60%] top-[43%] h-[62px] w-[62px] rounded-full bg-[#f59e0b]/7 blur-[2px] sm:h-[72px] sm:w-[72px]" />
      <div className="absolute left-[76%] top-[18%] h-[88px] w-[132px] rounded-full bg-[#93c5fd]/12 blur-[18px]" />
    </>
  );
}

function MapConnections({
  plants,
  mode,
}: {
  plants: PlantVm[];
  mode: ViewMode;
}) {
  const asPoint = (name: string) => {
    const plant = plants.find((item) => item.name === name);
    if (!plant) return null;
    return {
      x: (plant.x / 100) * 1200,
      y: (plant.y / 100) * 700,
    };
  };

  const routes = [
    { from: "Ningbo", to: "Johor", tone: "red" },
    { from: "Wuxi", to: "Johor", tone: "red" },
    { from: "Hefei", to: "Hai Phong", tone: "amber" },
    { from: "Chongqing", to: "Hai Phong", tone: "amber" },
  ] as const;

  const pathFor = (fromName: string, toName: string) => {
    const from = asPoint(fromName);
    const to = asPoint(toName);
    if (!from || !to) return null;

    const midX = (from.x + to.x) / 2;
    const lift = from.y < to.y ? -90 : -70;
    return `M ${from.x} ${from.y} Q ${midX} ${to.y + lift} ${to.x} ${to.y}`;
  };

  return (
    <svg
      viewBox="0 0 1200 700"
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {routes.map((route) => {
        const d = pathFor(route.from, route.to);
        if (!d) return null;

        const isPriority = route.to === "Johor" || route.to === "Hai Phong";
        const opacity =
          mode === "attention"
            ? isPriority
              ? 0.9
              : 0.16
            : route.tone === "red"
            ? 0.42
            : 0.28;

        const stroke =
          route.tone === "red"
            ? "rgba(239,68,68,0.58)"
            : "rgba(245,158,11,0.48)";

        return (
          <path
            key={`${route.from}-${route.to}`}
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth={route.tone === "red" ? 3 : 2.25}
            strokeLinecap="round"
            opacity={opacity}
          />
        );
      })}
    </svg>
  );
}

function renderTrend(trend: TrendDirection) {
  if (trend === "up") {
    return <span className="text-sm font-semibold text-[#16a34a]">↗</span>;
  }

  if (trend === "down") {
    return <span className="text-sm font-semibold text-[#dc2626]">↘</span>;
  }

  return <span className="text-sm font-semibold text-[#64748b]">→</span>;
}

function statusTextClass(status: string): string {
  const normalized = status.trim().toLowerCase();

  if (normalized === "stable") return "font-medium text-[#059669]";
  if (normalized === "watch") return "font-medium text-[#ca8a04]";
  if (normalized === "attention") return "font-medium text-[#dc2626]";

  return "font-medium text-[#475569]";
}

function translateStatus(status: string, t: (key: string) => string): string {
  const normalized = status.trim().toLowerCase();

  if (normalized === "stable") return t("workspace.stable");
  if (normalized === "watch") return t("workspace.watch");
  if (normalized === "attention") return t("workspace.attention");

  return status;
}

function translateIssueText(
  text: string,
  t: (key: string) => string
): string {
  if (
    text === "Testing bottleneck" ||
    text === "Testing bottleneck limiting output"
  ) {
    return t("workspace.issueTestingBottleneck");
  }

  if (text === "High downtime") {
    return t("workspace.issueHighDowntime");
  }

  return text;
}

function translateInsightText(
  text: string,
  t: (key: string) => string
): string {
  if (text.includes("Johor: Primary constraint in network")) {
    return t("workspace.insightJohor");
  }

  if (text.includes("Hefei: Operational stability improving")) {
    return t("workspace.insightHefei");
  }

  if (text.includes("Ningbo: Sustained high performance")) {
    return t("workspace.insightNingbo");
  }

  return text;
}

function renderInsightText(text: string) {
  const firstColon = text.indexOf(":");

  if (firstColon <= 0) {
    return <span>{text}</span>;
  }

  const lead = text.slice(0, firstColon + 1);
  const rest = text.slice(firstColon + 1).trim();

  return (
    <>
      <span className="font-semibold">{lead}</span>{" "}
      <span className="text-[#334155]">{rest}</span>
    </>
  );
}

function translatePlantName(name: string, t: (key: string) => string): string {
  switch (name) {
    case "Ningbo":
      return t("workspace.plantNingbo");
    case "Wuxi":
      return t("workspace.plantWuxi");
    case "Hefei":
      return t("workspace.plantHefei");
    case "Chongqing":
      return t("workspace.plantChongqing");
    case "Chonburi":
      return t("workspace.plantChonburi");
    case "Johor":
      return t("workspace.plantJohor");
    case "Hai Phong":
      return t("workspace.plantHaiPhong");
    default:
      return name;
  }
}