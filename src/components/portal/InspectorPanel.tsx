"use client";

import { useEffect, useMemo, useState } from "react";
import ChartBlock, { type ChartSpec } from "./ChartBlock";
import type { AppKey } from "./apps";

export type AudienceMode = "employee" | "hr";

export type TaskLogItem = {
  appKey: AppKey;
  appName: string;
  kind: "quick_prompt" | "user_send";
  text: string;
  ts: string;
  conversationId: string;
};

type Props = {
  appKey: AppKey;
  appName: string;
  conversationId: string;
  charts: ChartSpec[];
  chartJsonRaw: string;

  taskLog?: TaskLogItem[];

  // ✅ optional: override click behavior
  onInsertPrompt?: (text: string) => void;

  audience?: AudienceMode;
  onAudienceChange?: (next: AudienceMode) => void;
  isSummarizing?: boolean;
};

function cx(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

function storageKey(appKey: AppKey, conversationId: string) {
  return `axtrace:audience:${appKey}:${conversationId || "new"}`;
}

export default function InspectorPanel({
  appKey,
  appName,
  conversationId,
  charts,
  chartJsonRaw,
  taskLog = [],
  onInsertPrompt,
  audience,
  onAudienceChange,
  isSummarizing = false,
}: Props) {
  const [debugOpen, setDebugOpen] = useState(false);

  const hasCharts = useMemo(() => charts?.length > 0, [charts]);
  const isHrApp = appKey === "hr";

  const [localAudience, setLocalAudience] = useState<AudienceMode>("employee");
  const uiAudience = (audience ?? localAudience) as AudienceMode;

  useEffect(() => {
    if (!isHrApp) return;
    try {
      const key = storageKey(appKey, conversationId);
      const saved = localStorage.getItem(key);
      if (saved === "employee" || saved === "hr") setLocalAudience(saved);
      else setLocalAudience("employee");
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHrApp, appKey, conversationId]);

  useEffect(() => {
    if (!isHrApp) return;
    try {
      const key = storageKey(appKey, conversationId);
      localStorage.setItem(key, uiAudience);
    } catch {}
  }, [isHrApp, appKey, conversationId, uiAudience]);

  function setAudience(next: AudienceMode) {
    if (!isHrApp) return;
    if (next === uiAudience) return;
    setLocalAudience(next);
    onAudienceChange?.(next);
  }

  function defaultInsert(text: string) {
    try {
      window.dispatchEvent(
        new CustomEvent("axtrace:insertPrompt", {
          detail: { appKey, text },
        })
      );
    } catch {}
  }

  const handleInsert = onInsertPrompt ?? defaultInsert;

  return (
    <aside className="flex h-full w-full flex-col border-l">
      <div className="flex h-14 items-center justify-between border-b px-4">
        <div className="text-sm font-semibold">Inspector</div>
        <div className="text-xs text-muted-foreground"></div>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-4">
        {/* Audience (HR only) */}
        {isHrApp ? (
          <div className="rounded border p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold">Audience Mode</div>
              <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                {isSummarizing ? (
                  <>
                    <span className="inline-block h-3 w-3 animate-spin rounded-full border border-muted-foreground border-t-transparent" />
                    <span>Updating…</span>
                  </>
                ) : (
                  <span>Summary view</span>
                )}
              </div>
            </div>

            <div className="relative grid grid-cols-2 rounded-lg border bg-background p-1">
              <div
                className={cx(
                  "absolute top-1 bottom-1 w-[calc(50%-0.25rem)] rounded-md bg-foreground transition-transform duration-200 ease-out",
                  uiAudience === "employee" ? "translate-x-0" : "translate-x-full"
                )}
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={() => setAudience("employee")}
                className={cx(
                  "relative z-10 rounded-md px-3 py-2 text-xs font-semibold transition-all duration-200",
                  uiAudience === "employee"
                    ? "text-background ring-2 ring-[var(--ax-accent)] ring-offset-2 ring-offset-background"
                    : "text-foreground hover:bg-muted"
                )}
                aria-pressed={uiAudience === "employee"}
              >
                Employee
              </button>

              <button
                type="button"
                onClick={() => setAudience("hr")}
                className={cx(
                  "relative z-10 rounded-md px-3 py-2 text-xs font-semibold transition-all duration-200",
                  uiAudience === "hr"
                    ? "text-background ring-2 ring-[var(--ax-accent)] ring-offset-2 ring-offset-background"
                    : "text-foreground hover:bg-muted"
                )}
                aria-pressed={uiAudience === "hr"}
              >
                HR
              </button>
            </div>

            <div className="mt-2 text-[11px] text-muted-foreground">
              Switches summary tone only (legal details stay the same).
            </div>
          </div>
        ) : null}

        {/* Task Log */}
        <div className="rounded border p-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold">Task Log</div>
            <div className="text-[11px] text-muted-foreground">
              {taskLog.length ? `${taskLog.length} recent` : "No tasks yet"}
            </div>
          </div>

          {taskLog.length ? (
            <div className="mt-3 space-y-2">
              {taskLog.slice(0, 12).map((t, idx) => (
                <div
                  key={`${t.ts}-${idx}`}
                  className="rounded-lg border px-3 py-2"
                  style={{ borderColor: "var(--ax-border-active)" }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-xs font-semibold truncate">
                      {t.kind === "quick_prompt" ? "Quick Prompt" : "User Send"}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--ax-muted)" }}>
                      {t.ts}
                    </div>
                  </div>

                  {/* ✅ click to insert into composer */}
                  <button
                    type="button"
                    onClick={() => handleInsert(t.text)}
                    className="mt-1 w-full text-left text-xs line-clamp-2 hover:underline"
                    style={{ color: "var(--ax-text)" }}
                    title="Click to insert into composer"
                  >
                    {t.text}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-2 text-xs text-muted-foreground">
              Your executed prompts will appear here.
            </div>
          )}
        </div>

        {/* Usage stub */}
        <div className="rounded border p-3">
          <div className="text-xs font-semibold mb-2">Usage (stub)</div>
          <div className="text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">App</span>
              <span>{appKey}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Session</span>
              <span>{conversationId ? "Active" : "New"}</span>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="rounded border p-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold">Charts</div>
            <div className="text-[11px] text-muted-foreground">{appName}</div>
          </div>

          {!hasCharts ? (
            <div className="mt-2 text-xs text-muted-foreground">
              No chart data yet. Run “Check AP/AR” to generate charts.
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {charts.map((c, idx) => (
                <ChartBlock key={idx} chart={c} />
              ))}
            </div>
          )}

          <button
            className="mt-3 w-full rounded border px-3 py-2 text-left text-xs font-semibold"
            onClick={() => setDebugOpen((v) => !v)}
          >
            Chart JSON Debug {debugOpen ? "▾" : "▸"}
          </button>

          {debugOpen ? (
            <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-black p-3 text-xs text-white">
              {chartJsonRaw || "No chart_json returned."}
            </pre>
          ) : null}
        </div>
      </div>
    </aside>
  );
}