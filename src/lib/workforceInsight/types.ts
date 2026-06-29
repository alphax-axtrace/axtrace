export type ShiftRecord = {
  workerId: string;
  workerLabel: string;
  workerName: string;
  outletId: string;
  outletName: string;
  date: string;
  start: string;
  end: string;
  durationHours: number;
  status: string;
  shift: string;
  remarks: string;
  isProductive: boolean;
  isDisciplineIssue: boolean;
  isOff: boolean;
};

export type WorkforceWorkerSort =
  | "score_desc"
  | "score_asc"
  | "name_asc"
  | "name_desc";

export type WorkforceEmploymentFilter = "all" | "full-time" | "part-time";

export type WorkforceStatusFilter = "active" | "inactive" | "all";

export type WorkerAggregate = {
  workerId: string;
  workerLabel: string;
  workerName: string;
  totalHours: number;
  totalShifts: number;
  disciplineCount: number;
  operationalScore: number;
};

export type WorkforceOverview = {
  totalWorkers: number;
  totalHours: number;
  totalShifts: number;
  avgHoursPerShift: number;
  disciplineEvents: number;
  workers: WorkerAggregate[];
};

export type WorkerDetail = {
  workerId: string;
  workerName: string;
  workerLabel: string;

  productivityScore: number;
  utilizationScore: number;
  stabilityScore: number;
  disciplinePenalty: number;

  operationalScore: number; // ✅ ADD THIS

  shifts: ShiftRecord[];
};
