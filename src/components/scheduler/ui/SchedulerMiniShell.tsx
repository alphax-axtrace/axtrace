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
   ====================================================================== */

import { useMemo } from "react";
import { ChevronLeft } from "lucide-react";

import { isWeChatBrowser } from "@/lib/device/isWeChat";
import { isDemoContext } from "@/lib/runtime/isDemoContext";
import { useI18n } from "@/i18n/LanguageProvider";

export function SchedulerMiniShell({
  children,
}: {
  children: React.ReactNode;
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

  if (!isMiniMode) {
    return <>{children}</>;
  }

  const title =
    lang === "zh-CN" ? "排班日历" : t("scheduler.calendar");

  const subtitle =
    lang === "zh-CN"
      ? "微信小程序演示界面"
      : "WeChat mini experience";

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-50">
      {/* Top safe area */}
      <div className="shrink-0 bg-white dark:bg-slate-950" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }} />

      {/* WeChat-style header */}
      <div className="shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="flex items-center justify-between px-3 py-2">
          <button
            type="button"
            aria-label={lang === "zh-CN" ? "返回" : "Back"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="min-w-0 flex-1 px-3 text-center">
            <div className="truncate text-[17px] font-semibold tracking-tight">
              {title}
            </div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {subtitle}
            </div>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex min-w-[56px] items-center justify-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {lang === "zh-CN" ? "EN" : "中文"}
          </button>
        </div>
      </div>

      {/* Content surface */}
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="min-h-full bg-slate-50 dark:bg-slate-950">
          <div className="px-3 pb-4 pt-3">
            <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-slate-950 dark:shadow-none">
              {children}
            </div>
          </div>

          {/* Bottom safe area */}
          <div
            className="shrink-0"
            style={{ height: "max(env(safe-area-inset-bottom, 0px), 12px)" }}
          />
        </div>
      </div>
    </div>
  );
}