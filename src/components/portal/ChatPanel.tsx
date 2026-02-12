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
  welcomeTitle?: string; // ✅ optional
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

function safeString(x: unknown): string {
  if (typeof x === "string") return x;
  if (x == null) return "";
  try {
    return String(x);
  } catch {
    return "";
  }
}

function newWelcomeMsg(appKey: AppKey, appName: string): Msg[] {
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

  return [
    {
      id: `welcome-${Date.now()}`,
      role: "assistant",
      content: md,
      ts: nowTime(),
      isWelcome: true,
      welcomeTitle: cfg.title || appName, // ✅ store it once
    },
  ];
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

async function copyToClipboardWithFallback(text: string): Promise<boolean> {
  // 1) Modern Clipboard API
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // ignore and fallback
  }

  // 2) Legacy fallback (works everywhere)
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "true");

    // Prevent scrolling & visibility
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "0";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";

    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();

    const success = document.execCommand("copy");
    document.body.removeChild(textarea);

    return success;
  } catch {
    return false;
  }
}

export default function ChatPanel({
  appKey,
  appName,
  conversationId,
  setConversationId,
  setInspectorCharts,
  setInspectorChartJsonRaw,

  // ✅ NEW (optional, backward compatible)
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
  const [messagesByApp, setMessagesByApp] = useState<Record<string, Msg[]>>({});
  const messages: Msg[] = useMemo(
    () => messagesByApp[appKey] ?? newWelcomeMsg(appKey, appName),
    [messagesByApp, appKey, appName]
  );

  const appDef = useMemo(() => getAppDef(appKey), [appKey]);
  const quickPrompts = appDef.prompts ?? [];

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Hover actions
  const [hoverId, setHoverId] = useState<string | null>(null);

  // Edit user messages
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>("");

  // Thinking timer tick
  const [, forceTick] = useState(0);
  const tickRef = useRef<number | null>(null);

  // Debug panel
  const [debugOpen, setDebugOpen] = useState(false);
  const [lastDebug, setLastDebug] = useState<string>("");

  const headerStatus = useMemo(() => {
    if (sending) return "Thinking…";
    return conversationId ? "Session active" : "New session";
  }, [sending, conversationId]);

  function setMessagesForCurrentApp(updater: (prev: Msg[]) => Msg[]) {
    setMessagesByApp((prev) => {
      const current = prev[appKey] ?? newWelcomeMsg(appKey, appName);
      return { ...prev, [appKey]: updater(current) };
    });
  }

  function appendMessage(role: Msg["role"], content: string, opts?: Partial<Msg>) {
    const trimmed = content?.trim?.() ? content.trim() : content;
    setMessagesForCurrentApp((m) => [
      ...m,
      {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        role,
        content: trimmed ?? "",
        ts: nowTime(),
        ...opts,
      },
    ]);
  }

  function replaceLastThinkingWith(answer: string) {
    const trimmed = answer?.trim?.() ? answer.trim() : "";
    if (!trimmed) return;

    setMessagesForCurrentApp((prev) => {
      const revIndex = [...prev].reverse().findIndex((m) => m.isThinking);
      if (revIndex === -1) {
        return [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            role: "assistant",
            content: trimmed,
            ts: nowTime(),
          },
        ];
      }
      const idx = prev.length - 1 - revIndex;
      const next = [...prev];
      next[idx] = { ...next[idx], isThinking: false, content: trimmed, ts: nowTime() };
      return next;
    });
  }

  // Start/stop thinking timer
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

  function startEdit(m: Msg) {
    setEditingId(m.id);
    setEditingText(m.content);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingText("");
  }

  function saveEdit() {
    if (!editingId) return;
    setMessagesForCurrentApp((prev) =>
      prev.map((m) =>
        m.id === editingId ? { ...m, content: editingText, ts: nowTime() } : m
      )
    );
    setEditingId(null);
    setEditingText("");
    // MVP: edit history only. Later: re-run from this message.
  }

  // ✅ Register a summary-only rerun fn (demo-safe default)
  useEffect(() => {
    if (!setReSummarizeFn) return;

    setReSummarizeFn(async (nextAudience: AudienceMode) => {
      appendMessage(
        "assistant",
        `Audience set to ${nextAudience === "hr" ? "HR" : "Employee"}.`,
        { ts: nowTime() }
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setReSummarizeFn]);

  async function handleCopy(text: string) {
    const ok = await copyToClipboardWithFallback(text);

    if (!ok) {
      setLastDebug(`❌ Copy failed. Please copy manually:\n\n${text}`);
      setDebugOpen(true);
      return;
    }

    setLastDebug("✅ Copied to clipboard");
  }

  async function sendText(userText: string) {
    if (sending) return;
    const text = userText.trim();
    if (!text) return;

    setInput("");
    appendMessage("user", text);

    appendMessage("assistant", "Thinking…", {
      isThinking: true,
      startedAt: Date.now(),
    });

    setSending(true);

    try {
      // 🔍 DEBUG: verify what we are sending
      console.log("[AXTRACE] sending", {
        appKey,
        audience,
        conversationId,
      });
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appKey,
          message: text,
          conversationId,
          userId: "axtrace-mvp-user",
          audience, // ✅ NEW (safe if backend ignores)
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        const dbg = JSON.stringify(
          { status: res.status, ok: res.ok, errorText: errText },
          null,
          2
        );
        setLastDebug(dbg);
        console.log("[AXTRACE DEBUG] /api/run error:", errText);
        replaceLastThinkingWith(`Error (${res.status}): ${errText}`);
        return;
      }

      const data = (await res.json()) as RunResponse;

      const dbg = JSON.stringify(
        { status: res.status, ok: res.ok, appKey, conversationId, response: data },
        null,
        2
      );
      setLastDebug(dbg);
      console.log("[AXTRACE DEBUG] /api/run response:", data);

      const cid =
        (typeof data.conversationId === "string" ||
        typeof data.conversationId === "number"
          ? data.conversationId
          : undefined) ??
        (typeof data.data?.conversationId === "string" ||
        typeof data.data?.conversationId === "number"
          ? data.data.conversationId
          : undefined);

      if (cid != null) setConversationId(String(cid));

      const answer = extractAnswer(data);

      // Inspector charts
      const outputs = data.outputs ?? data.data?.outputs;
      const chartJsonRaw =
        typeof outputs?.chart_json === "string" ? outputs.chart_json : "";

      setInspectorChartJsonRaw(chartJsonRaw);

      let charts: ChartSpec[] = [];
      if (chartJsonRaw.trim()) {
        try {
          const parsed = JSON.parse(chartJsonRaw) as { charts?: ChartSpec[] };
          if (parsed?.charts && Array.isArray(parsed.charts)) charts = parsed.charts;
        } catch {
          charts = [];
        }
      }
      setInspectorCharts(charts);

      if (answer.trim()) {
        replaceLastThinkingWith(answer);
      } else {
        replaceLastThinkingWith(
          "This flow did not return text output. Check the Chatflow final output mapping.\n\n(Inspector will show charts if chart_json was returned.)"
        );
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : safeString(e);
      setLastDebug(JSON.stringify({ error: msg }, null, 2));
      console.log("[AXTRACE DEBUG] exception:", e);
      replaceLastThinkingWith(`Error: ${msg}`);
    } finally {
      setSending(false);
    }
  }

  function send() {
    return sendText(input);
  }

  return (
    <main className="flex h-full min-w-0 flex-col">
      {/* Header */}
      <div
        className="flex h-14 items-center justify-between border-b px-4"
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
      <div className="flex-1 overflow-auto p-4">
        <div className="mx-auto w-full max-w-3xl space-y-3">
          {messages.map((m) => {
            const isUser = m.role === "user";
            const isAssistant = m.role === "assistant";
            const isEditing = editingId === m.id;

            const elapsed =
              m.isThinking && typeof m.startedAt === "number"
                ? Math.max(0, Math.floor((Date.now() - m.startedAt) / 1000))
                : 0;

            const bubbleText = m.isThinking ? `Thinking… ${elapsed}s` : m.content;

            return (
              <div
                key={m.id}
                className={isUser ? "text-right" : "text-left"}
                onMouseEnter={() => setHoverId(m.id)}
                onMouseLeave={() => setHoverId((prev) => (prev === m.id ? null : prev))}
              >
                <div className="inline-block max-w-[720px]">
                  {/* Actions */}
                  <div
                    className={[
                      "mb-1 flex items-center gap-2",
                      isUser ? "justify-end" : "justify-start",
                      hoverId === m.id ? "opacity-100" : "opacity-0",
                      "transition-opacity duration-150",
                    ].join(" ")}
                  >
                    <button
                      onClick={() => handleCopy(m.content)}
                      className="rounded border px-2 py-1 text-[11px] hover:bg-[var(--ax-panel-2)]"
                      style={{
                        borderColor: "var(--ax-border-active)",
                        color: "var(--ax-text)",
                      }}
                      type="button"
                    >
                      Copy
                    </button>

                    {isUser && !m.isThinking ? (
                      <button
                        onClick={() => startEdit(m)}
                        className="rounded border px-2 py-1 text-[11px] hover:bg-[var(--ax-panel-2)]"
                        style={{
                          borderColor: "var(--ax-border-active)",
                          color: "var(--ax-text)",
                        }}
                        type="button"
                      >
                        Edit
                      </button>
                    ) : null}
                  </div>

                  {/* Bubble */}
                  <div
                    className={[
                      "rounded-lg border px-4 py-3 text-sm",
                      isUser ? "bg-[var(--ax-panel-2)]" : "bg-[var(--ax-panel)]",
                    ].join(" ")}
                    style={{
                      borderColor: "var(--ax-border-active)",
                      color: "var(--ax-text)",
                    }}
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="w-full min-h-[88px] rounded border p-2 text-sm"
                          style={{
                            borderColor: "var(--ax-border-active)",
                            background: "var(--ax-panel)",
                            color: "var(--ax-text)",
                          }}
                        />
                        <div className="flex gap-2 justify-end">
                          <button
                            className="rounded border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
                            style={{
                              borderColor: "var(--ax-border-active)",
                              color: "var(--ax-text)",
                            }}
                            onClick={cancelEdit}
                            type="button"
                          >
                            Cancel
                          </button>
                          <button
                            className="rounded px-3 py-1 text-xs text-white"
                            style={{ background: "var(--ax-accent)" }}
                            onClick={saveEdit}
                            type="button"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : isAssistant ? (
                      <>
                        {m.isWelcome ? (
                          <WelcomeHeader title={m.welcomeTitle ?? appName} />
                        ) : null}

                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={markdownComponents}
                        >
                          {bubbleText}
                        </ReactMarkdown>
                      </>
                    ) : (
                      <span className="whitespace-pre-wrap">{bubbleText}</span>
                    )}
                  </div>

                  {/* Timestamp */}
                  <div className="mt-1 text-[11px]" style={{ color: "var(--ax-muted)" }}>
                    {m.ts}
                  </div>
                </div>
              </div>
            );
          })}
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
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask anything…"
            className="h-11 flex-1 resize-none rounded-md border px-3 py-2 text-sm"
            style={{
              borderColor: "var(--ax-border-active)",
              background: "var(--ax-panel)",
              color: "var(--ax-text)",
            }}
          />
          <button
            onClick={send}
            disabled={sending || !input.trim()}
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

      {/* Debug Console */}
      <div style={{ borderTop: "1px solid var(--ax-border-active)" }}>
        <button
          className="w-full px-4 py-2 text-left text-xs font-semibold"
          style={{ color: "var(--ax-text)" }}
          onClick={() => setDebugOpen((v) => !v)}
          type="button"
        >
          Debug Console {debugOpen ? "▾" : "▸"}
        </button>

        {debugOpen ? (
          <pre
            className="max-h-64 overflow-auto p-3 text-xs whitespace-pre-wrap"
            style={{ background: "var(--ax-panel-2)", color: "var(--ax-text)" }}
          >
            {lastDebug || "No debug output yet. Send a message."}
          </pre>
        ) : null}
      </div>
    </main>
  );
}
