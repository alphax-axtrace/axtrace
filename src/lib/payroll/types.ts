export type PayrollCycleId = string;
export type PayrollWorkerId = string;
export type PayrollCurrency = string;
export type PayrollAmount = number;

export type PayrollCycleType = "REGULAR" | "ADHOC" | string;
export type PayrollCycleStatus = "DRAFT" | "OPEN" | "CLOSED" | string;

export type PayrollPreviewStatus = "READY" | "WARNING" | "BLOCKED" | string;
export type PayrollPayType = "MONTHLY" | "HOURLY" | "DAILY" | string;
export type PayrollPackage = "FT" | "PT" | "DAILY" | string;

export type PayrollStatusFilter =
  | "ALL"
  | "READY"
  | "WARNING"
  | "BLOCKED";

export type PayrollPayTypeFilter =
  | "ALL"
  | "MONTHLY"
  | "HOURLY"
  | "DAILY";

export type PayrollIssueSeverity = "WARNING" | "BLOCKER" | string;

export type PayrollCycle = {
  payrollCycleId: PayrollCycleId;
  cycleType: PayrollCycleType;
  startDate: string;
  endDate: string;
  status: PayrollCycleStatus;
  currency: PayrollCurrency;
};

export type PayrollValidationSummary = {
  payrollCycleId: PayrollCycleId;
  snapshotCount: number;
  issueCount: number;
  blockerCount: number;
  canGeneratePreview: boolean;
};

export type PayrollValidationIssue = {
  payrollCycleId: PayrollCycleId;
  workerId: PayrollWorkerId;
  workerName: string;
  issueType: string;
  severity: PayrollIssueSeverity;
  message: string;
};

export type PayrollPreviewRow = {
  payrollCycleId: PayrollCycleId;
  workerId: PayrollWorkerId;
  workerName: string;
  payrollPackage: PayrollPackage;
  payType: PayrollPayType;

  scheduledWorkingDays: number;

  workedHours: number;
  workedDays: number;
  assignmentCount: number;

  weeklyOffDaysCount: number;
  noPayLeaveDaysCount: number;
  annualLeaveDaysCount: number;
  medicalLeaveDaysCount: number;
  publicHolidayPaidDaysCount: number;
  publicHolidayUnpaidDaysCount: number;
  unknownAttendanceDaysCount: number;

  grossPay: PayrollAmount;
  netPay: PayrollAmount;

  status: PayrollPreviewStatus;
  warnings: string[];
};

export type PayrollExportStatus = "READY" | "BLOCKED" | "FAILED" | string;

export type PayrollExportRecord = {
  payrollCycleId: PayrollCycleId;
  filename: string;
  createdAt: string;
  createdBy: string;
  workerCount: number;
  readyCount: number;
  warningCount: number;
  blockedCount: number;
  grossTotal: PayrollAmount;
  netTotal: PayrollAmount;
  status: PayrollExportStatus;
  format: string;
};

export type PayrollExportFile = {
  filename: string;
  mimeType: string;
  fileBase64: string;
};

export type PayrollWorkerPreview = {
  row: PayrollPreviewRow;
  validationIssues: PayrollValidationIssue[];
};