// src/lib/agents/runtime/replay/compute/buildMechanicInsight.ts

import type { MechanicInsight, ReplayLap, ReplayStatus } from "../types";

function median(values: number[]): number {
  if (values.length === 0) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }

  return sorted[mid];
}

export function formatLapTime(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return "-";

  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec - minutes * 60;

  return `${minutes}:${seconds.toFixed(3).padStart(6, "0")}`;
}

export function formatDelta(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return "+0.000s";
  return `+${totalSec.toFixed(3)}s`;
}

function getValidBaselineLaps(
  laps: ReplayLap[],
  currentIndex: number,
): number[] {
  const previous = laps.slice(Math.max(0, currentIndex - 8), currentIndex);

  if (previous.length === 0) {
    return [];
  }

  const rawMedian = median(previous.map((lap) => lap.lapTimeSec));

  return previous
    .map((lap) => lap.lapTimeSec)
    .filter((lapTimeSec) => lapTimeSec <= rawMedian * 1.35);
}

export function buildMechanicInsight(
  laps: ReplayLap[],
  currentIndex: number,
): MechanicInsight {
  const current = laps[currentIndex];

  if (!current) {
    return {
      status: "STABLE",
      baselineSec: 0,
      deviationSec: 0,
      normalMinSec: 0,
      normalMaxSec: 0,
      commentKey: "noDataComment",
    };
  }

  const baselineLaps = getValidBaselineLaps(laps, currentIndex);
  const fallbackLaps = laps
    .slice(0, Math.min(laps.length, 8))
    .map((lap) => lap.lapTimeSec);

  const baselineSec = median(
    baselineLaps.length > 0 ? baselineLaps : fallbackLaps,
  );

  const deviationSec = Math.max(0, current.lapTimeSec - baselineSec);

  let status: ReplayStatus = "STABLE";

  if (deviationSec >= 120) {
    status = "ATTENTION";
  } else if (deviationSec >= 10) {
    status = "WATCH";
  }

  const normalMinSec = Math.max(0, baselineSec - 1.5);
  const normalMaxSec = baselineSec + 1.5;

  const commentKey =
    status === "ATTENTION"
      ? "attentionComment"
      : status === "WATCH"
        ? "watchComment"
        : "stableComment";

  return {
    status,
    baselineSec,
    deviationSec,
    normalMinSec,
    normalMaxSec,
    commentKey,
  };
}