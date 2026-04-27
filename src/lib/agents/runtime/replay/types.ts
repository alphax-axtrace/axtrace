// src/lib/agents/runtime/replay/types.ts

export type ReplayStatus = "STABLE" | "WATCH" | "ATTENTION";

export type ReplayRawLap = {
  lap: number;
  lapTimeSec: number;
  lapTimeText?: string;
  cumulativeSec?: number;
};

export type ReplayRawCar = {
  carNo: string;
  team: string;
  laps: ReplayRawLap[] | number[];
};

export type ReplayRawDataset = {
  eventId: string;
  title: string;
  circuit?: string;
  source?: string;
  cars: ReplayRawCar[];
};

export type ReplayLap = {
  lap: number;
  lapTimeSec: number;
  lapTimeText: string;
  cumulativeSec: number;
};

export type ReplayCar = {
  carNo: string;
  team: string;
  laps: ReplayLap[];
};

export type ReplayDataset = {
  eventId: string;
  title: string;
  circuit: string;
  source: string;
  cars: ReplayCar[];
  totalRaceSec: number;
};

export type MechanicInsight = {
  status: ReplayStatus;
  baselineSec: number;
  deviationSec: number;
  normalMinSec: number;
  normalMaxSec: number;
  commentKey: "attentionComment" | "watchComment" | "stableComment" | "noDataComment";
};

export type ReplayStanding = {
  position: number;
  previousPosition: number;
  carNo: string;
  team: string;
  lap: number;
  lastLapSec: number;
  lastLapText: string;
  bestLapSec: number;
  cumulativeSec: number;
  gapSec: number | null;
  insight: MechanicInsight;
};

export type ReplayEventKind = "deviation" | "pit" | "overtake";

export type ReplayEvent = {
  id: string;
  kind: ReplayEventKind;
  carNo: string;
  team: string;
  lap: number;
  raceTimeSec: number;
  lapTimeSec: number;
  lapTimeText: string;
  baselineSec: number;
  deviationSec: number;
  status: ReplayStatus;
  title: string;
  commentKey: MechanicInsight["commentKey"]; 
};

export type ReplayState = {
  currentTimeSec: number;
  leader: ReplayStanding | null;
  standings: ReplayStanding[];
  activeEvent: ReplayEvent | null;
  events: ReplayEvent[];
};