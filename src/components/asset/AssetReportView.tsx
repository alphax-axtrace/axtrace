"use client";

import React, { useMemo, useState } from "react";

export type EvidenceLink = { label: string; url: string };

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

export type AssetReport = {
  // Backward compatible fields
  title: string;
  summary: string;
  tcgi_score: number;
  confidence_label: string;

  revenue_exposure?: number;
  opportunity_value?: number;

  // Option B
  prompt?: string;

  highlights?: string[];
  recommendations?: string[];
  // Old name support
  recommended_actions?: string[];

  governance_notes?: string[];
  evidence?: EvidenceLink[];

  installed_assets?: InstalledAsset[];
  inventory?: InventoryItem[];
  batch?: SpareBatch;
};

function formatCurrency(n?: number) {
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  return new Intl.NumberFormat("en-SG", {
    style: "currency",
    currency: "SGD",
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-SG", { year: "numeric", month: "short", day: "2-digit" });
}

function safeText(v: unknown) {
  const s = typeof v === "string" ? v.trim() : "";
  return s || "—";
}

function badgeTone(label: string): "good" | "warn" | "bad" {
  const t = (label || "").toLowerCase();
  if (t.includes("high")) return "good";
  if (t.includes("low")) return "bad";
  return "warn";
}

function Badge({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: "good" | "warn" | "bad";
}) {
  const style =
    tone === "good"
      ? { background: "rgba(16,185,129,0.14)", border: "1px solid rgba(16,185,129,0.28)" }
      : tone === "bad"
      ? { background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.26)" }
      : { background: "rgba(245,158,11,0.14)", border: "1px solid rgba(245,158,11,0.28)" };

  return (
    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs" style={style}>
      {children}
    </span>
  );
}

function Section({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border" style={{ borderColor: "var(--ax-border-active)" }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2 text-left"
      >
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-xs opacity-70">{open ? "Hide" : "Show"}</div>
      </button>
      {open ? <div className="px-3 pb-3">{children}</div> : null}
    </div>
  );
}

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="overflow-x-auto rounded-xl border"
      style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel-2)" }}
    >
      {children}
    </div>
  );
}

export default function AssetReportView({ report }: { report: AssetReport }) {
  const value = report.revenue_exposure ?? report.opportunity_value;

  const actions = useMemo(() => {
    const a = Array.isArray(report.recommendations) ? report.recommendations : [];
    const b = Array.isArray(report.recommended_actions) ? report.recommended_actions : [];
    return a.length ? a : b;
  }, [report.recommendations, report.recommended_actions]);

  const installed = Array.isArray(report.installed_assets) ? report.installed_assets : [];
  const inventory = Array.isArray(report.inventory) ? report.inventory : [];
  const evidence = Array.isArray(report.evidence) ? report.evidence : [];

  const primaryListMode: "installed" | "inventory" | "none" = useMemo(() => {
    if (installed.length > 0) return "installed";
    if (inventory.length > 0) return "inventory";
    return "none";
  }, [installed.length, inventory.length]);

  const tone = badgeTone(report.confidence_label || "Medium");

  return (
    <div
      className="rounded-2xl border p-4 space-y-4"
      style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-lg font-semibold truncate">{report.title}</div>
          <div className="text-sm opacity-80 mt-1">{report.summary}</div>

          {report.prompt ? (
            <div className="mt-2 text-xs opacity-70">
              <span className="font-semibold">Prompt:</span> {report.prompt}
            </div>
          ) : null}
        </div>

        <div className="shrink-0 text-right space-y-1">
          <Badge tone={tone}>TCGI™ {report.tcgi_score}</Badge>
          <div className="text-xs opacity-70">{safeText(report.confidence_label)}</div>
        </div>
      </div>

      {/* Value callout */}
      {typeof value === "number" && Number.isFinite(value) ? (
        <div className="rounded-xl p-3" style={{ background: "var(--ax-panel-2)" }}>
          <div className="text-xs opacity-70">Estimated Opportunity</div>
          <div className="text-2xl font-bold">{formatCurrency(value)}</div>
        </div>
      ) : null}

      {/* Highlights */}
      {Array.isArray(report.highlights) && report.highlights.length ? (
        <div>
          <div className="text-sm font-semibold mb-1">Highlights</div>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {report.highlights.map((h, idx) => (
              <li key={`h-${idx}`}>{h}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Recommendations */}
      {actions.length ? (
        <div>
          <div className="text-sm font-semibold mb-1">Recommended Actions</div>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {actions.map((a, idx) => (
              <li key={`a-${idx}`}>{a}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Primary list */}
      {primaryListMode === "installed" ? (
        <Section title={`Installed Assets (${installed.length})`} defaultOpen={true}>
          <TableShell>
            <table className="min-w-[820px] w-full text-sm">
              <thead className="text-xs uppercase opacity-70">
                <tr>
                  <th className="text-left px-3 py-2">Asset</th>
                  <th className="text-left px-3 py-2">Customer</th>
                  <th className="text-left px-3 py-2">Country</th>
                  <th className="text-left px-3 py-2">Model</th>
                  <th className="text-left px-3 py-2">Install</th>
                  <th className="text-left px-3 py-2">Warranty Expiry</th>
                  <th className="text-left px-3 py-2">Last Service</th>
                </tr>
              </thead>
              <tbody>
                {installed.map((x) => (
                  <tr
                    key={x.equipment_id}
                    className="border-t"
                    style={{ borderColor: "var(--ax-border-active)" }}
                  >
                    <td className="px-3 py-2">
                      <div className="font-semibold">{x.equipment_id}</div>
                      <div className="text-xs opacity-70">{x.serial_number}</div>
                    </td>
                    <td className="px-3 py-2">{x.customer}</td>
                    <td className="px-3 py-2">{x.country}</td>
                    <td className="px-3 py-2">
                      <div>{x.model}</div>
                      <div className="text-xs opacity-70">{x.brand}</div>
                    </td>
                    <td className="px-3 py-2">{fmtDate(x.install_date)}</td>
                    <td className="px-3 py-2">{fmtDate(x.warranty_expiry)}</td>
                    <td className="px-3 py-2">{fmtDate(x.last_service_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        </Section>
      ) : null}

      {primaryListMode === "inventory" ? (
        <Section title={`Inventory Items (${inventory.length})`} defaultOpen={true}>
          <TableShell>
            <table className="min-w-[760px] w-full text-sm">
              <thead className="text-xs uppercase opacity-70">
                <tr>
                  <th className="text-left px-3 py-2">SKU</th>
                  <th className="text-left px-3 py-2">Country</th>
                  <th className="text-right px-3 py-2">Qty</th>
                  <th className="text-right px-3 py-2">Aging (days)</th>
                  <th className="text-right px-3 py-2">Unit Cost</th>
                  <th className="text-right px-3 py-2">Stock Value</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((x) => {
                  const stockValue = x.stock_qty * x.unit_cost;
                  return (
                    <tr
                      key={`${x.sku}-${x.country}`}
                      className="border-t"
                      style={{ borderColor: "var(--ax-border-active)" }}
                    >
                      <td className="px-3 py-2 font-semibold">{x.sku}</td>
                      <td className="px-3 py-2">{x.country}</td>
                      <td className="px-3 py-2 text-right">{x.stock_qty}</td>
                      <td className="px-3 py-2 text-right">{x.aging_days}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(x.unit_cost) ?? "—"}</td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(stockValue) ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableShell>
        </Section>
      ) : null}

      {primaryListMode === "none" ? (
        <div className="text-sm opacity-70">No list data returned.</div>
      ) : null}

      {/* Batch */}
      {report.batch ? (
        <Section title="Batch / Recall Context" defaultOpen={false}>
          <div className="text-sm space-y-2">
            <div className="flex flex-wrap gap-2">
              <Badge
                tone={report.batch.risk_level.toLowerCase().includes("high") ? "bad" : "warn"}
              >
                Risk: {report.batch.risk_level}
              </Badge>
              <Badge tone="warn">{report.batch.batch_id}</Badge>
            </div>

            <div>
              <div className="opacity-70 text-xs">Supplier</div>
              <div className="font-semibold">{report.batch.supplier}</div>
            </div>

            <div>
              <div className="opacity-70 text-xs">Part Number</div>
              <div className="font-semibold">{report.batch.part_number}</div>
            </div>

            <div>
              <div className="opacity-70 text-xs">Compatible Models</div>
              <div className="font-semibold">{report.batch.equipment_models.join(", ")}</div>
            </div>

            {report.batch.certificate_url ? (
              <a
                className="text-sm underline"
                style={{ color: "var(--ax-accent)" }}
                href={report.batch.certificate_url}
                target="_blank"
                rel="noreferrer"
              >
                View batch certificate
              </a>
            ) : null}
          </div>
        </Section>
      ) : null}

      {/* Governance */}
      {Array.isArray(report.governance_notes) && report.governance_notes.length ? (
        <Section title="Governance Notes" defaultOpen={false}>
          <ul className="list-disc pl-5 text-sm space-y-1 opacity-80">
            {report.governance_notes.map((g, idx) => (
              <li key={`g-${idx}`}>{g}</li>
            ))}
          </ul>
        </Section>
      ) : null}

      {/* Evidence */}
      {evidence.length ? (
        <Section title="Evidence" defaultOpen={false}>
          <div className="space-y-2">
            {evidence.map((e, idx) => (
              <div key={`e-${idx}`}>
                <a
                  href={e.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-sm"
                  style={{ color: "var(--ax-accent)" }}
                >
                  {e.label}
                </a>
                <div className="text-xs opacity-60 break-all">{e.url}</div>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      <div className="text-xs opacity-60">
        TRACEY Confidence Index™ — {report.tcgi_score} / 100 • {safeText(report.confidence_label)}
      </div>
    </div>
  );
}