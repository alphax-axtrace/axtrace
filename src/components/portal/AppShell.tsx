"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { Menu, Settings2, X } from "lucide-react";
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

  const [audience, setAudience] = useState<AudienceMode>("employee");
  const [isSummarizing, setIsSummarizing] = useState(false);

  const reSummarizeRef = useRef<((next: AudienceMode) => Promise<void>) | null>(
    null
  );

  // Mobile drawer states (open/close intent)
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  // Keep drawers mounted for smooth close animation
  const [sidebarMounted, setSidebarMounted] = useState(false);
  const [inspectorMounted, setInspectorMounted] = useState(false);

  const anyDrawerOpen = sidebarOpen || inspectorOpen;

  // Mount/unmount with animation timing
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

  // Lock background scroll while any drawer is open (iOS-friendly)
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

  // Load persisted audience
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

  // Persist audience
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

  if (!selectedApp) return null;

  return (
    <div className="h-dvh w-full overflow-hidden flex">
      {/* ================= DESKTOP SIDEBAR ================= */}
      <div className="hidden md:block h-full w-[280px] shrink-0 border-r">
        <Sidebar selectedKey={selectedAppKey} onSelect={onSelectApp} />
      </div>

      {/* ================= CENTER COLUMN ================= */}
      <div
        className={[
          "flex-1 min-w-0 flex flex-col",
          "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          anyDrawerOpen
            ? "translate-x-[12px] scale-[0.97] rounded-2xl shadow-xl"
            : "translate-x-0 scale-100 rounded-none shadow-none",
          anyDrawerOpen ? "pointer-events-none" : "pointer-events-auto",
          // prevents ugly overflow when rounded
          anyDrawerOpen ? "overflow-hidden" : "overflow-hidden",
        ].join(" ")}
        style={{
          background: "var(--ax-panel)",
        }}
      >
        {/* ===== Mobile Top Bar ===== */}
        <div className="md:hidden h-12 shrink-0 border-b flex items-center justify-between px-2">
          <button
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg hover:bg-black/5"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open apps"
            type="button"
          >
            <Menu size={18} />
          </button>

          <div className="text-sm font-semibold truncate px-2">
            {selectedApp.name}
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

        {/* ===== Chat Area ===== */}
        <div className="flex-1 min-h-0 min-w-0 overflow-hidden">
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
      </div>

      {/* ================= DESKTOP INSPECTOR ================= */}
      <div className="hidden lg:block h-full w-[360px] shrink-0 border-l overflow-y-auto">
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

      {/* ================= MOBILE SIDEBAR DRAWER ================= */}
      {sidebarMounted && (
        <div className="fixed inset-0 z-50 md:hidden pointer-events-auto">
          {/* Backdrop */}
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

          {/* Sheet (SOLID + CLEAR) */}
          <div
            className={[
              "absolute left-0 top-0 h-full w-[82vw] max-w-[320px]",
              "bg-white dark:bg-[#0b0f14]", // ✅ solid surface
              "border-r border-black/10 dark:border-white/10",
              "ring-1 ring-black/10 dark:ring-white/10", // ✅ crisp edge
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

            {/* Solid body wrapper (prevents bleed / washout) */}
            <div className="h-[calc(100%-3rem)] bg-white dark:bg-[#0b0f14]">
              <Sidebar selectedKey={selectedAppKey} onSelect={onSelectApp} />
            </div>
          </div>
        </div>
      )}

      {/* ================= MOBILE INSPECTOR DRAWER ================= */}
      {inspectorMounted && (
        <div className="fixed inset-0 z-50 lg:hidden pointer-events-auto">
          {/* Backdrop */}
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

          {/* Sheet (SOLID + CLEAR) */}
          <div
            className={[
              "absolute right-0 top-0 h-full w-[92vw] max-w-md",
              "bg-white dark:bg-[#0b0f14]", // ✅ solid surface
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

            {/* Solid body wrapper */}
            <div className="h-[calc(100%-3rem)] overflow-y-auto bg-white dark:bg-[#0b0f14]">
              <InspectorPanel
                appKey={selectedApp.key}
                appName={selectedApp.name}
                conversationId={conversationId}
                charts={inspectorCharts}
                chartJsonRaw={inspectorChartJsonRaw}
                audience={selectedApp.key === "hr" ? audience : undefined}
                onAudienceChange={
                  selectedApp.key === "hr" ? onAudienceChange : undefined
                }
                isSummarizing={selectedApp.key === "hr" ? isSummarizing : false}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
