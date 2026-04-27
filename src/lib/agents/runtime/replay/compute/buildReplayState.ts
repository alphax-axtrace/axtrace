// src/lib/agents/runtime/replay/compute/buildReplayState.ts

import type {
  ReplayCar,
  ReplayDataset,
  ReplayEvent,
  ReplayEventKind,
  ReplayStanding,
  ReplayState,
} from "../types";
import {
  buildMechanicInsight,
  formatDelta,
  formatLapTime,
} from "./buildMechanicInsight";

function getCurrentLapIndex(car: ReplayCar, currentTimeSec: number): number {
  const index = car.laps.findIndex((lap) => lap.cumulativeSec > currentTimeSec);

  if (index === -1) {
    return Math.max(0, car.laps.length - 1);
  }

  return Math.max(0, index);
}

function getPreviousPositions(
  dataset: ReplayDataset,
  currentTimeSec: number,
): Map<string, number> {
  const previousTimeSec = Math.max(0, currentTimeSec - 90);

  const previous = dataset.cars
    .map((car) => {
      const lapIndex = getCurrentLapIndex(car, previousTimeSec);
      const lap = car.laps[lapIndex];

      return {
        carNo: car.carNo,
        cumulativeSec: lap?.cumulativeSec ?? Number.MAX_SAFE_INTEGER,
      };
    })
    .sort((a, b) => a.cumulativeSec - b.cumulativeSec);

  return new Map(previous.map((item, index) => [item.carNo, index + 1]));
}

function buildStanding(
  car: ReplayCar,
  position: number,
  previousPosition: number,
  currentTimeSec: number,
  leaderCumulativeSec: number,
): ReplayStanding {
  const lapIndex = getCurrentLapIndex(car, currentTimeSec);
  const lap = car.laps[lapIndex] ?? car.laps[0];

  const insight = buildMechanicInsight(car.laps, lapIndex);
  const bestLapSec = Math.min(...car.laps.map((item) => item.lapTimeSec));

  return {
    position,
    previousPosition,
    carNo: car.carNo,
    team: car.team,
    lap: lap.lap,
    lastLapSec: lap.lapTimeSec,
    lastLapText: lap.lapTimeText,
    bestLapSec,
    cumulativeSec: lap.cumulativeSec,
    gapSec:
      position === 1
        ? null
        : Math.max(0, lap.cumulativeSec - leaderCumulativeSec),
    insight,
  };
}

function getEventKind(standing: ReplayStanding): ReplayEventKind {
  // 🔥 NEW: overtake detection
  if (standing.previousPosition > standing.position) {
    return "overtake";
  }

  if (standing.insight.status === "ATTENTION") {
    return "deviation";
  }

  return "pit";
}

function buildEventFromStanding(
  standing: ReplayStanding,
  currentTimeSec: number,
): ReplayEvent | null {
  const movedUp = standing.previousPosition > standing.position;

const meaningfulDeviation =
  standing.insight.status !== "STABLE" &&
  standing.insight.deviationSec >= 5;

if (!meaningfulDeviation && !movedUp) {
  return null;
}

  const kind = getEventKind(standing);

  return {
    id: `${kind}-${standing.carNo}-${standing.lap}-${standing.position}`,
    kind,
    carNo: standing.carNo,
    team: standing.team,
    lap: standing.lap,
    raceTimeSec: currentTimeSec,
    lapTimeSec: standing.lastLapSec,
    lapTimeText: standing.lastLapText,
    baselineSec: standing.insight.baselineSec,
    deviationSec: standing.insight.deviationSec,
    status: kind === "overtake" ? "STABLE" : standing.insight.status,
    title: kind,
    commentKey: standing.insight.commentKey,
  };
}

export function buildReplayState(
  dataset: ReplayDataset,
  currentTimeSec: number,
): ReplayState {
  const previousPositions = getPreviousPositions(dataset, currentTimeSec);

  const temporary = dataset.cars
    .map((car) => {
      const lapIndex = getCurrentLapIndex(car, currentTimeSec);
      const lap = car.laps[lapIndex] ?? car.laps[0];

      return {
        car,
        cumulativeSec: lap?.cumulativeSec ?? Number.MAX_SAFE_INTEGER,
      };
    })
    .sort((a, b) => a.cumulativeSec - b.cumulativeSec);

  const leaderCumulativeSec = temporary[0]?.cumulativeSec ?? 0;

  const standings = temporary.map((item, index) =>
    buildStanding(
      item.car,
      index + 1,
      previousPositions.get(item.car.carNo) ?? index + 1,
      currentTimeSec,
      leaderCumulativeSec,
    ),
  );

  const events = standings
    .map((standing) => buildEventFromStanding(standing, currentTimeSec))
    .filter((event): event is ReplayEvent => event !== null)
    .sort((a, b) => {
      if (a.kind === "deviation" && b.kind !== "deviation") return -1;
      if (a.kind !== "deviation" && b.kind === "deviation") return 1;
      return b.deviationSec - a.deviationSec;
    });

  return {
    currentTimeSec,
    leader: standings[0] ?? null,
    standings,
    activeEvent: events[0] ?? null,
    events,
  };
}

export { formatDelta, formatLapTime };