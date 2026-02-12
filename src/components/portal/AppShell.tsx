"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import ChatPanel from "./ChatPanel";
import InspectorPanel, { type AudienceMode } from "./InspectorPanel";
import { APPS, type AppKey } from "./apps";
import type { ChartSpec } from "./ChartBlock";

function audienceStorageKey(appKey: AppKey) {
  return `axtrace:audience:last:${appKey}`;
}

export default function AppShell() {
  const [selectedAppKey, setSelectedAppKey] = useState<AppKey>(APPS[0]?.key);
  const selectedApp = useMemo(
    () => APPS.find((a) => a.key === selectedAppKey) ?? APPS[0],
    [selectedAppKey]
  );

  const [conversationId, setConversationId] = useState<string>("");

  const [inspectorCharts, setInspectorCharts] = useState<ChartSpec[]>([]);
  const [inspectorChartJsonRaw, setInspectorChartJsonRaw] = useState<string>("");

  // ✅ Audience state (default = employee)
  const [audience, setAudience] = useState<AudienceMode>("employee");
  const [isSummarizing, setIsSummarizing] = useState(false);

  // ✅ ChatPanel exposes a function we can call to re-summarise-only
  const reSummarizeRef = useRef<((next: AudienceMode) => Promise<void>) | null>(
    null
  );

  // ✅ Load persisted audience when switching app
  useEffect(() => {
    try {
      const key = audienceStorageKey(selectedAppKey);
      const saved = localStorage.getItem(key);
      if (saved === "employee" || saved === "hr") {
        setAudience(saved);
      } else {
        setAudience("employee");
      }
    } catch {
      setAudience("employee");
    }
  }, [selectedAppKey]);

  // ✅ Persist audience whenever it changes (per app)
  useEffect(() => {
    try {
      const key = audienceStorageKey(selectedAppKey);
      localStorage.setItem(key, audience);
    } catch {
      // ignore
    }
  }, [selectedAppKey, audience]);

  function onSelectApp(nextKey: AppKey) {
    setSelectedAppKey(nextKey);
    setConversationId("");
    setInspectorCharts([]);
    setInspectorChartJsonRaw("");
    // ❌ do not reset audience here
  }

  async function onAudienceChange(next: AudienceMode) {
    setAudience(next);

    // Only run summary-only rerun for HR app
    if (selectedApp?.key !== "hr") return;
    if (!reSummarizeRef.current) return;

    setIsSummarizing(true);
    try {
      await reSummarizeRef.current(next);
    } finally {
      setIsSummarizing(false);
    }
  }

  if (!selectedApp) return null;

  return (
    <div className="h-screen w-screen overflow-hidden">
      <div className="flex h-full w-full">
        {/* Left */}
        <div className="h-full w-[280px] shrink-0 border-r">
          <Sidebar selectedKey={selectedAppKey} onSelect={onSelectApp} />
        </div>

        {/* Middle */}
        <div className="h-full min-w-0 flex-1">
          <ChatPanel
            appKey={selectedApp.key}
            appName={selectedApp.name}
            conversationId={conversationId}
            setConversationId={setConversationId}
            setInspectorCharts={setInspectorCharts}
            setInspectorChartJsonRaw={setInspectorChartJsonRaw}
            audience={audience}
            setReSummarizeFn={(fn) => {
              reSummarizeRef.current = fn;
            }}
          />
        </div>

        {/* Right */}
        <div className="h-full w-[360px] shrink-0 border-l">
          <InspectorPanel
            appKey={selectedApp.key}
            appName={selectedApp.name}
            conversationId={conversationId}
            charts={inspectorCharts}
            chartJsonRaw={inspectorChartJsonRaw}
            audience={selectedApp.key === "hr" ? audience : undefined}
            onAudienceChange={selectedApp.key === "hr" ? onAudienceChange : undefined}
            isSummarizing={selectedApp.key === "hr" ? isSummarizing : false}
          />
        </div>
      </div>
    </div>
  );
}
