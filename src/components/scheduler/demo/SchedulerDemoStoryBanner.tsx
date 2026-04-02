"use client";

/* ======================================================================
   src/components/scheduler/demo/SchedulerDemoStoryBanner.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Render demo-only scheduler story banner and KPI context.

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - demo-only
   - additive-only
   - presentation only
   - no scheduler data mutation
   ====================================================================== */

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-29
   - ADD: story banner for demo storytelling
   - ADD: compact KPI layout for mobile/WeChat
   - KEEP: generic labels only

   2026-03-29
   - FIX: support existing demo as default story
   - IMPROVE: make default story banner more subtle
   - IMPROVE: reduce mobile visual heaviness
   - KEEP: no scheduler workflow or state mutation
   ====================================================================== */

import type { SchedulerDemoStoryKey } from "./resolveSchedulerDemoStory";
import { getSchedulerDemoStoryUi } from "./getSchedulerDemoStoryUi";
import { useI18n } from "@/i18n/LanguageProvider";
type SchedulerDemoStoryBannerProps = {
  story: SchedulerDemoStoryKey;
};

export default function SchedulerDemoStoryBanner({
  story,
}: SchedulerDemoStoryBannerProps) {
    const { t } = useI18n();
    const ui = getSchedulerDemoStoryUi(story, t);
  const isDefaultStory = story === "default";

  return (
    <section
      className={[
        "overflow-hidden rounded-2xl border shadow-sm",
        isDefaultStory
          ? "border-slate-200 bg-white/90 dark:border-slate-800 dark:bg-slate-950/50"
          : "border-slate-200 bg-gradient-to-br from-white to-slate-50 dark:border-slate-800 dark:from-slate-950 dark:to-slate-900",
      ].join(" ")}
    >
      <div className="p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div
                className={[
                  "inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
                  isDefaultStory
                    ? "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    : "border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300",
                ].join(" ")}
              >
                {ui.badge}
              </div>

              <div className="mt-2 space-y-1">
                <h2 className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base dark:text-slate-100">
                  {ui.title}
                </h2>
                <p className="text-xs leading-5 text-slate-600 sm:text-sm dark:text-slate-300">
                  {ui.subtitle}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                {ui.primaryKpiLabel}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
                {ui.primaryKpiValue}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                {ui.secondaryKpiLabel}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
                {ui.secondaryKpiValue}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                {ui.highlightLabel}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
                {ui.highlightValue}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}