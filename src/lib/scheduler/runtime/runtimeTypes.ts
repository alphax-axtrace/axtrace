import type {
  JobSlot,
  SchedulerState,
} from "@/components/scheduler/types";

export type RuntimeNotifyState =
  | "sendable"
  | "pending"
  | "accepted"
  | "unavailable";

export type RuntimeFilter =
  | "pt"
  | "ft"
  | "floater"
  | "awaiting"
  | "accepted"
  | "rejected";

export type RuntimeWorkerWeek = {
  worker: SchedulerState["workers"][number];
  slots: JobSlot[];
  totalHours: number;
  notifyState: RuntimeNotifyState;
};

export type RuntimeWorkerDay = {
  dayKey: string;
  slots: JobSlot[];
  totalHours: number;
  hasOff: boolean;
  hasSchool: boolean;
  hasRejected: boolean;
  hasPending: boolean;
};

export type RuntimeOutletShiftGroup = {
  outletId: string;
  outletLabel: string;
  date: string;
  shiftLabel: string;
  start: string;
  end: string;
  assignedSlots: JobSlot[];
  openSlots: JobSlot[];
  assignedWorkers: number;
  requiredWorkers: number;
  missingWorkers: number;
};