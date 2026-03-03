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
import type { ChartSpec } from "./ChartBlock";
import { DEFAULT_WELCOME, WELCOME_BY_APP } from "./welcomeConfig";
import WelcomeHeader from "./WelcomeHeader";
import type { AudienceMode } from "./InspectorPanel";

import UnifiedComposer from "./UnifiedComposer";

import { tryParseHrReport } from "@/components/hr/adapters/tryParseHrReport";
import HrReportView from "@/components/hr/HrReportView";
import HrChatStructuredView from "@/components/hr/HrChatStructuredView";

import { hydrateAssetAgentReportForDemo } from "@/components/tracey/adapters/hydrateAssetAgentReportForDemo";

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

  // ✅ Operational structured outputs (Dify / tools)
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
};

type UiState = { nearBottom: boolean; unread: number };

export type SharedTaskLogItem = {
  text: string;
  kind?: "quick_prompt" | "user_send";
};

type Props = {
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
   ✅ Canonical mode sender for /api/run (fixes server defaulting to operational)
   Priority:
     1) URL ?mode= (accepts conversational alias)
     2) localStorage ax_mode (InteractionModeSwitch)
     3) default operational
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
  // 1) URL param (highest priority)
  try {
    const sp = new URLSearchParams(window.location.search);
    const m = toCanonicalMode(sp.get("mode"));
    if (m) return m;
  } catch {
    // ignore
  }

  // 2) localStorage (InteractionModeSwitch uses ax_mode)
  try {
    const m = toCanonicalMode(localStorage.getItem("ax_mode"));
    if (m) return m;
  } catch {
    // ignore
  }

  return "operational";
}

/* =========================================================
   Quick Prompt deterministic promptId (for cache key)
   - Stable across refresh, devices, sessions
   - Only used for kind === "quick_prompt"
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
  // ✅ keep it short + stable
  return `QP#${appKey}#${fnv1a32(norm)}`;
}

/* =========================================================
   Welcome
   ========================================================= */

function buildWelcome(appKey: AppKey, appName: string) {
  const cfg = { ...DEFAULT_WELCOME, ...(WELCOME_BY_APP[appKey] ?? {}) };
  const md = [
    cfg.tagline ? `> ${cfg.tagline}` : "",
    "",
    ...(cfg.bullets ?? []).map((b) => `- ${b}`),
    cfg.cta ? `\n**Tip:** ${cfg.cta.replace(/^Tip:\s*/i, "")}` : "",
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
   Small helpers (no any)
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

/* =========================================================
   Answer extraction (Operational-safe)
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
   Asset demo payload (for classic conversation card)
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

/* =========================================================
   Component
   ========================================================= */

const ChatPanel = forwardRef<ChatPanelHandle, Props>(function ChatPanel(
  {
    appKey,
    appName,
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
  },
  ref
) {
  const isWorkspace = uiVariant === "workspace";

  /**
   * Transcript rules:
   * - Classic: ALWAYS ON
   * - Workspace: default OFF, only ON if showTranscript === true
   */
  const transcriptOn = isWorkspace ? showTranscript === true : true;

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const [messagesByApp, setMessagesByApp] = useState<Record<string, Msg[]>>({});
  const [uiByApp, setUiByApp] = useState<Record<string, UiState>>({});
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // ✅ Mobile detection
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

  // ✅ Mobile composer expansion (NOW for BOTH modes)
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const mobileComposerCollapse = isMobile; // ✅ key change: was workspace-only

  // Thinking ticker
  const [, setTick] = useState(0);
  const tickTimerRef = useRef<number | null>(null);

  const lastAppendedAssistantIdRef = useRef<string | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [jumpBottom, setJumpBottom] = useState<number>(96);

  // Workspace execution strip data
  const [lastExecutedText, setLastExecutedText] = useState<string>("");
  const [lastExecutedAt, setLastExecutedAt] = useState<number | null>(null);

  const [pinnedTask, setPinnedTask] = useState<string>("");
  const [, setRecallIdx] = useState<number>(-1); // setter used (ArrowUp recall)

  const appDef = useMemo(() => getAppDef(appKey), [appKey]);
  const quickPrompts: readonly string[] = appDef.prompts ?? [];

  const welcomeMsg = useMemo<Msg>(() => {
    const w = buildWelcome(appKey, appName);
    return {
      id: `welcome-${appKey}`,
      role: "assistant",
      content: w.content,
      ts: nowTime(),
      isWelcome: true,
      welcomeTitle: w.title,
    };
  }, [appKey, appName]);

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

  // ✅ Imperative composer API
  useImperativeHandle(
    ref,
    () => ({
      setDraft: (text: string, opts?: { append?: boolean; focus?: boolean }) => {
        const t = String(text ?? "");
        setInput((prev) => (opts?.append ? `${prev}${t}` : t));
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
    }),
    [mobileComposerCollapse]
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

  // Inspector insert prompt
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
    return () =>
      window.removeEventListener("axtrace:insertPrompt", onInsert as EventListener);
  }, [appKey, mobileComposerCollapse]);

  // Load pin per app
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

  // Persist pin
  useEffect(() => {
    try {
      localStorage.setItem(pinStorageKey(appKey), pinnedTask || "");
    } catch {
      // ignore
    }
  }, [appKey, pinnedTask]);

  function pinTask(textRaw: string) {
    const t = textRaw.trim();
    if (!t) return;
    setPinnedTask(t);
  }
  function unpinTask() {
    setPinnedTask("");
  }

  // Scroll listener
  useEffect(() => {
    if (!transcriptOn) return;
    const el = scrollRef.current;
    if (!el) return;

    const onScroll = (evt: Event) => {
      const target = evt.currentTarget as HTMLDivElement | null;
      if (!target) return;

      const nearBottom =
        target.scrollHeight - target.scrollTop - target.clientHeight < 96;

      setUiForCurrentApp((s) => ({
        nearBottom,
        unread: nearBottom ? 0 : s.unread,
      }));
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [transcriptOn, setUiForCurrentApp]);

  // Auto-scroll near bottom
  useEffect(() => {
    if (!transcriptOn) return;
    if (!ui.nearBottom) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, ui.nearBottom, transcriptOn]);

  // Unread counter (stable key)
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

  // Thinking ticker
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

  const headerStatus = thinkingMsg ? `Thinking… ${thinkingSeconds}s` : "Ready";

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

  // Workspace exec strip timer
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
    lastExecutedAt != null
      ? Math.max(0, Math.floor((Date.now() - lastExecutedAt) / 1000))
      : 0;

  const showExecStrip = isWorkspace && Boolean(thinkingMsg);

  function scrollToBottomSmooth() {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }

  function replaceLastThinkingWith(answer: string) {
    const trimmed = answer?.trim?.() ? answer.trim() : "";
    setMessagesForCurrentApp((prev) => {
      const revIdx = [...prev].reverse().findIndex((m) => m.isThinking);
      if (revIdx === -1) {
        const id = makeId();
        lastAppendedAssistantIdRef.current = id;
        return [
          ...prev,
          { id, role: "assistant", content: trimmed || "No answer returned.", ts: nowTime() },
        ];
      }
      const idx = prev.length - 1 - revIdx;
      const next = [...prev];
      const id = next[idx].id;
      next[idx] = {
        ...next[idx],
        isThinking: false,
        content: trimmed || "No answer returned.",
        ts: nowTime(),
      };
      lastAppendedAssistantIdRef.current = id;
      return next;
    });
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
      <span>Thinking</span>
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
      const t = String(item?.text ?? "").trim();
      if (t && !arr.includes(t)) arr.push(t);
    }
    return arr;
  }, [sharedTaskLog]);

  const recallList = useMemo(() => {
    const arr: string[] = [];
    if (pinnedTask.trim()) arr.push(pinnedTask.trim());
    for (const t of sharedTasksText) {
      if (!arr.includes(t)) arr.push(t);
    }
    return arr.slice(0, 20);
  }, [pinnedTask, sharedTasksText]);

  // Jump-to-latest positioning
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

  async function sendText(
    textRaw: string,
    opts?: { kind?: "quick_prompt" | "user_send"; forceFocus?: boolean }
  ) {
    if (sending) return;
    const text = textRaw.trim();
    if (!text) return;

    // workspace exec strip only in workspace
    if (isWorkspace) {
      setLastExecutedText(text);
      setLastExecutedAt(Date.now());
      setExecTick((x) => x + 1);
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
          content: "Thinking…",
          ts: nowTime(),
          isThinking: true,
          startedAt: Date.now(),
        },
      ];
    });

    if (opts?.forceFocus) {
      if (transcriptOn) requestAnimationFrame(() => scrollToBottomSmooth());
      setUiForCurrentApp(() => ({ nearBottom: true, unread: 0 }));
    }

    setSending(true);

    try {
      // DEMO MODE
      if (appDef.type === "demo") {
        const cid = conversationId || `demo-${appKey}`;
        if (!conversationId) setConversationId(cid);

        let answerText = "";
        if (appKey === "asset") {
          answerText = hydrateAssetAgentReportForDemo(text);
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
        }

        const chartJsonRaw = extractChartJsonRawFromAnswer(answerText);
        setInspectorChartJsonRaw(chartJsonRaw);
        setInspectorCharts(parseChartsFromChartJsonRaw(chartJsonRaw));

        replaceLastThinkingWith(answerText);

        onAssistantAnswer?.({
          appKey,
          answer: answerText,
          ts: nowTime(),
          conversationId: cid,
        });

        if (transcriptOn) {
          requestAnimationFrame(() => {
            if (ui.nearBottom) scrollToBottomSmooth();
          });
        }
        return;
      }

      // LIVE MODE
      const mode = readCanonicalModeClient();

      const res = await fetch("/api/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-ax-mode": mode, // ✅ helps server + logs
        },
        body: JSON.stringify({
          appKey,
          message: text,
          conversationId,
          userId: "axtrace-demo", // ✅ keep as requested
          audience,

          // ✅ canonical mode always sent
          mode,

          // ✅ HR quick prompt caching: provide stable promptId (only for quick prompts)
          promptId: kind === "quick_prompt" ? buildQuickPromptId(appKey, text) : undefined,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        replaceLastThinkingWith(`Error (${res.status}): ${errText}`);
        return;
      }

      const data = (await res.json()) as RunResponse;

      const cid =
        (typeof data.conversationId === "string" || typeof data.conversationId === "number"
          ? data.conversationId
          : undefined) ??
        (typeof data.data?.conversationId === "string" ||
        typeof data.data?.conversationId === "number"
          ? data.data.conversationId
          : undefined);

      if (cid != null) setConversationId(String(cid));

      const outputs = data.outputs ?? data.data?.outputs;

      // Charts: prefer outputs.chart_json; fallback to embedded "chart_json" in answer payload
      const primaryChartJsonRaw = typeof outputs?.chart_json === "string" ? outputs.chart_json : "";
      const answerText = extractAnswer(data) || "No answer returned.";
      const fallbackChartJsonRaw = primaryChartJsonRaw
        ? ""
        : extractChartJsonRawFromAnswer(answerText);
      const chartJsonRaw = primaryChartJsonRaw || fallbackChartJsonRaw;

      setInspectorChartJsonRaw(chartJsonRaw);
      setInspectorCharts(parseChartsFromChartJsonRaw(chartJsonRaw));

      replaceLastThinkingWith(answerText);

      onAssistantAnswer?.({
        appKey,
        answer: answerText,
        ts: nowTime(),
        conversationId: cid != null ? String(cid) : conversationId,
      });

      if (transcriptOn) {
        requestAnimationFrame(() => {
          if (ui.nearBottom) scrollToBottomSmooth();
        });
      }
    } catch {
      replaceLastThinkingWith("Error occurred.");
    } finally {
      setSending(false);

      // ✅ collapse sheet after submit (NOW both modes on mobile)
      if (mobileComposerCollapse) setMobileExpanded(false);

      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }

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
                  App: {appKey} • {headerStatus}
                  {ui.unread > 0 ? ` • ${ui.unread} new` : ""}
                </div>
              </div>
            </div>
          ) : null}

          <div
            ref={scrollRef}
            className="flex-1 min-h-0 overflow-y-auto px-3 py-4 md:p-4"
            style={{ WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}
          >
            <div className="mx-auto w-full max-w-3xl">
              {messages.map((m, i) => {
                const isUser = m.role === "user";
                const prev = messages[i - 1];
                const grouped = Boolean(prev && prev.role === m.role && !m.isWelcome);

                const fadeIn =
                  !isUser && !m.isWelcome && lastAppendedAssistantIdRef.current === m.id
                    ? "animate-[axFadeIn_220ms_ease-out]"
                    : "";

                // ✅ HR structured render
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

                // ✅ Asset Agent: render parsed JSON card (classic conversation)
                const shouldTryAssetCard =
                  appKey === "asset" &&
                  uiVariant === "classic" &&
                  !isUser &&
                  !m.isThinking &&
                  !m.isWelcome;

                const assetPayload = shouldTryAssetCard ? tryParseAssetDemoPayload(m.content) : null;

                if (assetPayload) {
                  const title = assetPayload.title ?? "Asset Insight";
                  const summary = assetPayload.summary ?? "";
                  const score =
                    typeof assetPayload.tcgi_score === "number"
                      ? Math.round(assetPayload.tcgi_score)
                      : null;
                  const label = assetPayload.confidence_label ?? "Confidence";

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
                          aria-label="Copy JSON"
                          title="Copy JSON"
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
                            <div className="text-xs font-semibold opacity-80 mb-1">Key findings</div>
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
                              Recommended actions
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
                    className={[
                      isUser ? "text-right" : "text-left",
                      grouped ? "mt-1" : "mt-4",
                    ].join(" ")}
                  >
                    <div className="inline-block max-w-[92vw] md:max-w-[720px]">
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
                            aria-label="Copy message"
                            title="Copy"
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
              })}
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
                Jump to latest{ui.unread > 0 ? ` • ${ui.unread}` : ""}
              </div>
            </button>
          ) : null}
        </>
      ) : null}

      {/* ✅ Unified Composer (always) */}
      <UnifiedComposer
        ref={composerRef}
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
        onRunQuickPrompt={(text: string) =>
          void sendText(text, { kind: "quick_prompt", forceFocus: true })
        }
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
        placeholder={"Execute task…"}
        sending={sending}
        onSend={send}
        showHelper={true}
        helperText={"Enter to send • Shift+Enter newline • ↑ recalls last task"}
        showPinnedAndShared={isWorkspace}
        showQuickPrompts={true}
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