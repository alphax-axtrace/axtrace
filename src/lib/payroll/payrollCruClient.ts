import type {
  AxCruRunInput,
  AxCruRunResult,
} from "@/lib/axCru/types";

import {
  isPayrollObject,
  parsePayrollCycles,
  parsePayrollExportFile,
  parsePayrollExportRecords,
  parsePayrollPreviewRows,
  parsePayrollValidationIssues,
  parsePayrollValidationSummary,
} from "./parsers";

import type {
  PayrollCycle,
  PayrollCycleId,
  PayrollExportFile,
  PayrollExportRecord,
  PayrollPreviewRow,
  PayrollValidationIssue,
  PayrollValidationSummary,
} from "./types";

export type PayrollPeriodInput = {
  startDate: string;
  endDate: string;
};

async function runPayrollCruAction(
  body: AxCruRunInput,
): Promise<AxCruRunResult> {
  const response = await fetch("/api/ax-cru/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify(body),
  });

  try {
    const result = (await response.json()) as AxCruRunResult;

    return {
      ...result,
      status: result.status ?? response.status,
    };
  } catch {
    return {
      ok: false,
      status: response.status,
      error: "Invalid Ax CRU response",
    };
  }
}

function readPayrollErrorMessage(error: AxCruRunResult["error"]): string {
  if (typeof error === "string") {
    return error;
  }

  if (
    Boolean(error) &&
    typeof error === "object" &&
    !Array.isArray(error) &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Payroll request failed";
}

function assertPayrollCruSuccess(result: AxCruRunResult): void {
  if (result.ok) {
    return;
  }

  throw new Error(readPayrollErrorMessage(result.error));
}

function readResultData(result: AxCruRunResult): unknown {
  if (!result.ok) {
    return null;
  }

  return result.data;
}

function readResultItems(result: AxCruRunResult): unknown {
  const data = readResultData(result);

  if (!isPayrollObject(data)) {
    return [];
  }

  if (!Array.isArray(data.items)) {
    return [];
  }

  return data.items;
}

function readPayrollPeriodId(data: unknown): PayrollCycleId | null {
  if (!isPayrollObject(data)) {
    return null;
  }

  const directCycleId =
    typeof data.payroll_cycle_id === "string"
      ? data.payroll_cycle_id
      : "";

  if (directCycleId) {
    return directCycleId;
  }

  const period = data.period;

  if (!isPayrollObject(period)) {
    return null;
  }

  return typeof period.payroll_cycle_id === "string"
    ? period.payroll_cycle_id
    : null;
}

export async function listPayrollCycles(): Promise<PayrollCycle[]> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_cycle",
    action: "list",
  });

  return parsePayrollCycles(readResultItems(result));
}

export async function createPayrollCycle(input: {
  startDate: string;
  endDate: string;
}): Promise<PayrollCycle[]> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_cycle",
    action: "upsert",
    payload: {
      input: {
        start_date: input.startDate,
        end_date: input.endDate,
      },
    },
  });

  assertPayrollCruSuccess(result);

  return parsePayrollCycles(readResultItems(result));
}

export async function generatePayrollSnapshot(
  payrollCycleId: PayrollCycleId,
): Promise<void> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_worker_snapshot",
    action: "generate",
    payload: {
      input: {
        payroll_cycle_id: payrollCycleId,
      },
    },
  });

  assertPayrollCruSuccess(result);
}

export async function runPayrollValidation(
  payrollCycleId: PayrollCycleId,
): Promise<void> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_validation",
    action: "run",
    payload: {
      input: {
        payroll_cycle_id: payrollCycleId,
      },
    },
  });

  assertPayrollCruSuccess(result);
}

export async function getPayrollValidationSummary(
  payrollCycleId: PayrollCycleId,
): Promise<PayrollValidationSummary | null> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_validation",
    action: "summary_by_cycle",
    payload: {
      input: {
        payroll_cycle_id: payrollCycleId,
      },
    },
  });

  return parsePayrollValidationSummary(readResultData(result));
}

export async function listPayrollValidationIssues(
  payrollCycleId: PayrollCycleId,
): Promise<PayrollValidationIssue[]> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_validation",
    action: "list_by_cycle",
    payload: {
      input: {
        payroll_cycle_id: payrollCycleId,
      },
    },
  });

  return parsePayrollValidationIssues(readResultItems(result));
}

export async function generatePayrollPreview(input: {
  payrollCycleId: PayrollCycleId;
  mode: "draft" | "strict";
}): Promise<void> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_preview",
    action: "generate",
    payload: {
      input: {
        payroll_cycle_id: input.payrollCycleId,
        mode: input.mode,
      },
    },
  });

  assertPayrollCruSuccess(result);
}

export async function listPayrollPreviewRows(
  payrollCycleId: PayrollCycleId,
): Promise<PayrollPreviewRow[]> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_preview",
    action: "list_by_cycle",
    payload: {
      input: {
        payroll_cycle_id: payrollCycleId,
      },
      limit: 100,
    },
  });

  return parsePayrollPreviewRows(readResultItems(result));
}

export async function loadPayrollPeriod(input: PayrollPeriodInput): Promise<{
  payrollCycleId: PayrollCycleId | null;
  previewRows: PayrollPreviewRow[];
  data: unknown;
}> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_period",
    action: "load",
    payload: {
      input: {
        start_date: input.startDate,
        end_date: input.endDate,
      },
    },
  });

  assertPayrollCruSuccess(result);

  const data = readResultData(result);

  return {
    payrollCycleId: readPayrollPeriodId(data),
    previewRows: parsePayrollPreviewRows(readResultItems(result)),
    data,
  };
}

export async function listPayrollExportHistory(
  payrollCycleId: PayrollCycleId,
): Promise<PayrollExportRecord[]> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_export",
    action: "list_exports",
    payload: {
      input: {
        payroll_cycle_id: payrollCycleId,
      },
    },
  });

  return parsePayrollExportRecords(readResultItems(result));
}

export async function exportPayrollExcel(
  payrollCycleId: PayrollCycleId,
): Promise<PayrollExportFile | null> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_export",
    action: "export_excel",
    payload: {
      input: {
        payroll_cycle_id: payrollCycleId,
      },
    },
  });

  assertPayrollCruSuccess(result);

  return parsePayrollExportFile(readResultData(result));
}

export async function exportPayrollPeriod(
  input: PayrollPeriodInput,
): Promise<PayrollExportFile | null> {
  const result = await runPayrollCruAction({
    agent: "payroll",
    entity: "payroll_period",
    action: "export",
    payload: {
      input: {
        start_date: input.startDate,
        end_date: input.endDate,
      },
    },
  });

  assertPayrollCruSuccess(result);

  return parsePayrollExportFile(readResultData(result));
}

export { runPayrollCruAction };