"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { getAppDef, type AppKey } from "./apps";
import type { ChartSpec } from "./ChartBlock";
import { DEFAULT_WELCOME, WELCOME_BY_APP } from "./welcomeConfig";
import WelcomeHeader from "./WelcomeHeader";
import type { AudienceMode } from "./InspectorPanel";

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
  p: ({ children }) => (
    <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="mb-2 list-disc pl-5 space-y-1">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-2 list-decimal pl-5 space-y-1">{children}</ol>
  ),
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
    (typeof data.data?.outputs?.result === "string"
      ? data.data.outputs.result
      : "") ||
    (typeof data.message === "string" ? data.message : "") ||
    (typeof data.data?.message === "string" ? data.data.message : "") ||
    ""
  );
}

export default function ChatPanel({
  appKey,
  appName,
  conversationId,
  setConversationId,
  setInspectorCharts,
  setInspectorChartJsonRaw,
  audience = "employee",
  setReSummarizeFn,
}: {
  appKey: AppKey;
  appName: string;
  conversationId: string;
  setConversationId: (id: string) => void;
  setInspectorCharts: (charts: ChartSpec[]) => void;
  setInspectorChartJsonRaw: (raw: string) => void;
  audience?: AudienceMode;
  setReSummarizeFn?: (fn: (next: AudienceMode) => Promise<void>) => void;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [messagesByApp, setMessagesByApp] = useState<Record<string, Msg[]>>({});
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // ✅ Scroll container + anchor
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // ✅ ChatGPT behavior: only auto-scroll if user is near bottom
  const autoStickRef = useRef(true);

  // Used to decide smooth vs instant scroll for "send" actions
  const lastSendAtRef = useRef<number>(0);

  // Thinking timer tick (optional)
  const tickRef = useRef<number | null>(null);
  const [, forceTick] = useState(0);

  const appDef = useMemo(() => getAppDef(appKey), [appKey]);
  const quickPrompts = appDef.prompts ?? [];

  useEffect(() => setHydrated(true), []);

  // Seed welcome AFTER hydration (prevents SSR mismatch)
  useEffect(() => {
    if (!hydrated) return;

    setMessagesByApp((prev) => {
      const existing = prev[appKey];
      if (existing?.length) return prev;

      const w = buildWelcome(appKey, appName);

      const welcome: Msg = {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        content: w.content,
        ts: nowTime(),
        isWelcome: true,
        welcomeTitle: w.title,
      };

      return { ...prev, [appKey]: [welcome] };
    });
  }, [hydrated, appKey, appName]);

  const messages = useMemo(() => {
    if (!hydrated) return [];
    return messagesByApp[appKey] ?? [];
  }, [messagesByApp, appKey, hydrated]);

  // ✅ Track whether user is near bottom based on scroll position
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const NEAR_PX = 120;

    const onScroll = () => {
      const distanceToBottom =
        el.scrollHeight - (el.scrollTop + el.clientHeight);
      autoStickRef.current = distanceToBottom <= NEAR_PX;
    };

    // Initialize once
    onScroll();

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // ✅ Auto-scroll only if user is near bottom (ChatGPT-like)
  useEffect(() => {
    if (!bottomRef.current) return;
    if (!autoStickRef.current) return;

    const justSent = Date.now() - lastSendAtRef.current < 1200;
    bottomRef.current.scrollIntoView({
      behavior: justSent ? "smooth" : "auto",
      block: "end",
    });
  }, [messages]);

  const headerStatus = useMemo(() => {
    if (sending) return "Thinking…";
    return conversationId ? "Session active" : "New session";
  }, [sending, conversationId]);

  function setMessagesForCurrentApp(updater: (prev: Msg[]) => Msg[]) {
    setMessagesByApp((prev) => {
      const current = prev[appKey] ?? [];
      return { ...prev, [appKey]: updater(current) };
    });
  }

  function appendMessage(role: Msg["role"], content: string, opts?: Partial<Msg>) {
    setMessagesForCurrentApp((m) => [
      ...m,
      {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        role,
        content,
        ts: nowTime(),
        ...opts,
      },
    ]);
  }

  function replaceLastThinkingWith(answer: string) {
    setMessagesForCurrentApp((prev) => {
      const revIdx = [...prev].reverse().findIndex((m) => m.isThinking);
      if (revIdx === -1) return prev;
      const idx = prev.length - 1 - revIdx;
      const next = [...prev];
      next[idx] = { ...next[idx], isThinking: false, content: answer, ts: nowTime() };
      return next;
    });
  }

  async function sendText(textRaw: string) {
    if (sending) return;
    const text = textRaw.trim();
    if (!text) return;

    // ✅ When user sends (or clicks prompt), we force "stick to bottom"
    autoStickRef.current = true;
    lastSendAtRef.current = Date.now();

    setInput("");
    appendMessage("user", text);
    appendMessage("assistant", "Thinking…", { isThinking: true, startedAt: Date.now() });
    setSending(true);

    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appKey, message: text, conversationId, audience }),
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
      const chartJsonRaw =
        typeof outputs?.chart_json === "string" ? outputs.chart_json : "";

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

      const answer = extractAnswer(data) || "No answer returned.";
      replaceLastThinkingWith(answer);
    } catch {
      replaceLastThinkingWith("Error occurred.");
    } finally {
      setSending(false);
    }
  }

  function send() {
    return sendText(input);
  }

  useEffect(() => {
    const hasThinking = messages.some((m) => m.isThinking);
    if (hasThinking && tickRef.current == null) {
      tickRef.current = window.setInterval(() => forceTick((x) => x + 1), 1000);
    }
    if (!hasThinking && tickRef.current != null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    return () => {
      if (tickRef.current != null) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, [messages]);

  useEffect(() => {
    if (!setReSummarizeFn) return;
    setReSummarizeFn(async () => Promise.resolve());
  }, [setReSummarizeFn]);

  return (
    <main className="flex h-full min-w-0 flex-col">
      {/* Header (desktop only) */}
      <div
        className="hidden md:flex h-14 items-center justify-between border-b px-4"
        style={{ borderColor: "var(--ax-border-active)", color: "var(--ax-text)" }}
      >
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{appName}</div>
          <div className="text-xs" style={{ color: "var(--ax-muted)" }}>
            App: {appKey} • {headerStatus}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollerRef} className="flex-1 min-h-0 overflow-y-auto p-4">
        <div className="mx-auto w-full max-w-3xl space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={m.role === "user" ? "text-right" : "text-left"}
            >
              <div className="inline-block max-w-[92vw] md:max-w-[720px]">
                <div
                  className="rounded-lg border px-4 py-3 text-sm"
                  style={{
                    borderColor: "var(--ax-border-active)",
                    background: "var(--ax-panel)",
                    color: "var(--ax-text)",
                  }}
                >
                  {m.isWelcome ? (
                    <WelcomeHeader title={m.welcomeTitle ?? appName} />
                  ) : null}

                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={markdownComponents}
                  >
                    {m.content}
                  </ReactMarkdown>
                </div>

                <div className="mt-1 text-xs opacity-60">{m.ts}</div>
              </div>
            </div>
          ))}

          {/* Scroll anchor */}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input + Quick Prompts */}
      <div
        className="border-t p-3"
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        {quickPrompts.length > 0 ? (
          <div className="mx-auto mb-2 w-full max-w-3xl">
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => sendText(p)}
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

        <div className="mx-auto flex w-full max-w-3xl gap-2">
          <textarea
            key={hydrated ? "hydrated" : "ssr"}
            suppressHydrationWarning
            value={hydrated ? input : ""}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask anything…"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="h-11 flex-1 resize-none rounded-md border px-3 py-2 text-sm"
            style={{
              borderColor: "var(--ax-border-active)",
              background: "var(--ax-panel)",
              color: "var(--ax-text)",
            }}
          />

          <button
            suppressHydrationWarning
            onClick={send}
            disabled={!hydrated || sending || !input.trim()}
            className="h-11 rounded-md px-4 text-sm text-white disabled:opacity-50"
            style={{ background: "var(--ax-accent)" }}
            type="button"
          >
            Send
          </button>
        </div>

        <div
          className="mx-auto mt-2 w-full max-w-3xl text-xs"
          style={{ color: "var(--ax-muted)" }}
        >
          Enter to send • Shift+Enter newline
        </div>
      </div>
    </main>
  );
}
