/* ======================================================================
   src/components/portal/ChatPanel.tsx

   Changelog (2026-02-27 16:40 +08:00)
   - ✅ ESLint clean: no `any`, no unused vars, stable hook deps
   - ✅ Backward compatible: classic unchanged for other apps
   - ✅ Workspace: transcript optional (showTranscript); classic always shows transcript
   - ✅ Operational: extract structured outputs (output_json / structured_output / object outputs)
   - ✅ HR Conversational (classic): render WOW chat view via HrChatStructuredView
   - ✅ HR Workspace: keep HrReportView rendering
   - ✅ Asset Agent (classic conversational): render JSON payload as a nice card (no raw blob)
   - ✅ Mobile: UnifiedComposer expand/collapse works in BOTH conversation + operational

   Changelog (2026-02-27 17:05 +08:00)
   - ✅ FIX: restored missing send() / sendText() wiring (compile-safe)
   - ✅ FIX: restore welcome message header helper (buildWelcome + WelcomeHeader) stable
   - ✅ FIX: unread/jump-to-latest/ticker behavior kept stable (no conditional deps)
   - ✅ Backward compatible: API payload unchanged; demo mode unchanged

   Changelog (2026-02-27 18:05 +08:00)
   - ✅ FIX (HR cache pilot): send deterministic promptId for quick prompts
     so server can cache even when conversationId is present.
   - ✅ Keep backward compatibility: promptId only included for quick_prompt
   - ✅ Keep userId as "axtrace-demo"

   Changelog (2026-03-03 10:xx +08:00)
   - ✅ Mode standardisation:
     • Canonical mode name is "conversation" (no "conversational" usage)
     • HrReportView variant uses "conversation" (already canonical)
   - No behavior change: API request body unchanged (mode handled by URL/store now)

   Changelog (2026-03-03 15:40 +08:00)
   - ✅ FIX: Frontend now sends canonical mode to /api/run
     • Adds `mode: "conversation" | "operational"` to request body
     • Adds `x-ax-mode` header (redundant but helpful for debugging)
     • Mode source priority: URL ?mode= (supports conversational alias) → localStorage ax_mode → default operational
   - ✅ Backward compatible: no server schema changes required

   Changelog (2026-03-05 +08:00)
   - ✅ ADD: Scheduler demo runner in demo mode (runSchedulerDemo)
   - ✅ FIX: Avoid duplicate scheduler demo execution (single run per sendText)
   - ✅ FIX: Scheduler conversation quick prompts now return real answers (not “demo ready”):
       • For demo apps: scheduler conversation uses local snapshot + responder (no /api/run dependency)
       • For demo apps: scheduler operational remains local runner (fast deterministic)
       • Snapshot persists across quick prompts for consistent answers
   - ✅ No any; strict types preserved

   Changelog (2026-03-06 +08:00)
   - ✅ FIX: Workspace Scheduler UI not showing
     • NEW: Expose sendText() on ChatPanelHandle (WorkspaceRoot rerun-safe)
     • NEW: Emit latest operational structured output_json via onOperationalOutputJson(appKey, outputJson)
     • Supports Dify shapes: outputs.output_json / outputs.structured_output / direct object answer
     • Backward compatible: if callback not provided, behavior unchanged

   Changelog (2026-03-07 +08:00)
   - ✅ FIX: React Hook deps for sendText()
     • callApiRun now useCallback (stable) to satisfy deps
     • replaceLastThinkingWith now useCallback (stable) to satisfy deps
     • sendText guarded by sendingRef (prevents race + removes `sending` from deps)
     • resolves ESLint: missing deps (callApiRun/replaceLastThinkingWith)
   - ✅ No behavior change: API payload + demo behavior unchanged

   Changelog (2026-03-08 +08:00)
   - ✅ FIX (Scheduler demo): Ensure POST /api/run fires in Workspace Operational mode
     • Previously scheduler demo executed locally inside ChatPanel, so no network request occurred.
     • Now: scheduler demo uses /api/run when mode === "operational" (so server logs + workspace JSON pipeline work).
     • Conversation mode remains local snapshot responder by default.
     • Optional: set NEXT_PUBLIC_SCHEDULER_DEMO_VIA_API=1 to force scheduler conversation through /api/run too.

   Changelog (2026-03-23 +08:00)
   - ✅ FIX (i18n welcome): welcome header/content now follows current UI language
     • Replaced DEFAULT_WELCOME / WELCOME_BY_APP usage with getWelcomeConfig(appKey, lang)
     • Welcome message id now includes lang so React refreshes on language switch
     • Existing chat/demo/run logic unchanged

   Changelog (2026-03-23 +08:00)
   - ✅ STRICT PATCH (i18n shell text)
     • Replaced visible ChatPanel UI strings only with t()
     • Preserved JSX structure, styles, conditions, handlers, and demo logic
     • Kept scheduler/asset demo narrative content unchanged for MVP safety

   Changelog (2026-03-24 +08:00)
   - ✅ HYBRID PROMPTS PATCH: pass appKey into UnifiedComposer
   - ✅ ENABLE: Claims quick prompts can resolve from hybrid agent content
   - ✅ KEEP: existing quickPrompts prop remains as fallback
   - ✅ NO BREAK: no chat logic, send flow, demo flow, layout, or handlers changed

   2026-04-15
  - ADD: scheduler classic conversational override path
  - ADD: mount SchedulerConversationalRoot when appKey === "scheduler" and uiVariant === "classic"
  - KEEP: ChatPanel remains shared shell for all apps
  - KEEP: existing sendText / task log / /api/run / workspace flow unchanged
  - KEEP: all non-scheduler agents continue using existing transcript renderer
  - ADD: initial scheduler snapshot hydration for classic conversational mode
  - ADD: bootstrap schedulerSnapRef from scheduler demo snapshot on first load
  - KEEP: no backend contract changes
  - KEEP: no operational output_json flow changes
  - UPDATE: hide shared UnifiedComposer quick prompts for scheduler classic copilot mode
  - ADD: routeSchedulerIntent() for scheduler classic structured intent handling
  - ADD: intercept scheduler classic intents before demo/api responder path
  - KEEP: fallback demo and API text flow unchanged for non-intent inputs
  - ADD: strict scheduler copilot intent whitelist for classic mode
  - FIX: intercept only INTENT:SHOW_UNASSIGNED / INTENT:EXPLAIN_UNASSIGNED / INTENT:SUMMARIZE_OFF_DAYS
  - BLOCK: natural-language input from entering scheduler copilot intent path
  - KEEP: non-scheduler apps and existing shared shell behavior unchanged
  - KEEP: scheduler workspace / operational flows unchanged
  - ADD: persist scheduler copilot intent and defer execution to Workspace layer
   ====================================================================== */

"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check } from "lucide-react";

import { getAppDef, type AppKey } from "./apps";
import { getTenantAppPrompts } from "./tenantPolicy";
import type { ChartSpec } from "./ChartBlock";
import { getWelcomeConfig } from "./welcomeConfig";
import WelcomeHeader from "./WelcomeHeader";
import type { AudienceMode } from "./InspectorPanel";

import UnifiedComposer from "./UnifiedComposer";

import { tryParseHrReport } from "@/components/hr/adapters/tryParseHrReport";
import HrReportView from "@/components/hr/HrReportView";
import HrChatStructuredView from "@/components/hr/HrChatStructuredView";
import SchedulerConversationalRoot from "@/components/scheduler/ui/SchedulerConversationalRoot";

import { hydrateAssetAgentReportForDemo } from "@/components/tracey/adapters/hydrateAssetAgentReportForDemo";

import { runSchedulerDemo } from "@/components/scheduler/demo/runSchedulerDemo";
import { useI18n } from "@/i18n/LanguageProvider";
import type { AppLanguage } from "@/i18n/config";

/* =========================================================
   Types
   ========================================================= */

type Msg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  ts: string;
  isThinking?: boolean;
  startedAt?: number;
  isWelcome?: boolean;
  welcomeTitle?: string;
};

type Outputs = {
  text?: string;
  result?: string;
  chart_json?: string;
  suggested_questions?: string;
  output_json?: unknown;
  structured_output?: unknown;
  [k: string]: unknown;
};

type RunResponse = {
  answer?: unknown;
  message?: unknown;
  conversationId?: string | number | null;
  outputs?: Outputs;
  data?: {
    answer?: unknown;
    message?: unknown;
    conversationId?: string | number | null;
    outputs?: Outputs;
  };
  [k: string]: unknown;
};

export type UiVariant = "classic" | "workspace";

type SchedulerCopilotIntent =
  | "INTENT:SHOW_UNASSIGNED"
  | "INTENT:EXPLAIN_UNASSIGNED"
  | "INTENT:SUMMARIZE_OFF_DAYS";

export type AssistantAnswerEvent = {
  appKey: AppKey;
  answer: string;
  ts: string;
  conversationId: string;
};

export type TaskLogEvent = {
  appKey: AppKey;
  appName: string;
  kind: "quick_prompt" | "user_send";
  text: string;
  ts: string;
  conversationId: string;
};

export type WorkspaceStatus = {
  isThinking: boolean;
  seconds: number;
  label: string;
};

export type ChatPanelHandle = {
  setDraft: (text: string, opts?: { append?: boolean; focus?: boolean }) => void;
  focus: () => void;
  sendText: (text: string) => void;
};

type UiState = { nearBottom: boolean; unread: number };

export type SharedTaskLogItem = {
  text: string;
  kind?: "quick_prompt" | "user_send";
};

type Props = {
  tenantLabel?: string;
  appKey: AppKey;
  appName: string;
  conversationId: string;
  setConversationId: (id: string) => void;
  setInspectorCharts: (charts: ChartSpec[]) => void;
  setInspectorChartJsonRaw: (raw: string) => void;
  audience?: AudienceMode;
  setReSummarizeFn?: (fn: (next: AudienceMode) => Promise<void>) => void;

  uiVariant?: UiVariant;
  onAssistantAnswer?: (evt: AssistantAnswerEvent) => void;

  onTask?: (evt: TaskLogEvent) => void;
  onWorkspaceStatus?: (s: WorkspaceStatus) => void;

  showTranscript?: boolean;
  hideClassicHeader?: boolean;

  sharedTaskLog?: SharedTaskLogItem[];

  onOperationalOutputJson?: (appKey: AppKey, outputJson: unknown) => void;
};

/* =========================================================
   Time + IDs
   ========================================================= */

function nowTime(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function makeId(): string {
  try {
    const c = globalThis.crypto as Crypto | undefined;
    if (c && "randomUUID" in c && typeof c.randomUUID === "function") {
      return c.randomUUID();
    }
  } catch {
    // ignore
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/* =========================================================
   Canonical mode sender for /api/run
   ========================================================= */

type CanonicalMode = "operational" | "conversation";

function toCanonicalMode(v: unknown): CanonicalMode | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  if (s === "operational") return "operational";
  if (s === "conversation" || s === "conversational") return "conversation";
  return null;
}

function readCanonicalModeClient(): CanonicalMode {
  // ✅ SSR SAFE GUARD
  if (typeof window === "undefined") {
    return "operational"; // MUST match server default
  }

  try {
    const sp = new URLSearchParams(window.location.search);
    const m = toCanonicalMode(sp.get("mode"));
    if (m) return m;
  } catch {
    // ignore
  }

  try {
    const m = toCanonicalMode(localStorage.getItem("ax_mode"));
    if (m) return m;
  } catch {
    // ignore
  }

  return "operational";
}
/* =========================================================
   Quick Prompt deterministic promptId
   ========================================================= */

function fnv1a32(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function buildQuickPromptId(appKey: string, prompt: string): string {
  const norm = String(prompt || "").trim().toLowerCase();
  return `QP#${appKey}#${fnv1a32(norm)}`;
}

/* =========================================================
   Welcome
   ========================================================= */

function buildWelcome(
  appKey: AppKey,
  appName: string,
  lang: AppLanguage,
  tipLabel: string
) {
  const cfg = getWelcomeConfig(appKey, lang);
  const cta = (cfg.cta ?? "").replace(/^(Tip|提示)\s*[:：]\s*/i, "").trim();

  const md = [
    cfg.tagline ? `> ${cfg.tagline}` : "",
    "",
    ...(cfg.bullets ?? []).map((b) => `- ${b}`),
    cta ? `\n**${tipLabel}:** ${cta}` : "",
  ]
    .filter(Boolean)
    .join("\n")
    .trim();

  return { content: md, title: cfg.title || appName };
}

/* =========================================================
   Markdown
   ========================================================= */

const markdownComponents: Components = {
  p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,

  ul: ({ children }) => <ul className="mb-2 list-disc pl-5 space-y-1">{children}</ul>,

  ol: ({ children }) => <ol className="mb-2 list-decimal pl-5 space-y-1">{children}</ol>,

  li: ({ children }) => <li>{children}</li>,

  table: ({ children }) => (
    <div
      className="my-3 max-w-full overflow-x-auto rounded-lg border"
      style={{ borderColor: "var(--ax-border-active)" }}
    >
      <table
        className="w-full border-collapse text-xs"
        style={{ minWidth: "100%" }}
      >
        {children}
      </table>
    </div>
  ),

  thead: ({ children }) => (
    <thead style={{ background: "var(--ax-panel-2)" }}>
      {children}
    </thead>
  ),

  tbody: ({ children }) => <tbody>{children}</tbody>,

  tr: ({ children }) => (
    <tr className="border-b last:border-b-0" style={{ borderColor: "var(--ax-border-active)" }}>
      {children}
    </tr>
  ),

  th: ({ children }) => (
    <th
      className="whitespace-nowrap px-3 py-2 text-left font-semibold"
      style={{ borderColor: "var(--ax-border-active)" }}
    >
      {children}
    </th>
  ),

  td: ({ children }) => (
    <td
      className="whitespace-nowrap px-3 py-2 align-top"
      style={{ borderColor: "var(--ax-border-active)" }}
    >
      {children}
    </td>
  ),

  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline"
      style={{ color: "var(--ax-accent)" }}
    >
      {children}
    </a>
  ),

  pre: ({ children }) => (
    <pre
      className="mb-2 whitespace-pre overflow-x-auto rounded p-3 text-xs"
      style={{ background: "var(--ax-panel-2)", color: "var(--ax-text)" }}
    >
      {children}
    </pre>
  ),

  code: ({ className, children }) => {
    const text = String(children ?? "");
    const isBlock = Boolean(className) || text.includes("\n");

    if (isBlock) return <code className={className}>{children}</code>;

    return (
      <code
        className="rounded px-1 py-0.5 text-xs"
        style={{ background: "var(--ax-panel-2)", color: "var(--ax-text)" }}
      >
        {children}
      </code>
    );
  },
};

/* =========================================================
   Small helpers
   ========================================================= */

function autoGrow(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "0px";
  const next = Math.min(el.scrollHeight, 160);
  el.style.height = `${Math.max(44, next)}px`;
}

function pinStorageKey(appKey: AppKey) {
  return `axtrace:taskpin:${appKey}`;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function getString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function getNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function getStringArray(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  const out: string[] = [];
  for (const it of v) if (typeof it === "string") out.push(it);
  return out.length ? out : null;
}

function asString(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (v && typeof v === "object") {
    try {
      return JSON.stringify(v, null, 2);
    } catch {
      return "";
    }
  }
  return "";
}

function getRec(v: unknown): Record<string, unknown> | null {
  return isRecord(v) ? v : null;
}

function getArr(v: unknown): unknown[] | null {
  return Array.isArray(v) ? v : null;
}

function readPublicFlag(name: string): boolean {
  try {
    const v = (process.env as Record<string, string | undefined>)[name];
    return String(v ?? "").trim() === "1";
  } catch {
    return false;
  }
}

/* =========================================================
   Operational output_json picker
   ========================================================= */

function pickOperationalOutputJson(payload: unknown): unknown | null {
  if (!payload) return null;

  if (isRecord(payload)) {
    const direct = payload;

    if (direct.output_json != null) return direct.output_json;
    if (direct.structured_output != null) return direct.structured_output;

    if (isRecord(direct.outputs)) {
      const o = direct.outputs;
      if (o.output_json != null) return o.output_json;
      if (o.structured_output != null) return o.structured_output;
    }

    if (isRecord(direct.data) && isRecord(direct.data.outputs)) {
      const o = direct.data.outputs;
      if (o.output_json != null) return o.output_json;
      if (o.structured_output != null) return o.structured_output;
    }

    if (Object.keys(direct).length > 0) return direct;
  }

  return null;
}

function extractOperationalOutputFromRunResponse(data: RunResponse): unknown | null {
  const out1 = data.outputs;
  if (out1) {
    if (out1.output_json != null) return out1.output_json;
    if (out1.structured_output != null) return out1.structured_output;
  }

  const out2 = data.data?.outputs;
  if (out2) {
    if (out2.output_json != null) return out2.output_json;
    if (out2.structured_output != null) return out2.structured_output;
  }

  const a1 = pickOperationalOutputJson(data.answer);
  if (a1) return a1;

  const a2 = pickOperationalOutputJson(data.data?.answer);
  if (a2) return a2;

  const whole = pickOperationalOutputJson(data);
  if (whole) return whole;

  return null;
}

/* =========================================================
   Demo runner safe extraction
   ========================================================= */

type DemoResult = { answer: string; outputs?: Record<string, unknown>; raw?: unknown };

function runSchedulerDemoSafe(message: string): DemoResult {
  const r: unknown = runSchedulerDemo(message);
  if (!isRecord(r)) return { answer: "" };

  const answer = typeof r["answer"] === "string" ? (r["answer"] as string) : "";
  const outputs = isRecord(r["outputs"]) ? (r["outputs"] as Record<string, unknown>) : undefined;
  const raw = "raw" in r ? r["raw"] : undefined;

  return { answer, outputs, raw };
}

/* =========================================================
   Scheduler demo conversational responder (local)
   ========================================================= */

type SchedulerSnapshot = {
  weekLabel?: string;
  unassignedSlots?: number;
  confidencePct?: number;
  state?: Record<string, unknown>;
  policy?: Record<string, unknown>;
  meta?: Record<string, unknown>;
};

function getSchedulerSnapshotFromDemo(demo: DemoResult): SchedulerSnapshot {
  const out = demo.outputs ?? undefined;

  const outputJson =
    (out && getRec(out["output_json"])) ||
    (out && getRec(out["structured_output"])) ||
    getRec(demo.raw) ||
    undefined;

  const state =
    (outputJson ? getRec(outputJson["state"]) : null) ||
    (out ? getRec(out["state"]) : null) ||
    undefined;

  const policy =
    (outputJson ? getRec(outputJson["policy"]) : null) ||
    (out ? getRec(out["policy"]) : null) ||
    undefined;

  const meta =
    (outputJson ? getRec(outputJson["meta"]) : null) ||
    (outputJson ? getRec(outputJson["metadata"]) : null) ||
    (out ? getRec(out["meta"]) : null) ||
    undefined;

  const weekLabel =
    (state ? getString(getRec(state["week"])?.["label"]) : null) ||
    (meta ? getString(meta["week"]) : null) ||
    undefined;

  const unassignedSlots =
    (meta ? getNumber(meta["unassignedSlots"]) : null) ??
    (meta ? getNumber(meta["unassigned_slots"]) : null) ??
    undefined;

  const confidencePct =
    (meta ? getNumber(meta["confidencePct"]) : null) ??
    (meta ? getNumber(meta["confidence_pct"]) : null) ??
    undefined;

  return { weekLabel, unassignedSlots, confidencePct, state, policy, meta };
}

function isUnassignedSlot(slot: Record<string, unknown>) {
  const st = getString(slot["status"])?.toUpperCase();
  return st === "UNASSIGNED" || st === "OPEN" || st === "EMPTY";
}

function slotLabel(slot: Record<string, unknown>) {
  const outlet = getString(slot["outlet_name"]) ?? getString(slot["outlet"]) ?? "Outlet";
  const dow = getString(slot["dow"]) ?? getString(slot["day"]) ?? "?";
  const shift = getString(slot["shift"]) ?? getString(slot["shift_name"]) ?? "Shift";
  const role = getString(slot["role"]) ?? "";
  const time =
    getString(slot["time"]) ??
    (getString(slot["start"]) && getString(slot["end"])
      ? `${getString(slot["start"])}–${getString(slot["end"])}`
      : "");
  const bits = [outlet, dow, shift, time, role].filter(Boolean);
  return bits.join(" • ");
}

function collectUnassignedSlots(state?: Record<string, unknown>): Record<string, unknown>[] {
  if (!state) return [];
  const slots = getArr(state["slots"]);
  if (!slots) return [];
  const out: Record<string, unknown>[] = [];
  for (const s of slots) {
    const r = getRec(s);
    if (!r) continue;
    if (isUnassignedSlot(r)) out.push(r);
  }
  return out;
}

function summarizeOffDaysAndPt(state?: Record<string, unknown>): string {
  if (!state) {
    return "I can’t find worker data in the demo snapshot yet. Open **Board** once (Operational) to load the demo state.";
  }

  const workers = getArr(state["workers"]);
  if (!workers || workers.length === 0) return "No workers found in demo state.";

  let ft = 0;
  let pt = 0;
  const offDayCounts: Record<string, number> = {};
  const ptSubs: { id: string; name: string; count: number }[] = [];

  for (const w of workers) {
    const wr = getRec(w);
    if (!wr) continue;

    const type = (getString(wr["type"]) ?? getString(wr["employment"]) ?? "").toUpperCase();
    if (type.includes("FT")) ft++;
    else if (type.includes("PT")) pt++;

    const off = getArr(wr["off_days"]) ?? getArr(wr["offDays"]) ?? null;
    if (off) {
      for (const d of off) {
        const ds = typeof d === "string" ? d : asString(d);
        if (!ds) continue;
        offDayCounts[ds] = (offDayCounts[ds] ?? 0) + 1;
      }
    }

    const subs =
      getArr(wr["submissions"]) ??
      getArr(wr["availability"]) ??
      getArr(wr["preferred_shifts"]) ??
      getArr(wr["preferredShifts"]) ??
      null;

    if (subs && subs.length) {
      const id = getString(wr["id"]) ?? "PT";
      const name = getString(wr["name"]) ?? "";
      ptSubs.push({ id, name, count: subs.length });
    }
  }

  const offSorted = Object.entries(offDayCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7);

  const ptSorted = ptSubs.sort((a, b) => b.count - a.count).slice(0, 8);

  const lines: string[] = [];
  lines.push(`**Headcount (demo):** FT ${ft} • PT ${pt}`);

  if (offSorted.length) {
    lines.push("");
    lines.push("**Most common off-days:**");
    for (const [day, c] of offSorted) lines.push(`- ${day}: ${c} workers`);
  }

  if (ptSorted.length) {
    lines.push("");
    lines.push("**Top PT availability submissions:**");
    for (const s of ptSorted) {
      lines.push(`- ${s.id}${s.name ? ` — ${s.name}` : ""}: ${s.count} submissions`);
    }
  }

  return lines.join("\n");
}

function schedulerConversationAnswer(prompt: string, snap: SchedulerSnapshot): string {
  const p = (prompt ?? "").trim();
  const s = p.toLowerCase();

  const state = snap.state;
  const unassigned = collectUnassignedSlots(state);

  const headerBits = [
    snap.weekLabel ? `Week **${snap.weekLabel}**` : "",
    typeof snap.unassignedSlots === "number"
      ? `Unassigned **${snap.unassignedSlots}**`
      : unassigned.length
        ? `Unassigned **${unassigned.length}**`
        : "",
    typeof snap.confidencePct === "number" ? `Confidence **${snap.confidencePct}%**` : "",
  ].filter(Boolean);

  const header = headerBits.length ? `${headerBits.join(" • ")}\n\n` : "";

  if (
    s.includes("why") &&
    s.includes("unassigned") &&
    (s.includes("outlet a") || s.includes("fri") || s.includes("night"))
  ) {
    const matches = unassigned.filter((slot) => {
      const outlet = (getString(slot["outlet_name"]) ?? "").toLowerCase();
      const shift = (getString(slot["shift"]) ?? "").toLowerCase();
      const dow = (getString(slot["dow"]) ?? "").toLowerCase();
      const okOutlet = outlet.includes("outlet a") || outlet === "a" || outlet.endsWith(" a");
      const okNight = shift.includes("night");
      const okFri = dow.includes("fri");
      return (okOutlet && (okNight || okFri)) || (okNight && okFri && outlet.includes("a"));
    });

    const reasons: string[] = [];
    const insights = state ? getRec(state["insights"]) : null;
    const conflicts = insights ? getArr(insights["conflicts"]) : null;
    if (conflicts) {
      for (const c of conflicts) {
        const cr = getRec(c);
        if (!cr) continue;
        const r = getString(cr["reason"]) ?? getString(cr["message"]) ?? "";
        if (r) reasons.push(r);
      }
    }

    const lines: string[] = [];
    lines.push(`${header}Here’s why it’s showing as **unassigned** (demo rules):`);
    lines.push("");
    lines.push("- **No eligible worker matched all constraints** for that slot (training/ban/visa/fairness/etc.).");

    if (reasons.length) {
      lines.push("- **Detected conflicts (sample):**");
      for (const r of reasons.slice(0, 4)) lines.push(`  - ${r}`);
    } else {
      lines.push(
        "- Common blockers: **not trained for the outlet**, **banned from outlet**, **visa hour cap**, or **fairness cap**."
      );
    }

    if (matches.length) {
      lines.push("");
      lines.push("**Affected slot(s) (sample):**");
      for (const m of matches.slice(0, 6)) lines.push(`- ${slotLabel(m)}`);
    } else if (unassigned.length) {
      lines.push("");
      lines.push("Open **Board** → tap the slot → **Inspect** to see the exact rule that blocked assignments.");
    }

    lines.push("");
    lines.push("Try: **Relax rule: allow untrained with warning for urgent coverage**.");
    return lines.join("\n");
  }

  if (s.includes("show") && s.includes("unassigned")) {
    const lines: string[] = [];
    lines.push(`${header}Here are the **unassigned slots** (top groups):`);

    if (!unassigned.length) {
      lines.push("");
      lines.push("No unassigned slots found in current demo snapshot. Open **Board** once (Operational) to load state.");
      return lines.join("\n");
    }

    const buckets: Record<string, Record<string, unknown>[]> = {};
    for (const slot of unassigned) {
      const key = [
        getString(slot["outlet_name"]) ?? "Outlet",
        getString(slot["dow"]) ?? "?",
        getString(slot["shift"]) ?? "Shift",
      ].join(" • ");
      (buckets[key] ||= []).push(slot);
    }

    const sorted = Object.entries(buckets)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 10);

    lines.push("");
    for (const [k, arr] of sorted) lines.push(`- **${k}** — ${arr.length} slot(s)`);

    lines.push("");
    lines.push("Open **Board** → tap a slot → **Assign** to close gaps.");
    return lines.join("\n");
  }

  if (s.includes("off") || s.includes("part") || s.includes("submission")) {
    return `${header}${summarizeOffDaysAndPt(state)}`;
  }

  return `${header}Try:
- **Show unassigned shifts for next week**
- **Why is Fri NIGHT Outlet A unassigned?**
- **Summarize off-days and part-timer submissions**`;
}

function routeSchedulerIntent(
  intent: string,
  snap: SchedulerSnapshot | null
): string | null {
  if (!intent.startsWith("INTENT:")) return null;

  if (!snap?.state) {
    return "No scheduler data loaded.";
  }

  if (intent === "INTENT:SHOW_UNASSIGNED") {
    const unassigned = collectUnassignedSlots(snap.state);

    if (!unassigned.length) {
      return "## Open Shift Insight\n\nNo unassigned slots found in current scheduler snapshot.";
    }

    const buckets: Record<string, number> = {};

    for (const slot of unassigned) {
      const key = [
        getString(slot["outlet_name"]) ?? "Outlet",
        getString(slot["dow"]) ?? "?",
        getString(slot["shift"]) ?? "Shift",
      ].join(" • ");

      buckets[key] = (buckets[key] ?? 0) + 1;
    }

    const lines = Object.entries(buckets)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([label, count]) => `- **${label}** — ${count} slot(s)`);

    return [
      "## Open Shift Insight",
      "",
      ...lines,
      "",
      "Next action: inspect the highest-volume gap first.",
    ].join("\n");
  }

  if (intent === "INTENT:EXPLAIN_UNASSIGNED") {
    const reasons: string[] = [];
    const insights = getRec(snap.state["insights"]);
    const conflicts = insights ? getArr(insights["conflicts"]) : null;

    if (conflicts) {
      for (const c of conflicts) {
        const cr = getRec(c);
        if (!cr) continue;
        const reason = getString(cr["reason"]) ?? getString(cr["message"]) ?? "";
        if (reason) reasons.push(reason);
      }
    }

    if (!reasons.length) {
      return [
        "## Diagnosis",
        "",
        "- No eligible worker matched current constraints.",
        "- Common blockers include training, ban, visa cap, or fairness limits.",
        "",
        "Next action: review candidate eligibility or relax policy for urgent coverage.",
      ].join("\n");
    }

    return [
      "## Diagnosis",
      "",
      ...reasons.slice(0, 6).map((r) => `- ${r}`),
      "",
      "Next action: inspect blocked slots and review whether override is allowed.",
    ].join("\n");
  }

  if (intent === "INTENT:SUMMARIZE_OFF_DAYS") {
    return summarizeOffDaysAndPt(snap.state);
  }

  return "Unsupported scheduler intent.";
}

function normalizeSchedulerIntent(text: string): SchedulerCopilotIntent | null {
  const normalized = text.trim().toUpperCase();

  if (
    normalized === "INTENT:SHOW_UNASSIGNED" ||
    normalized === "INTENT:EXPLAIN_UNASSIGNED" ||
    normalized === "INTENT:SUMMARIZE_OFF_DAYS"
  ) {
    return normalized;
  }

  return null;
}

const SCHEDULER_PENDING_INTENT_KEY = "ax:scheduler-copilot-pending-intent";

function persistSchedulerPendingIntent(intent: SchedulerCopilotIntent) {
  try {
    const payload: SchedulerCopilotPendingIntent = {
      intent,
      createdAt: Date.now(),
    };
    sessionStorage.setItem(
      SCHEDULER_PENDING_INTENT_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // ignore
  }
}

function openSchedulerOperationalMode() {
  try {
    localStorage.setItem("ax_mode", "operational");
  } catch {
    // ignore
  }

  try {
    const url = new URL(window.location.href);
    url.searchParams.set("mode", "operational");
    window.location.assign(url.toString());
  } catch {
    window.location.reload();
  }
}

/* =========================================================
   Answer extraction
   ========================================================= */

function pickFromOutputs(outputs?: Outputs | null): string {
  if (!outputs) return "";

  const t = asString(outputs.text);
  if (t) return t;

  const r = asString(outputs.result);
  if (r) return r;

  const oj = asString(outputs.output_json);
  if (oj) return oj;

  const so = asString(outputs.structured_output);
  if (so) return so;

  const all = asString(outputs);
  if (all) return all;

  return "";
}

function extractAnswer(data: RunResponse): string {
  const a1 = asString(data.answer);
  if (a1) return a1;

  const a2 = asString(data.data?.answer);
  if (a2) return a2;

  const o1 = pickFromOutputs(data.outputs ?? null);
  if (o1) return o1;

  const o2 = pickFromOutputs(data.data?.outputs ?? null);
  if (o2) return o2;

  const m1 = asString(data.message);
  if (m1) return m1;

  const m2 = asString(data.data?.message);
  if (m2) return m2;

  return "";
}

/* =========================================================
   Charts
   ========================================================= */

function extractChartJsonRawFromAnswer(answerText: string): string {
  const s = (answerText ?? "").trim();
  if (!s) return "";
  try {
    const obj = JSON.parse(s) as unknown;
    if (!isRecord(obj)) return "";
    return getString(obj["chart_json"]) ?? "";
  } catch {
    return "";
  }
}

function parseChartsFromChartJsonRaw(raw: string): ChartSpec[] {
  const s = (raw ?? "").trim();
  if (!s) return [];
  try {
    const parsed = JSON.parse(s) as unknown;
    if (!isRecord(parsed)) return [];
    const charts = parsed["charts"];
    return Array.isArray(charts) ? (charts as ChartSpec[]) : [];
  } catch {
    return [];
  }
}

/* =========================================================
   Asset demo payload
   ========================================================= */

type AssetDemoPayload = {
  mode?: string;
  title?: string;
  summary?: string;
  confidence_label?: string;
  tcgi_score?: number;
  highlights?: string[];
  recommendations?: string[];
  chart_json?: string;
};

function tryParseAssetDemoPayload(text: string): AssetDemoPayload | null {
  const s = (text ?? "").trim();
  if (!s) return null;

  try {
    const obj = JSON.parse(s) as unknown;
    if (!isRecord(obj)) return null;

    const payload: AssetDemoPayload = {
      mode: getString(obj["mode"]) ?? undefined,
      title: getString(obj["title"]) ?? undefined,
      summary: getString(obj["summary"]) ?? undefined,
      confidence_label: getString(obj["confidence_label"]) ?? undefined,
      tcgi_score: getNumber(obj["tcgi_score"]) ?? undefined,
      highlights: getStringArray(obj["highlights"]) ?? undefined,
      recommendations: getStringArray(obj["recommendations"]) ?? undefined,
      chart_json: getString(obj["chart_json"]) ?? undefined,
    };

    if (!payload.title && !payload.summary && payload.tcgi_score == null) return null;
    return payload;
  } catch {
    return null;
  }
}

type InsertPromptDetail = { appKey?: AppKey; text?: string };

type SchedulerCopilotPendingIntent = {
  intent: SchedulerCopilotIntent;
  createdAt: number;
};

/* =========================================================
   Component
   ========================================================= */

const ChatPanel = forwardRef<ChatPanelHandle, Props>(function ChatPanel(
  {
    appKey,
    appName,
    tenantLabel,
    conversationId,
    setConversationId,
    setInspectorCharts,
    setInspectorChartJsonRaw,
    audience = "employee",
    setReSummarizeFn,

    uiVariant = "classic",
    onAssistantAnswer,

    onTask,
    onWorkspaceStatus,

    showTranscript,
    hideClassicHeader = false,

    sharedTaskLog,

    onOperationalOutputJson,
  },
  ref
) {
  const { lang, t } = useI18n();

  const isWorkspace = uiVariant === "workspace";
  const transcriptOn = isWorkspace ? showTranscript === true : true;

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const schedulerSnapRef = useRef<SchedulerSnapshot | null>(null);

  useEffect(() => {
    if (appKey !== "scheduler") return;
    if (uiVariant !== "classic") return;
    if (schedulerSnapRef.current?.state) return;

    const demo = runSchedulerDemoSafe("show unassigned shifts for next week");
    const snap = getSchedulerSnapshotFromDemo(demo);

    if (snap.state) {
      schedulerSnapRef.current = snap;
    }
  }, [appKey, uiVariant]);

  const [messagesByApp, setMessagesByApp] = useState<Record<string, Msg[]>>({});
  const [uiByApp, setUiByApp] = useState<Record<string, UiState>>({});
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const sendingRef = useRef(false);
  useEffect(() => {
    sendingRef.current = sending;
  }, [sending]);

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const apply = () => setIsMobile(mq.matches);
    apply();

    const anyMq = mq as unknown as {
      addEventListener?: (t: string, cb: () => void) => void;
      removeEventListener?: (t: string, cb: () => void) => void;
      addListener?: (cb: () => void) => void;
      removeListener?: (cb: () => void) => void;
    };

    if (anyMq.addEventListener) anyMq.addEventListener("change", apply);
    else if (anyMq.addListener) anyMq.addListener(apply);

    return () => {
      if (anyMq.removeEventListener) anyMq.removeEventListener("change", apply);
      else if (anyMq.removeListener) anyMq.removeListener(apply);
    };
  }, []);

  const [mobileExpanded, setMobileExpanded] = useState(false);
  const mobileComposerCollapse = isMobile;

  const [, setTick] = useState(0);
  const tickTimerRef = useRef<number | null>(null);

  const lastAppendedAssistantIdRef = useRef<string | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [jumpBottom, setJumpBottom] = useState<number>(96);

  const [lastExecutedText, setLastExecutedText] = useState<string>("");
  const [lastExecutedAt, setLastExecutedAt] = useState<number | null>(null);

  const [pinnedTask, setPinnedTask] = useState<string>("");
  const [, setRecallIdx] = useState<number>(-1);

  const appDef = useMemo(() => getAppDef(appKey), [appKey]);

  const quickPrompts = useMemo(() => {
    return [
      ...(appDef.prompts ?? []),
      ...getTenantAppPrompts(tenantLabel, appKey),
    ];
  }, [appDef.prompts, appKey, tenantLabel]);

  const welcomeMsg = useMemo<Msg>(() => {
    const w = buildWelcome(appKey, appName, lang, t("common.tip"));
    return {
      id: `welcome-${appKey}-${lang}`,
      role: "assistant",
      content: w.content,
      ts: nowTime(),
      isWelcome: true,
      welcomeTitle: w.title,
    };
  }, [appKey, appName, lang, t]);

  const setUiForCurrentApp = useCallback(
    (updater: (prev: UiState) => UiState) => {
      setUiByApp((prev) => {
        const current = prev[appKey] ?? { nearBottom: true, unread: 0 };
        return { ...prev, [appKey]: updater(current) };
      });
    },
    [appKey]
  );

  const setMessagesForCurrentApp = useCallback(
    (updater: (prev: Msg[]) => Msg[]) => {
      setMessagesByApp((prev) => {
        const current = prev[appKey] ?? [];
        const base = current.length ? current : [welcomeMsg];
        return { ...prev, [appKey]: updater(base) };
      });
    },
    [appKey, welcomeMsg]
  );

  const replaceLastThinkingWith = useCallback(
    (answer: string) => {
      const trimmed = answer?.trim?.() ? answer.trim() : "";

      setMessagesForCurrentApp((prev) => {
        const revIdx = [...prev].reverse().findIndex((m) => m.isThinking);
        if (revIdx === -1) {
          const id = makeId();
          lastAppendedAssistantIdRef.current = id;
          return [
            ...prev,
            {
              id,
              role: "assistant",
              content: trimmed || t("common.noAnswerReturned"),
              ts: nowTime(),
            },
          ];
        }

        const idx = prev.length - 1 - revIdx;
        const next = [...prev];
        const id = next[idx].id;

        next[idx] = {
          ...next[idx],
          isThinking: false,
          content: trimmed || t("common.noAnswerReturned"),
          ts: nowTime(),
        };

        lastAppendedAssistantIdRef.current = id;
        return next;
      });
    },
    [setMessagesForCurrentApp, t]
  );

  const callApiRun = useCallback(
    async (text: string, kind: "quick_prompt" | "user_send") => {
      const mode = readCanonicalModeClient();

      console.log("[ui] POST /api/run", { appKey, mode, kind, chars: text.length });

      const res = await fetch("/api/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-ax-mode": mode,
        },
        body: JSON.stringify({
          appKey,
          message: text,
          conversationId,
          userId: "axtrace-demo",
          audience,
          mode,
          promptId: kind === "quick_prompt" ? buildQuickPromptId(appKey, text) : undefined,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Error (${res.status}): ${errText}`);
      }

      const data = (await res.json()) as RunResponse;

      const cid =
        (typeof data.conversationId === "string" || typeof data.conversationId === "number"
          ? data.conversationId
          : undefined) ??
        (typeof data.data?.conversationId === "string" || typeof data.data?.conversationId === "number"
          ? data.data.conversationId
          : undefined);

      if (cid != null) setConversationId(String(cid));

      const outputs = data.outputs ?? data.data?.outputs;

      const primaryChartJsonRaw = typeof outputs?.chart_json === "string" ? outputs.chart_json : "";
      const answerText = extractAnswer(data) || t("common.noAnswerReturned");
      const fallbackChartJsonRaw = primaryChartJsonRaw ? "" : extractChartJsonRawFromAnswer(answerText);
      const chartJsonRaw = primaryChartJsonRaw || fallbackChartJsonRaw;

      setInspectorChartJsonRaw(chartJsonRaw);
      setInspectorCharts(parseChartsFromChartJsonRaw(chartJsonRaw));

      const outputJson = extractOperationalOutputFromRunResponse(data);

      return { answerText, cid: cid != null ? String(cid) : conversationId, mode, outputJson };
    },
    [
      appKey,
      conversationId,
      audience,
      setConversationId,
      setInspectorCharts,
      setInspectorChartJsonRaw,
      t,
    ]
  );

  const sendText = useCallback(
    async (textRaw: string, opts?: { kind?: "quick_prompt" | "user_send"; forceFocus?: boolean }) => {
      if (sendingRef.current) return;

      const text = textRaw.trim();
      if (!text) return;

      if (isWorkspace) {
        setLastExecutedText(text);
        setLastExecutedAt(Date.now());
      }

      const kind = opts?.kind ?? "user_send";

      onTask?.({ appKey, appName, kind, text, ts: nowTime(), conversationId });

      setInput("");
      setRecallIdx(-1);

      setMessagesForCurrentApp((prev) => {
        const userId = makeId();
        const thinkingId = makeId();
        return [
          ...prev,
          { id: userId, role: "user", content: text, ts: nowTime() },
          {
            id: thinkingId,
            role: "assistant",
            content: t("common.thinking"),
            ts: nowTime(),
            isThinking: true,
            startedAt: Date.now(),
          },
        ];
      });

      if (opts?.forceFocus) {
        setUiForCurrentApp(() => ({ nearBottom: true, unread: 0 }));
      }

      setSending(true);

      try {
        const modeNow = readCanonicalModeClient();
        const isClient = typeof window !== "undefined";

        const isSchedulerCopilot = appKey === "scheduler" && uiVariant === "classic";

        const normalizedIntent = isSchedulerCopilot
          ? normalizeSchedulerIntent(text)
          : null;

        const routedIntent =
          isSchedulerCopilot && normalizedIntent
            ? routeSchedulerIntent(normalizedIntent, schedulerSnapRef.current)
            : null;

        // BLOCK non-intent usage
        if (isSchedulerCopilot && !normalizedIntent) {
          replaceLastThinkingWith(
            "Unsupported action. Please use the available actions in Scheduler Copilot."
          );
          return;
        }

        if (routedIntent != null && normalizedIntent) {
          persistSchedulerPendingIntent(normalizedIntent);

          replaceLastThinkingWith(routedIntent);

          onAssistantAnswer?.({
            appKey,
            answer: routedIntent,
            ts: nowTime(),
            conversationId: conversationId || `demo-${appKey}`,
          });

          openSchedulerOperationalMode();
          return;
        }

        if (appDef.type === "demo") {
          const cid = conversationId || `demo-${appKey}`;
          if (!conversationId) setConversationId(cid);

          let answerText = "";
          let chartJsonRaw = "";
          let outputJson: unknown | null = null;

          if (appKey === "asset") {
            answerText = hydrateAssetAgentReportForDemo(text);
            chartJsonRaw = extractChartJsonRawFromAnswer(answerText);
          } else if (appKey === "scheduler") {
            const forceViaApi = readPublicFlag("NEXT_PUBLIC_SCHEDULER_DEMO_VIA_API");

            if (modeNow === "operational" || forceViaApi) {
              const via = await callApiRun(text, kind);

              answerText = via.answerText;
              outputJson = via.outputJson;

              replaceLastThinkingWith(answerText);

              if (via.mode === "operational" && outputJson != null) {
                onOperationalOutputJson?.(appKey, outputJson);
              }

              onAssistantAnswer?.({
                appKey,
                answer: answerText,
                ts: nowTime(),
                conversationId: via.cid,
              });

              return;
            }

            const demo = runSchedulerDemoSafe(text);
            const snap = getSchedulerSnapshotFromDemo(demo);
            if (snap.state) schedulerSnapRef.current = snap;

            const effectiveSnap = schedulerSnapRef.current ?? snap;

            answerText = schedulerConversationAnswer(text, effectiveSnap);

            const outChart =
              demo.outputs && typeof demo.outputs["chart_json"] === "string"
                ? String(demo.outputs["chart_json"])
                : "";

            chartJsonRaw = outChart.trim() ? outChart : extractChartJsonRawFromAnswer(answerText);

            outputJson =
              (demo.outputs ? demo.outputs["output_json"] : null) ??
              (demo.outputs ? demo.outputs["structured_output"] : null) ??
              (isRecord(demo.raw) ? demo.raw : null);

          } else if (appKey === "room_control") {
            const q = text.toLowerCase();

            if (q.includes("today") && q.includes("room")) {
              answerText = t("roomControl.demo.todayRooms");
            } else if (q.includes("attention")) {
              answerText = t("roomControl.demo.attention");
            } else if (q.includes("arrival")) {
              answerText = t("roomControl.demo.arrivals");
            } else if (
              q.includes("invoice") ||
              q.includes("long") ||
              q.includes("short")
            ) {
              answerText = t("roomControl.demo.invoice");
            } else {
              answerText = t("roomControl.demo.default");
            }

            chartJsonRaw = "";
            outputJson = null;

          } else {
            answerText = JSON.stringify(
              {
                mode: "demo",
                title: `${appName} — Demo Mode`,
                summary: "Demo mode is enabled for this app, but no demo handler is configured.",
              },
              null,
              2
            );

            chartJsonRaw = extractChartJsonRawFromAnswer(answerText);
          }

          if (chartJsonRaw) {
            setInspectorChartJsonRaw(chartJsonRaw);
            setInspectorCharts(parseChartsFromChartJsonRaw(chartJsonRaw));
          } else {
            setInspectorChartJsonRaw("");
            setInspectorCharts([]);
          }

          replaceLastThinkingWith(answerText);

          if (modeNow === "operational" && outputJson != null) {
            onOperationalOutputJson?.(appKey, outputJson);
          }

          onAssistantAnswer?.({
            appKey,
            answer: answerText,
            ts: nowTime(),
            conversationId: cid,
          });

          return;
        }

        const { answerText, cid, mode, outputJson } = await callApiRun(text, kind);

        replaceLastThinkingWith(answerText);

        if (mode === "operational" && outputJson != null) {
          onOperationalOutputJson?.(appKey, outputJson);
        }

        onAssistantAnswer?.({
          appKey,
          answer: answerText,
          ts: nowTime(),
          conversationId: cid,
        });
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : t("common.errorOccurred");
        replaceLastThinkingWith(msg);
      } finally {
        setSending(false);
        if (mobileComposerCollapse) setMobileExpanded(false);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    },
    [
      isWorkspace,
      appKey,
      appName,
      conversationId,
      appDef.type,
      uiVariant, // ✅ ADD THIS
      mobileComposerCollapse,
      onTask,
      onAssistantAnswer,
      onOperationalOutputJson,
      setConversationId,
      setInspectorCharts,
      setInspectorChartJsonRaw,
      setMessagesForCurrentApp,
      setUiForCurrentApp,
      replaceLastThinkingWith,
      callApiRun,
      t,
    ]
  );

  useImperativeHandle(
    ref,
    () => ({
      setDraft: (text: string, opts?: { append?: boolean; focus?: boolean }) => {
        const taskText = String(text ?? "");
        setInput((prev) => (opts?.append ? `${prev}${taskText}` : taskText));
        setRecallIdx(-1);

        requestAnimationFrame(() => {
          autoGrow(inputRef.current);
          if (opts?.focus !== false) inputRef.current?.focus();
        });

        if (mobileComposerCollapse) setMobileExpanded(true);
      },

      focus: () => {
        requestAnimationFrame(() => inputRef.current?.focus());
        if (mobileComposerCollapse) setMobileExpanded(true);
      },

      sendText: (text: string) => {
        void sendText(text, { kind: "user_send", forceFocus: true });
      },
    }),
    [mobileComposerCollapse, sendText]
  );

  const messages = useMemo<Msg[]>(() => {
    const stored = messagesByApp[appKey];
    return stored && stored.length ? stored : [welcomeMsg];
  }, [messagesByApp, appKey, welcomeMsg]);

  const prevUserById = useMemo(() => {
    const map: Record<string, string> = {};
    let lastUser = "";
    for (const m of messages) {
      if (m.role === "user") lastUser = m.content;
      map[m.id] = lastUser;
    }
    return map;
  }, [messages]);

  const ui = uiByApp[appKey] ?? { nearBottom: true, unread: 0 };

  useEffect(() => {
    function onInsert(evt: Event) {
      const e = evt as CustomEvent<InsertPromptDetail>;
      const targetApp = e.detail?.appKey;
      const text = String(e.detail?.text ?? "").trim();
      if (!text) return;
      if (targetApp && targetApp !== appKey) return;

      setInput(text);
      setRecallIdx(-1);

      requestAnimationFrame(() => {
        autoGrow(inputRef.current);
        inputRef.current?.focus();
      });

      if (mobileComposerCollapse) setMobileExpanded(true);
    }

    window.addEventListener("axtrace:insertPrompt", onInsert as EventListener);
    return () => window.removeEventListener("axtrace:insertPrompt", onInsert as EventListener);
  }, [appKey, mobileComposerCollapse]);

  useEffect(() => {
    try {
      const p = localStorage.getItem(pinStorageKey(appKey));
      setPinnedTask(typeof p === "string" ? p : "");
    } catch {
      setPinnedTask("");
    }

    setRecallIdx(-1);
    setMobileExpanded(false);
  }, [appKey]);

  useEffect(() => {
    try {
      localStorage.setItem(pinStorageKey(appKey), pinnedTask || "");
    } catch {
      // ignore
    }
  }, [appKey, pinnedTask]);

  function pinTask(textRaw: string) {
    const taskText = textRaw.trim();
    if (!taskText) return;
    setPinnedTask(taskText);
  }

  function unpinTask() {
    setPinnedTask("");
  }

  useEffect(() => {
    if (!transcriptOn) return;
    const el = scrollRef.current;
    if (!el) return;

    const onScroll = (evt: Event) => {
      const target = evt.currentTarget as HTMLDivElement | null;
      if (!target) return;

      const nearBottom = target.scrollHeight - target.scrollTop - target.clientHeight < 96;

      setUiForCurrentApp((s) => ({
        nearBottom,
        unread: nearBottom ? 0 : s.unread,
      }));
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [transcriptOn, setUiForCurrentApp]);

  useEffect(() => {
    if (!transcriptOn) return;
    if (!ui.nearBottom) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, ui.nearBottom, transcriptOn]);

  const lastMsg = messages.length ? messages[messages.length - 1] : null;
  const lastMsgKey = useMemo(() => {
    if (!lastMsg) return "";
    return `${lastMsg.id}:${lastMsg.role}:${lastMsg.isThinking ? "1" : "0"}`;
  }, [lastMsg]);

  const lastMsgRef = useRef<Msg | null>(null);
  useEffect(() => {
    lastMsgRef.current = lastMsg;
  }, [lastMsg]);

  useEffect(() => {
    if (!transcriptOn) return;
    const lm = lastMsgRef.current;
    if (!lm) return;
    if (lm.role !== "assistant") return;
    if (lm.isThinking) return;

    if (!ui.nearBottom) {
      setUiForCurrentApp((s) => ({ ...s, unread: s.unread + 1 }));
    }
  }, [transcriptOn, ui.nearBottom, lastMsgKey, setUiForCurrentApp]);

  const thinkingMsg = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.isThinking && typeof m.startedAt === "number") return m;
    }
    return null;
  }, [messages]);

  useEffect(() => {
    const hasThinking = Boolean(thinkingMsg);
    if (hasThinking && tickTimerRef.current == null) {
      tickTimerRef.current = window.setInterval(() => setTick((x) => x + 1), 1000);
    }
    if (!hasThinking && tickTimerRef.current != null) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
    return () => {
      if (tickTimerRef.current != null) {
        window.clearInterval(tickTimerRef.current);
        tickTimerRef.current = null;
      }
    };
  }, [thinkingMsg]);

  const thinkingSeconds =
    thinkingMsg?.startedAt != null
      ? Math.max(0, Math.floor((Date.now() - thinkingMsg.startedAt) / 1000))
      : 0;

  const headerStatus = thinkingMsg
    ? `${t("common.thinking")} ${thinkingSeconds}s`
    : t("common.ready");

  const onWorkspaceStatusRef = useRef<typeof onWorkspaceStatus>(onWorkspaceStatus);
  useEffect(() => {
    onWorkspaceStatusRef.current = onWorkspaceStatus;
  }, [onWorkspaceStatus]);

  useEffect(() => {
    const fn = onWorkspaceStatusRef.current;
    if (!fn) return;
    fn({
      isThinking: Boolean(thinkingMsg),
      seconds: thinkingSeconds,
      label: headerStatus,
    });
  }, [thinkingMsg, thinkingSeconds, headerStatus]);

  const [, setExecTick] = useState(0);
  const execTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const active = isWorkspace && Boolean(thinkingMsg) && Boolean(lastExecutedAt);
    if (active && execTimerRef.current == null) {
      execTimerRef.current = window.setInterval(() => setExecTick((x) => x + 1), 1000);
    }
    if (!active && execTimerRef.current != null) {
      window.clearInterval(execTimerRef.current);
      execTimerRef.current = null;
    }
    return () => {
      if (execTimerRef.current != null) {
        window.clearInterval(execTimerRef.current);
        execTimerRef.current = null;
      }
    };
  }, [isWorkspace, thinkingMsg, lastExecutedAt]);

  const execSeconds =
    lastExecutedAt != null ? Math.max(0, Math.floor((Date.now() - lastExecutedAt) / 1000)) : 0;

  const showExecStrip = isWorkspace && Boolean(thinkingMsg);

  function scrollToBottomSmooth() {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }

  async function copyToClipboard(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copyTimerRef.current != null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 900);
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setCopiedId(id);
        if (copyTimerRef.current != null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 900);
      } catch {
        // ignore
      }
    }
  }

  const thinkingLine = (
    <span className="inline-flex items-center gap-2">
      <span>{t("common.thinking")}</span>
      <span className="inline-flex gap-1" aria-hidden="true">
        <span className="ax-dot" />
        <span className="ax-dot ax-dot2" />
        <span className="ax-dot ax-dot3" />
      </span>
      <span className="opacity-70 text-xs">{thinkingSeconds}s</span>
    </span>
  );

  const sharedTasksText = useMemo(() => {
    const arr: string[] = [];
    for (const item of sharedTaskLog ?? []) {
      const taskText = String(item?.text ?? "").trim();
      if (taskText && !arr.includes(taskText)) arr.push(taskText);
    }
    return arr;
  }, [sharedTaskLog]);

  const recallList = useMemo(() => {
    const arr: string[] = [];
    if (pinnedTask.trim()) arr.push(pinnedTask.trim());
    for (const taskText of sharedTasksText) {
      if (!arr.includes(taskText)) arr.push(taskText);
    }
    return arr.slice(0, 20);
  }, [pinnedTask, sharedTasksText]);

  useEffect(() => {
    if (!transcriptOn) return;

    let raf = 0;

    const compute = () => {
      const composer = composerRef.current;
      const composerH = composer ? Math.round(composer.getBoundingClientRect().height) : 88;
      setJumpBottom(composerH + 16);
    };

    const schedule = () => {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(compute);
    };

    schedule();

    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("orientationchange", schedule, { passive: true });

    const vv = window.visualViewport;
    if (vv) vv.addEventListener("resize", schedule, { passive: true });

    let ro: ResizeObserver | null = null;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(() => schedule());
      if (composerRef.current) ro.observe(composerRef.current);
    }

    return () => {
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
      if (vv) vv.removeEventListener("resize", schedule);
      if (ro) ro.disconnect();
      window.cancelAnimationFrame(raf);
    };
  }, [transcriptOn]);

  function send() {
    void sendText(input, { kind: "user_send" });
  }

  useEffect(() => {
    if (!setReSummarizeFn) return;
    setReSummarizeFn(async () => undefined);
  }, [setReSummarizeFn]);

  useEffect(() => {
    autoGrow(inputRef.current);
  }, [input]);

  const isSchedulerClassic = appKey === "scheduler" && uiVariant === "classic";

  return (
    <main className={["relative flex min-w-0 flex-col", transcriptOn ? "h-full" : "h-auto"].join(" ")}>
      {transcriptOn ? (
        <>
          {!isWorkspace && !hideClassicHeader ? (
            <div
              className="hidden md:flex h-14 items-center justify-between border-b px-4"
              style={{ borderColor: "var(--ax-border-active)", color: "var(--ax-text)" }}
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{appName}</div>
                <div className="text-xs" style={{ color: "var(--ax-muted)" }}>
                  {t("common.appLabel")}: {appKey} • {headerStatus}
                  {ui.unread > 0 ? ` • ${ui.unread} ${t("common.newLabel")}` : ""}
                </div>
              </div>
            </div>
          ) : null}

          <div
            ref={scrollRef}
            className="flex-1 min-h-0 overflow-y-auto px-3 py-4 md:p-4"
            style={{ WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}
          >
            <div className="mx-auto w-full max-w-[1200px]">
              {isSchedulerClassic ? (
                <SchedulerConversationalRoot
                  appName={appName}
                  lang={lang}
                  messages={messages}
                  schedulerSnap={schedulerSnapRef.current}
                  onRunCommand={(text: string, kind?: "quick_prompt" | "user_send") => {
                    void sendText(text, { kind: kind ?? "user_send", forceFocus: true });
                  }}
                />
              ) : (
                messages.map((m, i) => {
                  const isUser = m.role === "user";
                  const prev = messages[i - 1];
                  const grouped = Boolean(prev && prev.role === m.role && !m.isWelcome);

                  const fadeIn =
                    !isUser && !m.isWelcome && lastAppendedAssistantIdRef.current === m.id
                      ? "animate-[axFadeIn_220ms_ease-out]"
                      : "";

                  const shouldTryHrStructured =
                    appKey === "hr" && !isUser && !m.isThinking && !m.isWelcome;
                  const hrReport = shouldTryHrStructured ? tryParseHrReport(m.content) : null;

                  if (hrReport) {
                    const prevPrompt = prevUserById[m.id] ?? "";

                    if (uiVariant === "classic") {
                      return (
                        <div
                          key={m.id}
                          className={[grouped ? "mt-2" : "mt-4"].join(" ")}
                          style={{ color: "var(--ax-text)" }}
                        >
                          <div className={fadeIn}>
                            <HrChatStructuredView report={hrReport} />
                          </div>
                          <div className="mt-1 text-[11px]" style={{ color: "var(--ax-muted)" }}>
                            {m.ts}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={m.id}
                        className={[grouped ? "mt-2" : "mt-4"].join(" ")}
                        style={{ color: "var(--ax-text)" }}
                      >
                        <div className={fadeIn}>
                          <HrReportView
                            report={hrReport}
                            title={appName}
                            prompt={prevPrompt}
                            variant="conversation"
                          />
                        </div>
                        <div className="mt-1 text-[11px]" style={{ color: "var(--ax-muted)" }}>
                          {m.ts}
                        </div>
                      </div>
                    );
                  }

                  const shouldTryAssetCard =
                    appKey === "asset" &&
                    uiVariant === "classic" &&
                    !isUser &&
                    !m.isThinking &&
                    !m.isWelcome;

                  const assetPayload = shouldTryAssetCard ? tryParseAssetDemoPayload(m.content) : null;

                  if (assetPayload) {
                    const title = assetPayload.title ?? t("common.assetInsight");
                    const summary = assetPayload.summary ?? "";
                    const score =
                      typeof assetPayload.tcgi_score === "number"
                        ? Math.round(assetPayload.tcgi_score)
                        : null;
                    const label = assetPayload.confidence_label ?? t("common.confidence");

                    return (
                      <div
                        key={m.id}
                        className={[grouped ? "mt-2" : "mt-4"].join(" ")}
                        style={{ color: "var(--ax-text)" }}
                      >
                        <div
                          className={["relative rounded-2xl border p-4", fadeIn].join(" ")}
                          style={{
                            borderColor: "var(--ax-border-active)",
                            background: "var(--ax-panel)",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => void copyToClipboard(m.content, m.id)}
                            className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-md opacity-70 hover:opacity-100"
                            aria-label={t("common.copyJson")}
                            title={t("common.copyJson")}
                          >
                            {copiedId === m.id ? <Check size={16} /> : <Copy size={16} />}
                          </button>

                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-semibold truncate">{title}</div>
                              {summary ? (
                                <div className="text-xs mt-1 opacity-80 leading-relaxed">{summary}</div>
                              ) : null}
                            </div>

                            <div className="shrink-0 text-right">
                              {score != null ? <div className="text-xs opacity-70">TCGI</div> : null}
                              {score != null ? (
                                <div className="text-lg font-semibold leading-none">{score}</div>
                              ) : (
                                <div className="text-xs opacity-70">{label}</div>
                              )}
                              {score != null ? (
                                <div className="text-[11px] mt-1 opacity-70">{label}</div>
                              ) : null}
                            </div>
                          </div>

                          {assetPayload.highlights?.length ? (
                            <div className="mt-3">
                              <div className="text-xs font-semibold opacity-80 mb-1">
                                {t("common.keyFindings")}
                              </div>
                              <ul className="text-xs list-disc pl-5 space-y-1 opacity-90">
                                {assetPayload.highlights.map((h) => (
                                  <li key={h}>{h}</li>
                                ))}
                              </ul>
                            </div>
                          ) : null}

                          {assetPayload.recommendations?.length ? (
                            <div className="mt-3">
                              <div className="text-xs font-semibold opacity-80 mb-1">
                                {t("common.recommendedActions")}
                              </div>
                              <ul className="text-xs list-disc pl-5 space-y-1 opacity-90">
                                {assetPayload.recommendations.map((r) => (
                                  <li key={r}>{r}</li>
                                ))}
                              </ul>
                            </div>
                          ) : null}
                        </div>

                        <div className="mt-1 text-[11px]" style={{ color: "var(--ax-muted)" }}>
                          {m.ts}
                        </div>
                      </div>
                    );
                  }

                  const bubbleBg = isUser ? "var(--ax-panel-2)" : "var(--ax-panel)";

                  return (
                    <div
                      key={m.id}
                      className={[isUser ? "text-right" : "text-left", grouped ? "mt-1" : "mt-4"].join(" ")}
                    >
                      <div
                        className={[
                          "inline-block max-w-[92vw]",
                          isUser ? "md:max-w-[720px]" : "md:max-w-[1100px]",
                        ].join(" ")}
                      >
                        <div
                          className={["relative rounded-2xl border px-4 py-3 text-sm", fadeIn].join(" ")}
                          style={{
                            borderColor: "var(--ax-border-active)",
                            background: bubbleBg,
                            color: "var(--ax-text)",
                          }}
                        >
                          {!isUser && !m.isThinking && !m.isWelcome ? (
                            <button
                              type="button"
                              onClick={() => void copyToClipboard(m.content, m.id)}
                              className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-md opacity-70 hover:opacity-100"
                              aria-label={t("common.copyMessage")}
                              title={t("common.copy")}
                            >
                              {copiedId === m.id ? <Check size={16} /> : <Copy size={16} />}
                            </button>
                          ) : null}

                          {m.isWelcome ? <WelcomeHeader title={m.welcomeTitle ?? appName} /> : null}

                          {m.isThinking ? (
                            thinkingLine
                          ) : (
                            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                              {m.content}
                            </ReactMarkdown>
                          )}
                        </div>

                        <div className="mt-1 text-[11px]" style={{ color: "var(--ax-muted)" }}>
                          {m.ts}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {!ui.nearBottom ? (
            <button
              type="button"
              onClick={() => {
                scrollToBottomSmooth();
                setUiForCurrentApp(() => ({ nearBottom: true, unread: 0 }));
              }}
              className="absolute z-50 left-1/2 -translate-x-1/2"
              style={{ bottom: `calc(env(safe-area-inset-bottom, 0px) + ${jumpBottom}px)` }}
            >
              <div
                className="rounded-full px-4 py-2 text-xs shadow-lg border"
                style={{
                  background: "var(--ax-panel)",
                  color: "var(--ax-text)",
                  borderColor: "var(--ax-border-active)",
                }}
              >
                {t("common.jumpToLatest")}{ui.unread > 0 ? ` • ${ui.unread}` : ""}
              </div>
            </button>
          ) : null}
        </>
      ) : null}

      <UnifiedComposer
        ref={composerRef}
        appKey={appKey}
        mobileWorkspaceCollapse={mobileComposerCollapse}
        mobileExpanded={mobileExpanded}
        setMobileExpanded={setMobileExpanded}
        showExecStrip={showExecStrip}
        execSeconds={execSeconds}
        lastExecutedText={lastExecutedText}
        headerStatus={headerStatus}
        pinnedTask={pinnedTask}
        sharedTaskLog={sharedTaskLog}
        onRunTask={(text: string, kind?: "quick_prompt" | "user_send") =>
          void sendText(text, { kind: kind ?? "user_send", forceFocus: true })
        }
        onPinTask={pinTask}
        onUnpinTask={unpinTask}
        quickPrompts={quickPrompts}
        onRunQuickPrompt={(text: string) => void sendText(text, { kind: "quick_prompt", forceFocus: true })}
        inputRef={inputRef}
        value={input}
        onChangeValue={(v: string) => {
          setInput(v);
          setRecallIdx(-1);
        }}
        onFocusInput={() => {
          if (mobileComposerCollapse) setMobileExpanded(true);
          requestAnimationFrame(() => inputRef.current?.focus());
        }}
        onInputAutoGrow={(el: HTMLTextAreaElement) => autoGrow(el)}
        onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
          if (e.key === "ArrowUp") {
            const el = e.currentTarget;
            const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
            const emptyOrSingleLine = !el.value.includes("\n");
            if (atStart && emptyOrSingleLine && recallList.length > 0) {
              e.preventDefault();
              setRecallIdx((prevIdx) => {
                const nextIdx = Math.min(prevIdx + 1, recallList.length - 1);
                const recalled = recallList[nextIdx] ?? "";
                setInput(recalled);
                requestAnimationFrame(() => {
                  autoGrow(inputRef.current);
                  inputRef.current?.setSelectionRange(0, 0);
                });
                return nextIdx;
              });
              return;
            }
          }

          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void sendText(input, { kind: "user_send" });
          }
        }}
        placeholder={t("common.executeTaskPlaceholder")}
        sending={sending}
        onSend={send}
        showHelper={true}
        helperText={t("common.sendHelperText")}
        showPinnedAndShared={isWorkspace}
        showQuickPrompts={quickPrompts.length > 0}
      />

      <style jsx global>{`
        @keyframes axFadeIn {
          from {
            opacity: 0;
            transform: translateY(2px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .ax-dot {
          width: 4px;
          height: 4px;
          border-radius: 999px;
          display: inline-block;
          background: currentColor;
          opacity: 0.35;
          animation: axDot 1.1s infinite ease-in-out;
        }
        .ax-dot2 {
          animation-delay: 0.15s;
        }
        .ax-dot3 {
          animation-delay: 0.3s;
        }
        @keyframes axDot {
          0%,
          100% {
            transform: translateY(0);
            opacity: 0.35;
          }
          50% {
            transform: translateY(-2px);
            opacity: 0.9;
          }
        }
      `}</style>
    </main>
  );
});

export default ChatPanel;