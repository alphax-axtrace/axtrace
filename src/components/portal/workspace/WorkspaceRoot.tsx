/* ======================================================================
   FILE 3/3
   src/components/portal/workspace/WorkspaceRoot.tsx
   (Workspace execution-only: pass showTranscript={false} ALWAYS,
    wire Thinking status into WorkspaceCanvas header)
   ====================================================================== */

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Menu,
  Settings2,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";

import Sidebar from "../Sidebar";
import ChatPanel, { type AssistantAnswerEvent, type TaskLogEvent, type WorkspaceStatus } from "../ChatPanel";
import InspectorPanel, { type AudienceMode } from "../InspectorPanel";
import { APPS, type AppKey } from "../apps";
import type { ChartSpec } from "../ChartBlock";
import WorkspaceCanvas from "./WorkspaceCanvas";

function audienceStorageKey(appKey: AppKey) {
  return `axtrace:audience:last:${appKey}`;
}
function uiStorageKey(k: string) {
  return `axtrace:ui:${k}`;
}
function defaultAppKey(): AppKey {
  const hasTracey = APPS.some((a) => a.key === "tracey");
  if (hasTracey) return "tracey";
  return (APPS[0]?.key ?? "tracey") as AppKey;
}

export default function WorkspaceRoot() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [selectedAppKey, setSelectedAppKey] = useState<AppKey>(() => defaultAppKey());
  const selectedApp = useMemo(
    () => APPS.find((a) => a.key === selectedAppKey) ?? APPS[0],
    [selectedAppKey]
  );

  const [conversationId, setConversationId] = useState<string>("");

  const [inspectorCharts, setInspectorCharts] = useState<ChartSpec[]>([]);
  const [inspectorChartJsonRaw, setInspectorChartJsonRaw] = useState<string>("");

  const [audience, setAudience] = useState<AudienceMode>("employee");
  const [isSummarizing, setIsSummarizing] = useState(false);

  const reSummarizeRef = useRef<((next: AudienceMode) => Promise<void>) | null>(null);

  const [taskLogByApp, setTaskLogByApp] = useState<Record<string, TaskLogEvent[]>>({});

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const [sidebarMounted, setSidebarMounted] = useState(false);
  const [inspectorMounted, setInspectorMounted] = useState(false);

  const anyDrawerOpen = sidebarOpen || inspectorOpen;

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);

  const [lastAnswerByApp, setLastAnswerByApp] = useState<Record<string, string>>({});
  const [lastPrompt, setLastPrompt] = useState("");

  // ✅ NEW: workspace status displayed in WorkspaceCanvas header
  const [statusByApp, setStatusByApp] = useState<Record<string, WorkspaceStatus>>({});

  useEffect(() => {
    try {
      const s = localStorage.getItem(uiStorageKey("sidebarCollapsed"));
      const i = localStorage.getItem(uiStorageKey("inspectorCollapsed"));
      if (s === "1") setSidebarCollapsed(true);
      if (i === "1") setInspectorCollapsed(true);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(uiStorageKey("sidebarCollapsed"), sidebarCollapsed ? "1" : "0");
    } catch {}
  }, [sidebarCollapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(uiStorageKey("inspectorCollapsed"), inspectorCollapsed ? "1" : "0");
    } catch {}
  }, [inspectorCollapsed]);

  useEffect(() => {
    if (sidebarOpen) setSidebarMounted(true);
    else {
      const t = window.setTimeout(() => setSidebarMounted(false), 220);
      return () => window.clearTimeout(t);
    }
  }, [sidebarOpen]);

  useEffect(() => {
    if (inspectorOpen) setInspectorMounted(true);
    else {
      const t = window.setTimeout(() => setInspectorMounted(false), 220);
      return () => window.clearTimeout(t);
    }
  }, [inspectorOpen]);

  useEffect(() => {
    const body = document.body;
    if (!anyDrawerOpen) return;

    const prevOverflow = body.style.overflow;
    const prevTouchAction = body.style.touchAction;

    body.style.overflow = "hidden";
    body.style.touchAction = "none";

    return () => {
      body.style.overflow = prevOverflow;
      body.style.touchAction = prevTouchAction;
    };
  }, [anyDrawerOpen]);

  useEffect(() => {
    try {
      const key = audienceStorageKey(selectedAppKey);
      const saved = localStorage.getItem(key);
      if (saved === "employee" || saved === "hr") setAudience(saved);
      else setAudience("employee");
    } catch {
      setAudience("employee");
    }
  }, [selectedAppKey]);

  useEffect(() => {
    try {
      const key = audienceStorageKey(selectedAppKey);
      localStorage.setItem(key, audience);
    } catch {}
  }, [selectedAppKey, audience]);

  function onSelectApp(nextKey: AppKey) {
    setSelectedAppKey(nextKey);
    setConversationId("");
    setInspectorCharts([]);
    setInspectorChartJsonRaw("");
    setSidebarOpen(false);
  }

  async function onAudienceChange(next: AudienceMode) {
    setAudience(next);

    if (selectedApp?.key !== "hr") return;
    if (!reSummarizeRef.current) return;

    setIsSummarizing(true);
    try {
      await reSummarizeRef.current(next);
    } finally {
      setIsSummarizing(false);
    }
  }

  function onAssistantAnswer(evt: AssistantAnswerEvent) {
    setLastAnswerByApp((prev) => ({ ...prev, [evt.appKey]: evt.answer }));
  }

  function onTask(evt: TaskLogEvent) {
    setTaskLogByApp((prev) => {
      const cur = prev[evt.appKey] ?? [];
      const next = [evt, ...cur].slice(0, 40);
      return { ...prev, [evt.appKey]: next };
    });
  }

function onWorkspaceStatus(appKey: AppKey, s: WorkspaceStatus) {
  setStatusByApp((prev) => {
    const cur = prev[appKey];
    if (
      cur &&
      cur.isThinking === s.isThinking &&
      cur.seconds === s.seconds &&
      cur.label === s.label
    ) {
      return prev; // ✅ no change -> avoid rerender
    }
    return { ...prev, [appKey]: s };
  });
}

  if (!selectedApp) return null;

  const lastAnswer = lastAnswerByApp[selectedApp.key] ?? "";
  const taskLog = taskLogByApp[selectedApp.key] ?? [];
  const status = statusByApp[selectedApp.key]?.label ?? "Ready";

  return (
    <div className="h-dvh w-full overflow-hidden flex">
      {/* DESKTOP SIDEBAR */}
      <div
        className={[
          "hidden md:flex h-full shrink-0 border-r relative",
          "transition-[width] duration-200 ease-out",
          sidebarCollapsed ? "w-[64px]" : "w-[280px]",
        ].join(" ")}
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        <div className="min-w-0 flex-1 h-full overflow-hidden">
          <Sidebar selectedKey={selectedAppKey} onSelect={onSelectApp} collapsed={sidebarCollapsed} />
        </div>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((v) => !v)}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={[
            "absolute -right-3 top-4 z-20",
            "h-7 w-7 rounded-full border shadow-sm",
            "bg-[var(--ax-panel)] text-[var(--ax-text)]",
            "flex items-center justify-center",
          ].join(" ")}
          style={{ borderColor: "var(--ax-border-active)" }}
        >
          {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      {/* CENTER */}
      <div
        className={[
          "flex-1 min-w-0 flex flex-col relative",
          "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          anyDrawerOpen
            ? "translate-x-[12px] scale-[0.97] rounded-2xl shadow-xl"
            : "translate-x-0 scale-100 rounded-none shadow-none",
          anyDrawerOpen ? "pointer-events-none" : "pointer-events-auto",
          "overflow-hidden",
        ].join(" ")}
        style={{ background: "var(--ax-panel)" }}
      >
        {/* Mobile top bar */}
        <div className="md:hidden h-12 shrink-0 border-b flex items-center justify-between px-2">
          <button
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg hover:bg-black/5"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open apps"
            type="button"
          >
            <Menu size={18} />
          </button>

          <div className="text-sm font-semibold truncate px-2" suppressHydrationWarning>
            {mounted ? selectedApp.name : "AxTrace"}{" "}
            <span className="opacity-60">• Workspace</span>
          </div>

          <button
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg hover:bg-black/5"
            onClick={() => setInspectorOpen(true)}
            aria-label="Open inspector"
            type="button"
          >
            <Settings2 size={18} />
          </button>
        </div>

        {/* Canvas */}
        <div className="flex-1 min-h-0 min-w-0 overflow-y-auto">
          <WorkspaceCanvas
            appKey={selectedApp.key}
            appName={selectedApp.name}
            lastAnswer={lastAnswer}
            lastPrompt={lastPrompt ?? ""}   // ✅ add this
            statusLabel={status}
          />
        </div>

        {/* Composer ONLY (no chat transcript) */}
        <div className="shrink-0 border-t" style={{ borderColor: "var(--ax-border-active)" }}>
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
            uiVariant="workspace"
            onAssistantAnswer={onAssistantAnswer}
            onTask={onTask}
            onWorkspaceStatus={(s) => onWorkspaceStatus(selectedApp.key, s)}
            // ✅ KEY: make workspace execution-only
            showTranscript={false}
          />
        </div>
      </div>

      {/* DESKTOP INSPECTOR */}
      <div
        className={[
          "hidden lg:flex h-full shrink-0 border-l relative",
          "transition-[width] duration-200 ease-out",
          inspectorCollapsed ? "w-[56px]" : "w-[360px]",
        ].join(" ")}
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        <button
          type="button"
          onClick={() => setInspectorCollapsed((v) => !v)}
          aria-label={inspectorCollapsed ? "Expand inspector" : "Collapse inspector"}
          className={[
            "absolute -left-3 top-4 z-20",
            "h-7 w-7 rounded-full border shadow-sm",
            "bg-[var(--ax-panel)] text-[var(--ax-text)]",
            "flex items-center justify-center",
          ].join(" ")}
          style={{ borderColor: "var(--ax-border-active)" }}
        >
          {inspectorCollapsed ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}
        </button>

        {inspectorCollapsed ? (
          <div className="w-full h-full flex flex-col items-center pt-14">
            <button
              type="button"
              onClick={() => setInspectorCollapsed(false)}
              aria-label="Open inspector"
              title="Inspector"
              className="h-10 w-10 rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5"
            >
              <Settings2 size={18} className="opacity-80" />
            </button>
          </div>
        ) : (
          <div className="min-w-0 flex-1 h-full overflow-y-auto">
            <InspectorPanel
              appKey={selectedApp.key}
              appName={selectedApp.name}
              conversationId={conversationId}
              charts={inspectorCharts}
              chartJsonRaw={inspectorChartJsonRaw}
              audience={selectedApp.key === "hr" ? audience : undefined}
              onAudienceChange={selectedApp.key === "hr" ? onAudienceChange : undefined}
              isSummarizing={selectedApp.key === "hr" ? isSummarizing : false}
              taskLog={taskLog}
            />
          </div>
        )}
      </div>

      {/* MOBILE SIDEBAR DRAWER */}
      {sidebarMounted && (
        <div className="fixed inset-0 z-50 md:hidden pointer-events-auto">
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className={[
              "absolute inset-0 transition-opacity duration-200 ease-out",
              sidebarOpen
                ? "opacity-100 bg-black/40 backdrop-blur-[2px]"
                : "opacity-0 bg-black/40 backdrop-blur-[2px]",
            ].join(" ")}
          />

          <div
            className={[
              "absolute left-0 top-0 h-full w-[82vw] max-w-[320px]",
              "bg-white dark:bg-[#0b0f14]",
              "border-r border-black/10 dark:border-white/10",
              "ring-1 ring-black/10 dark:ring-white/10",
              "shadow-2xl",
              "transition-transform duration-200 ease-out will-change-transform",
              sidebarOpen ? "translate-x-0" : "-translate-x-full",
              "rounded-r-2xl overflow-hidden",
            ].join(" ")}
          >
            <div className="h-12 border-b border-black/10 dark:border-white/10 flex items-center justify-between px-3">
              <div className="text-sm font-semibold">Apps</div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
                aria-label="Close"
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <div className="h-[calc(100%-3rem)] bg-white dark:bg-[#0b0f14]">
              <Sidebar selectedKey={selectedAppKey} onSelect={onSelectApp} collapsed={false} />
            </div>
          </div>
        </div>
      )}

      {/* MOBILE INSPECTOR DRAWER */}
      {inspectorMounted && (
        <div className="fixed inset-0 z-50 lg:hidden pointer-events-auto">
          <button
            type="button"
            aria-label="Close inspector"
            onClick={() => setInspectorOpen(false)}
            className={[
              "absolute inset-0 transition-opacity duration-200 ease-out",
              inspectorOpen
                ? "opacity-100 bg-black/40 backdrop-blur-[2px]"
                : "opacity-0 bg-black/40 backdrop-blur-[2px]",
            ].join(" ")}
          />

          <div
            className={[
              "absolute right-0 top-0 h-full w-[92vw] max-w-md",
              "bg-white dark:bg-[#0b0f14]",
              "border-l border-black/10 dark:border-white/10",
              "ring-1 ring-black/10 dark:ring-white/10",
              "shadow-2xl",
              "transition-transform duration-200 ease-out will-change-transform",
              inspectorOpen ? "translate-x-0" : "translate-x-full",
              "rounded-l-2xl overflow-hidden",
            ].join(" ")}
          >
            <div className="h-12 border-b border-black/10 dark:border-white/10 flex items-center justify-between px-3">
              <div className="text-sm font-semibold">Inspector</div>
              <button
                onClick={() => setInspectorOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
                aria-label="Close"
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <div className="h-[calc(100%-3rem)] overflow-y-auto bg-white dark:bg-[#0b0f14]">
              <InspectorPanel
                appKey={selectedApp.key}
                appName={selectedApp.name}
                conversationId={conversationId}
                charts={inspectorCharts}
                chartJsonRaw={inspectorChartJsonRaw}
                audience={selectedApp.key === "hr" ? audience : undefined}
                onAudienceChange={selectedApp.key === "hr" ? onAudienceChange : undefined}
                isSummarizing={selectedApp.key === "hr" ? isSummarizing : false}
                taskLog={taskLog}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
