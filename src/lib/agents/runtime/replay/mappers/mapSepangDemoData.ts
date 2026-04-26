// src/lib/agents/runtime/replay/mappers/mapSepangDemoData.ts

import type {
  ReplayCar,
  ReplayDataset,
  ReplayLap,
  ReplayRawDataset,
  ReplayRawLap,
} from "../types";
import { formatLapTime } from "../compute/buildMechanicInsight";

function isRawLapObject(value: ReplayRawLap | number): value is ReplayRawLap {
  return typeof value === "object" && value !== null && "lapTimeSec" in value;
}

function mapLaps(rawLaps: ReplayRawLap[] | number[]): ReplayLap[] {
  let cumulativeSec = 0;

  return rawLaps.map((rawLap, index) => {
    if (isRawLapObject(rawLap)) {
      cumulativeSec =
        typeof rawLap.cumulativeSec === "number"
          ? rawLap.cumulativeSec
          : cumulativeSec + rawLap.lapTimeSec;

      return {
        lap: rawLap.lap,
        lapTimeSec: rawLap.lapTimeSec,
        lapTimeText: rawLap.lapTimeText ?? formatLapTime(rawLap.lapTimeSec),
        cumulativeSec,
      };
    }

    cumulativeSec += rawLap;

    return {
      lap: index + 1,
      lapTimeSec: rawLap,
      lapTimeText: formatLapTime(rawLap),
      cumulativeSec,
    };
  });
}

export function mapSepangDemoData(raw: ReplayRawDataset): ReplayDataset {
  const cars: ReplayCar[] = raw.cars.map((car) => ({
    carNo: car.carNo,
    team: car.team,
    laps: mapLaps(car.laps),
  }));

  const totalRaceSec = Math.max(
    ...cars.flatMap((car) => car.laps.map((lap) => lap.cumulativeSec)),
    0,
  );

  return {
    eventId: raw.eventId,
    title: raw.title,
    circuit: raw.circuit ?? "Sepang International Circuit",
    source: raw.source ?? "TimingResult Demo Dataset",
    cars,
    totalRaceSec,
  };
}