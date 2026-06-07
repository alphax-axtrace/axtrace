import type {
  ApInvoiceCompact,
  ApInvoiceDetail,
  ApInvoiceGetData,
  ApInvoiceListData,
  ApprovalEventListData,
  FinanceAction,
  FinanceApprovalEvent,
  ApInvoiceItem,
  ApInvoiceItemisationMode,
} from "./types";

function isObject(
  value: unknown,
): value is Record<string, unknown> {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asFinanceNumericString(
  value: unknown,
): string | undefined {
  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number") {
    return String(value);
  }

  return undefined;
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;

  return value.filter(
    (item): item is string => typeof item === "string",
  );
}

function asBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function asNumber(value: unknown): number {
  return typeof value === "number" ? value : 0;
}

function asNullableString(
  value: unknown,
): string | null | undefined {
  if (value === null) return null;
  return asString(value);
}

function parseItemisationMode(
  value: unknown,
): ApInvoiceItemisationMode | undefined {
  if (value === "SIMPLE" || value === "MULTI_LINE") {
    return value;
  }

  return undefined;
}

function isFinanceAction(value: string): value is FinanceAction {
  return (
    value === "submit" ||
    value === "approve" ||
    value === "reject" ||
    value === "clarify" ||
    value === "mark_paid"
  );
}

function parseApInvoiceItem(
  value: unknown,
): ApInvoiceItem | null {
  if (!isObject(value)) return null;

  const lineId = asString(value.line_id);
  const description = asString(value.description);
  const amount = asFinanceNumericString(value.amount);

  if (!lineId || !description || !amount) {
    return null;
  }

  return {
    line_id: lineId,
    description,
    amount,

    category: asString(value.category),
    department: asString(value.department),
    project_code: asString(value.project_code),

    cost_center: asString(value.cost_center),
    gl_code: asString(value.gl_code),
  };
}

export function parseApInvoiceCompact(
  value: unknown,
): ApInvoiceCompact | null {
  if (!isObject(value)) return null;

  const invoiceId = asString(value.invoice_id);
  const invoiceRef = asString(value.invoice_ref);
  const status = asString(value.status);

  if (!invoiceId || !invoiceRef || !status) {
    return null;
  }

  return {
    invoice_id: invoiceId,
    invoice_ref: invoiceRef,
    status,

    current_stage: asNullableString(value.current_stage),

    approval_route: asStringArray(value.approval_route),
    completed_stages: asStringArray(value.completed_stages),

    vendor_name: asString(value.vendor_name),
    payee: asString(value.payee),
    invoice_number: asString(value.invoice_number),

    department: asString(value.department),
    entity: asString(value.entity),
    group: asString(value.group),
    project_code: asString(value.project_code),

    currency: asString(value.currency),
    invoice_currency: asString(value.invoice_currency),
    base_currency: asString(value.base_currency),

    subtotal: asString(value.subtotal),
    tax: asString(value.tax),
    total_amount: asString(value.total_amount),
tax_code: asString(value.tax_code),
tax_display_name: asString(value.tax_display_name),
tax_rate: asFinanceNumericString(value.tax_rate),
itemisation_mode: parseItemisationMode(
  value.itemisation_mode,
),
line_count: asFinanceNumericString(value.line_count),

    due_date: asString(value.due_date),
    billing_date: asString(value.billing_date),
    planned_payment_date: asString(value.planned_payment_date),

    document_count: asString(value.document_count),
    approval_count: asString(value.approval_count),

    created_at: asString(value.created_at),
    updated_at: asString(value.updated_at),

    source: asString(value.source),

    pk: asString(value.pk),
    sk: asString(value.sk),
  };
}

export function parseApInvoiceDetail(
  value: unknown,
): ApInvoiceDetail | null {
  const compact = parseApInvoiceCompact(value);

  if (!compact || !isObject(value)) {
    return null;
  }

  const allowedActions = asStringArray(value.allowed_actions)?.filter(
    isFinanceAction,
  );

  return {
    ...compact,

    description: asString(value.description),

    account_code: asString(value.account_code),
    account_category: asString(value.account_category),

    cost_category: asString(value.cost_category),
    group: asString(value.group),

    exchange_rate: asString(value.exchange_rate),

    subtotal_base: asString(value.subtotal_base),
    tax_base: asString(value.tax_base),
    total_amount_base: asString(value.total_amount_base),
itemisation_mode: parseItemisationMode(
  value.itemisation_mode,
),
line_count: asFinanceNumericString(value.line_count),
items: Array.isArray(value.items)
  ? value.items
      .map(parseApInvoiceItem)
      .filter(
        (item): item is ApInvoiceItem =>
          item !== null,
      )
  : [],
  
tax_code: asString(value.tax_code),
tax_display_name: asString(value.tax_display_name),
tax_rate: asFinanceNumericString(value.tax_rate),
tax_type: asString(value.tax_type),

    gst_claimable: asBoolean(value.gst_claimable),
    tax_claimable: asBoolean(value.tax_claimable),

    required_documents: asStringArray(value.required_documents),

    documents: Array.isArray(value.documents)
      ? value.documents
          .filter(isObject)
          .map((doc) => ({
            filename: asString(doc.filename) ?? "",
            document_type: asString(doc.document_type) ?? "",
            content_type: asString(doc.content_type) ?? "",
            uploaded_at: asString(doc.uploaded_at) ?? "",
            uploaded_by: asString(doc.uploaded_by),
            s3_bucket: asString(doc.s3_bucket) ?? "",
            s3_key: asString(doc.s3_key) ?? "",
          }))
      : [],

    approval_route: asStringArray(value.approval_route),
    completed_stages: asStringArray(value.completed_stages),

    allowed_actions: allowedActions,

    current_stage: asNullableString(value.current_stage),

    created_by: asString(value.created_by),
    updated_by: asString(value.updated_by),
    submitted_by: asString(value.submitted_by),
    paid_by: asString(value.paid_by),

    submitted_at: asString(value.submitted_at),
    paid_at: asString(value.paid_at),

    matrix_version: asString(value.matrix_version),
    matrix_config_sk: asString(value.matrix_config_sk),
  };
}

export function parseApInvoiceListData(
  data: unknown,
): ApInvoiceListData {
  if (!isObject(data)) {
    throw new Error("FINANCE_LIST_INVALID_RESPONSE");
  }

  const rawItems = Array.isArray(data.items) ? data.items : [];

  const items = rawItems
    .map(parseApInvoiceCompact)
    .filter(
      (item): item is ApInvoiceCompact => item !== null,
    );

  return {
    items,
    count: asNumber(data.count),
    limit:
      typeof data.limit === "number"
        ? data.limit
        : undefined,
    next_cursor: isObject(data.next_cursor)
      ? {
          pk: asString(data.next_cursor.pk) ?? "",
          sk: asString(data.next_cursor.sk) ?? "",
        }
      : null,
    has_more: asBoolean(data.has_more),
    view: asString(data.view),
  };
}

export function parseApInvoiceGetData(
  data: unknown,
): ApInvoiceGetData {
  if (!isObject(data)) {
    throw new Error("FINANCE_GET_INVALID_RESPONSE");
  }

  const item = parseApInvoiceDetail(data.item);

  if (!item) {
    throw new Error("FINANCE_GET_MISSING_ITEM");
  }

  return {
    item,
  };
}

export function parseApprovalEvent(
  value: unknown,
): FinanceApprovalEvent | null {
  if (!isObject(value)) return null;

  return {
    event_id: asString(value.event_id),

    invoice_id: asString(value.invoice_id),
    invoice_ref: asString(value.invoice_ref),

    event_type: asString(value.event_type),
    decision: asString(value.decision),

    stage: asString(value.stage),

    actor: asString(value.actor),

    reason: asString(value.reason),
    comment: asString(value.comment),

    status_before: asString(value.status_before),
    status_after: asString(value.status_after),

    stage_before: asNullableString(value.stage_before),
    stage_after: asNullableString(value.stage_after),

    created_at: asString(value.created_at),
    created_by: asString(value.created_by),

    pk: asString(value.pk),
    sk: asString(value.sk),
  };
}

export function parseApprovalEventListData(
  data: unknown,
): ApprovalEventListData {
  if (!isObject(data)) {
    throw new Error(
      "FINANCE_APPROVAL_EVENTS_INVALID_RESPONSE",
    );
  }

  const rawItems = Array.isArray(data.items) ? data.items : [];

  const items = rawItems
    .map(parseApprovalEvent)
    .filter(
      (item): item is FinanceApprovalEvent => item !== null,
    );

  return {
    items,
    count: asNumber(data.count),
    next_cursor: isObject(data.next_cursor)
      ? {
          pk: asString(data.next_cursor.pk) ?? "",
          sk: asString(data.next_cursor.sk) ?? "",
        }
      : null,
  };
}