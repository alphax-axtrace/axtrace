"use client";

import { useMemo, useState } from "react";
import Sidebar from "./Sidebar";
import ChatPanel from "./ChatPanel";
import InspectorPanel from "./InspectorPanel";
import { APPS, type AppKey } from "./apps";
import type { ChartSpec } from "./ChartBlock";

export default function AppShell() {
  const [selectedAppKey, setSelectedAppKey] = useState<AppKey>(APPS[0]?.key);
  const selectedApp = useMemo(
    () => APPS.find((a) => a.key === selectedAppKey) ?? APPS[0],
    [selectedAppKey]
  );

  const [conversationId, setConversationId] = useState<string>("");

  const [inspectorCharts, setInspectorCharts] = useState<ChartSpec[]>([]);
  const [inspectorChartJsonRaw, setInspectorChartJsonRaw] = useState<string>("");

  function onSelectApp(nextKey: AppKey) {
    setSelectedAppKey(nextKey);
    setConversationId("");
    setInspectorCharts([]);
    setInspectorChartJsonRaw("");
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
          />
        </div>
      </div>
    </div>
  );
}
