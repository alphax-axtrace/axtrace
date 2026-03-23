"use client";

/* ======================================================================
   src/components/portal/InspectorPanel.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Shared right-side portal inspector used across multiple AxTrace apps.

   This component provides:
   - common inspector shell for all apps
   - HR-only audience mode toggle
   - scheduler-only Activity / Audit Trail section
   - shared chart rendering + JSON debug
   - shared task log with insert-into-composer behavior
   - appKey-based conditional rendering so different agents can reuse
     the same InspectorPanel safely

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - ✅ ADD: shared InspectorPanel shell
   - ✅ ADD: HR audience mode support
   - ✅ ADD: charts panel + chart JSON debug
   - ✅ ADD: task log with insert prompt behavior
   - ✅ KEEP: strict typing, no any

   2026-03-13
   - ✅ ADD: PURPOSE header
   - ✅ ADD: scheduler-only Activity / Audit Trail block
   - ✅ ADD: typed auditItems prop for scheduler inspector events
   - ✅ UPDATE: keep InspectorPanel reusable across multiple appKey experiences
   - ✅ UPDATE: render app-specific inspector content conditionally by appKey

   2026-03-23
   - ✅ ADD: i18n support via useI18n()
   - ✅ STRICT PATCH: replace visible InspectorPanel UI strings only
   - ✅ KEEP: audience/task paging logic unchanged
   - ✅ KEEP: JSX structure, handlers, styles, and rendering conditions unchanged
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import ChartBlock, { type ChartSpec } from "./ChartBlock";
import type { AppKey } from "./apps";
import { useI18n } from "@/i18n/LanguageProvider";

export type AudienceMode = "employee" | "hr";

export type TaskLogItem = {
  appKey: AppKey;
  appName: string;
  kind: "quick_prompt" | "user_send";
  text: string;
  ts: string;
  conversationId: string;
};

export type InspectorAuditItem = {
  id: string;
  timeLabel: string;
  title: string;
  detail?: string;
};

type Props = {
  appKey: AppKey;
  appName: string;
  conversationId: string;
  charts: ChartSpec[];
  chartJsonRaw: string;

  taskLog?: TaskLogItem[];
  auditItems?: InspectorAuditItem[];

  // optional: override click behavior (we will ALSO dispatch global event)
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

function safeReadAudience(appKey: AppKey, conversationId: string): AudienceMode {
  try {
    if (typeof window === "undefined") return "employee";
    const key = storageKey(appKey, conversationId);
    const saved = localStorage.getItem(key);
    return saved === "employee" || saved === "hr" ? saved : "employee";
  } catch {
    return "employee";
  }
}

export default function InspectorPanel({
  appKey,
  appName,
  conversationId,
  charts,
  chartJsonRaw,
  taskLog = [],
  auditItems = [],
  onInsertPrompt,
  audience,
  onAudienceChange,
  isSummarizing = false,
}: Props) {
  const { t } = useI18n();
  const [debugOpen, setDebugOpen] = useState(false);

  const hasCharts = useMemo(() => charts?.length > 0, [charts]);
  const isHrApp = appKey === "hr";
  const isSchedulerApp = appKey === "scheduler";

  /* =========================================================
     Audience (HR only) — NO setState in effects
     - Read saved audience (per app+conversation) as derived default
     - Keep local override state keyed by (appKey:conversationId)
  ========================================================= */

  const audienceKey = useMemo(
    () => `${appKey}:${conversationId || "new"}`,
    [appKey, conversationId]
  );

  const savedAudience = useMemo(() => {
    if (!isHrApp) return "employee" as AudienceMode;
    return safeReadAudience(appKey, conversationId);
  }, [isHrApp, appKey, conversationId]);

  const [audienceState, setAudienceState] = useState<{
    key: string;
    value: AudienceMode;
  }>(() => ({
    key: audienceKey,
    value: savedAudience,
  }));

  const localAudience =
    audienceState.key === audienceKey ? audienceState.value : savedAudience;

  const uiAudience = (audience ?? localAudience) as AudienceMode;

  // Persist to localStorage (external system) — allowed in effect (NO setState here)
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

    // Only store a local override for current key
    setAudienceState({ key: audienceKey, value: next });
    onAudienceChange?.(next);
  }

  /* =========================================================
     Task log paging — NO setState in effects
     - Keep state keyed by (appKey:conversationId)
     - Derive effective taskLimit based on current key
  ========================================================= */

  const DEFAULT_TASKS = 6;
  const TASKS_STEP = 8;

  const pagingKey = useMemo(
    () => `${appKey}:${conversationId || "new"}`,
    [appKey, conversationId]
  );

  const [pagingState, setPagingState] = useState<{
    key: string;
    limit: number;
  }>(() => ({
    key: pagingKey,
    limit: DEFAULT_TASKS,
  }));

  const taskLimit =
    pagingState.key === pagingKey ? pagingState.limit : DEFAULT_TASKS;

  function setTaskLimit(next: number) {
    setPagingState({ key: pagingKey, limit: next });
  }

  /* =========================================================
     Insert prompt event
  ========================================================= */

  function dispatchInsertEvent(text: string) {
    const taskText = String(text ?? "").trim();
    if (!taskText) return;
    try {
      window.dispatchEvent(
        new CustomEvent("axtrace:insertPrompt", {
          detail: { appKey, text: taskText },
        })
      );
    } catch {}
  }

  function handleInsert(text: string) {
    dispatchInsertEvent(text);
    try {
      onInsertPrompt?.(text);
    } catch {}
  }

  /* =========================================================
     Task log view model (dedup by text+kind, keep latest first)
  ========================================================= */

  const taskItems = useMemo(() => {
    const out: TaskLogItem[] = [];
    const seen = new Set<string>();
    for (const item of taskLog) {
      const key = `${item.kind}::${item.text}`.trim();
      if (!item.text?.trim()) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  }, [taskLog]);

  const hasMoreTasks = taskItems.length > taskLimit;

  const visibleTasks = useMemo(
    () => taskItems.slice(0, taskLimit),
    [taskItems, taskLimit]
  );

  const showMoreLabel = useMemo(() => {
    const shown = Math.min(taskLimit, taskItems.length);
    return hasMoreTasks
      ? `${t("common.showMore")} (${shown}/${taskItems.length})`
      : `${t("common.showing")} ${shown}/${taskItems.length}`;
  }, [hasMoreTasks, taskLimit, taskItems.length, t]);

  return (
    <aside className="flex h-full w-full flex-col border-l">
      <div className="flex h-14 items-center justify-between border-b px-4">
        <div className="text-sm font-semibold">{t("inspector.title")}</div>
        <div className="text-xs text-muted-foreground"></div>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-4">
        {/* Audience (HR only) */}
        {isHrApp ? (
          <div className="rounded border p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-xs font-semibold">{t("inspector.audienceMode")}</div>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                {isSummarizing ? (
                  <>
                    <span className="inline-block h-3 w-3 animate-spin rounded-full border border-muted-foreground border-t-transparent" />
                    <span>{t("common.updating")}</span>
                  </>
                ) : (
                  <span>{t("inspector.summaryView")}</span>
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
                {t("inspector.employee")}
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
                {t("inspector.hr")}
              </button>
            </div>

            <div className="mt-2 text-[11px] text-muted-foreground">
              {t("inspector.audienceHelp")}
            </div>
          </div>
        ) : null}

        {/* Usage */}
        <div className="rounded border p-3">
          <div className="mb-2 text-xs font-semibold">{t("inspector.usageStub")}</div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("inspector.app")}</span>
              <span>{appKey}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("inspector.session")}</span>
              <span>{conversationId ? t("inspector.active") : t("inspector.new")}</span>
            </div>
          </div>
        </div>

        {/* Activity / Audit Trail (Scheduler only) */}
        {isSchedulerApp ? (
          <div className="rounded border p-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold">{t("inspector.activity")}</div>
              <div className="text-[11px] text-muted-foreground">
                {auditItems.length
                  ? `${auditItems.length} ${t("inspector.recent")}`
                  : t("inspector.noActivityYet")}
              </div>
            </div>

            {auditItems.length ? (
              <div className="mt-3 space-y-2">
                {auditItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--ax-border-active)" }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">{item.title}</div>
                        {item.detail ? (
                          <div className="mt-1 text-[11px] leading-5 text-muted-foreground">
                            {item.detail}
                          </div>
                        ) : null}
                      </div>

                      <div className="shrink-0 text-[11px] text-muted-foreground">
                        {item.timeLabel}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 text-xs text-muted-foreground">
                {t("inspector.schedulerActivityEmpty")}
              </div>
            )}
          </div>
        ) : null}

        {/* Charts */}
        <div className="rounded border p-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold">{t("inspector.charts")}</div>
            <div className="text-[11px] text-muted-foreground">{appName}</div>
          </div>

          {!hasCharts ? (
            <div className="mt-2 text-xs text-muted-foreground">
              {t("inspector.noChartDataYet")}
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {charts.map((chart, idx) => (
                <ChartBlock key={idx} chart={chart} />
              ))}
            </div>
          )}

          <button
            className="mt-3 w-full rounded border px-3 py-2 text-left text-xs font-semibold"
            onClick={() => setDebugOpen((v) => !v)}
          >
            {t("inspector.chartJsonDebug")} {debugOpen ? "▾" : "▸"}
          </button>

          {debugOpen ? (
            <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-black p-3 text-xs text-white">
              {chartJsonRaw || t("inspector.noChartJsonReturned")}
            </pre>
          ) : null}
        </div>

        {/* Task Log */}
        <div className="rounded border p-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold">{t("inspector.taskLog")}</div>
            <div className="text-[11px] text-muted-foreground">
              {taskItems.length
                ? `${taskItems.length} ${t("inspector.recent")}`
                : t("inspector.noTasksYet")}
            </div>
          </div>

          {taskItems.length ? (
            <div className="mt-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-[var(--ax-panel-2)]"
                  style={{
                    borderColor: "var(--ax-border-active)",
                    color: "var(--ax-text)",
                  }}
                  onClick={() => {
                    if (hasMoreTasks) {
                      setTaskLimit(
                        Math.min(taskLimit + TASKS_STEP, taskItems.length)
                      );
                    } else {
                      setTaskLimit(DEFAULT_TASKS);
                    }
                  }}
                >
                  {hasMoreTasks ? showMoreLabel : `${t("common.showLessReset")}`}
                </button>

                <div className="text-[11px]" style={{ color: "var(--ax-muted)" }}>
                  {t("inspector.clickTaskToInsert")}
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {visibleTasks.map((item, idx) => (
                  <div
                    key={`${item.ts}-${idx}`}
                    className="rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--ax-border-active)" }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="truncate text-xs font-semibold">
                        {item.kind === "quick_prompt"
                          ? t("inspector.quickPrompt")
                          : t("inspector.userSend")}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--ax-muted)" }}>
                        {item.ts}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleInsert(item.text)}
                      className="mt-1 w-full text-left text-xs line-clamp-2 hover:underline"
                      style={{ color: "var(--ax-text)" }}
                      title={t("inspector.clickToInsertIntoComposer")}
                    >
                      {item.text}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-2 text-xs text-muted-foreground">
              {t("inspector.executedPromptsAppearHere")}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}