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
  ApInvoiceCreateInput,
  ApInvoiceDocumentUpdateInput,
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

type FinanceCruError =
  | string
  | {
      code?: string;
      message?: string;
    };

function resolveError(result: {
  error?: FinanceCruError;
  request_id?: string;
}): string {
  const message =
    typeof result.error === "string"
      ? result.error
      : result.error?.message ??
        result.error?.code ??
        "FINANCE_REQUEST_FAILED";

  if (result.request_id) {
    return `${message} (${result.request_id})`;
  }

  return message;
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

export async function createApInvoice(
  input: ApInvoiceCreateInput,
): Promise<ApInvoiceGetData> {
  const result = await runFinanceCruAction({
    agent: "finance",
    entity: "ap_invoice",
    action: "upsert",
    payload: {
      input,
    },
  });

  if (!result.ok) {
    throw new Error(resolveError(result));
  }

  return parseApInvoiceGetData(result.data);
}

export async function updateApInvoice(input: {
  invoiceId: string;
  updates: Partial<ApInvoiceCreateInput>;
}): Promise<ApInvoiceGetData> {
  const result = await runFinanceCruAction({
    agent: "finance",
    entity: "ap_invoice",
    action: "upsert",
    payload: {
      input: {
        invoice_id: input.invoiceId,
        updates: input.updates,
      },
    },
  });

  if (!result.ok) {
    throw new Error(resolveError(result));
  }

  return parseApInvoiceGetData(result.data);
}

export async function updateApInvoiceDocuments(
  input: ApInvoiceDocumentUpdateInput,
): Promise<ApInvoiceGetData> {
  const result = await runFinanceCruAction({
    agent: "finance",
    entity: "ap_invoice",
    action: "upsert",
    payload: {
      input: {
        invoice_id: input.invoiceId,
        updates: {
          documents: input.documents,
        },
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