"use client";

import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { AppKey } from "./apps";

type Msg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  ts: string;
};

function nowTime() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function safeText(x: unknown): string {
  if (typeof x === "string") return x;
  if (x == null) return "";
  try {
    return String(x);
  } catch {
    return "";
  }
}

function newWelcomeMsg(appName: string): Msg[] {
  return [
    {
      id: `welcome-${Date.now()}`,
      role: "assistant",
      content: `You’re chatting with **${appName}**. Ask a question to start.`,
      ts: nowTime(),
    },
  ];
}

/**
 * ✅ Typed markdown components
 * ❌ No `inline` prop usage (fixes TS2339)
 */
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
      className="text-blue-600 underline"
    >
      {children}
    </a>
  ),

  // Fenced code blocks
  pre: ({ children }) => (
    <pre className="mb-2 overflow-x-auto rounded bg-gray-900 p-3 text-xs text-gray-100">
      {children}
    </pre>
  ),

  // Inline vs block code (no inline prop)
  code: ({ className, children }) => {
    const text = String(children ?? "");
    const isBlock = Boolean(className) || text.includes("\n");

    if (isBlock) {
      return <code className={className}>{children}</code>;
    }

    return (
      <code className="rounded bg-gray-100 px-1 py-0.5 text-xs">
        {children}
      </code>
    );
  },
};

export default function ChatPanel({
  appKey,
  appName,
  conversationId,
  setConversationId,
}: {
  appKey: AppKey;
  appName: string;
  conversationId: string;
  setConversationId: (id: string) => void;
}) {
  /**
   * ✅ Messages isolated per appKey
   */
  const [messagesByApp, setMessagesByApp] = useState<Record<string, Msg[]>>({});
  const messages: Msg[] = useMemo(
    () => messagesByApp[appKey] ?? newWelcomeMsg(appName),
    [messagesByApp, appKey, appName]
  );

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const headerStatus = useMemo(() => {
    if (sending) return "Thinking…";
    return conversationId ? "Session active" : "New session";
  }, [sending, conversationId]);

  function setMessagesForCurrentApp(updater: (prev: Msg[]) => Msg[]) {
    setMessagesByApp((prev) => {
      const current = prev[appKey] ?? newWelcomeMsg(appName);
      return { ...prev, [appKey]: updater(current) };
    });
  }

  function appendMessage(role: Msg["role"], content: string) {
    const trimmed = content?.trim?.() ? content.trim() : "";
    if (!trimmed) return;

    setMessagesForCurrentApp((m) => [
      ...m,
      {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        role,
        content: trimmed,
        ts: nowTime(),
      },
    ]);
  }

  function replaceLastAssistantThinking(answer: string) {
    const trimmed = answer?.trim?.() ? answer.trim() : "";
    if (!trimmed) return;

    setMessagesForCurrentApp((prev) => {
      const revIndex = [...prev].reverse().findIndex(
        (m) => m.role === "assistant" && m.content === "Thinking…"
      );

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

      const index = prev.length - 1 - revIndex;
      const next = [...prev];
      next[index] = { ...next[index], content: trimmed, ts: nowTime() };
      return next;
    });
  }

  async function send() {
    if (sending) return;
    const userText = text.trim();
    if (!userText) return;

    setText("");
    appendMessage("user", userText);
    appendMessage("assistant", "Thinking…");
    setSending(true);

    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appKey,
          message: userText,
          conversationId,
          userId: "axtrace-mvp-user",
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        replaceLastAssistantThinking(`Error (${res.status}): ${errText}`);
        return;
      }

      const data = await res.json();

      if (data?.conversationId) {
        setConversationId(String(data.conversationId));
      }

      const answer =
        safeText(data?.answer) ||
        safeText(data?.outputs?.text) ||
        safeText(data?.outputs?.result) ||
        "";

      if (answer.trim()) {
        replaceLastAssistantThinking(answer);
      } else {
        replaceLastAssistantThinking(
          "This flow did not return text output. Check the Chatflow final output mapping."
        );
      }
    } catch (e: unknown) {
      let msg = "Unknown error";
      if (e instanceof Error) msg = e.message;
      else {
        try {
          msg = String(e);
        } catch {
          msg = "Unknown error";
        }
      }
      replaceLastAssistantThinking(`Error: ${msg}`);
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="flex min-w-0 flex-col">
      <div className="flex h-14 items-center justify-between border-b px-4">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{appName}</div>
          <div className="text-xs text-muted-foreground">
            App: {appKey} • {headerStatus}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <div className="mx-auto w-full max-w-3xl space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={m.role === "user" ? "text-right" : "text-left"}
            >
              <div
                className={[
                  "inline-block max-w-[720px] rounded-lg border px-4 py-3 text-sm",
                  m.role === "user" ? "bg-muted" : "bg-card",
                ].join(" ")}
              >
                {m.role === "assistant" ? (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={markdownComponents}
                  >
                    {m.content}
                  </ReactMarkdown>
                ) : (
                  <span className="whitespace-pre-wrap">{m.content}</span>
                )}
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                {m.ts}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t p-3">
        <div className="mx-auto w-full max-w-3xl flex gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask anything…"
            className="h-11 flex-1 resize-none rounded-md border bg-background px-3 py-2 text-sm"
          />
          <button
            onClick={send}
            disabled={sending || !text.trim()}
            className="h-11 rounded-md bg-black px-4 text-sm text-white disabled:opacity-50"
          >
            Send
          </button>
        </div>
        <div className="mx-auto mt-2 w-full max-w-3xl text-xs text-muted-foreground">
          Enter to send • Shift+Enter newline
        </div>
      </div>
    </main>
  );
}
