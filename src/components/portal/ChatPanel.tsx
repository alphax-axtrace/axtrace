/* ======================================================================
   src/components/portal/ChatPanel.tsx
   (Workspace execution-only mode + Task Log chips + Pin + Clear + ↑ recall)
   + ✅ Mobile Workspace Composer Collapse (bottom-sheet)
   + ✅ HR Agent: Option B conversational render (no raw JSON in chat)
   + ✅ Shared Task Log via props (conversation + operational consistent)
   + ✅ Imperative composer API (Inspector click -> insert text)
   Backward compatible:
   - Classic unchanged (except HR assistant messages render as HrReportView)
   - Desktop unchanged
   - Workspace mobile: chips/prompts collapse by default, expand on focus/tap
   ====================================================================== */

"use client";

import React, {
  forwardRef,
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

// ✅ HR Option B renderer
import { tryParseHrReport } from "@/components/hr/adapters/tryParseHrReport";
import HrReportView from "@/components/hr/HrReportView";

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
  [k: string]: unknown;
};

type RunResponse = {
  answer?: string;
  message?: string;
  conversationId?: string | number;
  outputs?: Outputs;
  data?: {
    answer?: string;
    message?: string;
    conversationId?: string | number;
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
  label: string; // "Thinking… 12s" | "Ready"
};

// ✅ Expose composer control (Inspector click -> insert text)
export type ChatPanelHandle = {
  setDraft: (text: string, opts?: { append?: boolean; focus?: boolean }) => void;
  focus: () => void;
};

function nowTime(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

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

function extractAnswer(data: RunResponse): string {
  return (
    (typeof data.answer === "string" ? data.answer : "") ||
    (typeof data.data?.answer === "string" ? data.data.answer : "") ||
    (typeof data.outputs?.text === "string" ? data.outputs.text : "") ||
    (typeof data.outputs?.result === "string" ? data.outputs.result : "") ||
    (typeof data.data?.outputs?.text === "string" ? data.data.outputs.text : "") ||
    (typeof data.data?.outputs?.result === "string" ? data.data.outputs.result : "") ||
    (typeof data.message === "string" ? data.message : "") ||
    (typeof data.data?.message === "string" ? data.data.message : "") ||
    ""
  );
}

function makeId(): string {
  try {
    const c = globalThis.crypto as Crypto | undefined;
    if (c && "randomUUID" in c && typeof c.randomUUID === "function") {
      return c.randomUUID();
    }
  } catch {}
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function autoGrow(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "0px";
  const next = Math.min(el.scrollHeight, 160);
  el.style.height = `${Math.max(44, next)}px`;
}

type UiState = { nearBottom: boolean; unread: number };

function pinStorageKey(appKey: AppKey) {
  return `axtrace:taskpin:${appKey}`;
}

// ✅ Shared task log shape (from session store)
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

  // ✅ NEW
  hideClassicHeader?: boolean;

  // ✅ NEW: one shared task log source for both modes (from PortalSessionStore.tasks)
  sharedTaskLog?: SharedTaskLogItem[];
};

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
   * ✅ Transcript rules:
   * - Classic: ALWAYS ON (cannot be turned off by props)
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

  // ✅ Mobile detection (Tailwind md breakpoint)
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const apply = () => setIsMobile(mq.matches);
    apply();

    // Safari fallback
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

  // ✅ Mobile composer expansion (workspace only)
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const mobileWorkspaceCollapse = isWorkspace && isMobile;

  // Thinking ticker
  const [tick, setTick] = useState(0);
  const tickTimerRef = useRef<number | null>(null);

  const lastAppendedAssistantIdRef = useRef<string | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [jumpBottom, setJumpBottom] = useState<number>(96);

  // ✅ Workspace execution strip data
  const [lastExecutedText, setLastExecutedText] = useState<string>("");
  const [lastExecutedAt, setLastExecutedAt] = useState<number | null>(null);

  // ✅ pinned task (keep persisted; this is UI preference)
  const [pinnedTask, setPinnedTask] = useState<string>("");

  // ↑ recall index
  const [recallIdx, setRecallIdx] = useState<number>(-1);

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
        if (mobileWorkspaceCollapse) setMobileExpanded(true);
      },
      focus: () => {
        requestAnimationFrame(() => inputRef.current?.focus());
        if (mobileWorkspaceCollapse) setMobileExpanded(true);
      },
    }),
    [mobileWorkspaceCollapse]
  );

  // Load persisted pin per app
  useEffect(() => {
    try {
      const p = localStorage.getItem(pinStorageKey(appKey));
      setPinnedTask(typeof p === "string" ? p : "");
    } catch {
      setPinnedTask("");
    }

    setRecallIdx(-1);
    // ✅ collapse mobile sheet when switching apps
    setMobileExpanded(false);
  }, [appKey]);

  // Persist pin
  useEffect(() => {
    try {
      localStorage.setItem(pinStorageKey(appKey), pinnedTask || "");
    } catch {}
  }, [appKey, pinnedTask]);

  function pinTask(textRaw: string) {
    const t = textRaw.trim();
    if (!t) return;
    setPinnedTask(t);
  }

  function unpinTask() {
    setPinnedTask("");
  }

  const appDef = useMemo(() => getAppDef(appKey), [appKey]);
  const quickPrompts = appDef.prompts ?? [];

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

  const messages = useMemo<Msg[]>(() => {
    const stored = messagesByApp[appKey];
    return stored && stored.length ? stored : [welcomeMsg];
  }, [messagesByApp, appKey, welcomeMsg]);

  // ✅ Map each message id -> nearest previous user prompt (for HR report view prompt)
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

  function setUiForCurrentApp(updater: (prev: UiState) => UiState) {
    setUiByApp((prev) => {
      const current = prev[appKey] ?? { nearBottom: true, unread: 0 };
      return { ...prev, [appKey]: updater(current) };
    });
  }

  function setMessagesForCurrentApp(updater: (prev: Msg[]) => Msg[]) {
    setMessagesByApp((prev) => {
      const current = prev[appKey] ?? [];
      const base = current.length ? current : [welcomeMsg];
      return { ...prev, [appKey]: updater(base) };
    });
  }

  // Scroll listener (only if transcript)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appKey, transcriptOn]);

  // Auto-scroll only if transcript + near bottom
  useEffect(() => {
    if (!transcriptOn) return;
    if (!ui.nearBottom) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, ui.nearBottom, appKey, transcriptOn]);

  // Unread counter
  useEffect(() => {
    if (!transcriptOn) return;
    const last = messages[messages.length - 1];
    if (!last) return;
    if (last.role !== "assistant") return;
    if (last.isThinking) return;
    if (!ui.nearBottom) {
      setUiForCurrentApp((s) => ({ ...s, unread: s.unread + 1 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, transcriptOn]);

  // Thinking ticker (works even when transcript hidden)
  const thinkingMsg = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.isThinking && typeof m.startedAt === "number") return m;
    }
    return null;
  }, [messages]);

  const thinkingSeconds = useMemo(() => {
    if (!thinkingMsg?.startedAt) return 0;
    return Math.max(0, Math.floor((Date.now() - thinkingMsg.startedAt) / 1000));
  }, [thinkingMsg, tick]);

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

  const headerStatus = useMemo(() => {
    if (thinkingMsg) return `Thinking… ${thinkingSeconds}s`;
    return "Ready";
  }, [thinkingMsg, thinkingSeconds]);

  // ✅ push status up to Workspace header (stable ref)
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

  // ✅ Workspace exec strip timer tick (independent from thinking ticker)
  const [execTick, setExecTick] = useState(0);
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

  const execSeconds = useMemo(() => {
    if (!lastExecutedAt) return 0;
    return Math.max(0, Math.floor((Date.now() - lastExecutedAt) / 1000));
  }, [lastExecutedAt, execTick]);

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
          {
            id,
            role: "assistant",
            content: trimmed || "No answer returned.",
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
      } catch {}
    }
  }

  async function sendText(
    textRaw: string,
    opts?: { kind?: "quick_prompt" | "user_send"; forceFocus?: boolean }
  ) {
    if (sending) return;
    const text = textRaw.trim();
    if (!text) return;

    // ✅ workspace strip
    if (isWorkspace) {
      setLastExecutedText(text);
      setLastExecutedAt(Date.now());
      setExecTick((x) => x + 1);
    }

    const kind = opts?.kind ?? "user_send";

    // ✅ emit task event (AppShell writes to shared session store)
    onTask?.({
      appKey,
      appName,
      kind,
      text,
      ts: nowTime(),
      conversationId,
    });

    setInput("");
    setRecallIdx(-1);

    // keep internal messages for thinking ticker + answer extraction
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
      setUiForCurrentApp((_s) => ({ nearBottom: true, unread: 0 }));
    }

    setSending(true);

    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appKey,
          message: text,
          conversationId,
          userId: "axtrace-mvp-user",
          audience,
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
      const chartJsonRaw = typeof outputs?.chart_json === "string" ? outputs.chart_json : "";
      setInspectorChartJsonRaw(chartJsonRaw);

      let charts: ChartSpec[] = [];
      if (chartJsonRaw.trim()) {
        try {
          const parsed = JSON.parse(chartJsonRaw) as { charts?: ChartSpec[] };
          if (Array.isArray(parsed?.charts)) charts = parsed.charts;
        } catch {
          charts = [];
        }
      }
      setInspectorCharts(charts);

      const answerText = extractAnswer(data) || "No answer returned.";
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

      // ✅ collapse sheet after submit (workspace mobile only)
      if (mobileWorkspaceCollapse) setMobileExpanded(false);

      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }

  function send() {
    void sendText(input, { kind: "user_send" });
  }

  useEffect(() => {
    if (!setReSummarizeFn) return;
    setReSummarizeFn(async (_next: AudienceMode) => undefined);
  }, [setReSummarizeFn]);

  useEffect(() => {
    autoGrow(inputRef.current);
  }, [input]);

  // Jump-to-latest positioning only when transcript is ON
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
  }, [appKey, messages.length, transcriptOn]);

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

  // ✅ Shared recall list:
  // pin first, then shared task log items (dedup)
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

  return (
    <main className={["relative flex min-w-0 flex-col", transcriptOn ? "h-full" : "h-auto"].join(" ")}>
      {/* ✅ Only render transcript UI when transcriptOn=true */}
      {transcriptOn ? (
        <>
          {/* Desktop header (classic) */}
          {!isWorkspace && !hideClassicHeader ? (
            <div
              className="hidden md:flex h-14 items-center justify-between border-b px-4"
              style={{
                borderColor: "var(--ax-border-active)",
                color: "var(--ax-text)",
              }}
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
            style={{
              WebkitOverflowScrolling: "touch",
              overscrollBehavior: "contain",
            }}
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

                // ✅ HR Option B: render assistant JSON as HrReportView in conversational mode
                const shouldTryHrCard =
                  appKey === "hr" &&
                  uiVariant === "classic" &&
                  !isUser &&
                  !m.isThinking &&
                  !m.isWelcome;

                const hrReport = shouldTryHrCard ? tryParseHrReport(m.content) : null;
                const renderHrCard = Boolean(hrReport);

                const bubbleBg = isUser ? "var(--ax-panel-2)" : "var(--ax-panel)";

                if (renderHrCard && hrReport) {
                  const prevPrompt = prevUserById[m.id] ?? "";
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

                return (
                  <div
                    key={m.id}
                    className={[isUser ? "text-right" : "text-left", grouped ? "mt-1" : "mt-4"].join(
                      " "
                    )}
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

          {/* Jump-to-latest */}
          {!ui.nearBottom ? (
            <button
              type="button"
              onClick={() => {
                scrollToBottomSmooth();
                setUiForCurrentApp((_s) => ({ nearBottom: true, unread: 0 }));
              }}
              className="absolute z-50 left-1/2 -translate-x-1/2"
              style={{
                bottom: `calc(env(safe-area-inset-bottom, 0px) + ${jumpBottom}px)`,
              }}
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

      {/* ✅ Mobile sheet backdrop (workspace mobile only) */}
      {mobileWorkspaceCollapse && mobileExpanded ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/30"
          onClick={() => setMobileExpanded(false)}
          aria-label="Close composer"
        />
      ) : null}

      {/* Composer (always) */}
      <div
        ref={composerRef}
        className={[
          "border-t px-3 pt-3",
          mobileWorkspaceCollapse && mobileExpanded
            ? "fixed left-0 right-0 bottom-0 z-50 rounded-t-2xl shadow-2xl"
            : "",
        ].join(" ")}
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-bg)",
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)",
        }}
      >
        {/* ✅ Mobile sheet handle + expand/collapse (workspace mobile only) */}
        {mobileWorkspaceCollapse ? (
          <div className="mx-auto mb-2 flex w-full max-w-3xl items-center justify-between">
            <div
              className="mx-auto h-1.5 w-12 rounded-full"
              style={{ background: "var(--ax-border-active)" }}
            />
            {!mobileExpanded ? (
              <button
                type="button"
                className="ml-auto text-xs px-3 py-1 rounded-full border"
                style={{
                  borderColor: "var(--ax-border-active)",
                  color: "var(--ax-muted)",
                  background: "var(--ax-panel)",
                }}
                onClick={() => setMobileExpanded(true)}
              >
                Expand
              </button>
            ) : (
              <button
                type="button"
                className="ml-auto text-xs px-3 py-1 rounded-full border"
                style={{
                  borderColor: "var(--ax-border-active)",
                  color: "var(--ax-muted)",
                  background: "var(--ax-panel)",
                }}
                onClick={() => setMobileExpanded(false)}
              >
                Collapse
              </button>
            )}
          </div>
        ) : null}

        {/* ✅ Workspace execution strip */}
        {showExecStrip && (!mobileWorkspaceCollapse || mobileExpanded) ? (
          <div className="mx-auto mb-2 w-full max-w-3xl">
            <div
              className="rounded-2xl border px-3 py-2"
              style={{
                borderColor: "var(--ax-border-active)",
                background: "var(--ax-panel)",
                color: "var(--ax-text)",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold flex items-center gap-2">
                    <span className="inline-flex gap-1" aria-hidden="true">
                      <span className="ax-dot" />
                      <span className="ax-dot ax-dot2" />
                      <span className="ax-dot ax-dot3" />
                    </span>
                    <span>Executing… {execSeconds}s</span>
                  </div>
                  <div className="text-[11px] mt-0.5 truncate" style={{ color: "var(--ax-muted)" }}>
                    {lastExecutedText ? `Running: ${lastExecutedText}` : "Running selected prompt…"}
                  </div>
                </div>

                <div className="text-[11px] whitespace-nowrap" style={{ color: "var(--ax-muted)" }}>
                  {headerStatus}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* ✅ Pinned chip + Shared Task log chips */}
        {isWorkspace &&
        (pinnedTask || (sharedTasksText.length > 0)) &&
        (!mobileWorkspaceCollapse || mobileExpanded) ? (
          <div className="mx-auto mb-2 w-full max-w-3xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 min-w-0">
                {pinnedTask ? (
                  <div
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs"
                    style={{
                      borderColor: "var(--ax-border-active)",
                      color: "var(--ax-text)",
                      background: "var(--ax-panel)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => void sendText(pinnedTask, { kind: "user_send", forceFocus: true })}
                      className="truncate max-w-[52vw] hover:underline"
                      title="Run pinned task"
                    >
                      📌 {pinnedTask}
                    </button>
                    <button
                      type="button"
                      onClick={unpinTask}
                      className="ml-1 rounded-full border px-2 py-0.5"
                      style={{
                        borderColor: "var(--ax-border-active)",
                        background: "var(--ax-panel-2)",
                        color: "var(--ax-muted)",
                      }}
                      title="Unpin"
                      aria-label="Unpin task"
                    >
                      ×
                    </button>
                  </div>
                ) : null}

                {sharedTaskLog?.slice(0, 3).map((item, idx) => {
                  const t = String(item?.text ?? "").trim();
                  if (!t) return null;

                  return (
                    <div
                      key={`${t}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs"
                      style={{
                        borderColor: "var(--ax-border-active)",
                        color: "var(--ax-text)",
                        background: "var(--ax-panel)",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          void sendText(t, {
                            kind: item.kind ?? "user_send",
                            forceFocus: true,
                          })
                        }
                        className="truncate max-w-[44vw] hover:underline"
                        title="Re-run task"
                      >
                        {t}
                      </button>
                      <button
                        type="button"
                        onClick={() => pinTask(t)}
                        className="ml-1 rounded-full border px-2 py-0.5"
                        style={{
                          borderColor: "var(--ax-border-active)",
                          background: "var(--ax-panel-2)",
                          color: "var(--ax-muted)",
                        }}
                        title="Pin"
                        aria-label="Pin task"
                      >
                        Pin
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* NOTE: clear is handled by store upstream; keep as no-op UI hint */}
              {/* If you want "Clear", do it in AppShell by clearing store tasks for this app */}
            </div>

            <div className="mt-1 text-[11px]" style={{ color: "var(--ax-muted)" }}>
              Shared tasks • tap to run • Pin keeps one task always visible • ↑ recalls
            </div>
          </div>
        ) : null}

        {/* Quick prompts (still useful in workspace) */}
        {quickPrompts.length > 0 && (!mobileWorkspaceCollapse || mobileExpanded) ? (
          <div className="mx-auto mb-2 w-full max-w-3xl">
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void sendText(p, { kind: "quick_prompt", forceFocus: true })}
                  className="rounded-full border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
                  style={{
                    borderColor: "var(--ax-border-active)",
                    color: "var(--ax-text)",
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mx-auto flex w-full max-w-3xl gap-2 items-end">
          <textarea
            ref={inputRef}
            suppressHydrationWarning
            value={input}
            onFocus={() => {
              if (mobileWorkspaceCollapse) setMobileExpanded(true);
            }}
            onChange={(e) => {
              setInput(e.target.value);
              setRecallIdx(-1);
            }}
            onInput={(e) => autoGrow(e.currentTarget)}
            onKeyDown={(e) => {
              // ✅ ↑ recall (only if caret is at start and not multiline select)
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
            placeholder={isWorkspace ? "Execute task…" : "Ask anything…"}
            className="flex-1 resize-none rounded-md border px-3 py-2 text-base md:text-sm"
            style={{
              borderColor: "var(--ax-border-active)",
              background: "var(--ax-panel)",
              color: "var(--ax-text)",
              minHeight: 44,
            }}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="text"
            enterKeyHint="send"
          />

          <button
            suppressHydrationWarning
            onClick={send}
            disabled={sending || !input.trim()}
            className="h-11 rounded-md px-4 text-sm text-white disabled:opacity-50"
            style={{ background: "var(--ax-accent)" }}
            type="button"
          >
            Send
          </button>
        </div>

        {/* Helper text (collapsed on workspace mobile unless expanded) */}
        {!mobileWorkspaceCollapse || mobileExpanded ? (
          <div className="mx-auto mt-2 w-full max-w-3xl text-xs" style={{ color: "var(--ax-muted)" }}>
            Enter to send • Shift+Enter newline • ↑ recalls last task
          </div>
        ) : null}
      </div>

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