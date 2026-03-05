import type { SchedulerState } from "../types";
import { outlets, workers, policy, DEMO_WEEK } from "./schedulerDemoData";

export function hydrateSchedulerWeek(): SchedulerState {
  return {
    week: DEMO_WEEK,
    outlets,
    workers,
    policy,
    slots: [],
    insights: null,
    assignedHoursByWorker: {},
  };
}