/* =========================================================
   src/components/tracey/adapters/hydrateAssetAgentReportForDemo.ts
   Investor WOW — deterministic demo output (NO /api/run)
   - Strict types (no any)
   - Adds prompt echo so conversation cards ALWAYS reflect question
   - Multi-charts (numeric y)
   - Scenarios:
     1) Warranty expiry (SG next 6 months)
     2) Spare-part batch exposure (SEAL-2025-034, MY/ASEAN)
     3) Slow-moving / aging inventory + transfer recommendations (TH focus)
     4) Maintenance due next quarter (upsell)
   ========================================================= */

import { ASSET_DEMO } from "./assetDemoData";

/* =========================================================
   Types (strict, no any)
========================================================= */

type InstalledAsset = {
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

type InventoryItem = {
  sku: string;
  country: string;
  stock_qty: number;
  aging_days: number;
  unit_cost: number;
};

type SpareBatch = {
  batch_id: string;
  supplier: string;
  part_number: string;
  equipment_models: string[];
  certificate_url: string;
  risk_level: string;
};

type ChartDatum = {
  label: string;
  value: number;
};

type MultiChart = {
  type: "bar";
  title: string;
  subtitle?: string;
  xKey: "label";
  yKey: "value";
  unit?: string;
  notes?: string;
  source?: string;
  data: ChartDatum[];
};

type MultiChartWrapper = {
  charts: MultiChart[];
};

type AssetAgentPayload = {
  mode: "asset_agent";
  prompt: string;

  title: string;
  summary: string;

  tcgi_score: number;
  confidence_label: "High" | "Medium" | "Low";

  // optional data
  revenue_exposure?: number;
  opportunity_value?: number;

  // optional details (for WOW card)
  highlights?: string[];
  recommendations?: string[];
  governance_notes?: string[];
  evidence?: Array<{ label: string; url: string }>;

  // optional raw datasets
  installed_assets?: InstalledAsset[];
  inventory?: InventoryItem[];
  batch?: SpareBatch;

  // charts
  chart_json: string;
};

/* =========================================================
   Utilities
========================================================= */

function norm(s: string): string {
  return (s ?? "").trim().toLowerCase();
}

function includesAny(s: string, keywords: string[]): boolean {
  const t = norm(s);
  return keywords.some((k) => t.includes(norm(k)));
}

function toISODate(d: Date): string {
  return d.toISOString();
}

function monthsBetweenISO(aISO: string, bISO: string): number {
  const a = new Date(aISO);
  const b = new Date(bISO);
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

function clamp01(n: number): number {
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function safeRound(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n);
}

function topN(data: ChartDatum[], n: number): ChartDatum[] {
  return [...data].sort((a, b) => b.value - a.value).slice(0, n);
}

function groupCount<T>(items: T[], keyFn: (x: T) => string): ChartDatum[] {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = (keyFn(item) || "").trim() || "Unknown";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
}

function groupSum<T>(items: T[], keyFn: (x: T) => string, valFn: (x: T) => number): ChartDatum[] {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = (keyFn(item) || "").trim() || "Unknown";
    const v = valFn(item);
    map.set(key, (map.get(key) ?? 0) + (Number.isFinite(v) ? v : 0));
  }
  return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
}

function bucketMonthsToExpiry(nowISO: string, expiryList: string[]): ChartDatum[] {
  const buckets: Array<{ label: string; min: number; max: number }> = [
    { label: "0–1 mo", min: 0, max: 1 },
    { label: "2–3 mo", min: 2, max: 3 },
    { label: "4–6 mo", min: 4, max: 6 },
    { label: "7–12 mo", min: 7, max: 12 },
    { label: "12+ mo", min: 13, max: 999 },
  ];

  const counts = new Map<string, number>();
  for (const b of buckets) counts.set(b.label, 0);

  for (const expiryRaw of expiryList) {
    const expiryISO = new Date(expiryRaw).toISOString();
    const months = monthsBetweenISO(nowISO, expiryISO);
    const bucket = buckets.find((b) => months >= b.min && months <= b.max);
    if (bucket) counts.set(bucket.label, (counts.get(bucket.label) ?? 0) + 1);
  }

  return buckets.map((b) => ({ label: b.label, value: counts.get(b.label) ?? 0 }));
}

function buildChartJsonMulti(charts: MultiChart[]): string {
  const payload: MultiChartWrapper = { charts };
  return JSON.stringify(payload, null, 2);
}

function buildPayload(p: Omit<AssetAgentPayload, "mode">): string {
  const payload: AssetAgentPayload = { mode: "asset_agent", ...p };
  return JSON.stringify(payload, null, 2);
}

function scoreFromCoverage(items: number, total: number): number {
  if (total <= 0) return 75;
  // small “confidence” curve: more items = higher confidence (demo-friendly)
  const ratio = clamp01(items / total);
  return safeRound(78 + ratio * 14); // 78..92
}

/* =========================================================
   Main Hydrator (Investor WOW)
========================================================= */

export function hydrateAssetAgentReportForDemo(userPrompt: string): string {
  const prompt = (userPrompt ?? "").trim();
  const now = new Date("2026-02-24T00:00:00.000Z");
  const nowISO = toISODate(now);

  const installed: InstalledAsset[] = ASSET_DEMO.installed_assets;
  const inventory: InventoryItem[] = ASSET_DEMO.inventory;
  const batch: SpareBatch = ASSET_DEMO.spare_batch;

  // Demo constants (tweak for WOW)
  const WARRANTY_UPSELL = 42000; // SGD
  const SERVICE_VISIT = 18000; // SGD baseline (PM + parts kit)
  const HOLDING_RATE_MONTH = 0.02; // 2% monthly cost of capital (demo)

  /* =========================================================
     1) Warranty Scenario — SG next 6 months
  ========================================================= */
  if (includesAny(prompt, ["warranty", "expir", "expiry", "6 months", "six months"])) {
    const items = installed.filter((x) => {
      const months = monthsBetweenISO(nowISO, new Date(x.warranty_expiry).toISOString());
      return months >= 0 && months <= 6 && norm(x.country) === "singapore";
    });

    const exposure = items.length * WARRANTY_UPSELL;

    const charts: MultiChart[] = [
      {
        type: "bar",
        title: "Warranty Expiry Risk (Assets by Customer)",
        subtitle: "Singapore • Next 6 Months",
        xKey: "label",
        yKey: "value",
        unit: "assets",
        notes: "Count of installed assets with warranty expiring within 6 months.",
        data: topN(groupCount(items, (x) => x.customer), 8),
      },
      {
        type: "bar",
        title: "Revenue Exposure (Upsell Potential)",
        subtitle: "Warranty extension + service bundle",
        xKey: "label",
        yKey: "value",
        unit: "SGD",
        notes: `Assumes SGD ${WARRANTY_UPSELL.toLocaleString()} per asset bundle.`,
        data: topN(groupSum(items, (x) => x.customer, () => WARRANTY_UPSELL), 8).map((d) => ({
          label: d.label,
          value: safeRound(d.value),
        })),
      },
      {
        type: "bar",
        title: "Time-to-Expiry Distribution",
        subtitle: "How urgent is the risk?",
        xKey: "label",
        yKey: "value",
        unit: "assets",
        data: bucketMonthsToExpiry(nowISO, items.map((x) => x.warranty_expiry)),
      },
    ];

    const highlights: string[] = [
      `${items.length} SG assets within 0–6 months to warranty expiry.`,
      `Estimated upsell exposure: SGD ${exposure.toLocaleString()}.`,
      "Focus first on top customers with highest expiring count and nearest expiry buckets.",
    ];

    const recommendations: string[] = [
      "Send proactive renewal offers + schedule inspection before expiry.",
      "Bundle spare parts kit to lock service margin and reduce downtime risk.",
      "Create CRM tasks per customer with expiry list + SLA and evidence attachment.",
    ];

    const tcgi = items.length > 0 ? scoreFromCoverage(items.length, installed.length) : 80;

    return buildPayload({
      prompt,
      title: "Warranty Risk — Singapore (Next 6 Months)",
      summary: `${items.length} assets nearing expiry. Recommend proactive outreach with renewal + service bundle.`,
      tcgi_score: tcgi,
      confidence_label: items.length >= 2 ? "High" : "Medium",
      revenue_exposure: exposure,
      installed_assets: items,
      highlights,
      recommendations,
      governance_notes: [
        "Confirm serial-to-customer mapping via delivery note / service logs.",
        "Attach OEM warranty terms before customer notification.",
        "Log outreach + acceptance in CRM for audit trail.",
      ],
      evidence: [
        { label: "Warranty policy (mock)", url: "https://mock.axtrace.ai/policies/warranty.pdf" },
        { label: "Service history extract (mock)", url: "https://mock.axtrace.ai/evidence/service-log.csv" },
      ],
      chart_json: buildChartJsonMulti(charts),
    });
  }

  /* =========================================================
     2) Batch Exposure — SEAL-2025-034 (MY/ASEAN)
  ========================================================= */
  if (includesAny(prompt, ["batch", "seal-2025-034", "seal 2025 034", "recall", "trace", "spare part"])) {
    const affected = installed.filter((x) => batch.equipment_models.includes(x.model));

    const exposure = affected.length * 52000; // demo “replacement + downtime avoided” value

    const byCountry = topN(groupCount(affected, (x) => x.country), 8);
    const byCustomer = topN(groupCount(affected, (x) => x.customer), 8);
    const byModel = topN(groupCount(affected, (x) => x.model), 8);

    const charts: MultiChart[] = [
      {
        type: "bar",
        title: "Batch Exposure (Affected Assets by Country)",
        subtitle: `${batch.batch_id} • Models: ${batch.equipment_models.join(", ")}`,
        xKey: "label",
        yKey: "value",
        unit: "assets",
        notes: "Installed assets potentially compatible with the recalled batch (demo assumption).",
        source: batch.certificate_url,
        data: byCountry,
      },
      {
        type: "bar",
        title: "Batch Exposure (Top Customers)",
        subtitle: "Prioritize customer notifications",
        xKey: "label",
        yKey: "value",
        unit: "assets",
        data: byCustomer,
      },
      {
        type: "bar",
        title: "Affected Installed Base (by Model)",
        subtitle: "Engineering triage view",
        xKey: "label",
        yKey: "value",
        unit: "assets",
        data: byModel,
      },
    ];

    const highlights: string[] = [
      `${affected.length} installed assets may be compatible with batch ${batch.batch_id}.`,
      `Estimated exposure (service + replacement): SGD ${exposure.toLocaleString()}.`,
      `Risk level: ${batch.risk_level} (demo). Prioritize Malaysia first if downtime impact is higher.`,
    ];

    const recommendations: string[] = [
      "Freeze remaining batch stock pending verification.",
      "Run targeted inspection campaign and confirm batch usage via work orders.",
      "Prepare customer advisory template + replacement SLA and schedule.",
    ];

    const tcgi = affected.length > 0 ? scoreFromCoverage(affected.length, installed.length) : 80;

    return buildPayload({
      prompt,
      title: `Spare Part Exposure — Batch ${batch.batch_id}`,
      summary: `Batch ${batch.batch_id} is compatible with ${batch.equipment_models.join(
        ", "
      )}. ${affected.length} installed assets may be affected across ASEAN. Recommend proactive inspection and controlled replacement.`,
      tcgi_score: tcgi,
      confidence_label: affected.length >= 2 ? "Medium" : "Low",
      revenue_exposure: exposure,
      installed_assets: affected,
      batch,
      highlights,
      recommendations,
      governance_notes: [
        "Validate batch usage via service work orders (WO) before issuing customer advisory.",
        "Record serial/batch linkage for auditability.",
        "Prepare escalation playbook (OEM + customer + operations).",
      ],
      evidence: [{ label: "Batch certificate", url: batch.certificate_url }],
      chart_json: buildChartJsonMulti(charts),
    });
  }

  /* =========================================================
     3) Inventory Aging / Slow Moving — TH focus + transfer
  ========================================================= */
  if (includesAny(prompt, ["slow", "slow-moving", "inventory", "aging", "transfer", "thailand", "thai"])) {
    const atRisk = inventory
      .filter((x) => x.aging_days >= 120 || norm(x.country) === "thailand")
      .sort((a, b) => b.aging_days - a.aging_days);

    const holdingRisk = sum(atRisk.map((x) => x.stock_qty * x.unit_cost * HOLDING_RATE_MONTH));

    const holdingBySku: ChartDatum[] = atRisk.map((x) => ({
      label: x.sku,
      value: safeRound(x.stock_qty * x.unit_cost * HOLDING_RATE_MONTH),
    }));

    const stockValueByCountry = groupSum(
      atRisk,
      (x) => x.country,
      (x) => x.stock_qty * x.unit_cost
    ).map((d) => ({ label: d.label, value: safeRound(d.value) }));

    const agingBySku: ChartDatum[] = atRisk.map((x) => ({ label: x.sku, value: safeRound(x.aging_days) }));

    const charts: MultiChart[] = [
      {
        type: "bar",
        title: "Holding Cost Risk (Top SKUs)",
        subtitle: "Monthly holding cost estimate",
        xKey: "label",
        yKey: "value",
        unit: "SGD",
        notes: `Holding cost = stock_qty × unit_cost × ${(HOLDING_RATE_MONTH * 100).toFixed(0)}% per month (demo).`,
        data: topN(holdingBySku, 8),
      },
      {
        type: "bar",
        title: "Inventory Aging (Days) — Top SKUs",
        subtitle: "What’s getting stuck?",
        xKey: "label",
        yKey: "value",
        unit: "days",
        data: topN(agingBySku, 8),
      },
      {
        type: "bar",
        title: "Stock Value by Country",
        subtitle: "Where the cash is trapped",
        xKey: "label",
        yKey: "value",
        unit: "SGD",
        data: topN(stockValueByCountry, 8),
      },
    ];

    const highlights: string[] = [
      `${atRisk.length} SKUs flagged (aging >=120 days or located in Thailand).`,
      `Estimated monthly holding cost risk: SGD ${safeRound(holdingRisk).toLocaleString()}.`,
      "Use transfer + bundling into service kits to reduce dead stock and improve turnaround.",
    ];

    const recommendations: string[] = [
      "Transfer Thailand stock to SG/MY where demand is higher (after ERP reservation check).",
      "Bundle aging SKUs into preventive maintenance kits for quick conversion.",
      "Review MOQ/lead-time and set min/max with OEM to prevent repeat overstock.",
    ];

    const tcgi = scoreFromCoverage(atRisk.length, Math.max(1, inventory.length));

    return buildPayload({
      prompt,
      title: "Inventory Aging — Slow Moving Risk (Transfer & Bundling)",
      summary: `Identified ${atRisk.length} SKUs with aging risk. Recommend cross-country transfer or bundling into service kits to reduce holding cost and margin erosion.`,
      tcgi_score: tcgi,
      confidence_label: atRisk.length >= 2 ? "Medium" : "Low",
      opportunity_value: safeRound(holdingRisk),
      inventory: atRisk,
      highlights,
      recommendations,
      governance_notes: [
        "Confirm stock availability + reservations in ERP before transfer.",
        "Check export/import restrictions for controlled equipment.",
        "Track approvals + batch/serial linkage for auditability.",
      ],
      chart_json: buildChartJsonMulti(charts),
    });
  }

  /* =========================================================
     4) Maintenance Due Next Quarter — upsell
  ========================================================= */
  if (includesAny(prompt, ["maintenance", "next quarter", "service due", "due for service", "pm"])) {
    // demo: create “due” based on last_service_date older than ~4 months
    const due = installed
      .map((x) => {
        const lastISO = new Date(x.last_service_date).toISOString();
        const monthsSince = monthsBetweenISO(lastISO, nowISO);
        return { asset: x, monthsSince };
      })
      .filter((x) => x.monthsSince >= 4)
      .map((x) => x.asset);

    const opportunity = due.length * SERVICE_VISIT;

    const charts: MultiChart[] = [
      {
        type: "bar",
        title: "Maintenance Due (Assets by Customer)",
        subtitle: "Next quarter targeting view (demo)",
        xKey: "label",
        yKey: "value",
        unit: "assets",
        data: topN(groupCount(due, (x) => x.customer), 8),
      },
      {
        type: "bar",
        title: "Service Opportunity (SGD by Customer)",
        subtitle: `Assumes SGD ${SERVICE_VISIT.toLocaleString()} per visit (demo)`,
        xKey: "label",
        yKey: "value",
        unit: "SGD",
        data: topN(groupSum(due, (x) => x.customer, () => SERVICE_VISIT), 8).map((d) => ({
          label: d.label,
          value: safeRound(d.value),
        })),
      },
      {
        type: "bar",
        title: "Due Assets by Country",
        subtitle: "Routing & resource planning view",
        xKey: "label",
        yKey: "value",
        unit: "assets",
        data: topN(groupCount(due, (x) => x.country), 8),
      },
    ];

    const highlights: string[] = [
      `${due.length} assets detected as likely due for service based on last service date (demo rule).`,
      `Estimated opportunity: SGD ${opportunity.toLocaleString()}.`,
      "Bundle service + parts to lock recurring revenue and reduce emergency failures.",
    ];

    const recommendations: string[] = [
      "Send maintenance reminders with proposed schedule windows (per customer).",
      "Offer multi-site ASEAN bundle for key accounts to simplify approval.",
      "Pre-stage common spares based on model distribution to reduce downtime.",
    ];

    const tcgi = due.length > 0 ? scoreFromCoverage(due.length, installed.length) : 80;

    return buildPayload({
      prompt,
      title: "Service Opportunities — Next Quarter",
      summary: `${due.length} customers/assets are likely due for maintenance next quarter. Prioritize contract renewals and parts kits to lock recurring revenue.`,
      tcgi_score: tcgi,
      confidence_label: due.length >= 2 ? "High" : "Medium",
      opportunity_value: opportunity,
      installed_assets: due,
      highlights,
      recommendations,
      governance_notes: [
        "Confirm last service date from technician logs / WO records.",
        "Attach service scope and SLA in quote for audit trail.",
      ],
      evidence: [{ label: "Maintenance schedule extract (mock)", url: "https://mock.axtrace.ai/evidence/pm-schedule.csv" }],
      chart_json: buildChartJsonMulti(charts),
    });
  }

  /* =========================================================
     Default Overview — 2 WOW charts
  ========================================================= */
  const baseCharts: MultiChart[] = [
    {
      type: "bar",
      title: "Installed Base (Assets by Country)",
      subtitle: "Coverage snapshot",
      xKey: "label",
      yKey: "value",
      unit: "assets",
      data: topN(groupCount(installed, (x) => x.country), 8),
    },
    {
      type: "bar",
      title: "Installed Base (Assets by Model)",
      subtitle: "What’s running in the field",
      xKey: "label",
      yKey: "value",
      unit: "assets",
      data: topN(groupCount(installed, (x) => x.model), 10),
    },
  ];

  return buildPayload({
    prompt,
    title: "Asset Overview — Demo Mode",
    summary: "Ask about warranty expiry, batch exposure, inventory aging/transfer, or maintenance due next quarter.",
    tcgi_score: 80,
    confidence_label: "Medium",
    highlights: [
      "Multi-country installed base visibility with customer/model breakdown.",
      "Investor demo is deterministic (stable outputs for Thursday).",
    ],
    recommendations: [
      "Try: warranty expiring within 6 months (Singapore).",
      "Try: trace batch SEAL-2025-034 used in Malaysia.",
      "Try: slow moving inventory Thailand and transfer recommendations.",
      "Try: which customers are due for maintenance next quarter.",
    ],
    chart_json: buildChartJsonMulti(baseCharts),
  });
}