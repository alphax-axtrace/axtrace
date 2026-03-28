"use client";

/* ======================================================================
   CHANGELOG (WeChat Mini Shell)
   ----------------------------------------------------------------------
   2026-03-28
   - ADD: isolated WeChat mini shell wrapper
   - ADD: language toggle using existing i18n
   - ADD: mini mode detection (demo + WeChat)
   - KEEP: pure UI wrapper, no scheduler logic
   ====================================================================== */

import { useMemo } from "react";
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

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-950">
      MINI · {/* Mini Header */}
      <div className="px-3 py-2 border-b flex items-center justify-between">
        <div className="text-sm font-semibold">
          {t("scheduler.calendar")}
        </div>

        <button
          onClick={toggleLang}
          className="text-xs px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700"
        >
          {lang === "zh-CN" ? "EN" : "中文"}
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">{children}</div>
    </div>
  );
}