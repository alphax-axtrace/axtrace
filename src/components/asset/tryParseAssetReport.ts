/* =========================================================
   src/components/tracey/adapters/tryParseAssetAgentReport.ts
   Strict parser for Asset Agent payload (no any)
========================================================= */

export type InstalledAsset = {
  equipment_id: string;
  brand: string;
  model: string;
  serial_number: string;
  customer: string;
  country: string;
  install_date: string;
  warranty_expiry: string;
  last_service_date: string;
};

export type InventoryItem = {
  sku: string;
  country: string;
  stock_qty: number;
  aging_days: number;
  unit_cost: number;
};

export type SpareBatch = {
  batch_id: string;
  supplier: string;
  part_number: string;
  equipment_models: string[];
  certificate_url: string;
  risk_level: string;
};

export type AssetAgentReport = {
  mode: "asset_agent";
  prompt: string;

  title: string;
  summary: string;

  tcgi_score: number;
  confidence_label: "High" | "Medium" | "Low";

  revenue_exposure?: number;
  opportunity_value?: number;

  highlights?: string[];
  recommendations?: string[];
  governance_notes?: string[];
  evidence?: Array<{ label: string; url: string }>;

  installed_assets?: InstalledAsset[];
  inventory?: InventoryItem[];
  batch?: SpareBatch;

  chart_json?: string;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isString(v: unknown): v is string {
  return typeof v === "string";
}

function isNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

function isEvidenceArray(v: unknown): v is Array<{ label: string; url: string }> {
  if (!Array.isArray(v)) return false;
  for (const it of v) {
    if (!isRecord(it)) return false;
    if (!isString(it.label) || !isString(it.url)) return false;
  }
  return true;
}

function isInstalledAsset(v: unknown): v is InstalledAsset {
  if (!isRecord(v)) return false;
  return (
    isString(v.equipment_id) &&
    isString(v.brand) &&
    isString(v.model) &&
    isString(v.serial_number) &&
    isString(v.customer) &&
    isString(v.country) &&
    isString(v.install_date) &&
    isString(v.warranty_expiry) &&
    isString(v.last_service_date)
  );
}

function isInventoryItem(v: unknown): v is InventoryItem {
  if (!isRecord(v)) return false;
  return (
    isString(v.sku) &&
    isString(v.country) &&
    isNumber(v.stock_qty) &&
    isNumber(v.aging_days) &&
    isNumber(v.unit_cost)
  );
}

function isSpareBatch(v: unknown): v is SpareBatch {
  if (!isRecord(v)) return false;
  return (
    isString(v.batch_id) &&
    isString(v.supplier) &&
    isString(v.part_number) &&
    isStringArray(v.equipment_models) &&
    isString(v.certificate_url) &&
    isString(v.risk_level)
  );
}

function isConfidence(v: unknown): v is "High" | "Medium" | "Low" {
  return v === "High" || v === "Medium" || v === "Low";
}

export function tryParseAssetAgentReport(input: string): AssetAgentReport | null {
  const s = (input ?? "").trim();
  if (!s) return null;

  try {
    const raw = JSON.parse(s) as unknown;
    if (!isRecord(raw)) return null;
    if (raw.mode !== "asset_agent") return null;

    if (!isString(raw.prompt)) return null;
    if (!isString(raw.title)) return null;
    if (!isString(raw.summary)) return null;
    if (!isNumber(raw.tcgi_score)) return null;
    if (!isConfidence(raw.confidence_label)) return null;

    const out: AssetAgentReport = {
      mode: "asset_agent",
      prompt: raw.prompt,
      title: raw.title,
      summary: raw.summary,
      tcgi_score: raw.tcgi_score,
      confidence_label: raw.confidence_label,
    };

    if (isNumber(raw.revenue_exposure)) out.revenue_exposure = raw.revenue_exposure;
    if (isNumber(raw.opportunity_value)) out.opportunity_value = raw.opportunity_value;

    if (isStringArray(raw.highlights)) out.highlights = raw.highlights;
    if (isStringArray(raw.recommendations)) out.recommendations = raw.recommendations;
    if (isStringArray(raw.governance_notes)) out.governance_notes = raw.governance_notes;
    if (isEvidenceArray(raw.evidence)) out.evidence = raw.evidence;

    if (Array.isArray(raw.installed_assets) && raw.installed_assets.every(isInstalledAsset)) {
      out.installed_assets = raw.installed_assets;
    }
    if (Array.isArray(raw.inventory) && raw.inventory.every(isInventoryItem)) {
      out.inventory = raw.inventory;
    }
    if (raw.batch && isSpareBatch(raw.batch)) {
      out.batch = raw.batch;
    }

    if (isString(raw.chart_json)) out.chart_json = raw.chart_json;

    return out;
  } catch {
    return null;
  }
}