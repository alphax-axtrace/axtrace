import type {
  AxCruRunInput,
  AxCruRunResult,
} from "@/lib/axCru/types";

import {
  parseApInvoiceGetData,
  parseApInvoiceListData,
  parseApprovalEventListData,
} from "./parsers";

import type {
  ApInvoiceGetData,
  ApInvoiceListData,
  ApprovalEventListData,
  FinanceAction,
} from "./types";

async function runFinanceCruAction(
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

  let result: AxCruRunResult;

  try {
    result = (await response.json()) as AxCruRunResult;
  } catch {
    return {
      ok: false,
      status: response.status,
      error: "Invalid Ax CRU response",
    };
  }

  return {
    ...result,
    status: result.status ?? response.status,
  };
}

function resolveError(result: {
  error?: string;
  request_id?: string;
}): string {
  if (result.request_id) {
    return `${
      result.error ?? "FINANCE_REQUEST_FAILED"
    } (${result.request_id})`;
  }

  return result.error ?? "FINANCE_REQUEST_FAILED";
}

export async function listApInvoices(input?: {
  limit?: number;
}): Promise<ApInvoiceListData> {
  const result = await runFinanceCruAction({
    agent: "finance",
    entity: "ap_invoice",
    action: "list",
    payload: {
      view: "compact",
      limit: input?.limit ?? 25,
    },
  });

  if (!result.ok) {
    throw new Error(resolveError(result));
  }

  return parseApInvoiceListData(result.data);
}

export async function getApInvoice(input: {
  invoiceId: string;
}): Promise<ApInvoiceGetData> {
  const result = await runFinanceCruAction({
    agent: "finance",
    entity: "ap_invoice",
    action: "get",
    payload: {
      input: {
        invoice_id: input.invoiceId,
      },
    },
  });

  if (!result.ok) {
    throw new Error(resolveError(result));
  }

  return parseApInvoiceGetData(result.data);
}

export async function listApprovalEvents(input: {
  invoiceId: string;
  limit?: number;
}): Promise<ApprovalEventListData> {
  const result = await runFinanceCruAction({
    agent: "finance",
    entity: "approval_event",
    action: "list",
    payload: {
      limit: input.limit ?? 50,
      input: {
        invoice_id: input.invoiceId,
      },
    },
  });

  if (!result.ok) {
    throw new Error(resolveError(result));
  }

  return parseApprovalEventListData(result.data);
}

export async function transitionApInvoice(input: {
  invoiceId: string;
  action: FinanceAction;
  reason?: string;
  comment?: string;
}): Promise<ApInvoiceGetData> {
  const result = await runFinanceCruAction({
    agent: "finance",
    entity: "ap_invoice",
    action: "transition",
    payload: {
      input: {
        invoice_id: input.invoiceId,
        transition_action: input.action,
        reason: input.reason ?? "",
        comment: input.comment ?? "",
      },
    },
  });

  if (!result.ok) {
    throw new Error(resolveError(result));
  }

  return parseApInvoiceGetData(result.data);
}