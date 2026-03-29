"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerMiniToolsSheet.tsx

   PURPOSE
   ----------------------------------------------------------------------
   WeChat-style bottom tools sheet for Scheduler mini mode.

   This component provides:
   - sidebar replacement entry for mini / mobile UI
   - slide-up action sheet interaction
   - optional quick actions for scheduler workspace
   - safe additive-only wrapper with no scheduler data mutation

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - mobile-first
   - WeChat / Doubao style
   - additive-only
   - no direct business logic required
   - parent-controlled open / close state
   - optional action handlers only

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-29
   - ADD: Scheduler mini tools sheet shell
   - ADD: bottom sheet overlay with safe-area support
   - ADD: optional quick action items for week / filters / master data / config / insights / refresh
   - KEEP: no scheduler logic mutation inside component

   2026-03-29 (i18n Alignment)
   - FIX: move all visible strings to scheduler language pack
   - KEEP: behavior and optional handlers unchanged
   ====================================================================== */

import { useEffect } from "react";
import {
  CalendarDays,
  Database,
  Filter,
  Lightbulb,
  RefreshCcw,
  Settings2,
  X,
} from "lucide-react";

import { useI18n } from "@/i18n/LanguageProvider";

type SchedulerMiniToolsSheetProps = {
  open: boolean;
  onClose: () => void;
  onOpenWeekPicker?: () => void;
  onOpenFilters?: () => void;
  onOpenMasterData?: () => void;
  onOpenInsights?: () => void;
  onOpenConfig?: () => void;
  onRefresh?: () => void;
};

type ToolItem = {
  key: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  onPress?: () => void;
};

export function SchedulerMiniToolsSheet({
  open,
  onClose,
  onOpenWeekPicker,
  onOpenFilters,
  onOpenMasterData,
  onOpenInsights,
  onOpenConfig,
  onRefresh,
}: SchedulerMiniToolsSheetProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const tools: ToolItem[] = [
    {
      key: "week",
      label: t("scheduler.mini.chooseWeek"),
      description: t("scheduler.mini.chooseWeekDescription"),
      icon: <CalendarDays size={18} />,
      onPress: onOpenWeekPicker,
    },
    {
      key: "filters",
      label: t("scheduler.mini.filters"),
      description: t("scheduler.mini.filtersDescription"),
      icon: <Filter size={18} />,
      onPress: onOpenFilters,
    },
    {
      key: "master-data",
      label: t("scheduler.mini.masterData"),
      description: t("scheduler.mini.masterDataDescription"),
      icon: <Database size={18} />,
      onPress: onOpenMasterData,
    },
    {
      key: "insights",
      label: t("scheduler.mini.insights"),
      description: t("scheduler.mini.insightsDescription"),
      icon: <Lightbulb size={18} />,
      onPress: onOpenInsights,
    },
    {
      key: "config",
      label: t("scheduler.mini.scheduleConfig"),
      description: t("scheduler.mini.scheduleConfigDescription"),
      icon: <Settings2 size={18} />,
      onPress: onOpenConfig,
    },
    {
      key: "refresh",
      label: t("scheduler.mini.refresh"),
      description: t("scheduler.mini.refreshDescription"),
      icon: <RefreshCcw size={18} />,
      onPress: onRefresh,
    },
  ];

  function handleToolPress(handler?: () => void) {
    if (handler) {
      handler();
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[80]">
      <button
        type="button"
        aria-label={t("scheduler.mini.closeToolsSheet")}
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="absolute inset-x-0 bottom-0">
        <div
          className="mx-auto w-full max-w-[640px] rounded-t-[28px] border border-slate-200 bg-white shadow-[0_-16px_48px_rgba(15,23,42,0.18)] dark:border-slate-800 dark:bg-slate-950 dark:shadow-none"
          style={{
            paddingBottom: "max(env(safe-area-inset-bottom, 0px), 12px)",
          }}
        >
          <div className="flex justify-center pt-3">
            <div className="h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
          </div>

          <div className="flex items-start justify-between px-4 pb-2 pt-3">
            <div className="min-w-0 pr-3">
              <div className="text-[17px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                {t("scheduler.mini.toolsTitle")}
              </div>
              <div className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
                {t("scheduler.mini.toolsSubtitle")}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t("scheduler.mini.close")}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-3 pb-2">
            <div className="grid grid-cols-1 gap-2">
              {tools.map((tool) => {
                const disabled = !tool.onPress;

                return (
                  <button
                    key={tool.key}
                    type="button"
                    onClick={() => handleToolPress(tool.onPress)}
                    disabled={disabled}
                    className={[
                      "flex w-full items-start gap-3 rounded-2xl border px-3 py-3 text-left transition",
                      disabled
                        ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60 dark:border-slate-800 dark:bg-slate-900/60"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700 dark:hover:bg-slate-900",
                    ].join(" ")}
                  >
                    <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                      {tool.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-semibold text-slate-900 dark:text-slate-100">
                        {tool.label}
                      </div>
                      <div className="mt-1 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
                        {tool.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}