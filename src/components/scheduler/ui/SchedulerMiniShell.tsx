"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerMiniShell.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-28
   - ADD: isolated WeChat mini shell wrapper
   - ADD: language toggle using existing i18n
   - ADD: mini mode detection (demo + WeChat)
   - KEEP: pure UI wrapper, no scheduler logic

   2026-03-28 (WOW WeChat Mini UI)
   - UPGRADE: replace debug-like MINI header with WeChat-style mini header
   - UPGRADE: add stronger visual hierarchy for title + subtitle
   - UPGRADE: add safe-area-friendly shell spacing
   - UPGRADE: add premium mobile surface / border / shadow treatment
   - KEEP: no scheduler data logic change

   2026-03-29 (WeChat Tools Entry MVP)
   - ADD: top-right tools button (sidebar replacement entry)
   - ADD: optional onOpenTools handler
   - ADD: optional onBack handler
   - KEEP: backward compatible (no handler = safe fallback)

   2026-03-29 (i18n Alignment)
   - FIX: move all visible strings to scheduler language pack
   - KEEP: component behavior unchanged
   ====================================================================== */

import { useMemo } from "react";
import { ChevronLeft, SlidersHorizontal } from "lucide-react";

import { isWeChatBrowser } from "@/lib/device/isWeChat";
import { isDemoContext } from "@/lib/runtime/isDemoContext";
import { useI18n } from "@/i18n/LanguageProvider";

export function SchedulerMiniShell({
  children,
  onBack,
  onOpenTools,
}: {
  children: React.ReactNode;
  onBack?: () => void;
  onOpenTools?: () => void;
}) {
  const { setLang, lang, t } = useI18n();

  const isDemo = useMemo(() => {
    if (typeof window === "undefined") return false;
    return isDemoContext();
  }, []);

  const isWeChat = useMemo(() => {
    if (typeof window === "undefined") return false;
    return isWeChatBrowser();
  }, []);

  const searchParamsRaw =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : null;

  const forcedMini = searchParamsRaw?.get("view") === "mini";
  const isMiniMode = (isDemo && isWeChat) || forcedMini;

  function toggleLang() {
    setLang(lang === "zh-CN" ? "en" : "zh-CN");
  }

  function handleBack() {
    if (onBack) {
      onBack();
      return;
    }

    if (typeof window !== "undefined") {
      window.history.back();
    }
  }

  function handleOpenTools() {
    if (onOpenTools) {
      onOpenTools();
    }
  }

  if (!isMiniMode) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-50">
      <div
        className="shrink-0 bg-white dark:bg-slate-950"
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      />

      <div className="shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="flex items-center justify-between px-3 py-2">
          <button
            type="button"
            onClick={handleBack}
            aria-label={t("scheduler.mini.back")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="min-w-0 flex-1 px-3 text-center">
            <div className="truncate text-[17px] font-semibold tracking-tight">
              {t("scheduler.mini.title")}
            </div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {t("scheduler.mini.subtitle")}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t("scheduler.mini.toggleLanguage")}
              className="inline-flex min-w-[52px] items-center justify-center rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {lang === "zh-CN" ? "EN" : "中文"}
            </button>

            <button
              type="button"
              onClick={handleOpenTools}
              aria-label={t("scheduler.mini.tools")}
              title={t("scheduler.mini.tools")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <SlidersHorizontal size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="min-h-full bg-slate-50 dark:bg-slate-950">
          <div className="px-3 pb-4 pt-3">
            <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-slate-950 dark:shadow-none">
              {children}
            </div>
          </div>

          <div
            className="shrink-0"
            style={{
              height: "max(env(safe-area-inset-bottom, 0px), 12px)",
            }}
          />
        </div>
      </div>
    </div>
  );
}