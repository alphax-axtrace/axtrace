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

  const haiPhong = useMemo(
    () => vm.plants.find((plant) => plant.name === "Hai Phong") ?? null,
    [vm.plants]
  );

  return (
    <div className="w-full h-full min-h-0 overflow-auto bg-[#f6f8fc] text-[#0f172a]">
      <style jsx>{`
        .ct-shell {
          padding: 8px 12px 10px;
        }

        .ct-card {
          background: rgba(255, 255, 255, 0.97);
          border: 1px solid rgba(148, 163, 184, 0.14);
          border-radius: 16px;
          box-shadow: 0 8px 18px rgba(15, 23, 42, 0.04);
        }

        .ct-muted {
          color: #64748b;
        }

        .ct-live-dot {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: #475569;
          display: inline-block;
          animation: ctPulseLive 1.8s ease-in-out infinite;
        }

        .ct-johor-pulse {
          animation: ctPulseJohor 2s ease-in-out infinite;
        }

        @keyframes ctPulseLive {
          0%,
          100% {
            transform: scale(1);
            opacity: 0.9;
          }
          50% {
            transform: scale(1.18);
            opacity: 0.45;
          }
        }

        @keyframes ctPulseJohor {
          0% {
            transform: translate(-50%, -50%) scale(0.86);
            opacity: 0.68;
          }
          70% {
            transform: translate(-50%, -50%) scale(1.22);
            opacity: 0;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.22);
            opacity: 0;
          }
        }
      `}</style>

      <div className="ct-shell w-full max-w-none mx-auto">
        <header className="mb-2.5 flex flex-col gap-2 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <div className="flex items-end gap-2">
              <h1 className="text-[24px] md:text-[28px] xl:text-[30px] font-semibold tracking-[-0.035em] leading-none">
                <span className="text-[#2563eb]">AxTrace</span>
                <span className="text-[#0f172a]">
                  {" "}
                  Smart Factory {t("workspace.controlTower")}
                </span>
              </h1>
            </div>
            <div className="mt-1 text-[13px] md:text-[14px] text-[#334155] max-w-[860px]">
              {t("welcome.control_tower.tagline")}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 xl:justify-end">
            <div className="flex flex-wrap items-center gap-2.5 text-[12px] md:text-[13px] text-[#475569]">
              <span className="ct-live-dot" />
              <span className="font-semibold">{t("workspace.liveNetworkFeed")}</span>
              <span>
                {t("workspace.lastUpdated")} {time}
              </span>
              <span>• {t("workspace.feedInterval15m")}</span>
            </div>

            <div className="ct-card inline-flex items-center p-1">
              <button
                type="button"
                onClick={() => setViewMode("overview")}
                className={[
                  "px-3 py-1 rounded-full text-[12px] md:text-[13px] font-medium transition",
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
                  "px-3 py-1 rounded-full text-[12px] md:text-[13px] font-medium transition",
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

<section className="grid grid-cols-1 xl:grid-cols-[1.62fr_0.94fr] gap-3 items-start">
  <div>
    <section className="grid grid-cols-2 xl:grid-cols-4 gap-2">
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

    <div className="ct-card p-1">
      <div className="mb-1 flex items-center gap-2.5 flex-wrap">
        <h2 className="text-[16px] md:text-[17px] font-semibold tracking-[-0.02em]">
          {t("workspace.globalPlantStatus")}
        </h2>
        <span className="text-[#64748b] text-[10px]">
          ({t("workspace.liveRegionSubtitle")})
        </span>
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#10b981]/15 text-[#10b981] text-[10px] font-bold">
          ✓
        </span>
      </div>

      <div className="relative overflow-hidden rounded-[14px] border border-[#dbe5f1]">
        <div className="relative h-[220px] md:h-[232px] xl:h-[238px] 2xl:h-[248px] bg-[linear-gradient(135deg,#f8fbff_0%,#ebf4ff_52%,#dbeeff_100%)]">
          <MapBackdropWow />
          <MapConnections plants={vm.plants} mode={viewMode} />
          <MapSoftRegionHighlights />

          <div className="absolute left-[20px] top-[10px] text-[12px] tracking-[0.06em] text-[#475569]">
            {t("workspace.china")}
          </div>

          <div className="absolute left-[79.5%] top-[69%] text-[10px] text-[#475569] tracking-[0.04em] leading-[1.1] text-center whitespace-pre-line">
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
                className="absolute ct-johor-pulse rounded-full border-[4px] border-[#ef4444]/34"
                style={{
                  left: `${johor.x}%`,
                  top: `${johor.y}%`,
                  width: 38,
                  height: 38,
                }}
              />
              <div
                className="absolute ct-johor-pulse rounded-full border-[6px] border-[#ef4444]/14"
                style={{
                  left: `${johor.x}%`,
                  top: `${johor.y}%`,
                  width: 68,
                  height: 68,
                  animationDelay: "0.35s",
                }}
              />
            </>
          ) : null}

          {haiPhong ? (
            <div
              className="absolute rounded-full border-[3px] border-[#f59e0b]/38"
              style={{
                left: `calc(${haiPhong.x}% - 13px)`,
                top: `calc(${haiPhong.y}% - 13px)`,
                width: 26,
                height: 26,
              }}
            />
          ) : null}

          <div className="absolute inset-x-0 bottom-0 bg-white/90 backdrop-blur-sm border-t border-[#dbe5f1] px-3 py-1.5 flex flex-col gap-1 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-[11px] md:text-[12px]">
              <LegendDot color="#22c55e" label={t("workspace.stable")} />
              <LegendDot color="#f4b731" label={t("workspace.watch")} />
              <LegendDot color="#ef4444" label={t("workspace.attention")} />
            </div>
            <div className="text-[11px] md:text-[12px] font-medium text-[#334155]">
              {t("workspace.plantsRequireAttentionSummary")}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div className="ct-card p-1">
      <div className="mb-2 flex items-center gap-3 flex-wrap">
        <h2 className="text-[17px] md:text-[18px] font-semibold tracking-[-0.02em]">
          {t("workspace.factoryIntelligence")}
        </h2>
      </div>

      <div className="divide-y divide-[#e5edf6]">
        {vm.insights.map((item, index) => (
          <div
            key={`${item.text}-${index}`}
            className="py-2 flex items-start gap-2.5"
          >
            <span
              className={`mt-1 inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold shrink-0 ${
                index === 0
                  ? "bg-[#ef4444]/12 text-[#dc2626]"
                  : index === 1
                  ? "bg-[#f59e0b]/12 text-[#ca8a04]"
                  : "bg-[#10b981]/12 text-[#059669]"
              }`}
            >
              {index === 0 ? "!" : index === 1 ? "•" : "✓"}
            </span>
            <div className="text-[12px] md:text-[13px] leading-[1.48] text-[#0f172a] min-w-0">
              {renderInsightText(translateInsightText(item.text, t))}
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>

  <div>
    <div className="ct-card p-2">
      <div className="mb-1.5 flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-[15px] md:text-[16px] font-semibold tracking-[-0.02em]">
          {t("workspace.priorityAction")}
        </h2>
        <span className="rounded-full bg-[#fee2e2] text-[#b91c1c] px-2.5 py-0.5 text-[9px] font-semibold">
          {t("workspace.critical")}
        </span>
      </div>

      <div className="rounded-[16px] border border-[#fecaca] bg-[linear-gradient(180deg,#fff8f8_0%,#fffefe_100%)] p-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="text-[14px] font-semibold text-[#991b1b]">
            {translatePlantName("Johor", t)} — {t("workspace.critical")}
          </div>
          <div className="text-[11px] font-semibold text-[#991b1b]">
            OEE {vm.priority.oee.toFixed(1)}%
          </div>
        </div>

        <div className="mt-1.5 text-[12px] md:text-[13px] text-[#0f172a] leading-[1.35]">
          {translateIssueText(vm.priority.issue, t)}
        </div>

        <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white border border-[#fee2e2] px-3 py-2">
            <div className="text-[10px] ct-muted">{t("workspace.largestImpact")}</div>
            <div className="mt-1 text-[18px] md:text-[20px] font-semibold tracking-[-0.03em] text-[#dc2626]">
              {vm.priority.impact.toLocaleString()} {t("workspace.unitsPerDay")}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#f1d5d5] px-3 py-2">
            <div className="text-[10px] font-semibold text-[#7f1d1d]">
              {t("workspace.recommendation")}
            </div>
            <div className="mt-1 text-[11px] md:text-[12px] leading-[1.4] text-[#334155]">
              {t("workspace.johorRecommendation")}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div>
      <div className="mb-2 flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-[15px] md:text-[14px] font-semibold tracking-[-0.02em]">
          {t("workspace.factoryRanking")}
        </h2>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-[#e5edf6]">
        <div className="grid grid-cols-[32px_1fr_80px_36px] md:grid-cols-[34px_1fr_86px_40px] bg-[#f8fbff] px-3 py-1 text-[11px] font-semibold text-[#64748b] border-b border-[#e5edf6]">
          <div>#</div>
          <div>{t("workspace.plant")}</div>
          <div>{t("workspace.status")}</div>
          <div className="text-right">{t("workspace.trend")}</div>
        </div>

        <div>
          {vm.ranking.map((row, index) => (
            <div
              key={`${row.name}-${index}`}
              className="grid grid-cols-[32px_1fr_80px_36px] md:grid-cols-[34px_1fr_86px_40px] items-center px-3 py-1 border-b border-[#edf2f7] last:border-b-0 text-[11px] md:text-[12px]"
            >
              <div className="font-semibold text-[#334155]">{index + 1}</div>
              <div className="font-medium text-[#0f172a] min-w-0 truncate">
                {translatePlantName(row.name, t)}
              </div>
              <div className={statusTextClass(row.status)}>
                {translateStatus(row.status, t)}
              </div>
              <div className="flex justify-end">{renderTrend(row.trend)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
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
    <div className="ct-card px-4 py-1.5 min-h-[60px]">
      <div className="text-[10px] text-[#64748b]">{label}</div>
      <div className="mt-1 text-[18px] md:text-[22px] xl:text-[24px] leading-none font-semibold text-[#0f172a] tracking-[-0.03em]">
        {value}
      </div>
      <div
        className={`mt-1 text-[10px] font-medium ${signalClassName ?? "text-[#64748b]"}`}
      >
        {signal}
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

  const labelTone =
    plant.status === "stable"
      ? "text-[#166534]"
      : plant.status === "watch"
      ? "text-[#92400e]"
      : "text-[#991b1b]";

  const labelPosition =
    isJohor
      ? "left-[12px] top-[8px]"
      : isHaiPhong
      ? "left-[12px] top-[2px]"
      : plant.name === "Ningbo"
      ? "left-[10px] top-[-20px]"
      : plant.name === "Wuxi"
      ? "left-[-2px] top-[10px]"
      : plant.name === "Hefei"
      ? "left-[28px] top-[2px]"
      : plant.name === "Chongqing"
      ? "left-[12px] top-[-8px]"
      : plant.name === "Chonburi"
      ? "left-[8px] top-[10px]"
      : "left-[12px] top-[-4px]";

  return (
    <div
      className="absolute transition-opacity duration-300"
      style={{
        left: `${plant.x}%`,
        top: `${plant.y}%`,
        transform: "translate(-50%, -50%)",
        opacity: isSoftened ? 0.46 : 1,
      }}
    >
      <div
        className={`absolute rounded-full ${
          isJohor ? "shadow-[0_0_14px_rgba(239,68,68,0.44)]" : ""
        }`}
        style={{
          width: isJohor ? 13 : isHaiPhong ? 11 : 8,
          height: isJohor ? 13 : isHaiPhong ? 11 : 8,
          background:
            plant.status === "stable"
              ? "#22c55e"
              : plant.status === "watch"
              ? "#f4b731"
              : "#ef4444",
          border: "2px solid rgba(255,255,255,0.94)",
        }}
      />

      <div className={`absolute ${labelPosition}`}>
        <div
          className={`max-w-[96px] rounded-2xl border px-2 py-1 backdrop-blur-sm shadow-[0_8px_16px_rgba(15,23,42,0.08)] ${
            isJohor
              ? "bg-white/92 border-[#f8caca]"
              : isHaiPhong
              ? "bg-white/90 border-[#fde3b0]"
              : "bg-white/88 border-[#dfe8f1]"
          }`}
        >
          <div
            className={`text-[11px] md:text-[13px] font-semibold leading-none ${labelTone}`}
          >
            {translatePlantName(plant.name, t)}
          </div>
          <div
            className={`mt-1 text-[11px] md:text-[13px] font-semibold leading-none ${labelTone}`}
          >
            {plant.oee.toFixed(1)}%
          </div>
          {plant.issue ? (
            <div className="mt-1 text-[9px] md:text-[10px] leading-[1.15] text-[#475569]">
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
    <div className="flex items-center gap-1.5 text-[11px] md:text-[12px] text-[#334155]">
      <span
        className="inline-flex h-3 w-3 rounded-full border border-white/70"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </div>
  );
}

function MapBackdropWow() {
  return (
    <div className="absolute inset-0">
      <svg
        viewBox="0 0 1200 700"
        className="w-full h-full"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ocean-wow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f9fbff" />
            <stop offset="45%" stopColor="#edf5ff" />
            <stop offset="100%" stopColor="#dceefe" />
          </linearGradient>
          <linearGradient id="land-wow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
            <stop offset="100%" stopColor="rgba(241,245,249,0.82)" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="1200" height="700" fill="url(#ocean-wow)" />

        <path
          d="M0 150 C140 118 248 138 356 124 C468 110 592 142 710 132 C860 120 1010 144 1200 172 L1200 0 L0 0 Z"
          fill="rgba(255,255,255,0.26)"
        />

        <path
          d="M0 700 L0 180 C120 146 252 176 370 158 C490 142 620 194 740 178 C848 164 950 204 1046 242 C1108 266 1158 278 1200 288 L1200 700 Z"
          fill="url(#land-wow)"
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
      <div className="absolute left-[45%] top-[60%] h-[82px] w-[82px] rounded-full bg-[#ef4444]/10 blur-[2px]" />
      <div className="absolute left-[61%] top-[42%] h-[72px] w-[72px] rounded-full bg-[#f59e0b]/8 blur-[2px]" />
      <div className="absolute left-[76%] top-[18%] h-[94px] w-[150px] rounded-full bg-[#93c5fd]/14 blur-[18px]" />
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
              : 0.18
            : route.tone === "red"
            ? 0.5
            : 0.34;

        const stroke =
          route.tone === "red"
            ? "rgba(239,68,68,0.7)"
            : "rgba(245,158,11,0.56)";

        return (
          <path
            key={`${route.from}-${route.to}`}
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth={route.tone === "red" ? 3.5 : 2.5}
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
    return <span className="text-[#16a34a] text-sm font-semibold">↗</span>;
  }

  if (trend === "down") {
    return <span className="text-[#dc2626] text-sm font-semibold">↘</span>;
  }

  return <span className="text-[#64748b] text-sm font-semibold">→</span>;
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