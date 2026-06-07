import type { AxCruCursor } from "@/lib/axCru/types";
import type { CruUploadedDocument } from "@/lib/cruDocuments/types";

export type FinanceAction =
  | "submit"
  | "approve"
  | "reject"
  | "clarify"
  | "mark_paid";

export type FinanceStatus = string;
export type FinanceStage = string;
export type FinanceNumericString = string;

export type ApInvoiceItemisationMode =
  | "SIMPLE"
  | "MULTI_LINE";

export type ApInvoiceCompact = {
  invoice_id: string;
  invoice_ref: string;

  status: FinanceStatus;
  current_stage?: FinanceStage | null;

  approval_route?: FinanceStage[];
  completed_stages?: FinanceStage[];

  vendor_name?: string;
  payee?: string;
  invoice_number?: string;

  department?: string;
  entity?: string;
  group?: string;
  project_code?: string;

  account_code?: string;
  account_category?: string;
  cost_category?: string;

  currency?: string;
  invoice_currency?: string;
  base_currency?: string;

  subtotal?: FinanceNumericString;
  tax?: FinanceNumericString;
  total_amount?: FinanceNumericString;
tax_code?: string;
tax_display_name?: string;
tax_rate?: FinanceNumericString;
itemisation_mode?: ApInvoiceItemisationMode;
line_count?: FinanceNumericString | number;

  due_date?: string;
  billing_date?: string;
  planned_payment_date?: string;

  document_count?: FinanceNumericString | number;
  approval_count?: FinanceNumericString | number;

  created_at?: string;
  updated_at?: string;

  source?: string;

  pk?: string;
  sk?: string;
};

export type ApInvoiceDetail =
  ApInvoiceCompact & {
    description?: string;

    exchange_rate?: FinanceNumericString;

    subtotal_base?: FinanceNumericString;
    tax_base?: FinanceNumericString;
    total_amount_base?: FinanceNumericString;
itemisation_mode?: ApInvoiceItemisationMode;
line_count?: FinanceNumericString | number;
items?: ApInvoiceItem[];

    tax_rate?: FinanceNumericString;
    tax_type?: string;
tax_code?: string;
tax_display_name?: string;
    gst_claimable?: boolean;
    tax_claimable?: boolean;

    required_documents?: string[];

    documents?: CruUploadedDocument[];

    approval_route?: FinanceStage[];
    completed_stages?: FinanceStage[];

    allowed_actions?: FinanceAction[];

    current_stage?: FinanceStage | null;

    created_by?: string;
    updated_by?: string;
    submitted_by?: string;
    paid_by?: string;

    submitted_at?: string;
    paid_at?: string;

    matrix_version?: string;
    matrix_config_sk?: string;
  };

export type FinanceApprovalEvent = {
  event_id?: string;

  invoice_id?: string;
  invoice_ref?: string;

  event_type?: string;
  decision?: string;

  stage?: string;

  actor?: string;

  reason?: string;
  comment?: string;

  status_before?: string;
  status_after?: string;

  stage_before?: string | null;
  stage_after?: string | null;

  created_at?: string;
  created_by?: string;

  pk?: string;
  sk?: string;
};

export type ApInvoiceListData = {
  items: ApInvoiceCompact[];
  count: number;

  limit?: number;

  next_cursor?: AxCruCursor | null;

  has_more?: boolean;

  view?: string;
};

export type ApInvoiceGetData = {
  item: ApInvoiceDetail;
};

export type ApprovalEventListData = {
  items: FinanceApprovalEvent[];

  count: number;

  next_cursor?: AxCruCursor | null;
};

export type ApInvoiceCreateInput = {
  entity: string;

  payee: string;
  vendor_name?: string;

  invoice_number: string;

  billing_date: string;
  due_date?: string;
  planned_payment_date?: string;

  invoice_currency: string;
  currency?: string;
  base_currency?: string;

  exchange_rate?: FinanceNumericString;
  exchange_rate_date?: string;
  exchange_rate_source?: string;

  subtotal?: FinanceNumericString;
  tax?: FinanceNumericString;
  total_amount: FinanceNumericString;
tax_code?: string;
tax_display_name?: string;
tax_rate?: FinanceNumericString;

  subtotal_base?: FinanceNumericString;
  tax_base?: FinanceNumericString;
  total_amount_base?: FinanceNumericString;
itemisation_mode?: ApInvoiceItemisationMode;
line_count?: FinanceNumericString | number;
items?: ApInvoiceItem[];

  department: string;
  group?: string;

  account_code?: string;
  account_category?: string;
  cost_category?: string;

  description?: string;
  project_code?: string;

  gst_claimable?: boolean;

  documents?: CruUploadedDocument[];
  source?: string;
};

export type ApInvoiceDocumentUpdateInput = {
  invoiceId: string;
  documents: CruUploadedDocument[];
};

export type ApInvoiceItem = {
  line_id: string;

  description: string;
  amount: FinanceNumericString;

  category?: string;
  department?: string;
  project_code?: string;

  cost_center?: string;
  gl_code?: string;
};