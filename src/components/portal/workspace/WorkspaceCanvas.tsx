/* =========================================================
   src/components/portal/workspace/WorkspaceCanvas.tsx
   - TRACEY workspace renderer (unchanged fallback)
   - HR workspace renderer (unchanged fallback)
   - ✅ Finance Agent (Operational): parse FINANCE_REPORT JSON -> FinanceReportView
     ✅ Backward compatible: if no JSON payload, falls back to WorkspaceCards (shows raw text)
   - ✅ Asset Agent (Operational): parse JSON -> polished table view
     ✅ FIX: if installed_assets empty but inventory exists (inventory aging scenario),
        auto-render Inventory table instead of blank Installed Assets.
   - ✅ FIX: Mobile list render (stacked cards) + Dark theme friendly (uses CSS vars)
   - Strict types (no any), backward compatible
========================================================= */

"use client";

import { useEffect, useMemo, useState } from "react";
import type { AppKey } from "../apps";
import WorkspaceCards from "./WorkspaceCards";

import { TraceyReportView } from "@/components/tracey/TraceyReportView";
import { tryParseTraceyReport } from "@/components/tracey/adapters/tryParseTraceyReport";
import type { TraceyReport, TraceyStatus } from "@/components/tracey/types";

// ✅ HR workspace
import HrReportView from "@/components/hr/HrReportView";
import { tryParseHrReport } from "@/components/hr/adapters/tryParseHrReport";
import { hydrateHrReportForDemo } from "@/components/hr/adapters/hydrateHrReportForDemo";
import type { HrReport } from "@/components/hr/types";

// ✅ Finance workspace
import FinanceReportView from "@/components/finance/FinanceReportView";
import { tryParseFinanceReport } from "@/components/finance/adapters/tryParseFinanceReport";
import type { FinanceReport } from "@/components/finance/types";

// ✅ Asset Agent strict parser + types (no any)
import {
  tryParseAssetAgentReport,
  type AssetAgentReport,
  type InstalledAsset as AssetInstalledItem,
  type InventoryItem as AssetInventoryItem,
} from "@/components/tracey/adapters/tryParseAssetAgentReport";

/* =========================================================
   SHA-256 Helper (SAFE) + Deterministic Fallback
========================================================= */

function fallbackHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `fnv1a32-${(h >>> 0).toString(16).padStart(8, "0")}`;
}

async function sha256Safe(input: string): Promise<string> {
  try {
    const c = globalThis.crypto as Crypto | undefined;
    if (!c?.subtle?.digest) return fallbackHash(input);
    if (typeof TextEncoder === "undefined") return fallbackHash(input);

    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const hashBuffer = await c.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return fallbackHash(input);
  }
}

type AuditMeta =
  | {
      executionTimestamp: string;
      decisionHash: string;
    }
  | null;

function normalizeStatusFromLabel(label: string): TraceyStatus {
  const s = (label ?? "").toLowerCase();
  if (s.includes("think") || s.includes("run") || s.includes("execut")) return "RUNNING";
  if (s.includes("fail") || s.includes("error")) return "FAILED";
  if (s.includes("complete") || s.includes("done")) return "COMPLETED";
  return "READY";
}

/* =========================================================
   Asset Agent helpers (strict)
========================================================= */

function fmtMoney(n?: number) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—";
  try {
    return new Intl.NumberFormat("en-SG", {
      style: "currency",
      currency: "SGD",
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `$${Math.round(n).toLocaleString()}`;
  }
}

function fmtDate(s?: string) {
  if (!s) return "—";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 10);
}

function chipStyle(tone: "good" | "warn" | "bad" | "neutral") {
  // These RGBA chips work in both light & dark themes (background uses alpha).
  if (tone === "good") {
    return { background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.32)" };
  }
  if (tone === "warn") {
    return { background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.32)" };
  }
  if (tone === "bad") {
    return { background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.32)" };
  }
  return { background: "rgba(148,163,184,0.12)", border: "1px solid rgba(148,163,184,0.28)" };
}

function confidenceTone(conf?: string): "good" | "warn" | "bad" | "neutral" {
  const c = String(conf ?? "").toLowerCase();
  if (c.includes("high")) return "good";
  if (c.includes("med")) return "warn";
  if (c.includes("low")) return "bad";
  return "neutral";
}

function FieldRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] opacity-70">{label}</div>
      <div className="text-sm font-medium truncate">{value}</div>
    </div>
  );
}

function InstalledAssetMobileCard({ a }: { a: AssetInstalledItem }) {
  return (
    <div
      className="rounded-2xl border p-4"
      style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-base font-semibold truncate">{a.equipment_id ?? "—"}</div>
          <div className="text-xs mt-1 opacity-70 truncate">
            {a.brand ? `${a.brand}` : "—"}
            {a.serial_number ? ` • ${a.serial_number}` : ""}
          </div>
        </div>
        {a.country ? (
          <div
            className="text-xs px-2.5 py-1 rounded-full shrink-0"
            style={{ color: "var(--ax-text)", ...chipStyle("neutral") }}
            title="Country"
          >
            {a.country}
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <FieldRow label="Customer" value={a.customer ?? "—"} />
        <FieldRow label="Model" value={a.model ?? "—"} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <FieldRow label="Install" value={fmtDate(a.install_date)} />
        <FieldRow label="Warranty Expiry" value={fmtDate(a.warranty_expiry)} />
      </div>

      <div className="mt-3">
        <FieldRow label="Last Service" value={fmtDate(a.last_service_date)} />
      </div>
    </div>
  );
}

function InventoryMobileCard({ x }: { x: AssetInventoryItem }) {
  const stockValue = x.stock_qty * x.unit_cost;

  return (
    <div
      className="rounded-2xl border p-4"
      style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-base font-semibold truncate">{x.sku}</div>
          <div className="text-xs mt-1 opacity-70 truncate">{x.country}</div>
        </div>

        <div
          className="text-xs px-2.5 py-1 rounded-full shrink-0"
          style={{
            color: "var(--ax-text)",
            ...chipStyle(x.aging_days >= 180 ? "bad" : x.aging_days >= 90 ? "warn" : "neutral"),
          }}
          title="Aging"
        >
          {x.aging_days}d
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <FieldRow label="Qty" value={String(x.stock_qty)} />
        <FieldRow label="Unit Cost" value={fmtMoney(x.unit_cost)} />
      </div>

      <div className="mt-3">
        <FieldRow label="Stock Value" value={fmtMoney(stockValue)} />
      </div>
    </div>
  );
}

function AssetWorkspaceView({
  report,
  rawJson,
  statusLabel,
}: {
  report: AssetAgentReport;
  rawJson: string;
  statusLabel: string;
}) {
  const [showJson, setShowJson] = useState(false);

  const assets: AssetInstalledItem[] = Array.isArray(report.installed_assets) ? report.installed_assets : [];
  const inventory: AssetInventoryItem[] = Array.isArray(report.inventory) ? report.inventory : [];

  // KPI strip (safe default)
  const expiringCount = assets.length;
  const atRiskCustomers = new Set(assets.map((a) => a.customer).filter(Boolean)).size;

  const confidence = String(report.confidence_label ?? "—");
  const tcgi = typeof report.tcgi_score === "number" ? report.tcgi_score : undefined;
  const tone = confidenceTone(confidence);

  const showInstalledTable = assets.length > 0;
  const showInventoryTable = !showInstalledTable && inventory.length > 0;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-3 sm:px-4 lg:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4 pb-28 sm:pb-6">
      {/* Header */}
      <div
        className="rounded-2xl border px-4 py-3"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-semibold truncate">
              {report.title || "Asset Agent Output"}
            </div>
            <div className="text-xs mt-1 opacity-70">{statusLabel}</div>

            {/* ✅ Echo prompt (Option B) */}
            {report.prompt ? (
              <div className="text-xs mt-2 opacity-70">
                <span className="font-semibold">Prompt:</span> {report.prompt}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="text-xs px-2.5 py-1 rounded-full"
              style={{ color: "var(--ax-text)", ...chipStyle(tone) }}
              title="Confidence"
            >
              {tcgi != null ? `TGCI™ ${tcgi}` : "TGCI™ —"} • {confidence}
            </div>

            {/* Only show Exposure if provided (inventory scenario uses opportunity_value) */}
            {typeof report.revenue_exposure === "number" && Number.isFinite(report.revenue_exposure) ? (
              <div
                className="text-xs px-2.5 py-1 rounded-full"
                style={{ color: "var(--ax-text)", ...chipStyle("neutral") }}
                title="Revenue exposure"
              >
                Exposure: {fmtMoney(report.revenue_exposure)}
              </div>
            ) : typeof report.opportunity_value === "number" && Number.isFinite(report.opportunity_value) ? (
              <div
                className="text-xs px-2.5 py-1 rounded-full"
                style={{ color: "var(--ax-text)", ...chipStyle("neutral") }}
                title="Opportunity value"
              >
                Opportunity: {fmtMoney(report.opportunity_value)}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Summary */}
      <div
        className="rounded-2xl border p-4"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="text-sm font-semibold">Executive Summary</div>
        <div className="text-sm mt-2 leading-relaxed opacity-90">{report.summary || "—"}</div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            Generate Outreach Email
          </button>
          <button
            type="button"
            className="rounded-full border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            Create Service Schedule
          </button>
          <button
            type="button"
            className="rounded-full border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { k: "Expiring < 6m", v: String(expiringCount) },
          { k: "At-risk Customers", v: String(atRiskCustomers) },
          {
            k: "Potential Value",
            v:
              typeof report.revenue_exposure === "number"
                ? fmtMoney(report.revenue_exposure)
                : typeof report.opportunity_value === "number"
                ? fmtMoney(report.opportunity_value)
                : "—",
          },
          { k: "Data Confidence", v: confidence },
        ].map((it) => (
          <div
            key={it.k}
            className="rounded-2xl border p-3"
            style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
          >
            <div className="text-[11px] opacity-70">{it.k}</div>
            <div className="text-sm font-semibold mt-1 truncate">{it.v}</div>
          </div>
        ))}
      </div>

      {/* Findings (Desktop table + Mobile cards) */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--ax-border-active)" }}>
          <div className="text-sm font-semibold">
            {showInstalledTable
              ? `Installed Assets (Near Expiry) (${assets.length})`
              : showInventoryTable
              ? `Inventory Items (Aging / Slow Moving) (${inventory.length})`
              : "Findings"}
          </div>
          <div className="text-xs opacity-70 mt-0.5">
            Mobile: stacked list cards • Desktop: full table • JSON stays hidden behind toggle
          </div>
        </div>

        {/* ✅ Mobile stacked list (sm:hidden) */}
        <div className="block sm:hidden p-3">
          {showInstalledTable ? (
            <div className="space-y-3">
              {assets.map((a) => (
                <InstalledAssetMobileCard key={a.equipment_id} a={a} />
              ))}
            </div>
          ) : showInventoryTable ? (
            <div className="space-y-3">
              {inventory.map((x) => (
                <InventoryMobileCard key={`${x.sku}-${x.country}`} x={x} />
              ))}
            </div>
          ) : (
            <div className="px-1 py-2 text-sm opacity-70">No findings returned.</div>
          )}
        </div>

        {/* ✅ Desktop table (hidden on mobile) */}
        <div className="hidden sm:block w-full overflow-x-auto">
          {showInstalledTable ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] uppercase opacity-70">
                  <th className="text-left px-4 py-2">Asset</th>
                  <th className="text-left px-3 py-2">Customer</th>
                  <th className="text-left px-3 py-2">Country</th>
                  <th className="text-left px-3 py-2">Model</th>
                  <th className="text-left px-3 py-2">Install</th>
                  <th className="text-left px-3 py-2">Warranty Expiry</th>
                  <th className="text-left px-3 py-2">Last Service</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a) => (
                  <tr
                    key={a.equipment_id}
                    className="border-t"
                    style={{ borderColor: "var(--ax-border-active)" }}
                  >
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">
                      {a.equipment_id}
                      <div className="text-[11px] opacity-70 font-normal">
                        {a.brand ? `${a.brand}` : "—"}
                        {a.serial_number ? ` • ${a.serial_number}` : ""}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">{a.customer ?? "—"}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{a.country ?? "—"}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{a.model ?? "—"}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{fmtDate(a.install_date)}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{fmtDate(a.warranty_expiry)}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{fmtDate(a.last_service_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : showInventoryTable ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] uppercase opacity-70">
                  <th className="text-left px-4 py-2">SKU</th>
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
                      <td className="px-4 py-3 font-semibold whitespace-nowrap">{x.sku}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{x.country}</td>
                      <td className="px-3 py-3 text-right">{x.stock_qty}</td>
                      <td className="px-3 py-3 text-right">{x.aging_days}</td>
                      <td className="px-3 py-3 text-right">{fmtMoney(x.unit_cost)}</td>
                      <td className="px-3 py-3 text-right">{fmtMoney(stockValue)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="px-4 py-4 text-sm opacity-70">No findings returned.</div>
          )}
        </div>

        {/* JSON toggle */}
        <div className="px-4 py-3 border-t" style={{ borderColor: "var(--ax-border-active)" }}>
          <button
            type="button"
            className="text-xs underline opacity-80 hover:opacity-100"
            onClick={() => setShowJson((v) => !v)}
          >
            {showJson ? "Hide Generated JSON" : "View Generated JSON"}
          </button>

          {showJson ? (
            <pre
              className="mt-2 whitespace-pre-wrap break-words rounded-xl p-3 text-xs"
              style={{ background: "var(--ax-panel-2)", color: "var(--ax-text)" }}
            >
              {rawJson}
            </pre>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   WorkspaceCanvas (main)
========================================================= */

export default function WorkspaceCanvas({
  appKey,
  appName,
  lastAnswer,
  lastPrompt,
  statusLabel = "Ready",
}: {
  appKey: AppKey;
  appName: string;
  lastAnswer: string;
  lastPrompt: string;
  statusLabel?: string;
}) {
  const trimmedAnswer = (lastAnswer ?? "").trim();
  const trimmedPrompt = (lastPrompt ?? "").trim();

  const statusOverride = useMemo(() => normalizeStatusFromLabel(statusLabel), [statusLabel]);

  // =========================
  // TRACEY parsed report
  // =========================
  const parsedTraceyReport = useMemo(() => {
    if (appKey !== "tracey") return null;
    if (!trimmedAnswer) return null;
    return tryParseTraceyReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  // =========================
  // HR parsed report
  // =========================
  const parsedHrReport = useMemo(() => {
    if (appKey !== "hr") return null;
    if (!trimmedAnswer) return null;
    return tryParseHrReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  // =========================
  // FINANCE parsed report
  // =========================
  const financeReportToRender: FinanceReport | null = useMemo(() => {
    if (appKey !== "finance_flow") return null;
    if (!trimmedAnswer) return null;
    return tryParseFinanceReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  // =========================
  // ASSET parsed report (strict)
  // =========================
  const parsedAssetReport = useMemo(() => {
    if (appKey !== "asset") return null;
    if (!trimmedAnswer) return null;
    return tryParseAssetAgentReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  /* =========================================================
     Deterministic Audit (Per New Answer)
  ========================================================= */
  const [auditMeta, setAuditMeta] = useState<AuditMeta>(null);

  const auditKey = useMemo(() => {
    if (!trimmedAnswer) return "";
    return `${trimmedPrompt}::${trimmedAnswer}`;
  }, [trimmedAnswer, trimmedPrompt]);

  useEffect(() => {
    if (!auditKey) return;

    let cancelled = false;
    const timestamp = new Date().toISOString();
    const baseString = `${auditKey}::${timestamp}`;

    void sha256Safe(baseString).then((hash) => {
      if (cancelled) return;
      setAuditMeta({ executionTimestamp: timestamp, decisionHash: hash });
    });

    return () => {
      cancelled = true;
    };
  }, [auditKey]);

  const auditTimestamp = trimmedAnswer ? auditMeta?.executionTimestamp ?? "computing…" : "—";
  const auditHash = trimmedAnswer ? auditMeta?.decisionHash ?? "computing…" : "—";

  /* =========================================================
     TRACEY FALLBACK (UNCHANGED)
  ========================================================= */

  const fallbackTraceyReport: TraceyReport = useMemo(
    () => ({
      header: {
        title: "TRACEY™ Trust Assessment",
        subtitle: appName,
        status: statusOverride,
        userPrompt: trimmedPrompt || "",
        query: trimmedAnswer ? trimmedAnswer.slice(0, 80) : "",
        confidence: statusOverride === "RUNNING" ? 0.0 : 0.85,
        evidenceCount: statusOverride === "RUNNING" ? 0 : 3,
        generatedAt: new Date().toISOString(),
      },

      decisionBrief: {
        decisionContext: statusOverride === "RUNNING" ? "Execution in progress" : "AI Traceability Inquiry",
        keyDetermination:
          statusOverride === "RUNNING"
            ? "TRACEY is generating a traceable decision brief with evidence linkage."
            : (trimmedAnswer || "").slice(0, 240) || "No decision brief returned.",
        riskWithoutTraceability: {
          level: "High",
          note: "Unverifiable AI decisions create governance exposure.",
        },
        recommendedAction:
          statusOverride === "RUNNING"
            ? "Please wait while TRACEY compiles evidence and governance checks."
            : "Adopt structured AI traceability before scaling enterprise deployment.",
      },

      analysis: {
        governanceAndCompliance:
          statusOverride === "RUNNING"
            ? ["Collecting evidence…", "Checking policy alignment…", "Preparing audit metadata…"]
            : ["Improves audit defensibility", "Enables structured evidence linkage", "Supports regulatory alignment"],
        riskExposure:
          statusOverride === "RUNNING"
            ? ["Reducing hallucination risk…", "Validating consistency…", "Detecting contradictions…"]
            : ["Reduces hallucination risk", "Improves accountability", "Enhances transparency"],
        commercialAdvantage:
          statusOverride === "RUNNING"
            ? ["Preparing customer-ready narrative…", "Summarizing business impact…", "Generating trust score…"]
            : ["Builds stakeholder trust", "Accelerates enterprise adoption", "Strengthens governance positioning"],
      },

      evidence: {
        items:
          statusOverride === "RUNNING"
            ? []
            : [
                {
                  id: "AX-01",
                  title: "AI Without Traceability = Business Risk",
                  domain: "Governance",
                  status: "Verified",
                  url: "https://www.axtrace.ai/blog/ai-without-traceability-business-risk",
                },
                {
                  id: "AX-02",
                  title: "What is AI Traceability",
                  domain: "Governance",
                  status: "Verified",
                  url: "https://www.axtrace.ai/blog/what-is-ai-traceability",
                },
                {
                  id: "AX-03",
                  title: "AX Pricing Plan & Commercial Offering",
                  domain: "Commercial",
                  status: "Verified",
                  url: "https://www.axtrace.ai/pricing-plan",
                },
              ],
      },

      confidenceModel: {
        tcgiScore: statusOverride === "RUNNING" ? 0 : 85,
        confidenceLabel: statusOverride === "RUNNING" ? "Moderate" : "High",
        breakdown: {
          evidenceCoverage: statusOverride === "RUNNING" ? 0.0 : 0.82,
          citationQuality: statusOverride === "RUNNING" ? 0.0 : 0.86,
          logicalConsistency: statusOverride === "RUNNING" ? 0.0 : 0.84,
          policyAlignment: statusOverride === "RUNNING" ? 0.0 : 0.79,
        },
        contradictions: 0,
        score: statusOverride === "RUNNING" ? 0 : 85,
        evidenceDepth: statusOverride === "RUNNING" ? "Moderate" : "High",
        sourceConsistency: statusOverride === "RUNNING" ? "computing…" : "High",
      },

      audit: {
        engine: "tracey-v1",
        traceMode: statusOverride === "RUNNING" ? "live" : "fallback",
        executionTimestamp: auditTimestamp,
        decisionHash: auditHash,
        evidenceNodesQueried: statusOverride === "RUNNING" ? 0 : 3,
      },
    }),
    [appName, statusOverride, trimmedPrompt, trimmedAnswer, auditTimestamp, auditHash]
  );

  /* =========================================================
     HR FALLBACK (SAFE + WOW MODE)
  ========================================================= */

  const fallbackHrReport: HrReport = useMemo(() => {
    return hydrateHrReportForDemo({
      statusLabel,
      policySummary: trimmedAnswer || undefined,
      audience: "hr",
      confidence: statusOverride === "RUNNING" ? 0 : 88,
    });
  }, [statusLabel, trimmedAnswer, statusOverride]);

  const hrReportToRender: HrReport = useMemo(() => {
    if (statusOverride === "RUNNING") {
      const base = parsedHrReport ?? fallbackHrReport;

      return {
        ...base,
        statusLabel,
        confidence: 0,
        executiveSummary: base.executiveSummary ?? "",
        policySummary: base.policySummary ?? base.rawText ?? "",
        entitlements: [],
        actionItems: [],
        risks: [],
        references: [],
      };
    }

    if (!parsedHrReport) return fallbackHrReport;

    const hasStructured =
      Boolean(parsedHrReport.entitlements?.length) ||
      Boolean(parsedHrReport.actionItems?.length) ||
      Boolean(parsedHrReport.risks?.length) ||
      Boolean(parsedHrReport.references?.length) ||
      Boolean(parsedHrReport.executiveSummary);

    if (!hasStructured) {
      return hydrateHrReportForDemo({
        statusLabel,
        audience: parsedHrReport.audience ?? "hr",
        confidence: 88,
        executiveSummary: parsedHrReport.executiveSummary,
        policySummary: parsedHrReport.policySummary ?? parsedHrReport.rawText,
        rawText: parsedHrReport.rawText,
      });
    }

    return { ...parsedHrReport, statusLabel };
  }, [parsedHrReport, fallbackHrReport, statusLabel, statusOverride]);

  /* =========================================================
     FINANCE FALLBACK (DEMO SAFE)
     - Only used when finance app has no parsed JSON
     - Keeps backward compatibility: still falls back to raw WorkspaceCards if you prefer
  ========================================================= */


  /* =========================================================
     RENDER
  ========================================================= */

  // ✅ Asset Agent: polished workspace view (auto-switch tables + mobile cards)
  if (appKey === "asset" && parsedAssetReport) {
    return <AssetWorkspaceView report={parsedAssetReport} rawJson={trimmedAnswer} statusLabel={statusLabel} />;
  }

  return (
    <div
      className={[
        "mx-auto w-full",
        "max-w-[1400px]",
        "px-3 sm:px-4 lg:px-6",
        "py-3 sm:py-4",
        "space-y-3 sm:space-y-4",
        "pb-28 sm:pb-6",
      ].join(" ")}
    >
      {appKey === "tracey" ? (
        <TraceyReportView
          report={parsedTraceyReport ?? fallbackTraceyReport}
          headerVariant="workspace"
          promptOverride={trimmedPrompt}
          statusOverride={statusOverride}
        />
      ) : appKey === "hr" ? (
        <HrReportView report={hrReportToRender} title={`${appName} • Workspace`} prompt={trimmedPrompt} />
      ) : appKey === "finance_flow" ? (
        financeReportToRender ? (
          <FinanceReportView report={financeReportToRender} />
        ) : (
          <WorkspaceCards appKey={appKey} text={lastAnswer} />
        )
      ) : (
        <WorkspaceCards appKey={appKey} text={lastAnswer} />
      )}
    </div>
  );
}