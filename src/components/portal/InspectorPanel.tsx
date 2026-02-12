"use client";

import { useEffect, useMemo, useState } from "react";
import ChartBlock, { type ChartSpec } from "./ChartBlock";
import type { AppKey } from "./apps";

export type AudienceMode = "employee" | "hr";

type Props = {
  appKey: AppKey;
  appName: string;
  conversationId: string;
  charts: ChartSpec[];
  chartJsonRaw: string;

  /**
   * NEW (optional): if you pass these, Inspector will:
   * - show Audience toggle for HR app
   * - persist choice per conversation
   * - call onAudienceChange(next) when user toggles (you handle summary-only rerun)
   */
  audience?: AudienceMode;
  onAudienceChange?: (next: AudienceMode) => void;
  isSummarizing?: boolean; // show "Updating..." hint beside the toggle
};

function cx(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

function storageKey(appKey: AppKey, conversationId: string) {
  // per app + per conversation persistence
  return `axtrace:audience:${appKey}:${conversationId || "new"}`;
}

export default function InspectorPanel({
  appKey,
  appName,
  conversationId,
  charts,
  chartJsonRaw,
  audience,
  onAudienceChange,
  isSummarizing = false,
}: Props) {
  const [debugOpen, setDebugOpen] = useState(false);

  const hasCharts = useMemo(() => charts?.length > 0, [charts]);

  const isHrApp = appKey === "hr";

  // Local, persisted audience state (only used for HR app)
  const [localAudience, setLocalAudience] = useState<AudienceMode>("employee");

  // Source of truth for UI:
  // - if parent provides `audience`, we show that
  // - else we use our local persisted audience
  const uiAudience = (audience ?? localAudience) as AudienceMode;

  // Load persisted audience when conversation changes (HR app only)
  useEffect(() => {
    if (!isHrApp) return;

    try {
      const key = storageKey(appKey, conversationId);
      const saved = localStorage.getItem(key);
      if (saved === "employee" || saved === "hr") {
        setLocalAudience(saved);
      } else {
        setLocalAudience("employee");
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHrApp, appKey, conversationId]);

  // Persist whenever UI audience changes (HR app only)
  useEffect(() => {
    if (!isHrApp) return;

    try {
      const key = storageKey(appKey, conversationId);
      localStorage.setItem(key, uiAudience);
    } catch {
      // ignore
    }
  }, [isHrApp, appKey, conversationId, uiAudience]);

  function setAudience(next: AudienceMode) {
    if (!isHrApp) return;
    if (next === uiAudience) return;

    // update local immediately for snappy UI
    setLocalAudience(next);

    // notify parent to re-summarise-only (recommended)
    onAudienceChange?.(next);
  }

  return (
    <aside className="flex h-full w-full flex-col border-l">
      <div className="flex h-14 items-center justify-between border-b px-4">
        <div className="text-sm font-semibold">Inspector</div>
        <div className="text-xs text-muted-foreground">MVP</div>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-4">
        {/* ✅ Audience Mode (HR only) */}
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

            {/* Animated segmented control */}
            <div className="relative grid grid-cols-2 rounded-lg border bg-background p-1">
              {/* sliding indicator */}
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

        {/* Usage (stub) */}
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
            <div className="mt-2 text-[11px] text-muted-foreground">
              Next: log tokens/latency and show real usage per tenant.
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

        {/* Quick actions */}
        <div className="rounded border p-3">
          <div className="text-xs font-semibold mb-2">Quick actions</div>
          <div className="grid grid-cols-2 gap-2">
            <button className="rounded border px-3 py-2 text-xs">Summarize</button>
            <button className="rounded border px-3 py-2 text-xs">Rewrite</button>
            <button className="rounded border px-3 py-2 text-xs">Extract</button>
            <button className="rounded border px-3 py-2 text-xs">Classify</button>
          </div>
        </div>

        {/* Feedback */}
        <div className="rounded border p-3">
          <div className="text-xs font-semibold mb-2">Feedback</div>
          <div className="text-[11px] text-muted-foreground mb-2">
            Flag incorrect response (store server-side today as logs).
          </div>
          <button className="w-full rounded bg-red-600 px-3 py-2 text-xs text-white">
            Bad response
          </button>
        </div>
      </div>
    </aside>
  );
}
