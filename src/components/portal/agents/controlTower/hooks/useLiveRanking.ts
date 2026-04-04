"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/hooks/useLiveRanking.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ADD: live ranking simulation for Control Tower demo
   - ADD: stable deterministic OEE drift
   - ADD: live sorting by simulated OEE
   - KEEP: no any
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";

type TrendDirection = "up" | "down" | "flat";
type PlantStatus = "stable" | "watch" | "attention";

export type LiveRankingItem = {
  name: string;
  status: PlantStatus | string;
  trend: TrendDirection;
  oee?: number;
};

export function useLiveRanking<T extends LiveRankingItem>(
  ranking: T[],
  intervalMs = 3200
): T[] {
  const [tick, setTick] = useState<number>(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTick((current) => current + 1);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return useMemo(() => {
    return ranking
      .map((item, index) => {
        const baseOee = item.oee ?? 0;
        const status = normalizeStatus(item.status);

        const range =
          status === "stable"
            ? 0.45
            : status === "watch"
            ? 0.75
            : 0.95;

        const delta = computeDelta(
          tick,
          `${item.name}-${index}`,
          -range,
          range
        );

        const liveOee = roundTo1(baseOee + delta);

        const liveTrend = deriveTrend(delta);

        return {
          ...item,
          oee: liveOee,
          trend: liveTrend,
        };
      })
      .sort((a, b) => {
        const oeeA = a.oee ?? 0;
        const oeeB = b.oee ?? 0;

        if (oeeB !== oeeA) {
          return oeeB - oeeA;
        }

        return a.name.localeCompare(b.name);
      });
  }, [ranking, tick]);
}

function computeDelta(
  tick: number,
  seedText: string,
  minDelta: number,
  maxDelta: number
): number {
  if (tick === 0) {
    return 0;
  }

  const seedBase = stringToSeed(seedText);
  const seed =
    Math.sin((tick + 1) * 12.9898 + seedBase * 0.0001) *
    43758.5453;

  const normalized = seed - Math.floor(seed);
  return minDelta + normalized * (maxDelta - minDelta);
}

function stringToSeed(text: string): number {
  let seed = 0;

  for (let index = 0; index < text.length; index += 1) {
    seed = (seed * 31 + text.charCodeAt(index)) >>> 0;
  }

  return seed;
}

function deriveTrend(delta: number): TrendDirection {
  if (delta > 0.12) return "up";
  if (delta < -0.12) return "down";
  return "flat";
}

function roundTo1(value: number): number {
  return Math.round(value * 10) / 10;
}

function normalizeStatus(status: string): PlantStatus {
  const normalized = status.trim().toLowerCase();

  if (
    normalized === "stable" ||
    normalized === "watch" ||
    normalized === "attention"
  ) {
    return normalized;
  }

  return "watch";
}