"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/sections/ControlTowerKpiStrip.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - REWORK: executive KPI strip with 1 hero + 3 supporting cards
   - ADD: live feed simulation for KPI values
   - FIX: output/day now visibly increments and resets at 6pm
   - FIX: avoid synchronous setState in effects
   - KEEP: no any

   2026-05-06
   - FIX: mobile KPI density
   - FIX: compact mobile executive layout
   - FIX: reduce vertical scrolling on phones
   - KEEP: existing KPI logic and live simulation
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";

type LiveMode = "fluctuate" | "daily_incremental_reset";

type KpiItem = {
  label: string;
  value: string;
  signal: string;
  signalClassName?: string;
  live?: {
    mode?: LiveMode;
    minDelta?: number;
    maxDelta?: number;
    intervalMs?: number;
    decimals?: number;
    suffix?: string;
    useGrouping?: boolean;
    resetHour?: number;
    stepPerTick?: number;
  };
};

type ControlTowerKpiStripProps = {
  hero: KpiItem;
  items: KpiItem[];
};

export default function ControlTowerKpiStrip({
  hero,
  items,
}: ControlTowerKpiStripProps) {
  return (
    <section className="grid grid-cols-1 gap-2 xl:grid-cols-[minmax(300px,1.08fr)_minmax(0,1fr)]">
      <div className="xl:min-h-full">
        <HeroKpiCard
          label={hero.label}
          value={hero.value}
          signal={hero.signal}
          signalClassName={hero.signalClassName}
          live={hero.live}
        />
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((item, index) => (
          <CompactKpiCard
            key={`${item.label}-${index}`}
            label={item.label}
            value={item.value}
            signal={item.signal}
            signalClassName={item.signalClassName}
            live={item.live}
            compact={index === 2}
          />
        ))}
      </div>
    </section>
  );
}

function HeroKpiCard({
  label,
  value,
  signal,
  signalClassName,
  live,
}: {
  label: string;
  value: string;
  signal: string;
  signalClassName?: string;
  live?: KpiItem["live"];
}) {
  const displayValue = useLiveDisplayValue(value, live);

  return (
    <div className="relative overflow-hidden rounded-[20px] border border-[rgba(37,99,235,0.10)] bg-[linear-gradient(135deg,#ffffff_0%,#f8fbff_56%,#eef5ff_100%)] px-4 py-3 shadow-[0_14px_28px_rgba(15,23,42,0.07)] sm:px-5 sm:py-4">
      <div className="absolute right-[-18px] top-[-18px] h-24 w-24 rounded-full bg-[#2563eb]/6 blur-2xl" />
      <div className="absolute bottom-[-22px] left-[-10px] h-20 w-20 rounded-full bg-[#93c5fd]/12 blur-2xl" />

      <div className="relative">
        <div className="text-[10px] font-medium tracking-[0.02em] text-[#64748b] sm:text-[12px]">
          {label}
        </div>

        <div className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.045em] text-[#0f172a] transition-all duration-500 sm:text-[40px] xl:text-[44px]">
          {displayValue}
        </div>

        <div
          className={`mt-2 text-[11px] font-semibold sm:text-[13px] ${
            signalClassName ?? "text-[#64748b]"
          }`}
        >
          {signal}
        </div>
      </div>
    </div>
  );
}

function CompactKpiCard({
  label,
  value,
  signal,
  signalClassName,
  live,
  compact,
}: {
  label: string;
  value: string;
  signal: string;
  signalClassName?: string;
  live?: KpiItem["live"];
  compact?: boolean;
}) {
  const displayValue = useLiveDisplayValue(value, live);

  return (
    <div
      className={`rounded-[16px] border border-[rgba(148,163,184,0.14)] bg-white px-3 py-2.5 shadow-[0_6px_14px_rgba(15,23,42,0.04)] sm:min-h-[104px] sm:px-4 ${
        compact ? "col-span-2 sm:col-span-1" : ""
      }`}
    >
      <div className="text-[10px] text-[#64748b] sm:text-[11px] md:text-[12px]">
        {label}
      </div>

      <div className="mt-1.5 text-[22px] font-semibold leading-none tracking-[-0.035em] text-[#0f172a] transition-all duration-500 sm:text-[28px] xl:text-[30px]">
        {displayValue}
      </div>

      <div
        className={`mt-2 text-[10px] font-medium sm:text-[11px] md:text-[12px] ${
          signalClassName ?? "text-[#64748b]"
        }`}
      >
        {signal}
      </div>
    </div>
  );
}

function useLiveDisplayValue(
  rawValue: string,
  live?: KpiItem["live"]
): string {
  const parsed = useMemo(() => parseNumericDisplay(rawValue), [rawValue]);
  const [tick, setTick] = useState<number>(0);

  useEffect(() => {
    if (!live || parsed === null) {
      return;
    }

    const intervalMs = live.intervalMs ?? 3000;

    const timer = window.setInterval(() => {
      setTick((current) => current + 1);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [live, parsed]);

  if (!live || parsed === null) {
    return rawValue;
  }

  const mode = live.mode ?? "fluctuate";
  const decimals = live.decimals ?? parsed.decimals;
  const suffix = live.suffix ?? parsed.suffix;
  const useGrouping = live.useGrouping ?? parsed.useGrouping;

  let nextValue = parsed.baseNumber;

  if (mode === "daily_incremental_reset") {
    const resetHour = live.resetHour ?? 18;
    const stepPerTick =
      live.stepPerTick ?? Math.max(5, Math.round(parsed.baseNumber / 400));

    nextValue = getVisibleDailyIncrementalValue(
      parsed.baseNumber,
      tick,
      resetHour,
      stepPerTick
    );
  } else {
    const minDelta = live.minDelta ?? -10;
    const maxDelta = live.maxDelta ?? 10;
    const delta = pseudoRandomDelta(
      tick,
      parsed.baseNumber,
      minDelta,
      maxDelta
    );
    nextValue = parsed.baseNumber + delta;
  }

  return `${formatNumber(nextValue, decimals, useGrouping)}${suffix}`;
}

function getVisibleDailyIncrementalValue(
  targetEndOfDayValue: number,
  tick: number,
  resetHour: number,
  stepPerTick: number
): number {
  const now = new Date();
  const cycleStart = getMostRecentResetTime(now, resetHour);
  const nextReset = new Date(cycleStart);
  nextReset.setDate(nextReset.getDate() + 1);

  const cycleMs = nextReset.getTime() - cycleStart.getTime();
  const elapsedMs = Math.max(0, now.getTime() - cycleStart.getTime());
  const progress = cycleMs > 0 ? elapsedMs / cycleMs : 0;

  const baseline = Math.floor(targetEndOfDayValue * clamp(progress, 0, 1));
  const stepped = baseline + tick * stepPerTick;

  return Math.min(stepped, targetEndOfDayValue);
}

function getMostRecentResetTime(now: Date, resetHour: number): Date {
  const reset = new Date(now);
  reset.setHours(resetHour, 0, 0, 0);

  if (now.getTime() < reset.getTime()) {
    reset.setDate(reset.getDate() - 1);
  }

  return reset;
}

function pseudoRandomDelta(
  tick: number,
  seedBase: number,
  minDelta: number,
  maxDelta: number
): number {
  if (tick === 0) {
    return 0;
  }

  const seed = Math.sin((tick + 1) * 12.9898 + seedBase * 0.001) * 43758.5453;
  const normalized = seed - Math.floor(seed);
  return minDelta + normalized * (maxDelta - minDelta);
}

function parseNumericDisplay(rawValue: string): {
  baseNumber: number;
  decimals: number;
  suffix: string;
  useGrouping: boolean;
} | null {
  const trimmed = rawValue.trim();
  const match = trimmed.match(/^(-?[\d,]+(?:\.\d+)?)(.*)$/);

  if (!match) {
    return null;
  }

  const numericPart = match[1];
  const suffix = match[2] ?? "";
  const normalized = numericPart.replace(/,/g, "");
  const baseNumber = Number(normalized);

  if (!Number.isFinite(baseNumber)) {
    return null;
  }

  const decimalMatch = normalized.match(/\.(\d+)$/);
  const decimals = decimalMatch ? decimalMatch[1].length : 0;
  const useGrouping = numericPart.includes(",");

  return {
    baseNumber,
    decimals,
    suffix,
    useGrouping,
  };
}

function formatNumber(
  value: number,
  decimals: number,
  useGrouping: boolean
): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping,
  }).format(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}