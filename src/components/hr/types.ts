// src/components/hr/types.ts

export type HrAudience = "hr" | "employee" | "manager" | "legal" | "general";

export type HrReference = {
  title?: string;
  url?: string;
  source?: string; // e.g. "MOM", "ACRA", "Internal Policy"
  note?: string;
};

export type HrEntitlement = {
  name: string; // e.g. "Annual Leave"
  rule?: string; // short policy statement
  eligibility?: string; // e.g. "After 3 months service"
  calculation?: string; // e.g. "7 days first year, +1 per year up to 14"
  caveats?: string; // e.g. "Pro-rated if < 12 months"
};

export type HrRisk = {
  level: "low" | "medium" | "high";
  title: string;
  detail?: string;
  mitigation?: string;
};

export type HrReport = {
  audience?: HrAudience;

  // header
  confidence?: number; // 0..100
  statusLabel?: string; // "Ready" | "Thinking… 12s"

  // content
  executiveSummary?: string;
  policySummary?: string; // markdown-friendly
  entitlements?: HrEntitlement[];
  actionItems?: string[]; // next steps for HR
  risks?: HrRisk[];
  references?: HrReference[];

  // raw fallback
  rawText?: string;
};