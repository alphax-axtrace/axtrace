import type {
  PayrollCycle,
  PayrollExportFile,
  PayrollExportRecord,
  PayrollPreviewRow,
  PayrollValidationIssue,
  PayrollValidationSummary,
} from "./types";

export function isPayrollObject(
  value: unknown,
): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readString(
  source: Record<string, unknown>,
  key: string,
  fallback = "",
): string {
  const value = source[key];

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number") {
    return String(value);
  }

  return fallback;
}

function readNumber(
  source: Record<string, unknown>,
  key: string,
  fallback = 0,
): number {
  const value = source[key];

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function readBoolean(
  source: Record<string, unknown>,
  key: string,
  fallback = false,
): boolean {
  const value = source[key];

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return value.toLowerCase() === "true";
  }

  return fallback;
}

function readStringArray(
  source: Record<string, unknown>,
  key: string,
): string[] {
  const value = source[key];

  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item === "string") {
        return item;
      }

      if (typeof item === "number") {
        return String(item);
      }

      return "";
    })
    .filter(Boolean);
}

function readItems(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isPayrollObject);
}

export function parsePayrollCycles(value: unknown): PayrollCycle[] {
  return readItems(value).map((item) => ({
    payrollCycleId: readString(item, "payroll_cycle_id"),
    cycleType: readString(item, "cycle_type", "REGULAR"),
    startDate: readString(item, "start_date"),
    endDate: readString(item, "end_date"),
    status: readString(item, "status", "DRAFT"),
    currency: readString(item, "currency", "SGD"),
  }));
}

export function parsePayrollValidationSummary(
  value: unknown,
): PayrollValidationSummary | null {
  if (!isPayrollObject(value)) {
    return null;
  }

  return {
    payrollCycleId: readString(value, "payroll_cycle_id"),
    snapshotCount: readNumber(value, "snapshot_count"),
    issueCount: readNumber(value, "issue_count"),
    blockerCount: readNumber(value, "blocker_count"),
    canGeneratePreview: readBoolean(value, "can_generate_preview"),
  };
}

export function parsePayrollValidationIssues(
  value: unknown,
): PayrollValidationIssue[] {
  return readItems(value).map((item) => ({
    payrollCycleId: readString(item, "payroll_cycle_id"),
    workerId: readString(item, "worker_id"),
    workerName: readString(item, "worker_name"),
    issueType: readString(item, "issue_type"),
    severity: readString(item, "severity", "WARNING"),
    message: readString(item, "message"),
  }));
}

export function parsePayrollPreviewRows(value: unknown): PayrollPreviewRow[] {
  return readItems(value).map((item) => ({
    payrollCycleId: readString(item, "payroll_cycle_id"),
    workerId: readString(item, "worker_id"),
    workerName: readString(item, "worker_name"),
    payrollPackage:
      readString(item, "working_package") ||
      readString(item, "payroll_package") ||
      readString(item, "payroll_package_code") ||
      readString(item, "payroll_package_id"),
    payType: readString(item, "pay_type"),
    scheduledWorkingDays: readNumber(item, "scheduled_working_days"),
    workedHours: readNumber(item, "worked_hours"),
    workedDays: readNumber(
      item,
      "worked_day_count",
      readNumber(item, "worked_days"),
    ),
    assignmentCount: readNumber(item, "assignment_count"),
    weeklyOffDaysCount: readNumber(item, "weekly_off_days_count"),
    noPayLeaveDaysCount: readNumber(item, "no_pay_leave_days_count"),
    annualLeaveDaysCount: readNumber(item, "annual_leave_days_count"),
    medicalLeaveDaysCount: readNumber(item, "medical_leave_days_count"),
    publicHolidayPaidDaysCount: readNumber(
      item,
      "public_holiday_paid_days_count",
    ),
    publicHolidayUnpaidDaysCount: readNumber(
      item,
      "public_holiday_unpaid_days_count",
    ),
    unknownAttendanceDaysCount: readNumber(
      item,
      "unknown_attendance_days_count",
    ),
    grossPay: readNumber(item, "gross_pay"),
    netPay: readNumber(item, "net_pay"),
    status: readString(item, "status", "BLOCKED"),
    warnings: readStringArray(item, "warnings"),
  }));
}

export function parsePayrollExportRecords(
  value: unknown,
): PayrollExportRecord[] {
  return readItems(value).map((item) => ({
    payrollCycleId: readString(item, "payroll_cycle_id"),
    filename: readString(item, "filename"),
    createdAt: readString(item, "created_at"),
    createdBy: readString(item, "created_by"),
    workerCount: readNumber(item, "worker_count"),
    readyCount: readNumber(item, "ready_count"),
    warningCount: readNumber(item, "warning_count"),
    blockedCount: readNumber(item, "blocked_count"),
    grossTotal: readNumber(item, "gross_total"),
    netTotal: readNumber(item, "net_total"),
    status: readString(item, "status", "BLOCKED"),
    format: readString(item, "format", "xlsx"),
  }));
}

export function parsePayrollExportFile(
  value: unknown,
): PayrollExportFile | null {
  if (!isPayrollObject(value)) {
    return null;
  }

  const filename = readString(value, "filename");
  const mimeType = readString(value, "mime_type");
  const fileBase64 = readString(value, "file_base64");

  if (!filename || !mimeType || !fileBase64) {
    return null;
  }

  return {
    filename,
    mimeType,
    fileBase64,
  };
}