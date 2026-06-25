"use client";

/* ======================================================================
   src/components/portal/AppShell.tsx
   --------------------------------------------------------------
   CHANGELOG (2026-03-03 12:xx +08:00)
   - Standardised mode naming usage in AppShell:
       • Treat store mode as canonical: "operational" | "conversation"
       • UI label still shows "Conversational" for "conversation"
       • uiVariant derived from canonical mode only
   - Backward compatible: No reliance on legacy string "conversational"
   - No any; no behavioural refactor; existing drawers/UX unchanged

   CHANGELOG (2026-03-05 14:xx +08:00)
   - ✅ Tenant pill support added (both modes)
       • Sidebar now receives tenantLabel (desktop + mobile drawer)
   - ✅ Removed "mounted gate" state to satisfy strict lint:
       • NO setState inside useEffect (even setMounted(true))
       • Uses useSyncExternalStore for hydration-safe "hasMounted"
   - ✅ Backward compatible: drawers + inspector unchanged

   CHANGELOG (2026-03-23 +08:00)
   - ✅ ADD: i18n support via useI18n()
   - ✅ STRICT PATCH: replace visible AppShell UI strings only
   - ✅ KEEP: store/session/drawer/collapse/task logic unchanged
   - ✅ KEEP: layout, conditions, handlers, and animations unchanged

   CHANGELOG (2026-03-23 +08:00)
   - ✅ FIX: use translated app display name via apps.ts labelKey
   - ✅ FIX: header / mobile title / ChatPanel / InspectorPanel now use translated app label
   - ✅ KEEP: existing app config name unchanged for backward compatibility
   - ✅ KEEP: no logic change to app selection, tasks, or session flow

   2026-03-28
   - ✅ ADD: mini mode support (WeChat / demo)
   - ✅ HIDE: sidebar, desktop header, inspector in mini mode
   - ✅ KEEP: all scheduler / chat / task logic unchanged
   ====================================================================== */

import React, { useMemo, useRef, useState, useEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Menu,
  Settings2,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  CheckCircle2,
  Clock3,
  AlertTriangle,
} from "lucide-react";

import Sidebar from "./Sidebar";
import ChatPanel, {
  type WorkspaceStatus,
  type TaskLogEvent,
  type ChatPanelHandle,
  type SharedTaskLogItem,
} from "./ChatPanel";
import InspectorPanel, { type AudienceMode, type TaskLogItem } from "./InspectorPanel";
import { APPS, type AppKey } from "./apps";
import type { ChartSpec } from "./ChartBlock";
import InteractionModeSwitch from "./InteractionModeSwitch";

import { usePortalSession } from "@/components/portal/state/PortalSessionStore";
import { useTenantLabel } from "@/components/portal/tenantLabel";
import { useI18n } from "@/i18n/LanguageProvider";
import { APP_MODE_SUPPORT } from "@/components/portal/apps";

/* =========================================================
   Helpers
   ========================================================= */

function audienceStorageKey(appKey: AppKey) {
  return `axtrace:audience:last:${appKey}`;
}
function uiStorageKey(k: string) {
  return `axtrace:ui:${k}`;
}

function formatElapsed(ms?: number) {
  if (!ms || ms < 0) return "";
  const s = Math.round(ms / 100) / 10;
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rs = Math.round((s - m * 60) * 10) / 10;
  return `${m}m ${rs}s`;
}

function hhmmFromTs(ts: number) {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** Tiny list on top of operational mode (unchanged) */
function TaskLogMini() {
  const { tasks } = usePortalSession();
  const { t } = useI18n();

  function iconForStatus(status: "running" | "done" | "error") {
    if (status === "done") return <CheckCircle2 size={14} className="opacity-80" />;
    if (status === "error") return <AlertTriangle size={14} className="opacity-80" />;
    return <Clock3 size={14} className="opacity-80" />;
  }

  if (!tasks || tasks.length === 0) return null;

  return (
    <div className="px-3 sm:px-4 pt-3" aria-label={t("appShell.executedTasks")}>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-semibold opacity-70">{t("appShell.executedTasks")}</div>
        <div className="text-[11px] opacity-50">
          {tasks.length} {t("appShell.total")}
        </div>
      </div>

      <div className="space-y-2">
        {tasks.slice(0, 6).map((task) => (
          <div
            key={task.id}
            className="rounded-2xl border px-3 py-2"
            style={{
              borderColor: "var(--ax-border-active)",
              background: "color-mix(in srgb, var(--ax-panel) 92%, white 8%)",
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold">
                    {iconForStatus(task.status)}
                    {task.label || t("appShell.task")}
                  </span>
                  {task.elapsedMs ? (
                    <span className="text-[11px] opacity-60">{formatElapsed(task.elapsedMs)}</span>
                  ) : null}
                </div>

                <div className="mt-1 text-xs opacity-70 break-words">{task.prompt}</div>
              </div>

              <span
                className="shrink-0 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  background:
                    task.status === "done"
                      ? "rgba(34,197,94,0.12)"
                      : task.status === "error"
                        ? "rgba(239,68,68,0.12)"
                        : "rgba(59,130,246,0.12)",
                  border:
                    task.status === "done"
                      ? "1px solid rgba(34,197,94,0.28)"
                      : task.status === "error"
                        ? "1px solid rgba(239,68,68,0.28)"
                        : "1px solid rgba(59,130,246,0.28)",
                }}
              >
                {task.status === "done"
                  ? t("appShell.done")
                  : task.status === "error"
                    ? t("appShell.error")
                    : t("appShell.running")}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

type AppShellProps = {
  isMiniMode?: boolean;
  forcedAppKey?: AppKey;
};

export default function AppShell({
  isMiniMode = false,
  forcedAppKey,
}: AppShellProps) {

  const { t } = useI18n();

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    mode,
    hydrateChatFromLastExecution,
    addTask,
    updateTask,
    setLastExecution,
    tasks,

  } = usePortalSession();

  const tenantLabel = useTenantLabel();

  const fallbackKey = "opsIntake" as AppKey;

  const selectedAppKey: AppKey = useMemo(() => {
    if (forcedAppKey) return forcedAppKey;

    const rawApp = searchParams?.get("app");
    const matchedApp = APPS.find((app) => app.key === rawApp);

    return matchedApp?.key ?? fallbackKey;
  }, [forcedAppKey, searchParams]);

  const selectedApp = useMemo(() => {
    const app = APPS.find((a) => a.key === selectedAppKey);

    if (!app) {
      throw new Error(`[AppShell] Unknown appKey=${selectedAppKey}`);
    }

    return app;
  }, [selectedAppKey]);

  const appDisplayName = useMemo(() => {
    if (!selectedApp) return "";
    return selectedApp.labelKey ? t(selectedApp.labelKey) : selectedApp.name;
  }, [selectedApp, t]);

  const centerRef = useRef<HTMLDivElement | null>(null);
  const lastModeRef = useRef(mode);

  useEffect(() => {
    if (lastModeRef.current === mode) return;
    lastModeRef.current = mode;

    const el = centerRef.current;
    if (!el) return;

    el.classList.remove("ax-wow-swap");
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    el.offsetHeight;
    el.classList.add("ax-wow-swap");

    const timeout = window.setTimeout(() => el.classList.remove("ax-wow-swap"), 260);
    return () => window.clearTimeout(timeout);
  }, [mode]);

  const [conversationId, setConversationIdState] = useState<string>("");

  const [inspectorCharts, setInspectorCharts] = useState<ChartSpec[]>([]);
  const [inspectorChartJsonRaw, setInspectorChartJsonRaw] = useState<string>("");

  const [audience, setAudience] = useState<AudienceMode>("employee");
  const [isSummarizing, setIsSummarizing] = useState(false);
  const reSummarizeRef = useRef<((next: AudienceMode) => Promise<void>) | null>(null);

  const [workspaceStatus, setWorkspaceStatus] = useState<WorkspaceStatus>({
    isThinking: false,
    seconds: 0,
    label: t("common.ready"),
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const [sidebarMounted, setSidebarMounted] = useState(false);
  const [inspectorMounted, setInspectorMounted] = useState(false);

  const anyDrawerOpen = sidebarOpen || inspectorOpen;

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(true);

  useEffect(() => {
    try {
      const s = localStorage.getItem(uiStorageKey("sidebarCollapsed"));
      const i = localStorage.getItem(uiStorageKey("inspectorCollapsed"));
      if (s === "1") setSidebarCollapsed(true);
      if (i === "1") setInspectorCollapsed(true);
    } catch { }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(uiStorageKey("sidebarCollapsed"), sidebarCollapsed ? "1" : "0");
    } catch { }
  }, [sidebarCollapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(uiStorageKey("inspectorCollapsed"), inspectorCollapsed ? "1" : "0");
    } catch { }
  }, [inspectorCollapsed]);

  useEffect(() => {
    if (sidebarOpen) setSidebarMounted(true);
    else {
      const timeout = window.setTimeout(() => setSidebarMounted(false), 220);
      return () => window.clearTimeout(timeout);
    }
  }, [sidebarOpen]);

  useEffect(() => {
    if (inspectorOpen) setInspectorMounted(true);
    else {
      const timeout = window.setTimeout(() => setInspectorMounted(false), 220);
      return () => window.clearTimeout(timeout);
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
    if (!sidebarOpen && !inspectorOpen) return;

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSidebarOpen(false);
        setInspectorOpen(false);
      }
    };

    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [sidebarOpen, inspectorOpen]);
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
    } catch { }
  }, [selectedAppKey, audience]);

  const modeLabel = mode === "operational" ? t("common.operational") : t("common.conversational");
  const uiVariant = mode === "operational" ? "workspace" : "classic";

  const inspectorTaskLog: TaskLogItem[] = useMemo(() => {
    const appKey = selectedApp?.key;
    if (!appKey) return [];

    return (tasks ?? [])
      .filter((task) => String(task.appKey) === String(appKey))
      .slice(0, 12)
      .map((task) => ({
        appKey: task.appKey,
        appName: appDisplayName || t("appShell.app"),
        kind: (task.kind as TaskLogItem["kind"]) ?? "user_send",
        text: task.prompt,
        ts: hhmmFromTs(task.ts),
        conversationId,
      }));
  }, [tasks, selectedApp?.key, appDisplayName, conversationId, t]);

  const sharedTaskLogForChatPanel: SharedTaskLogItem[] = useMemo(() => {
    const appKey = selectedApp?.key;
    if (!appKey) return [];
    return (tasks ?? [])
      .filter((task) => String(task.appKey) === String(appKey))
      .map((task) => ({
        text: String(task.prompt ?? ""),
        kind: (task.kind as SharedTaskLogItem["kind"]) ?? "user_send",
      }));
  }, [tasks, selectedApp?.key]);

  const chatPanelRef = useRef<ChatPanelHandle | null>(null);

  const handleInsertPrompt = useMemo(() => {
    return (text: string) => {
      const taskText = String(text ?? "");
      chatPanelRef.current?.setDraft(taskText, { append: false, focus: true });
      setInspectorOpen(false);
    };
  }, []);

  function onSelectApp(nextKey: AppKey) {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.set("app", nextKey);

    const nextUrl = params.toString()
      ? `${pathname}?${params.toString()}`
      : pathname;

    router.replace(nextUrl, { scroll: false });

    setConversationIdState("");
    setInspectorCharts([]);
    setInspectorChartJsonRaw("");

    setSidebarOpen(false);
    setWorkspaceStatus({ isThinking: false, seconds: 0, label: t("common.ready") });

    hydrateChatFromLastExecution();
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
    <div className="h-[100dvh] w-full overflow-hidden flex bg-[var(--ax-bg)] text-[color:var(--ax-text)]">
      {/* DESKTOP SIDEBAR */}
      {!isMiniMode && (
        <div
          className={[
            "hidden md:flex h-full shrink-0 border-r relative",
            "transition-[width] duration-200 ease-out",
            sidebarCollapsed ? "w-[64px]" : "w-[280px]",
          ].join(" ")}
          style={{ borderColor: "var(--ax-border-active)" }}
        >
          <div className="min-w-0 flex-1 h-full overflow-hidden">
            <Sidebar
              selectedKey={selectedAppKey}
              onSelect={onSelectApp}
              collapsed={sidebarCollapsed}
              tenantLabel={tenantLabel}
            />
          </div>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={
              sidebarCollapsed ? t("appShell.expandSidebar") : t("appShell.collapseSidebar")
            }
            className={[
              "absolute -right-3 top-4 z-20",
              "h-7 w-7 rounded-full border shadow-sm",
              "bg-[var(--ax-panel)] text-[color:var(--ax-text)]",
              "flex items-center justify-center",
            ].join(" ")}
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>
      )}
      {/* CENTER */}
      <div
        ref={centerRef}
        className={[
          "flex-1 min-w-0 flex flex-col relative",
          "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          anyDrawerOpen
            ? "translate-x-[12px] scale-[0.97] rounded-2xl shadow-xl"
            : "translate-x-0 scale-100 rounded-none shadow-none",
          "pointer-events-auto",
          "overflow-hidden",
        ].join(" ")}
        style={{ background: isMiniMode ? "white" : "var(--ax-panel)" }}
      >
        {/* Desktop top bar */}
        {!isMiniMode && (
          <div
            className="hidden md:flex h-14 shrink-0 border-b items-center justify-between px-3 sm:px-4"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            <div className="min-w-0 flex items-center gap-2">
              <div className="font-semibold truncate">{appDisplayName}</div>
              <div className="text-xs opacity-60">• {modeLabel}</div>
            </div>

            <InteractionModeSwitch
              supportedModes={
                selectedAppKey
                  ? APP_MODE_SUPPORT[selectedAppKey]
                  : ["operational"]
              }
            />

            <div className="text-xs opacity-70" title={workspaceStatus.label}>
              {workspaceStatus.label}
            </div>
          </div>
        )}

        {/* Mobile top bar */}
        {!isMiniMode && (
          <div
            className="md:hidden h-12 shrink-0 border-b flex items-center px-2 gap-2"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            <button
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-[var(--ax-hover)] shrink-0"
              onClick={() => setSidebarOpen(true)}
              aria-label={t("appShell.openApps")}
              type="button"
            >
              <Menu size={18} />
            </button>

            <div className="flex-1 min-w-0 text-sm font-semibold truncate text-center">
              {appDisplayName || "Tracey"} <span className="opacity-60">• {modeLabel}</span>
            </div>

            <div className="shrink-0">
              <InteractionModeSwitch
                compact
                supportedModes={
                  selectedAppKey
                    ? APP_MODE_SUPPORT[selectedAppKey]
                    : ["operational"]
                }
              />
            </div>

            <button
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-[var(--ax-hover)] shrink-0"
              onClick={() => setInspectorOpen(true)}
              aria-label={t("appShell.openInspector")}
              type="button"
            >
              <Settings2 size={18} />
            </button>
          </div>
        )}

        {mode === "operational" ? <TaskLogMini /> : null}

        <div className="flex-1 min-h-0 min-w-0 overflow-hidden">
          <ChatPanel
            ref={(node) => {
              chatPanelRef.current = node;
            }}
            tenantLabel={tenantLabel}
            appKey={selectedApp.key}
            appName={appDisplayName}
            conversationId={conversationId}
            setConversationId={(id) => setConversationIdState(id)}
            setInspectorCharts={setInspectorCharts}
            setInspectorChartJsonRaw={setInspectorChartJsonRaw}
            audience={audience}
            setReSummarizeFn={(fn) => {
              reSummarizeRef.current = fn;
            }}
            uiVariant={uiVariant}
            onWorkspaceStatus={(s) => setWorkspaceStatus(s)}
            hideClassicHeader={true}
            sharedTaskLog={sharedTaskLogForChatPanel}
            onTask={(evt: TaskLogEvent) => {
              const taskId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

              const promptText = String(evt.text ?? "").trim();
              const kind = evt.kind ?? "user_send";

              addTask({
                id: taskId,
                ts: Date.now(),
                appKey: selectedApp.key,
                kind,
                label: appDisplayName,
                prompt: promptText || "—",
                status: "done",
              });

              if (promptText) {
                setLastExecution(promptText, "");
                updateTask(taskId, { elapsedMs: undefined });
              }
            }}
          />
        </div>
      </div>

      {/* DESKTOP INSPECTOR */}
      {!isMiniMode && (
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
            aria-label={
              inspectorCollapsed ? t("appShell.expandInspector") : t("appShell.collapseInspector")
            }
            className={[
              "absolute -left-3 top-4 z-20",
              "h-7 w-7 rounded-full border shadow-sm",
              "bg-[var(--ax-panel)] text-[color:var(--ax-text)]",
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
                aria-label={t("appShell.openInspector")}
                title={t("inspector.title")}
                className="h-10 w-10 rounded-xl flex items-center justify-center hover:bg-[var(--ax-hover)]"
              >
                <Settings2 size={18} className="opacity-80" />
              </button>
            </div>
          ) : (
            <div className="min-w-0 flex-1 h-full overflow-y-auto">
              <InspectorPanel
                appKey={selectedApp.key}
                appName={appDisplayName}
                conversationId={conversationId}
                charts={inspectorCharts}
                chartJsonRaw={inspectorChartJsonRaw}
                audience={selectedApp.key === "hr" ? audience : undefined}
                onAudienceChange={selectedApp.key === "hr" ? onAudienceChange : undefined}
                isSummarizing={selectedApp.key === "hr" ? isSummarizing : false}
                taskLog={inspectorTaskLog}
                onInsertPrompt={handleInsertPrompt}
              />
            </div>
          )}
        </div>
      )}

      {/* MOBILE SIDEBAR DRAWER */}
      {!isMiniMode && sidebarMounted && (
        <div className="fixed inset-0 z-50 md:hidden pointer-events-auto">
          <button
            type="button"
            aria-label={t("appShell.closeSidebar")}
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
              "bg-[var(--ax-panel)]",
              "border-r",
              "ring-1 shadow-2xl",
              "transition-transform duration-200 ease-out will-change-transform",
              sidebarOpen ? "translate-x-0" : "-translate-x-full",
              "rounded-r-2xl overflow-hidden",
            ].join(" ")}
            style={{
              borderColor: "var(--ax-border-active)",
              boxShadow: "0 0 0 1px var(--ax-border-active), 0 18px 60px rgba(0,0,0,.45)",
            }}
          >
            <div
              className="h-12 border-b flex items-center justify-between px-3"
              style={{ borderColor: "var(--ax-border-active)" }}
            >
              <div className="text-sm font-semibold">{t("platform.apps")}</div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-[var(--ax-hover)]"
                aria-label={t("common.close")}
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <div className="h-[calc(100%-3rem)] bg-[var(--ax-panel)]">
              <Sidebar
                selectedKey={selectedAppKey}
                onSelect={onSelectApp}
                collapsed={false}
                tenantLabel={tenantLabel}
              />
            </div>
          </div>
        </div>
      )}

      {/* MOBILE INSPECTOR DRAWER */}
      {!isMiniMode && inspectorMounted && (
        <div className="fixed inset-0 z-50 lg:hidden pointer-events-auto">
          <button
            type="button"
            aria-label={t("appShell.closeInspector")}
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
              "bg-[var(--ax-panel)]",
              "border-l",
              "ring-1 shadow-2xl",
              "transition-transform duration-200 ease-out will-change-transform",
              inspectorOpen ? "translate-x-0" : "translate-x-full",
              "rounded-l-2xl overflow-hidden",
            ].join(" ")}
            style={{
              borderColor: "var(--ax-border-active)",
              boxShadow: "0 0 0 1px var(--ax-border-active), 0 18px 60px rgba(0,0,0,.45)",
            }}
          >
            <div
              className="h-12 border-b flex items-center justify-between px-3"
              style={{ borderColor: "var(--ax-border-active)" }}
            >
              <div className="text-sm font-semibold">{t("inspector.title")}</div>
              <button
                onClick={() => setInspectorOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-[var(--ax-hover)]"
                aria-label={t("common.close")}
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <div className="h-[calc(100%-3rem)] overflow-y-auto bg-[var(--ax-panel)]">
              <InspectorPanel
                appKey={selectedApp.key}
                appName={appDisplayName}
                conversationId={conversationId}
                charts={inspectorCharts}
                chartJsonRaw={inspectorChartJsonRaw}
                audience={selectedApp.key === "hr" ? audience : undefined}
                onAudienceChange={selectedApp.key === "hr" ? onAudienceChange : undefined}
                isSummarizing={selectedApp.key === "hr" ? isSummarizing : false}
                taskLog={inspectorTaskLog}
                onInsertPrompt={handleInsertPrompt}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}