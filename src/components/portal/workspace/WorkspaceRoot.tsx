"use client";

/* ======================================================================
   src/components/portal/workspace/WorkspaceRoot.tsx
   --------------------------------------------------------------

   PURPOSE

    Controls:
    1. overall layout structure
    2. ChatPanel / Composer visibility
    3. dashboard vs chat experience

    Acts as:
      layout controller (critical layer)

   CHANGELOG (2026-03-24 +08:00)
   - ✅ I18N PATCH: preserve existing logic and layout while localizing app/workspace display
     • add translated app display name via selectedApp.labelKey when available
     • keep selectedApp.name as safe fallback
     • replace hardcoded visible "Workspace" with t("platform.workspace")
     • pass translated appName into WorkspaceCanvas / ChatPanel / InspectorPanel
     • preserve all existing handlers, drawers, feature flags, and rendering flow
     • no business logic changes

   CHANGELOG (local timestamp: 2026-03-05 11:xx +08:00)
   - ✅ Tenant pill available in BOTH modes via shared hook (no hydration mismatch)
   - ✅ FIX: removed useEffect(setState) "cascading renders" warning
     • uses useSyncExternalStore snapshot (server: "multi · prod", client: real)
   - ✅ Pass tenantLabel into <Sidebar /> (desktop + mobile drawer)
   - ✅ Strict types: no any
   - ✅ Backward compatible: keeps panel open/close + drawers

   CHANGELOG (2026-03-06 +08:00)
   - ✅ FIX: Removed premature wiring for outputJson / onRerun / onOperationalOutputJson
     • WorkspaceCanvas currently renders operational UI by parsing lastAnswer (assistant answer)
     • ChatPanelHandle does not expose sendText; ChatPanel props do not include onOperationalOutputJson
     • Avoids TS errors and keeps runtime behavior stable

   CHANGELOG (2026-03-06 23:xx +08:00)
   - ✅ FIX: Workspace operational UI not showing when backend returns structured output_json
     • Wire ChatPanel.onOperationalOutputJson(appKey, outputJson)
     • Backward compatible: store outputJson as prettified JSON string into lastAnswerByApp[appKey]
       so existing WorkspaceCanvas(lastAnswer) continues to work without signature changes
     • Keeps lastAnswerByApp updates for normal assistant answers (conversation mode etc.)

   CHANGELOG (2026-03-11 +08:00)
   - ✅ ADD: local feature flag to temporarily hide Scheduler workspace chatbot panel
   - ✅ FIX: scheduler app no longer renders bottom ChatPanel while feature flag is disabled
   - ✅ KEEP: ChatPanel component implementation intact for future re-enable
   - ✅ KEEP: other workspace apps remain unchanged

   2026-05-05
    - UPDATE: extend dashboard-only condition to include opsIntake
    - KEEP: workforce_insight behavior unchanged
    - FIX: ensure opsIntake does not render ChatPanel
    - NOTE: aligns opsIntake UX with Workforce Insight (dashboard-only)
   ====================================================================== */

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import { buildSidebar, getSidebarAppKeys } from "../sidebarBuilder";
import { TENANT_POLICY } from "../tenantPolicy";
import { isSidebarRbacEnabled } from "../sidebarRbac";
import ChatPanel, {
  type AssistantAnswerEvent,
  type ChatPanelHandle,
  type TaskLogEvent,
  type WorkspaceStatus,
} from "../ChatPanel";
import InspectorPanel, { type AudienceMode } from "../InspectorPanel";
import { APPS, type AppKey } from "../apps";
import type { ChartSpec } from "../ChartBlock";
import WorkspaceCanvas from "./WorkspaceCanvas";

import InteractionModeSwitch from "../InteractionModeSwitch";
import { usePortalSession } from "@/components/portal/state/PortalSessionStore";
import { useTenantLabel } from "@/components/portal/tenantLabel";
import { useI18n } from "@/i18n/LanguageProvider";
import { APP_MODE_SUPPORT } from "@/components/portal/apps";

/* =========================================================
   Feature flags
========================================================= */

const ENABLE_SCHEDULER_CHAT = false;

/* =========================================================
   Helpers (no any)
========================================================= */

function audienceStorageKey(appKey: AppKey) {
  return `axtrace:audience:last:${appKey}`;
}
function uiStorageKey(k: string) {
  return `axtrace:ui:${k}`;
}

function safePrettyJson(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (v && typeof v === "object") {
    try {
      return JSON.stringify(v, null, 2);
    } catch {
      return "";
    }
  }
  return "";
}

function normalizeRequestedAppKey(raw: string | null): AppKey | null {
  const value = String(raw || "")
    .trim()
    .toLowerCase();

  if (!value) {
    return null;
  }

  return value in APP_MODE_SUPPORT ? (value as AppKey) : null;
}

type WorkspaceRootProps = {
  isMiniMode?: boolean;
  forcedAppKey?: AppKey | null;
  currentTenantId?: string | null;
  currentUserRole?: string | null;
};

type TenantKey = keyof typeof TENANT_POLICY;

export default function WorkspaceRoot({
  isMiniMode = false,
  forcedAppKey = null,
  currentTenantId = null,
  currentUserRole = null,
}: WorkspaceRootProps) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedAppKey = useMemo(() => {
    return normalizeRequestedAppKey(searchParams?.get("app") ?? null);
  }, [searchParams]);
  const { selectedAppKey: rawSelectedAppKey, setSelectedAppKey } =
    usePortalSession();

  useEffect(() => {
    if (rawSelectedAppKey) return;

    /**
     * SECURITY:
     * Do not trust ?app= until tenant policy has already resolved.
     * App selection must come from tenant-authorized sidebar/session only.
     */
  }, [rawSelectedAppKey]);

  const [conversationId, setConversationId] = useState<string>("");

  const [inspectorCharts, setInspectorCharts] = useState<ChartSpec[]>([]);
  const [inspectorChartJsonRaw, setInspectorChartJsonRaw] =
    useState<string>("");

  const [audience, setAudience] = useState<AudienceMode>("employee");
  const [isSummarizing, setIsSummarizing] = useState(false);

  const reSummarizeRef = useRef<((next: AudienceMode) => Promise<void>) | null>(
    null,
  );

  const [taskLogByApp, setTaskLogByApp] = useState<
    Record<string, TaskLogEvent[]>
  >({});

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const [sidebarMounted, setSidebarMounted] = useState(false);
  const [inspectorMounted, setInspectorMounted] = useState(false);

  const anyDrawerOpen = sidebarOpen || inspectorOpen;

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);

  const [lastAnswerByApp, setLastAnswerByApp] = useState<
    Record<string, string>
  >({});
  const [lastPrompt, setLastPrompt] = useState<string>("");

  const [statusByApp, setStatusByApp] = useState<
    Record<string, WorkspaceStatus>
  >({});

  const chatRef = useRef<ChatPanelHandle | null>(null);

  // ✅ tenant label (SSR-safe, no setState-in-effect)
  const tenantLabel = useTenantLabel();

  const resolvedTenantId = String(currentTenantId || "")
    .trim()
    .toLowerCase();

  const safeTenant: TenantKey | null =
    resolvedTenantId &&
    Object.prototype.hasOwnProperty.call(TENANT_POLICY, resolvedTenantId)
      ? (resolvedTenantId as TenantKey)
      : null;

  const isRbacTenant = Boolean(safeTenant && isSidebarRbacEnabled(safeTenant));

  const sidebarRbacProps = {
    currentUserRole,
    sidebarRbacMode: "enforced" as const,
  };

  const visibleAppKeys = useMemo(() => {
    if (!isRbacTenant || !safeTenant || !currentUserRole) {
      return null;
    }

    const model = buildSidebar(safeTenant, undefined, {
      mode: "enforced",
      role: currentUserRole,
    });

    return getSidebarAppKeys(model);
  }, [currentUserRole, isRbacTenant, safeTenant]);

  const selectedAppKey = useMemo<AppKey | null>(() => {
    const current = forcedAppKey ?? requestedAppKey ?? rawSelectedAppKey;

    // RBAC disabled or not applicable
    if (!visibleAppKeys) {
      return current;
    }

    // Nothing selected yet
    if (!current) {
      return visibleAppKeys[0] ?? null;
    }

    // Allowed
    if (visibleAppKeys.includes(current)) {
      return current;
    }

    // Prevent URL/localStorage injection
    return visibleAppKeys[0] ?? null;
  }, [forcedAppKey, rawSelectedAppKey, visibleAppKeys]);

  const selectedApp = useMemo(() => {
    if (!selectedAppKey) {
      return null;
    }

    const app = APPS.find((a) => a.key === selectedAppKey);

    if (!app) {
      throw new Error(`[WorkspaceRoot] Unknown appKey=${selectedAppKey}`);
    }

    return app;
  }, [selectedAppKey]);

  const activeAppKey: AppKey | null = selectedApp?.key ?? null;

  const resolvedAppName = useMemo(() => {
    if (!selectedApp) return "AxTrace";
    return selectedApp.labelKey ? t(selectedApp.labelKey) : selectedApp.name;
  }, [selectedApp, t]);

  // Load persisted desktop collapse
  useEffect(() => {
    try {
      const s = localStorage.getItem(uiStorageKey("sidebarCollapsed"));
      const i = localStorage.getItem(uiStorageKey("inspectorCollapsed"));
      if (s === "1") setSidebarCollapsed(true);
      if (i === "1") setInspectorCollapsed(true);
    } catch {}
  }, []);

  // Persist desktop collapse
  useEffect(() => {
    try {
      localStorage.setItem(
        uiStorageKey("sidebarCollapsed"),
        sidebarCollapsed ? "1" : "0",
      );
    } catch {}
  }, [sidebarCollapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(
        uiStorageKey("inspectorCollapsed"),
        inspectorCollapsed ? "1" : "0",
      );
    } catch {}
  }, [inspectorCollapsed]);

  // Mount/unmount with animation timing
  useEffect(() => {
    if (sidebarOpen) setSidebarMounted(true);
    else {
      const tmr = window.setTimeout(() => setSidebarMounted(false), 220);
      return () => window.clearTimeout(tmr);
    }
  }, [sidebarOpen]);

  useEffect(() => {
    if (inspectorOpen) setInspectorMounted(true);
    else {
      const tmr = window.setTimeout(() => setInspectorMounted(false), 220);
      return () => window.clearTimeout(tmr);
    }
  }, [inspectorOpen]);

  // Lock background scroll while any drawer is open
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
    if (!activeAppKey) return;

    try {
      const key = audienceStorageKey(activeAppKey);
      const saved = localStorage.getItem(key);
      if (saved === "employee" || saved === "hr") setAudience(saved);
      else setAudience("employee");
    } catch {
      setAudience("employee");
    }
  }, [activeAppKey]);

  // Persist audience
  useEffect(() => {
    if (!activeAppKey) return;

    try {
      const key = audienceStorageKey(activeAppKey);
      localStorage.setItem(key, audience);
    } catch {}
  }, [activeAppKey, audience]);

  function onSelectApp(nextKey: AppKey) {
    setSelectedAppKey(nextKey);

    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.set("app", nextKey);

    const nextUrl = params.toString()
      ? `${pathname}?${params.toString()}`
      : pathname;

    router.replace(nextUrl, { scroll: false });

    setConversationId("");
    setInspectorCharts([]);
    setInspectorChartJsonRaw("");
    setLastPrompt("");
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
    // Normal path: assistant “answerText” (conversation mode or operational text answers)
    setLastAnswerByApp((prev) => ({ ...prev, [evt.appKey]: evt.answer }));
  }

  function onTask(evt: TaskLogEvent) {
    setLastPrompt(evt.text);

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
        return prev;
      }
      return { ...prev, [appKey]: s };
    });
  }
  console.log("[WorkspaceRoot]", {
    forcedAppKey,
    rawSelectedAppKey,
    selectedAppKey,
    currentTenantId,
    currentUserRole,
  });
  if (!selectedApp) return null;

  const lastAnswer = lastAnswerByApp[selectedApp.key] ?? "";
  const taskLog = taskLogByApp[selectedApp.key] ?? [];
  const statusLabel =
    statusByApp[selectedApp.key]?.label ?? t("platform.ready");
  const showChatPanel =
    (selectedApp.key !== "scheduler" &&
      selectedApp.key !== "opsIntake" &&
      selectedApp.key !== "sales_traction" &&
      selectedApp.key !== "support_hub" &&
      selectedApp.key !== "finance_flow" &&
      selectedApp.key !== "payroll" &&
      selectedApp.key !== "control_tower" &&
      selectedApp.key !== "room_control" &&
      selectedApp.key !== "workforce_insight" &&
      selectedApp.key !== "replay") ||
    ENABLE_SCHEDULER_CHAT;

  const isSchedulerApp = selectedApp.key === "scheduler";

  const workspaceCanvasScrollClass = isSchedulerApp
    ? "flex-1 min-h-0 min-w-0 overflow-hidden"
    : "flex-1 min-h-0 min-w-0 overflow-y-auto";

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
              selectedKey={activeAppKey ?? "scheduler"}
              onSelect={onSelectApp}
              collapsed={sidebarCollapsed}
              tenantLabel={tenantLabel}
              {...sidebarRbacProps}
            />
          </div>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={
              sidebarCollapsed
                ? t("platform.expandSidebar")
                : t("platform.collapseSidebar")
            }
            className={[
              "absolute -right-3 top-4 z-20",
              "h-7 w-7 rounded-full border shadow-sm",
              "bg-[var(--ax-panel)] text-[color:var(--ax-text)]",
              "flex items-center justify-center",
            ].join(" ")}
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen size={16} />
            ) : (
              <PanelLeftClose size={16} />
            )}
          </button>
        </div>
      )}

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
        style={{ background: isMiniMode ? "white" : "var(--ax-panel)" }}
      >
        {/* Desktop top bar */}
        {!isMiniMode && (
          <div
            className="hidden md:flex h-14 shrink-0 border-b items-center justify-between px-3 sm:px-4"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            <div className="min-w-0 flex items-center gap-2">
              <div className="text-sm font-semibold truncate">
                {resolvedAppName}
              </div>
              <div className="text-xs opacity-60">
                • {t("platform.workspace")}
              </div>
            </div>

            <InteractionModeSwitch
              supportedModes={
                selectedAppKey
                  ? APP_MODE_SUPPORT[selectedAppKey]
                  : ["operational"]
              }
            />

            <div className="text-xs opacity-70" title={statusLabel}>
              {statusLabel}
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
              aria-label={t("platform.openApps")}
              type="button"
            >
              <Menu size={18} />
            </button>

            <div className="flex-1 min-w-0 text-sm font-semibold truncate text-center">
              {resolvedAppName}{" "}
              <span className="opacity-60">• {t("platform.workspace")}</span>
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
              aria-label={t("platform.openInspector")}
              type="button"
            >
              <Settings2 size={18} />
            </button>
          </div>
        )}

        {/* Canvas */}
        <div className={workspaceCanvasScrollClass}>
          <WorkspaceCanvas
            appKey={selectedApp.key}
            appName={resolvedAppName}
            lastAnswer={lastAnswer}
            lastPrompt={lastPrompt}
            statusLabel={statusLabel}
          />
        </div>

        {/* Composer */}
        {showChatPanel ? (
          <div
            className="shrink-0 border-t"
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            <ChatPanel
              ref={chatRef}
              appKey={selectedApp.key}
              appName={resolvedAppName}
              tenantLabel={tenantLabel}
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
              showTranscript={false}
              // ✅ NEW: when operational returns output_json, store it into lastAnswer
              // so WorkspaceCanvas can render without changing its props.
              onOperationalOutputJson={(appKey, outputJson) => {
                const json = safePrettyJson(outputJson);
                if (!json) return;
                setLastAnswerByApp((prev) => ({ ...prev, [appKey]: json }));
              }}
            />
          </div>
        ) : null}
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
              inspectorCollapsed ? "Expand inspector" : "Collapse inspector"
            }
            className={[
              "absolute -left-3 top-4 z-20",
              "h-7 w-7 rounded-full border shadow-sm",
              "bg-[var(--ax-panel)] text-[color:var(--ax-text)]",
              "flex items-center justify-center",
            ].join(" ")}
            style={{ borderColor: "var(--ax-border-active)" }}
          >
            {inspectorCollapsed ? (
              <PanelRightOpen size={16} />
            ) : (
              <PanelRightClose size={16} />
            )}
          </button>

          {inspectorCollapsed ? (
            <div className="w-full h-full flex flex-col items-center pt-14">
              <button
                type="button"
                onClick={() => setInspectorCollapsed(false)}
                aria-label="Open inspector"
                title="Inspector"
                className="h-10 w-10 rounded-xl flex items-center justify-center hover:bg-[var(--ax-hover)]"
              >
                <Settings2 size={18} className="opacity-80" />
              </button>
            </div>
          ) : (
            <div className="min-w-0 flex-1 h-full overflow-y-auto">
              <InspectorPanel
                appKey={selectedApp.key}
                appName={resolvedAppName}
                conversationId={conversationId}
                charts={inspectorCharts}
                chartJsonRaw={inspectorChartJsonRaw}
                audience={selectedApp.key === "hr" ? audience : undefined}
                onAudienceChange={
                  selectedApp.key === "hr" ? onAudienceChange : undefined
                }
                isSummarizing={selectedApp.key === "hr" ? isSummarizing : false}
                taskLog={taskLog}
                onInsertPrompt={(text) => {
                  chatRef.current?.setDraft(text, { focus: true });
                }}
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
              "bg-[var(--ax-panel)]",
              "border-r",
              "transition-transform duration-200 ease-out will-change-transform",
              sidebarOpen ? "translate-x-0" : "-translate-x-full",
              "rounded-r-2xl overflow-hidden",
            ].join(" ")}
            style={{
              borderColor: "var(--ax-border-active)",
              boxShadow:
                "0 0 0 1px var(--ax-border-active), 0 18px 60px rgba(0,0,0,.45)",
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
                aria-label={t("platform.close")}
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <div className="h-[calc(100%-3rem)] bg-[var(--ax-panel)]">
              <Sidebar
                selectedKey={activeAppKey ?? "scheduler"}
                collapsed={false}
                tenantLabel={tenantLabel}
                {...sidebarRbacProps}
                onSelect={(k) => {
                  onSelectApp(k);
                  window.setTimeout(() => setSidebarOpen(false), 120);
                }}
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
              "bg-[var(--ax-panel)]",
              "border-l",
              "transition-transform duration-200 ease-out will-change-transform",
              inspectorOpen ? "translate-x-0" : "translate-x-full",
              "rounded-l-2xl overflow-hidden",
            ].join(" ")}
            style={{
              borderColor: "var(--ax-border-active)",
              boxShadow:
                "0 0 0 1px var(--ax-border-active), 0 18px 60px rgba(0,0,0,.45)",
            }}
          >
            <div
              className="h-12 border-b flex items-center justify-between px-3"
              style={{ borderColor: "var(--ax-border-active)" }}
            >
              <div className="text-sm font-semibold">
                {t("platform.inspector")}
              </div>
              <button
                onClick={() => setInspectorOpen(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-[var(--ax-hover)]"
                aria-label="Close"
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <div className="h-[calc(100%-3rem)] overflow-y-auto bg-[var(--ax-panel)]">
              <InspectorPanel
                appKey={selectedApp.key}
                appName={resolvedAppName}
                conversationId={conversationId}
                charts={inspectorCharts}
                chartJsonRaw={inspectorChartJsonRaw}
                audience={selectedApp.key === "hr" ? audience : undefined}
                onAudienceChange={
                  selectedApp.key === "hr" ? onAudienceChange : undefined
                }
                isSummarizing={selectedApp.key === "hr" ? isSummarizing : false}
                taskLog={taskLog}
                onInsertPrompt={(text) => {
                  chatRef.current?.setDraft(text, { focus: true });
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
