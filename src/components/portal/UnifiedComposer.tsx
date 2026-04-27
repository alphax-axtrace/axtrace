/* ======================================================================
   src/components/portal/UnifiedComposer.tsx

   Changelog (2026-02-27 16:40 +08:00)
   - ✅ No `any` (ESLint clean)
   - ✅ Backward compatible props + behaviors
   - ✅ Mobile: sheet expand/collapse + backdrop
   - ✅ Safe: dedupe shared tasks without O(n^2) blowups for long lists
   - ✅ Keeps UI identical (only internal safety + typing hardening)

   2026-03-23
   - ✅ ADD: i18n support via useI18n()
   - ✅ STRICT PATCH: replace visible hardcoded labels only
   - ✅ KEEP: layout, conditions, styles, props, and event flow unchanged
   - ✅ KEEP: pinned/shared tasks logic unchanged
   - ✅ KEEP: helper text prop behavior unchanged

   2026-03-24
   - ✅ ADD: optional hybrid quick prompt resolution for agent content
   - ✅ KEEP: existing quickPrompts prop as primary backward-compatible fallback
   - ✅ KEEP: appKey optional to avoid breaking existing callers
   - ✅ KEEP: no layout or interaction logic removed
   ====================================================================== */

"use client";

import React, { forwardRef, useMemo } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { AppKey } from "./apps";
import { getAgentContent } from "./agents/getAgentContent";

export type UnifiedComposerTaskItem = {
  text: string;
  kind?: "quick_prompt" | "user_send";
};

type Props = {
  // optional app context (hybrid prompts)
  appKey?: AppKey;

  // layout + mobile sheet
  mobileWorkspaceCollapse: boolean;
  mobileExpanded: boolean;
  setMobileExpanded: (v: boolean) => void;

  // execution strip
  showExecStrip: boolean;
  execSeconds: number;
  lastExecutedText: string;
  headerStatus: string;

  // pinned + shared tasks
  pinnedTask: string;
  sharedTaskLog?: readonly UnifiedComposerTaskItem[];
  onRunTask: (text: string, kind?: "quick_prompt" | "user_send") => void;
  onPinTask: (text: string) => void;
  onUnpinTask: () => void;

  // quick prompts
  quickPrompts: readonly string[];
  onRunQuickPrompt: (text: string) => void;

  // textarea + send
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChangeValue: (v: string) => void;
  onFocusInput: () => void;
  onInputAutoGrow: (el: HTMLTextAreaElement) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;

  placeholder: string;
  sending: boolean;
  onSend: () => void;

  // helper
  showHelper: boolean;
  helperText: string;

  // visibility switches
  showPinnedAndShared: boolean;
  showQuickPrompts: boolean;
};

const UnifiedComposer = forwardRef<HTMLDivElement, Props>(function UnifiedComposer(
  {
    appKey,
    mobileWorkspaceCollapse,
    mobileExpanded,
    setMobileExpanded,

    showExecStrip,
    execSeconds,
    lastExecutedText,
    headerStatus,

    pinnedTask,
    sharedTaskLog,
    onRunTask,
    onPinTask,
    onUnpinTask,

    quickPrompts,
    onRunQuickPrompt,

    inputRef,
    value,
    onChangeValue,
    onFocusInput,
    onInputAutoGrow,
    onKeyDown,

    placeholder,
    sending,
    onSend,

    showHelper,
    helperText,

    showPinnedAndShared,
    showQuickPrompts,
  },
  ref
) {
  const { t, lang } = useI18n();

const resolvedQuickPrompts = useMemo(() => {
  if (!appKey) return quickPrompts;

  const agentContent = getAgentContent(appKey, lang);
  if (agentContent?.prompts && agentContent.prompts.length > 0) {
    return agentContent.prompts;
  }

// fallback to passed quickPrompts ALWAYS
return quickPrompts;

  return [];
}, [appKey, lang, quickPrompts]);

  const sharedTasksText = useMemo(() => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of sharedTaskLog ?? []) {
      const taskText = String(item?.text ?? "").trim();
      if (!taskText) continue;
      if (seen.has(taskText)) continue;
      seen.add(taskText);
      out.push(taskText);
    }
    return out;
  }, [sharedTaskLog]);

  const showBackdrop = mobileWorkspaceCollapse && mobileExpanded;
  const showBody = !mobileWorkspaceCollapse || mobileExpanded;

  return (
    <>
      {showBackdrop ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/30"
          onClick={() => setMobileExpanded(false)}
          aria-label={t("common.close")}
        />
      ) : null}

      <div
        ref={ref}
        className={[
          "border-t px-3 pt-3",
          mobileWorkspaceCollapse && mobileExpanded
            ? "fixed left-0 right-0 bottom-0 z-50 rounded-t-2xl shadow-2xl"
            : "",
        ].join(" ")}
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-bg)",
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)",
        }}
      >
        {/* Mobile Handle */}
        {mobileWorkspaceCollapse ? (
          <div className="mx-auto mb-2 flex w-full max-w-3xl items-center justify-between">
            <div
              className="mx-auto h-1.5 w-12 rounded-full"
              style={{ background: "var(--ax-border-active)" }}
            />
            <button
              type="button"
              className="ml-auto text-xs px-3 py-1 rounded-full border"
              style={{
                borderColor: "var(--ax-border-active)",
                color: "var(--ax-muted)",
                background: "var(--ax-panel)",
              }}
              onClick={() => setMobileExpanded(!mobileExpanded)}
            >
              {mobileExpanded
                ? t("common.collapse") || "Collapse"
                : t("common.expand") || "Expand"}
            </button>
          </div>
        ) : null}

        {/* Execution Strip */}
        {showExecStrip && showBody ? (
          <div className="mx-auto mb-2 w-full max-w-3xl">
            <div
              className="rounded-2xl border px-3 py-2"
              style={{
                borderColor: "var(--ax-border-active)",
                background: "var(--ax-panel)",
                color: "var(--ax-text)",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold">
                    {(t("common.executing") || "Executing…")} {execSeconds}s
                  </div>
                  <div className="text-[11px] mt-0.5 truncate" style={{ color: "var(--ax-muted)" }}>
                    {lastExecutedText
                      ? `${t("common.running") || "Running"}: ${lastExecutedText}`
                      : t("common.runningSelected") || "Running selected prompt…"}
                  </div>
                </div>
                <div className="text-[11px] shrink-0" style={{ color: "var(--ax-muted)" }}>
                  {headerStatus}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Pinned + Shared */}
        {showPinnedAndShared && (pinnedTask || sharedTasksText.length > 0) && showBody ? (
          <div className="mx-auto mb-2 w-full max-w-3xl">
            <div className="flex flex-wrap gap-2">
              {/* Pinned */}
              {pinnedTask ? (
                <div
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs"
                  style={{
                    borderColor: "var(--ax-border-active)",
                    background: "var(--ax-panel)",
                    color: "var(--ax-text)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onRunTask(pinnedTask, "user_send")}
                    className="truncate max-w-[52vw] hover:underline"
                    title={t("common.runPinnedTask") || "Run pinned task"}
                  >
                    📌 {pinnedTask}
                  </button>
                  <button
                    type="button"
                    onClick={onUnpinTask}
                    className="ml-1 rounded-full border px-2 py-0.5"
                    style={{
                      borderColor: "var(--ax-border-active)",
                      background: "var(--ax-panel-2)",
                      color: "var(--ax-muted)",
                    }}
                    title={t("common.unpin") || "Unpin"}
                    aria-label={t("common.unpinTask") || "Unpin task"}
                  >
                    ×
                  </button>
                </div>
              ) : null}

              {/* Shared (re-run + pin) */}
              {(sharedTaskLog ?? []).slice(0, 3).map((item, idx) => {
                const taskText = String(item?.text ?? "").trim();
                if (!taskText) return null;

                return (
                  <div
                    key={`${taskText}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs"
                    style={{
                      borderColor: "var(--ax-border-active)",
                      background: "var(--ax-panel)",
                      color: "var(--ax-text)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onRunTask(taskText, item.kind ?? "user_send")}
                      className="truncate max-w-[44vw] hover:underline"
                      title={t("common.rerunTask") || "Re-run task"}
                    >
                      {taskText}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPinTask(taskText)}
                      className="ml-1 rounded-full border px-2 py-0.5"
                      style={{
                        borderColor: "var(--ax-border-active)",
                        background: "var(--ax-panel-2)",
                        color: "var(--ax-muted)",
                      }}
                      title={t("common.pin") || "Pin"}
                      aria-label={t("common.pinTask") || "Pin task"}
                    >
                      {t("common.pin") || "Pin"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-1 text-[11px]" style={{ color: "var(--ax-muted)" }}>
              {t("common.sharedTasksHint") ||
                "Shared tasks • tap to run • Pin keeps one task always visible • ↑ recalls"}
            </div>
          </div>
        ) : null}

        {/* Quick Prompts */}
        {showQuickPrompts && resolvedQuickPrompts.length > 0 && showBody ? (
          <div className="mx-auto mb-2 w-full max-w-3xl flex flex-wrap gap-2">
            {resolvedQuickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onRunQuickPrompt(prompt)}
                className="rounded-full border px-3 py-1 text-xs hover:bg-[var(--ax-panel-2)]"
                style={{
                  borderColor: "var(--ax-border-active)",
                  color: "var(--ax-text)",
                  background: "var(--ax-panel)",
                }}
              >
                {prompt}
              </button>
            ))}
          </div>
        ) : null}

        {/* Input Row */}
        <div className="mx-auto flex w-full max-w-3xl gap-2 items-end">
          <textarea
            ref={inputRef}
            value={value}
            onFocus={onFocusInput}
            onChange={(e) => onChangeValue(e.target.value)}
            onInput={(e) => onInputAutoGrow(e.currentTarget)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className="flex-1 resize-none rounded-md border px-3 py-2 text-base md:text-sm"
            style={{
              borderColor: "var(--ax-border-active)",
              background: "var(--ax-panel)",
              color: "var(--ax-text)",
              minHeight: 44,
            }}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="text"
            enterKeyHint="send"
          />

          <button
            type="button"
            onClick={onSend}
            disabled={sending || !value.trim()}
            className="h-11 rounded-md px-4 text-sm text-white disabled:opacity-50"
            style={{ background: "var(--ax-accent)" }}
          >
            {t("common.send") || "Send"}
          </button>
        </div>

        {/* Helper */}
        {showBody ? (
          showHelper ? (
            <div className="mx-auto mt-2 w-full max-w-3xl text-xs" style={{ color: "var(--ax-muted)" }}>
              {helperText}
            </div>
          ) : null
        ) : null}
      </div>
    </>
  );
});

export default UnifiedComposer;