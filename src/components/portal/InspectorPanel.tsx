"use client";

import { useMemo, useState } from "react";
import ChartBlock, { type ChartSpec } from "./ChartBlock";
import type { AppKey } from "./apps";

type Props = {
  appKey: AppKey;
  appName: string;
  conversationId: string;
  charts: ChartSpec[];
  chartJsonRaw: string;
};

export default function InspectorPanel({
  appKey,
  appName,
  conversationId,
  charts,
  chartJsonRaw,
}: Props) {
  const [debugOpen, setDebugOpen] = useState(false);

  const hasCharts = useMemo(() => charts?.length > 0, [charts]);

  return (
    <aside className="flex h-full w-full flex-col border-l">
      <div className="flex h-14 items-center justify-between border-b px-4">
        <div className="text-sm font-semibold">Inspector</div>
        <div className="text-xs text-muted-foreground">MVP</div>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-4">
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

          {/* Debug raw chart json */}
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

        {/* Quick actions (optional placeholder) */}
        <div className="rounded border p-3">
          <div className="text-xs font-semibold mb-2">Quick actions</div>
          <div className="grid grid-cols-2 gap-2">
            <button className="rounded border px-3 py-2 text-xs">Summarize</button>
            <button className="rounded border px-3 py-2 text-xs">Rewrite</button>
            <button className="rounded border px-3 py-2 text-xs">Extract</button>
            <button className="rounded border px-3 py-2 text-xs">Classify</button>
          </div>
        </div>

        {/* Feedback (optional placeholder) */}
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
