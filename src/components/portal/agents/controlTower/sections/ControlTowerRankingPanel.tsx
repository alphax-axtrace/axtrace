"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/sections/ControlTowerRankingPanel.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - REWORK: compact executive ranking panel for single-screen visibility
   - FIX: benchmark row made visually dominant for #1 plant
   - FIX: clearer top performer styling with stronger left rail and badge
   - FIX: keep OEE / Status / Trend alignment clean
   - FIX: compact trend badge and rank badge
   - KEEP: top 3 emphasis + attention tint
   - KEEP: no any
   ====================================================================== */

import {
  getStatusColor,
  translatePlantName,
  translateStatus,
} from "../helpers";
import type { TrendDirection } from "../map/types";

type RankingVm = {
  name: string;
  status: string;
  trend: TrendDirection;
  oee?: number;
};

type ControlTowerRankingPanelProps = {
  ranking: RankingVm[];
  activePlantName: string | null;
  onPlantHover: (plantName: string) => void;
  onPlantLeave: () => void;
  t: (key: string) => string;
};

export default function ControlTowerRankingPanel({
  ranking,
  activePlantName,
  onPlantHover,
  onPlantLeave,
  t,
}: ControlTowerRankingPanelProps) {
  return (
    <section className="overflow-hidden rounded-[20px] border border-[rgba(148,163,184,0.14)] bg-white shadow-[0_10px_22px_rgba(15,23,42,0.05)]">
      <div className="border-b border-[#e5edf6] px-4 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold leading-[1.1] tracking-[-0.02em] text-[#0f172a]">
              {t("controlTower.factoryRanking")}
            </h2>
            <div className="mt-0.5 text-[11px] text-[#64748b]">
              {t("controlTower.rankingSubtitle")}
            </div>
          </div>

          <div className="rounded-full bg-[#f8fafc] px-2.5 py-0.5 text-[10px] font-medium text-[#475569]">
            {ranking.length} {t("controlTower.activePlants")}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[34px_minmax(0,1fr)_88px_108px_48px] bg-[#f8fbff] px-4 py-2 text-[10px] font-semibold text-[#64748b] md:grid-cols-[36px_minmax(0,1fr)_92px_112px_52px] md:text-[11px]">
        <div>#</div>
        <div>{t("controlTower.plant")}</div>
        <div className="pr-2 text-right">{t("controlTower.oee")}</div>
        <div className="flex justify-center">
          <div className="w-[92px] text-center">{t("controlTower.status")}</div>
        </div>
        <div className="text-right">{t("controlTower.trend")}</div>
      </div>

      <div>
        {ranking.map((row, index) => {
          const normalizedStatus = row.status.trim().toLowerCase();
          const isActive = activePlantName === row.name;
          const isAttention = normalizedStatus === "attention";
          const isTopThree = index < 3;
          const isTopOne = index === 0;

          const rowClassName = isActive
            ? "bg-[#eef4ff] shadow-[inset_3px_0_0_#2563eb]"
            : isAttention
            ? "bg-[#fff7f7] hover:bg-[#fff1f1]"
            : isTopOne
            ? "bg-[linear-gradient(90deg,#f5fff8_0%,#ffffff_100%)] shadow-[inset_4px_0_0_#16a34a] hover:bg-[#f7fcf8]"
            : isTopThree
            ? "bg-[#fcfdff] hover:bg-[#f8fafc]"
            : "hover:bg-[#f8fafc]";

          const rankBadgeClassName = isTopThree
            ? index === 0
              ? "bg-[#dcfce7] text-[#15803d] ring-1 ring-[#16a34a]/20 shadow-[0_4px_10px_rgba(22,163,74,0.10)]"
              : index === 1
              ? "bg-[#eff6ff] text-[#2563eb]"
              : "bg-[#fff7ed] text-[#c2410c]"
            : "bg-[#f8fafc] text-[#475569]";

          return (
            <div
              key={`${row.name}-${index}`}
              onMouseEnter={() => onPlantHover(row.name)}
              onMouseLeave={onPlantLeave}
              className={[
                "grid cursor-pointer grid-cols-[34px_minmax(0,1fr)_88px_108px_48px] items-center border-t border-[#edf2f7] px-4 py-2 text-[11px] transition md:grid-cols-[36px_minmax(0,1fr)_92px_112px_52px] md:text-[12px]",
                rowClassName,
              ].join(" ")}
            >
              <div>
                <span
                  className={[
                    "inline-flex min-w-[24px] items-center justify-center rounded-full px-1.5 py-[2px] text-[10px] font-semibold",
                    rankBadgeClassName,
                  ].join(" ")}
                >
                  {index + 1}
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div
                    className={[
                      "truncate",
                      isActive
                        ? "font-semibold text-[#1d4ed8]"
                        : isTopOne
                        ? "font-semibold text-[#166534]"
                        : "font-medium text-[#0f172a]",
                    ].join(" ")}
                  >
                    {translatePlantName(row.name, t)}
                  </div>

                  {isTopOne ? (
                    <span className="shrink-0 rounded-full bg-[#ecfdf3] px-2 py-[2px] text-[9px] font-semibold uppercase tracking-[0.04em] text-[#15803d] ring-1 ring-[#16a34a]/15">
                      {t("controlTower.benchmark")}
                    </span>
                  ) : null}
                </div>

                {isTopThree ? (
                  <div
                    className={[
                      "mt-0.5 truncate text-[10px]",
                      isTopOne ? "font-medium text-[#16a34a]" : "text-[#94a3b8]",
                    ].join(" ")}
                  >
                    {index === 0
                      ? t("controlTower.topPerformer")
                      : index === 1
                      ? t("controlTower.strongPerformer")
                      : t("controlTower.stableContributor")}
                  </div>
                ) : null}
              </div>

              <div
                className={[
                  "pr-2 text-right text-[13px] font-semibold tracking-[-0.025em]",
                  isActive ? "text-[#1d4ed8]" : isTopOne ? "text-[#166534]" : "text-[#0f172a]",
                ].join(" ")}
              >
                {row.oee !== undefined ? `${row.oee.toFixed(1)}%` : "-"}
              </div>

              <div className="flex justify-center">
                <span
                  className={[
                    "inline-flex w-[92px] items-center justify-center rounded-full px-2.5 py-[4px] text-[10px] font-semibold",
                    normalizedStatus === "stable"
                      ? "bg-[#ecfdf3] text-[#15803d]"
                      : normalizedStatus === "watch"
                      ? "bg-[#fff7ed] text-[#c2410c]"
                      : normalizedStatus === "attention"
                      ? "bg-[#fee2e2] text-[#b91c1c]"
                      : "bg-[#f1f5f9] text-[#475569]",
                  ].join(" ")}
                >
                  {translateStatus(row.status, t)}
                </span>
              </div>

              <div className="flex justify-end">
                <TrendBadge trend={row.trend} status={row.status} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function TrendBadge({
  trend,
  status,
}: {
  trend: TrendDirection;
  status: string;
}) {
  const normalizedStatus = status.trim().toLowerCase();
  const textColor = getStatusColor(status);

  const toneClassName =
    normalizedStatus === "stable"
      ? "bg-white text-[#16a34a] border-[#dcfce7]"
      : normalizedStatus === "watch"
      ? "bg-white text-[#ca8a04] border-[#fed7aa]"
      : normalizedStatus === "attention"
      ? "bg-white text-[#dc2626] border-[#fecaca]"
      : "bg-white text-[#475569] border-[#e2e8f0]";

  return (
    <span
      className={[
        "inline-flex h-8 w-8 items-center justify-center rounded-full border shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        toneClassName,
      ].join(" ")}
      aria-label={`trend-${trend}`}
    >
      <TrendIcon trend={trend} />
    </span>
  );
}

function TrendIcon({ trend }: { trend: TrendDirection }) {
  if (trend === "up") {
    return (
      <svg
        viewBox="0 0 20 20"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 15 L15 5" />
        <path d="M8 5 H15 V12" />
      </svg>
    );
  }

  if (trend === "down") {
    return (
      <svg
        viewBox="0 0 20 20"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 5 L15 15" />
        <path d="M8 15 H15 V8" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 20 20"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 10 H16" />
      <path d="M12 6 L16 10 L12 14" />
    </svg>
  );
}