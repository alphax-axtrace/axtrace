"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/sections/ControlTowerHeader.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ADD: reusable Control Tower header (title + tagline + live status)
   - ADD: overview / attention toggle
   - ADD: responsive layout (mobile → desktop)
   - KEEP: CEO-friendly wording (no technical "network" bias)
   - KEEP: no any
   ====================================================================== */

import type { ViewMode } from "../map/types";

type ControlTowerHeaderProps = {
  title: string;
  tagline: string;

  liveLabel: string;
  lastUpdatedLabel: string;
  feedIntervalLabel: string;

  time: string;

  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;

  overviewLabel: string;
  attentionLabel: string;
};

export default function ControlTowerHeader({
  title,
  tagline,
  liveLabel,
  lastUpdatedLabel,
  feedIntervalLabel,
  time,
  viewMode,
  onChangeViewMode,
  overviewLabel,
  attentionLabel,
}: ControlTowerHeaderProps) {
  return (
    <header className="mb-3 flex flex-col gap-2.5 xl:flex-row xl:items-start xl:justify-between">
      {/* LEFT: TITLE + TAGLINE */}
      <div className="min-w-0 pr-1">
        <h1 className="text-[18px] font-semibold leading-[1.04] tracking-[-0.04em] text-[#0f172a] sm:text-[22px] md:text-[25px] xl:text-[28px] 2xl:text-[31px]">
          {title}
        </h1>

        <div className="mt-1.5 max-w-[1100px] text-[12px] leading-[1.35] text-[#475569] sm:text-[13px] md:text-[14px] xl:text-[15px]">
          {tagline}
        </div>
      </div>

      {/* RIGHT: LIVE STATUS + TOGGLE */}
      <div className="flex flex-col gap-2 xl:items-end">
        {/* LIVE STATUS */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#475569] sm:text-[12px] md:text-[13px]">
          <span className="inline-flex h-2 w-2 rounded-full bg-[#2563eb] shadow-[0_0_0_4px_rgba(37,99,235,0.12)]" />

          <span className="font-semibold text-[#334155]">
            {liveLabel}
          </span>

          <span>
            {lastUpdatedLabel} {time}
          </span>

          <span>• {feedIntervalLabel}</span>
        </div>

        {/* VIEW TOGGLE */}
        <div className="inline-flex w-fit items-center rounded-[16px] border border-[rgba(148,163,184,0.14)] bg-white p-1 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
          <button
            type="button"
            onClick={() => onChangeViewMode("overview")}
            className={[
              "rounded-full px-3 py-1 text-[12px] font-medium transition sm:text-[13px]",
              viewMode === "overview"
                ? "bg-[#0f172a] text-white"
                : "text-[#475569] hover:bg-[#f1f5f9]",
            ].join(" ")}
          >
            {overviewLabel}
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode("attention")}
            className={[
              "rounded-full px-3 py-1 text-[12px] font-medium transition sm:text-[13px]",
              viewMode === "attention"
                ? "bg-[#0f172a] text-white"
                : "text-[#475569] hover:bg-[#f1f5f9]",
            ].join(" ")}
          >
            {attentionLabel}
          </button>
        </div>
      </div>
    </header>
  );
}