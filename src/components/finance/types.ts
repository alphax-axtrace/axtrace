export type FinanceMode = "ap" | "ar" | "control_tower";

export type FgiLevel = "Low" | "Medium" | "High";

export type FinanceKpi = {
  label: string;
  value: string;
  hint?: string;
};

export type FinanceAsciiBarRow = {
  label: string;
  value: number;
  bar?: string; // optional ascii like ███
};

export type FinanceChart = {
  title: string;
  rows: FinanceAsciiBarRow[];
  unit?: string; // e.g. "SGD"
};

export type ApExceptionItem = {
  invoice: string;
  po?: string;
  item?: string;
  code?: string;
  action?: string;
};

export type ApExceptionBucket = {
  category: string; // "Blocking" | "Commercial" ...
  count: number;
  items: ApExceptionItem[];
};

export type ApSection = {
  summary: {
    total_invoices: number;
    auto_postable_invoices: number;
    exception_count: number;
    auto_post_rate_pct: number; // 0-100
    top_exception_bucket?: string;
  };
  exceptions_by_category: FinanceChart; // rows like Blocking:1 Commercial:1
  breakdown: ApExceptionBucket[];
  action_plan_24_48h: string[]; // checklist lines
};

export type ArAgingRow = {
  bucket: string; // "Current" | "1–30" | ...
  count: number;
  amount_open: number;
};

export type ArCustomerExposure = {
  customer: string;
  amount_open: number;
};

export type ArActionRow = {
  invoice: string;
  customer: string;
  days_overdue: number;
  amount: number;
  due_date: string; // ISO or yyyy-mm-dd
  suggested_action: string; // "Escalation Email" etc
};

export type ArChaserEmail = {
  subject: string;
  to: string;
  cc?: string;
  invoice: string;
  customer: string;
  amount: number;
  currency: string; // "SGD"
  due_date: string;
  days_overdue: number;
  suggested_action: string;
  body?: string; // optional prefill
};

export type ArSection = {
  summary: {
    total_invoices: number;
    total_outstanding: number;
    currency: string; // "SGD"
    overdue_invoices: number;
    highest_risk_bucket?: string; // "60–90"
    highest_risk_amount?: number;
  };
  key_alerts: string[];
  executive_insights: string[];
  aging: ArAgingRow[]; // source of charts
  top_exposure: ArCustomerExposure[];
  action_required_overdue_open: ArActionRow[];
  chaser_emails: ArChaserEmail[];
  disclaimer?: string;
};

export type FinanceReport = {
  kind: "FINANCE_REPORT";
  version: "1.0";
  mode?: FinanceMode; // optional, UI can still show both tabs
  generated_at?: string; // ISO
  org?: string;
  title?: string;

  // FGI (Financial Governance Index) – your finance equivalent of TGCI
  fgi: {
    score: number; // 0-100
    level: FgiLevel;
    rationale?: string[]; // short bullets
    signals?: FinanceKpi[]; // quick drivers e.g. overdue ratio, exception rate
  };

  // Shared control tower KPIs (top row)
  kpis?: FinanceKpi[];

  ap?: ApSection;
  ar?: ArSection;
};