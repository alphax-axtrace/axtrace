/* =========================================================
   src/components/portal/workspace/WorkspaceCanvas.tsx

   PURPOSE

    Responsible for:
      1. rendering the main operational view
      2. mapping appKey → specific UI component
    Acts as:
      view router (NOT layout controller)

   - TRACEY workspace renderer (unchanged fallback)
   - HR workspace renderer (unchanged fallback)
   - ✅ Finance Agent (Operational): parse FINANCE_REPORT JSON -> FinanceReportView
     ✅ Backward compatible: if no JSON payload, falls back to WorkspaceCards (shows raw text)
   - ✅ Asset Agent (Operational): parse JSON -> polished table view
     ✅ FIX: if installed_assets empty but inventory exists (inventory aging scenario),
        auto-render Inventory table instead of blank Installed Assets.
   - ✅ FIX: Mobile list render (stacked cards) + Dark theme friendly (uses CSS vars)
   - ✅ Scheduler Agent (Operational):
       • First try: parse Scheduler Demo payload -> FULL SchedulerWorkspaceView (board + config + insights)
       • Fallback: parse Scheduler report JSON -> Scheduler summary workspace view (existing KPI + blockers)
     ✅ Backward compatible: if no JSON payload (or unknown shape), falls back to WorkspaceCards
   - ✅ Claims Agent (Operational): dedicated workspace renderer via ClaimsWorkspaceView
   - Strict types (no any), backward compatible

   Changelog (2026-03-05 +08:00)
   - ✅ ADD: Scheduler operational renderer:
       • tries to parse scheduler JSON report (outputs.output_json / structured_output / raw JSON)
       • renders KPI + unassigned summary + top blockers + suggested next actions
       • safe fallbacks when demo returns minimal payload
   - ✅ Backward compatible: scheduler keeps WorkspaceCards when parsing fails

   Changelog (2026-03-06 +08:00)
   - ✅ UPGRADE: Scheduler operational renderer now prefers FULL Workspace UI when demo output_json is present:
       • Detects { state, policy, meta } payload (direct / outputs.output_json / structured_output / nested)
       • Renders "@/components/scheduler/SchedulerWorkspaceView" (board/config/insights)
       • Keeps existing summary view as fallback (no break)
   - ✅ FIX: avoids naming collision by renaming summary view component

   Changelog (2026-03-06 (late) +08:00)
   - ✅ FIX (Scheduler FULL UI not showing):
       • Support API responses shaped like { answer: "<JSON string>" }
       • Unwrap + JSON.parse(answer) to reach { state, policy, meta }
       • Also supports { raw: { answer: "<JSON>" } } and outputs.output_json / structured_output
       • Prevents "Generated Output" fallback when structured payload exists

   Changelog (2026-03-11 +08:00)
   - ✅ FIX: pass scheduler tenantId into SchedulerWorkspaceView for publish flow
   - ✅ ADD: safe tenant resolution from URL query for scheduler portal workspace path

   Changelog (2026-03-23 +08:00)
   - ✅ ADD: i18n support via useI18n()
   - ✅ STRICT PATCH: replace visible WorkspaceCanvas UI strings only
   - ✅ KEEP: parsing, fallback routing, tenant resolution, and audit logic unchanged

   Changelog (2026-03-23 +08:00)
   - ✅ FIX: translate remaining visible workspace shell strings
   - ✅ FIX: remove hardcoded Ready / Workspace / computing… / scheduler title fallback
   - ✅ KEEP: no change to parsing or business logic

   2026-05-05
    - ADD: opsIntake render mapping
    - REUSE: WorkforceInsightView as temporary template
    - KEEP: no change to scheduler or other agents
    - KEEP: strict type-safe rendering (no any)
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

// ✅ Claims workspace (NEW)
import ClaimsWorkspaceView from "@/components/claims/ClaimsWorkspaceView";

// ✅ Asset Agent strict parser + types (no any)
import {
  tryParseAssetAgentReport,
  type AssetAgentReport,
  type InstalledAsset as AssetInstalledItem,
  type InventoryItem as AssetInventoryItem,
} from "@/components/tracey/adapters/tryParseAssetAgentReport";

// ✅ Scheduler FULL workspace UI (board/config/insights)
import SchedulerWorkspaceView from "@/components/scheduler/SchedulerWorkspaceView";
import type { SchedulerDemoOutputJson } from "@/components/scheduler/demo/runSchedulerDemo";
//import SchedulerAdminPage from "@/components/scheduler/SchedulerAdminPage";
import SchedulerWorkspaceShell from "@/components/scheduler/SchedulerWorkspaceShell";
import { useI18n } from "@/i18n/LanguageProvider";

import ControlTowerView from "@/components/portal/agents/controlTower/ControlTowerView";
import { RoomControlHQView } from "@/components/portal/agents/roomControl/RoomControlHQView";
import WorkforceInsightView from "@/components/portal/agents/workforceInsight/WorkforceInsightView";
import ReplayControlTowerView from "@/components/portal/agents/replay/ReplayControlTowerView";

import OpsIntakeWorkspaceView from "@/components/portal/agents/opsIntake/OpsIntakeWorkspaceView";
import SalesTractionView from "@/components/portal/agents/salesTraction/SalesTractionView";
import SupportHubView from "@/components/portal/agents/support/SupportHubView";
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
   Generic strict helpers (no any)
========================================================= */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function getString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function getNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function getArray(v: unknown): unknown[] | null {
  return Array.isArray(v) ? v : null;
}

function tryParseJson(text: string): unknown | null {
  const s = (text ?? "").trim();
  if (!s) return null;
  try {
    return JSON.parse(s) as unknown;
  } catch {
    return null;
  }
}

/** unwrap responses shaped like: { answer: "<json string>" } */
function unwrapAnswerJson(root: unknown): unknown {
  if (!isRecord(root)) return root;

  const ans = root.answer;
  if (typeof ans === "string") {
    const inner = tryParseJson(ans);
    if (inner) return inner;
  }

  if (isRecord(root.raw) && typeof root.raw.answer === "string") {
    const inner = tryParseJson(root.raw.answer);
    if (inner) return inner;
  }

  return root;
}

function resolveTenantIdFromUrl(): string {
  if (typeof window === "undefined") return "";
  const params = new URLSearchParams(window.location.search);
  return (params.get("tenant") || "").trim().toLowerCase();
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
  const { t } = useI18n();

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
            title={t("workspace.country")}
          >
            {a.country}
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <FieldRow label={t("workspace.customer")} value={a.customer ?? "—"} />
        <FieldRow label={t("workspace.model")} value={a.model ?? "—"} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <FieldRow label={t("workspace.install")} value={fmtDate(a.install_date)} />
        <FieldRow label={t("workspace.warrantyExpiry")} value={fmtDate(a.warranty_expiry)} />
      </div>

      <div className="mt-3">
        <FieldRow label={t("workspace.lastService")} value={fmtDate(a.last_service_date)} />
      </div>
    </div>
  );
}

function InventoryMobileCard({ x }: { x: AssetInventoryItem }) {
  const { t } = useI18n();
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
          title={t("workspace.aging")}
        >
          {x.aging_days}d
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <FieldRow label={t("workspace.qty")} value={String(x.stock_qty)} />
        <FieldRow label={t("workspace.unitCost")} value={fmtMoney(x.unit_cost)} />
      </div>

      <div className="mt-3">
        <FieldRow label={t("workspace.stockValue")} value={fmtMoney(stockValue)} />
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
  const { t } = useI18n();
  const [showJson, setShowJson] = useState(false);

  const assets: AssetInstalledItem[] = Array.isArray(report.installed_assets)
    ? report.installed_assets
    : [];
  const inventory: AssetInventoryItem[] = Array.isArray(report.inventory) ? report.inventory : [];

  const expiringCount = assets.length;
  const atRiskCustomers = new Set(assets.map((a) => a.customer).filter(Boolean)).size;

  const confidence = String(report.confidence_label ?? "—");
  const tcgi = typeof report.tcgi_score === "number" ? report.tcgi_score : undefined;
  const tone = confidenceTone(confidence);

  const showInstalledTable = assets.length > 0;
  const showInventoryTable = !showInstalledTable && inventory.length > 0;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-3 sm:px-4 lg:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4 pb-28 sm:pb-6">
      <div
        className="rounded-2xl border px-4 py-3"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-semibold truncate">
              {report.title || t("workspace.assetAgentOutput")}
            </div>
            <div className="text-xs mt-1 opacity-70">{statusLabel}</div>

            {report.prompt ? (
              <div className="text-xs mt-2 opacity-70">
                <span className="font-semibold">{t("workspace.prompt")}:</span> {report.prompt}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="text-xs px-2.5 py-1 rounded-full"
              style={{ color: "var(--ax-text)", ...chipStyle(tone) }}
              title={t("workspace.confidence")}
            >
              {tcgi != null ? `TGCI™ ${tcgi}` : "TGCI™ —"} • {confidence}
            </div>

            {typeof report.revenue_exposure === "number" && Number.isFinite(report.revenue_exposure) ? (
              <div
                className="text-xs px-2.5 py-1 rounded-full"
                style={{ color: "var(--ax-text)", ...chipStyle("neutral") }}
                title={t("workspace.revenueExposure")}
              >
                {t("workspace.exposure")}: {fmtMoney(report.revenue_exposure)}
              </div>
            ) : typeof report.opportunity_value === "number" &&
              Number.isFinite(report.opportunity_value) ? (
              <div
                className="text-xs px-2.5 py-1 rounded-full"
                style={{ color: "var(--ax-text)", ...chipStyle("neutral") }}
                title={t("workspace.opportunityValue")}
              >
                {t("workspace.opportunity")}: {fmtMoney(report.opportunity_value)}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div
        className="rounded-2xl border p-4"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="text-sm font-semibold">{t("workspace.executiveSummary")}</div>
        <div className="text-sm mt-2 leading-relaxed opacity-90">{report.summary || "—"}</div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            {t("workspace.generateOutreachEmail")}
          </button>
          <button
            type="button"
            className="rounded-full border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            {t("workspace.createServiceSchedule")}
          </button>
          <button
            type="button"
            className="rounded-full border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            {t("workspace.exportCsv")}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { k: t("workspace.expiringUnder6m"), v: String(expiringCount) },
          { k: t("workspace.atRiskCustomers"), v: String(atRiskCustomers) },
          {
            k: t("workspace.potentialValue"),
            v:
              typeof report.revenue_exposure === "number"
                ? fmtMoney(report.revenue_exposure)
                : typeof report.opportunity_value === "number"
                  ? fmtMoney(report.opportunity_value)
                  : "—",
          },
          { k: t("workspace.dataConfidence"), v: confidence },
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

      <div
        className="rounded-2xl border overflow-hidden"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--ax-border-active)" }}>
          <div className="text-sm font-semibold">
            {showInstalledTable
              ? `${t("workspace.installedAssetsNearExpiry")} (${assets.length})`
              : showInventoryTable
                ? `${t("workspace.inventoryItemsAging")} (${inventory.length})`
                : t("workspace.findings")}
          </div>
          <div className="text-xs opacity-70 mt-0.5">
            {t("workspace.mobileDesktopJsonHint")}
          </div>
        </div>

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
            <div className="px-1 py-2 text-sm opacity-70">{t("workspace.noFindingsReturned")}</div>
          )}
        </div>

        <div className="hidden sm:block w-full overflow-x-auto">
          {showInstalledTable ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] uppercase opacity-70">
                  <th className="text-left px-4 py-2">{t("workspace.asset")}</th>
                  <th className="text-left px-3 py-2">{t("workspace.customer")}</th>
                  <th className="text-left px-3 py-2">{t("workspace.country")}</th>
                  <th className="text-left px-3 py-2">{t("workspace.model")}</th>
                  <th className="text-left px-3 py-2">{t("workspace.install")}</th>
                  <th className="text-left px-3 py-2">{t("workspace.warrantyExpiry")}</th>
                  <th className="text-left px-3 py-2">{t("workspace.lastService")}</th>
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
                  <th className="text-left px-4 py-2">{t("workspace.sku")}</th>
                  <th className="text-left px-3 py-2">{t("workspace.country")}</th>
                  <th className="text-right px-3 py-2">{t("workspace.qty")}</th>
                  <th className="text-right px-3 py-2">{t("workspace.agingDays")}</th>
                  <th className="text-right px-3 py-2">{t("workspace.unitCost")}</th>
                  <th className="text-right px-3 py-2">{t("workspace.stockValue")}</th>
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
            <div className="px-4 py-4 text-sm opacity-70">{t("workspace.noFindingsReturned")}</div>
          )}
        </div>

        <div className="px-4 py-3 border-t" style={{ borderColor: "var(--ax-border-active)" }}>
          <button
            type="button"
            className="text-xs underline opacity-80 hover:opacity-100"
            onClick={() => setShowJson((v) => !v)}
          >
            {showJson ? t("workspace.hideGeneratedJson") : t("workspace.viewGeneratedJson")}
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
   Scheduler Agent (Operational)
   - Prefer FULL SchedulerWorkspaceView when output_json is present
   - Fallback to existing summary view when only report-style JSON is available
========================================================= */

function pickSchedulerFullPayload(root0: unknown): unknown | null {
  const root = unwrapAnswerJson(root0);

  if (!isRecord(root)) return null;

  const out1 = isRecord(root.outputs) ? (root.outputs as Record<string, unknown>) : null;

  const data = isRecord(root.data) ? (root.data as Record<string, unknown>) : null;
  const out2 = data && isRecord(data.outputs) ? (data.outputs as Record<string, unknown>) : null;

  const candidates: unknown[] = [
    root,
    root.output_json,
    root.structured_output,
    out1?.output_json,
    out1?.structured_output,
    out2?.output_json,
    out2?.structured_output,
    root.report,
    root.raw,
  ];

  for (const c0 of candidates) {
    const c = unwrapAnswerJson(c0);
    if (!isRecord(c)) continue;
    if (isRecord(c.state) && isRecord(c.policy) && isRecord(c.meta)) return c;
  }

  return null;
}

function isSchedulerDemoOutputJson(v: unknown): v is SchedulerDemoOutputJson {
  if (!isRecord(v)) return false;
  if (!isRecord(v.state) || !isRecord(v.policy) || !isRecord(v.meta)) return false;

  const state = v.state as Record<string, unknown>;
  const week = state.week;
  if (!isRecord(week)) return false;
  if (typeof week.label !== "string") return false;

  return true;
}

function tryParseSchedulerDemoOutputJson(textOrJson: string): SchedulerDemoOutputJson | null {
  const root0 = tryParseJson(textOrJson);
  if (!root0) return null;

  const root = unwrapAnswerJson(root0);

  const payload = pickSchedulerFullPayload(root);
  if (!payload) return null;

  return isSchedulerDemoOutputJson(payload) ? payload : null;
}

/* ---------- Existing report-style scheduler summary parser (unchanged) ---------- */

type SchedulerSlot = {
  id?: string;
  outlet?: string;
  outlet_name?: string;
  dow?: string;
  day?: string;
  shift?: string;
  shift_name?: string;
  role?: string;
  start?: string;
  end?: string;
  time?: string;
  status?: string;
  reason?: string;
};

type SchedulerBlocker = {
  code?: string;
  reason?: string;
  count?: number;
};

type SchedulerReport = {
  title?: string;
  week_label?: string;
  unassigned_slots?: number;
  filled_slots?: number;
  total_slots?: number;
  confidence_label?: string;
  confidence_pct?: number;
  unassigned?: SchedulerSlot[];
  blockers?: SchedulerBlocker[];
  suggested_actions?: string[];
  [k: string]: unknown;
};

function pickSchedulerPayload(root0: unknown): Record<string, unknown> | null {
  const root = unwrapAnswerJson(root0);

  if (!isRecord(root)) return null;

  const direct = root;
  const out1 = isRecord(direct.outputs) ? (direct.outputs as Record<string, unknown>) : null;

  const data = isRecord(direct.data) ? (direct.data as Record<string, unknown>) : null;
  const out2 = data && isRecord(data.outputs) ? (data.outputs as Record<string, unknown>) : null;

  const candidates: unknown[] = [
    direct,
    out1?.output_json,
    out1?.structured_output,
    out2?.output_json,
    out2?.structured_output,
    direct.output_json,
    direct.structured_output,
    direct.report,
    direct.raw,
  ];

  for (const c0 of candidates) {
    const c = unwrapAnswerJson(c0);
    if (isRecord(c)) return c;
  }

  return null;
}

function tryParseSchedulerReport(textOrJson: string): SchedulerReport | null {
  const root0 = tryParseJson(textOrJson);
  if (!root0) return null;

  const payload = pickSchedulerPayload(root0);
  if (!payload) return null;

  const hasAny =
    payload["slots"] != null ||
    payload["unassigned_slots"] != null ||
    payload["unassigned"] != null ||
    payload["week"] != null ||
    payload["gaps"] != null ||
    payload["blockers"] != null;

  if (!hasAny) return null;

  const weekLabel =
    (isRecord(payload.week) ? getString((payload.week as Record<string, unknown>).label) : null) ??
    getString(payload.week_label) ??
    getString(payload.week) ??
    undefined;

  const state = isRecord(payload.state) ? (payload.state as Record<string, unknown>) : null;
  const slotsRaw =
    getArray(payload.unassigned) ??
    getArray(payload.gaps) ??
    getArray(payload.slots) ??
    (state ? getArray(state.slots) : null) ??
    null;

  const slots: SchedulerSlot[] = [];
  if (slotsRaw) {
    for (const it of slotsRaw) {
      if (!isRecord(it)) continue;
      const r = it as Record<string, unknown>;
      slots.push({
        id: getString(r.id) ?? undefined,
        outlet: getString(r.outlet) ?? undefined,
        outlet_name: getString(r.outlet_name) ?? undefined,
        dow: getString(r.dow) ?? undefined,
        day: getString(r.day) ?? undefined,
        shift: getString(r.shift) ?? undefined,
        shift_name: getString(r.shift_name) ?? undefined,
        role: getString(r.role) ?? undefined,
        start: getString(r.start) ?? undefined,
        end: getString(r.end) ?? undefined,
        time: getString(r.time) ?? undefined,
        status: getString(r.status) ?? undefined,
        reason: getString(r.reason) ?? getString(r.block_reason) ?? undefined,
      });
    }
  }

  const blockersRaw =
    getArray(payload.blockers) ??
    (isRecord(payload.insights)
      ? getArray((payload.insights as Record<string, unknown>).conflicts)
      : null) ??
    null;

  const blockers: SchedulerBlocker[] = [];
  if (blockersRaw) {
    for (const it of blockersRaw) {
      if (!isRecord(it)) continue;
      const r = it as Record<string, unknown>;
      blockers.push({
        code: getString(r.code) ?? undefined,
        reason: getString(r.reason) ?? getString(r.message) ?? undefined,
        count: getNumber(r.count) ?? undefined,
      });
    }
  }

  const suggested = (
    getArray(payload.suggested_actions) ?? getArray(payload.suggested_questions)
  )?.filter((x) => typeof x === "string") as string[] | undefined;

  const meta = isRecord(payload.meta) ? (payload.meta as Record<string, unknown>) : null;

  const unassignedSlots =
    getNumber(payload.unassigned_slots) ??
    getNumber(payload.unassignedSlots) ??
    (meta ? getNumber(meta.unassignedSlots) ?? getNumber(meta.unassigned_slots) : null) ??
    undefined;

  const filledSlots =
    getNumber(payload.filled_slots) ??
    getNumber(payload.filledSlots) ??
    (meta ? getNumber(meta.filledSlots) ?? getNumber(meta.filled_slots) : null) ??
    undefined;

  const totalSlots =
    getNumber(payload.total_slots) ??
    getNumber(payload.totalSlots) ??
    (meta ? getNumber(meta.totalSlots) ?? getNumber(meta.total_slots) : null) ??
    undefined;

  const confidenceLabel =
    getString(payload.confidence_label) ??
    getString(payload.confidenceLabel) ??
    (meta ? getString(meta.confidenceLabel) ?? getString(meta.confidence_label) : null) ??
    undefined;

  const confidencePct =
    getNumber(payload.confidence_pct) ??
    getNumber(payload.confidencePct) ??
    (meta ? getNumber(meta.confidencePct) ?? getNumber(meta.confidence_pct) : null) ??
    undefined;

  const title = getString(payload.title) ?? "Scheduling — Operational";

  const report: SchedulerReport = {
    title,
    week_label: weekLabel,
    unassigned_slots: unassignedSlots,
    filled_slots: filledSlots,
    total_slots: totalSlots,
    confidence_label: confidenceLabel,
    confidence_pct: confidencePct,
    unassigned: slots.length ? slots : undefined,
    blockers: blockers.length ? blockers : undefined,
    suggested_actions: suggested?.length ? suggested : undefined,
  };

  const meaningful =
    report.week_label ||
    typeof report.unassigned_slots === "number" ||
    (report.unassigned?.length ?? 0) > 0 ||
    (report.blockers?.length ?? 0) > 0;

  return meaningful ? report : null;
}

function slotShortLabel(s: SchedulerSlot): string {
  const outlet = s.outlet_name ?? s.outlet ?? "Outlet";
  const day = s.dow ?? s.day ?? "?";
  const shift = s.shift_name ?? s.shift ?? "Shift";
  const role = s.role ? ` • ${s.role}` : "";
  const time = s.time ?? (s.start && s.end ? `${s.start}–${s.end}` : "");
  const timeBit = time ? ` • ${time}` : "";
  return `${outlet} • ${day} • ${shift}${timeBit}${role}`;
}

function SchedulerWorkspaceSummaryView({
  report,
  rawJson,
  statusLabel,
}: {
  report: SchedulerReport;
  rawJson: string;
  statusLabel: string;
}) {
  const { t } = useI18n();
  const [showJson, setShowJson] = useState(false);

  const unassignedCount =
    typeof report.unassigned_slots === "number"
      ? report.unassigned_slots
      : report.unassigned?.length ?? 0;

  const totalSlots =
    typeof report.total_slots === "number"
      ? report.total_slots
      : typeof report.filled_slots === "number"
        ? report.filled_slots + unassignedCount
        : undefined;

  const confLabel = report.confidence_label ?? "—";
  const confTone = confidenceTone(confLabel);
  const week = report.week_label ?? "—";

  const topUnassigned = (report.unassigned ?? []).slice(0, 10);
  const topBlockers = (report.blockers ?? []).slice(0, 6);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-3 sm:px-4 lg:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4 pb-28 sm:pb-6">
      <div
        className="rounded-2xl border px-4 py-3"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-semibold truncate">
              {report.title ?? t("platform.schedulerAgent")}
            </div>
            <div className="text-xs mt-1 opacity-70">{statusLabel}</div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="text-xs px-2.5 py-1 rounded-full"
              style={{ color: "var(--ax-text)", ...chipStyle(confTone) }}
              title={t("workspace.confidence")}
            >
              {confLabel}
              {typeof report.confidence_pct === "number"
                ? ` • ${Math.round(report.confidence_pct)}%`
                : ""}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { k: t("workspace.week"), v: week },
          { k: t("workspace.unassigned"), v: String(unassignedCount) },
          {
            k: t("workspace.filled"),
            v: typeof report.filled_slots === "number" ? String(report.filled_slots) : "—",
          },
          {
            k: t("workspace.totalSlots"),
            v: typeof totalSlots === "number" ? String(totalSlots) : "—",
          },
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

      <div
        className="rounded-2xl border overflow-hidden"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--ax-border-active)" }}>
          <div className="text-sm font-semibold">{t("workspace.unassignedSlotsSample")}</div>
          <div className="text-xs opacity-70 mt-0.5">
            {t("workspace.openBoardInspectAssign")}
          </div>
        </div>

        <div className="p-3 sm:p-4">
          {topUnassigned.length ? (
            <ul className="text-sm space-y-2">
              {topUnassigned.map((s, idx) => (
                <li key={`${s.id ?? idx}`} className="flex items-start gap-2">
                  <span className="mt-[6px] h-1.5 w-1.5 rounded-full bg-current opacity-40" />
                  <div className="min-w-0">
                    <div className="font-medium truncate">{slotShortLabel(s)}</div>
                    {s.reason ? <div className="text-xs opacity-70 mt-0.5">{s.reason}</div> : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-sm opacity-70">
              {t("workspace.noUnassignedListReturned")}
            </div>
          )}
        </div>
      </div>

      <div
        className="rounded-2xl border overflow-hidden"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--ax-border-active)" }}>
          <div className="text-sm font-semibold">{t("workspace.topRuleConflicts")}</div>
          <div className="text-xs opacity-70 mt-0.5">
            {t("workspace.ruleConflictsHint")}
          </div>
        </div>

        <div className="p-3 sm:p-4">
          {topBlockers.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {topBlockers.map((b, idx) => (
                <div
                  key={`${b.code ?? idx}`}
                  className="rounded-2xl border p-3"
                  style={{
                    borderColor: "var(--ax-border-active)",
                    background: "var(--ax-panel)",
                  }}
                >
                  <div className="text-xs font-semibold truncate">{b.code ?? t("workspace.blocker")}</div>
                  <div className="text-sm mt-1 leading-relaxed opacity-90">
                    {b.reason ?? "—"}
                  </div>
                  {typeof b.count === "number" ? (
                    <div className="text-xs mt-2 opacity-70">{t("workspace.affected")}: {b.count}</div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm opacity-70">{t("workspace.noBlockersReturned")}</div>
          )}
        </div>
      </div>

      <div
        className="rounded-2xl border p-4"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="text-sm font-semibold">{t("workspace.nextActions")}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(report.suggested_actions?.length
            ? report.suggested_actions
            : [
                t("workspace.openBoard"),
                t("workspace.showGapsNextWeek"),
                t("workspace.inspectConflicts"),
                t("workspace.autofillWithFairness"),
              ]
          )
            .slice(0, 8)
            .map((actionLabel) => (
              <button
                key={actionLabel}
                type="button"
                className="rounded-full border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
                style={{ borderColor: "var(--ax-border-active)" }}
              >
                {actionLabel}
              </button>
            ))}
        </div>
      </div>

      <div
        className="rounded-2xl border overflow-hidden"
        style={{ borderColor: "var(--ax-border-active)", background: "var(--ax-panel)" }}
      >
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--ax-border-active)" }}>
          <button
            type="button"
            className="text-xs underline opacity-80 hover:opacity-100"
            onClick={() => setShowJson((v) => !v)}
          >
            {showJson ? t("workspace.hideGeneratedJson") : t("workspace.viewGeneratedJson")}
          </button>
        </div>
        {showJson ? (
          <pre
            className="p-4 whitespace-pre-wrap break-words text-xs"
            style={{ background: "var(--ax-panel-2)", color: "var(--ax-text)" }}
          >
            {rawJson}
          </pre>
        ) : null}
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
  statusLabel,
}: {
  appKey: AppKey;
  appName: string;
  lastAnswer: string;
  lastPrompt: string;
  statusLabel?: string;
}) {
  const { t } = useI18n();

  const trimmedAnswer = (lastAnswer ?? "").trim();
  const trimmedPrompt = (lastPrompt ?? "").trim();
  const effectiveStatusLabel = statusLabel ?? t("common.ready");

  const statusOverride = useMemo(
    () => normalizeStatusFromLabel(effectiveStatusLabel),
    [effectiveStatusLabel]
  );

  const parsedTraceyReport = useMemo(() => {
    if (appKey !== "tracey") return null;
    if (!trimmedAnswer) return null;
    return tryParseTraceyReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  const parsedHrReport = useMemo(() => {
    if (appKey !== "hr") return null;
    if (!trimmedAnswer) return null;
    return tryParseHrReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  const financeReportToRender: FinanceReport | null = useMemo(() => {
    if (appKey !== "finance_flow") return null;
    if (!trimmedAnswer) return null;
    return tryParseFinanceReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  const parsedAssetReport = useMemo(() => {
    if (appKey !== "asset") return null;
    if (!trimmedAnswer) return null;
    return tryParseAssetAgentReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  const parsedSchedulerDemoOutput = useMemo(() => {
    if (appKey !== "scheduler") return null;
    if (!trimmedAnswer) return null;
    return tryParseSchedulerDemoOutputJson(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  const parsedSchedulerReport = useMemo(() => {
    if (appKey !== "scheduler") return null;
    if (!trimmedAnswer) return null;
    return tryParseSchedulerReport(trimmedAnswer);
  }, [appKey, trimmedAnswer]);

  const schedulerTenantId = useMemo(() => {
    if (appKey !== "scheduler") return "";
    return resolveTenantIdFromUrl();
  }, [appKey]);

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

  const auditTimestamp = trimmedAnswer
    ? auditMeta?.executionTimestamp ?? t("workspace.computing")
    : "—";
  const auditHash = trimmedAnswer
    ? auditMeta?.decisionHash ?? t("workspace.computing")
    : "—";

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
        decisionContext:
          statusOverride === "RUNNING"
            ? t("workspace.executionInProgress")
            : t("workspace.aiTraceabilityInquiry"),
        keyDetermination:
          statusOverride === "RUNNING"
            ? t("workspace.traceyGeneratingDecisionBrief")
            : (trimmedAnswer || "").slice(0, 240) || t("workspace.noDecisionBriefReturned"),
        riskWithoutTraceability: {
          level: "High",
          note: t("workspace.unverifiableAiDecisionsRisk"),
        },
        recommendedAction:
          statusOverride === "RUNNING"
            ? t("workspace.waitWhileTraceyCompiles")
            : t("workspace.adoptStructuredAiTraceability"),
      },
      analysis: {
        governanceAndCompliance:
          statusOverride === "RUNNING"
            ? [
                t("workspace.collectingEvidence"),
                t("workspace.checkingPolicyAlignment"),
                t("workspace.preparingAuditMetadata"),
              ]
            : [
                t("workspace.improvesAuditDefensibility"),
                t("workspace.enablesStructuredEvidenceLinkage"),
                t("workspace.supportsRegulatoryAlignment"),
              ],
        riskExposure:
          statusOverride === "RUNNING"
            ? [
                t("workspace.reducingHallucinationRisk"),
                t("workspace.validatingConsistency"),
                t("workspace.detectingContradictions"),
              ]
            : [
                t("workspace.reducesHallucinationRisk"),
                t("workspace.improvesAccountability"),
                t("workspace.enhancesTransparency"),
              ],
        commercialAdvantage:
          statusOverride === "RUNNING"
            ? [
                t("workspace.preparingCustomerReadyNarrative"),
                t("workspace.summarizingBusinessImpact"),
                t("workspace.generatingTrustScore"),
              ]
            : [
                t("workspace.buildsStakeholderTrust"),
                t("workspace.acceleratesEnterpriseAdoption"),
                t("workspace.strengthensGovernancePositioning"),
              ],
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
        sourceConsistency:
          statusOverride === "RUNNING" ? t("workspace.computing") : "High",
      },
      audit: {
        engine: "tracey-v1",
        traceMode: statusOverride === "RUNNING" ? "live" : "fallback",
        executionTimestamp: auditTimestamp,
        decisionHash: auditHash,
        evidenceNodesQueried: statusOverride === "RUNNING" ? 0 : 3,
      },
    }),
    [
      appName,
      statusOverride,
      trimmedPrompt,
      trimmedAnswer,
      auditTimestamp,
      auditHash,
      t,
    ]
  );

  const fallbackHrReport: HrReport = useMemo(() => {
    return hydrateHrReportForDemo({
      statusLabel: effectiveStatusLabel,
      policySummary: trimmedAnswer || undefined,
      audience: "hr",
      confidence: statusOverride === "RUNNING" ? 0 : 88,
    });
  }, [effectiveStatusLabel, trimmedAnswer, statusOverride]);

  const hrReportToRender: HrReport = useMemo(() => {
    if (statusOverride === "RUNNING") {
      const base = parsedHrReport ?? fallbackHrReport;
      return {
        ...base,
        statusLabel: effectiveStatusLabel,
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
        statusLabel: effectiveStatusLabel,
        audience: parsedHrReport.audience ?? "hr",
        confidence: 88,
        executiveSummary: parsedHrReport.executiveSummary,
        policySummary: parsedHrReport.policySummary ?? parsedHrReport.rawText,
        rawText: parsedHrReport.rawText,
      });
    }

    return { ...parsedHrReport, statusLabel: effectiveStatusLabel };
  }, [parsedHrReport, fallbackHrReport, effectiveStatusLabel, statusOverride]);

  if (appKey === "control_tower") {
    return <ControlTowerView />;
  }

  if (appKey === "opsIntake") {
  return <OpsIntakeWorkspaceView />;
  }

  if (appKey === "sales_traction") {
    return <SalesTractionView />;
  }
  if (appKey === "support_hub") {
    return <SupportHubView />;
  }
  if (appKey === "replay") {
    return <ReplayControlTowerView />;
  }

  if (appKey === "asset" && parsedAssetReport) {
    return (
      <AssetWorkspaceView
        report={parsedAssetReport}
        rawJson={trimmedAnswer}
        statusLabel={effectiveStatusLabel}
      />
    );
  }

  if (appKey === "scheduler" && !trimmedAnswer) {
    return <SchedulerWorkspaceShell />;
  }

  if (appKey === "scheduler" && parsedSchedulerDemoOutput) {
    return (
      <SchedulerWorkspaceView
        outputJson={parsedSchedulerDemoOutput}
        tenantId={schedulerTenantId}
      />
    );
  }

  if (appKey === "scheduler" && parsedSchedulerReport) {
    return (
      <SchedulerWorkspaceSummaryView
        report={parsedSchedulerReport}
        rawJson={trimmedAnswer}
        statusLabel={effectiveStatusLabel}
      />
    );
  }

  if (appKey === "claims") {
    return <ClaimsWorkspaceView statusLabel={effectiveStatusLabel} />;
  }

  if (appKey === "room_control") {
    return <RoomControlHQView />;
  }

  if (appKey === "workforce_insight") {
    return <WorkforceInsightView />;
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
        <HrReportView
          report={hrReportToRender}
          title={`${appName} • ${t("platform.workspace")}`}
          prompt={trimmedPrompt}
        />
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