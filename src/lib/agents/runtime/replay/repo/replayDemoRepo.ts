// src/lib/agents/runtime/replay/repo/replayDemoRepo.ts

import rawSepangDemoData from "./sepang-demo.json";
import { mapSepangDemoData } from "../mappers/mapSepangDemoData";
import type { ReplayDataset, ReplayRawDataset } from "../types";

export function getSepangReplayDemoData(): ReplayDataset {
  return mapSepangDemoData(rawSepangDemoData as ReplayRawDataset);
}