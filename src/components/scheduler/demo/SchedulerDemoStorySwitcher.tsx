"use client";

/* ======================================================================
   src/components/scheduler/demo/SchedulerDemoStorySwitcher.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Demo-only story switcher for scheduler storytelling.

   This component updates the URL query so demo UI can adapt without
   changing core scheduler logic or tenant behavior.

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - demo-only
   - additive-only
   - query-driven
   - safe for WeChat/mobile usage
   - subtle UI only
   - must not overshadow the actual scheduler screen
   ====================================================================== */

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-29
   - ADD: demo story switcher for WeChat/mobile use
   - ADD: query-string story update without page logic mutation
   - KEEP: scheduler logic untouched

   2026-03-29
   - FIX: include default story option
   - IMPROVE: subtle 4-pill layout for mobile / WeChat
   - KEEP: no scheduler workflow or state mutation

   2026-03-29
   - IMPROVE: reduce visual weight for desktop and mobile
   - REMOVE: loud card-style shell and section heading
   - KEEP: selector remains compact and secondary to workspace UI

   2026-03-29
   - FIX: keep demo/default story as explicit query state
   - FIX: prevent staging fallback/no-op behavior when switching back to Demo
   - KEEP: router replace flow and scheduler logic untouched
   ====================================================================== */

import { useMemo, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/LanguageProvider";
import type { SchedulerDemoStoryKey } from "./resolveSchedulerDemoStory";

type SchedulerDemoStorySwitcherProps = {
  value: SchedulerDemoStoryKey;
};

const STORY_OPTIONS: Array<{
  value: SchedulerDemoStoryKey;
  labelKey: string;
}> = [
  { value: "default", labelKey: "scheduler.demo.default.badge" },
  { value: "coverage", labelKey: "scheduler.demo.coverage.badge" },
  { value: "dispatch", labelKey: "scheduler.demo.dispatch.badge" },
  { value: "fulfillment", labelKey: "scheduler.demo.fulfillment.badge" },
];

export default function SchedulerDemoStorySwitcher({
  value,
}: SchedulerDemoStorySwitcherProps) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQuery = useMemo(() => {
    return new URLSearchParams(searchParams?.toString() || "");
  }, [searchParams]);

  function onSelect(nextStory: SchedulerDemoStoryKey) {
    if (nextStory === value) {
      return;
    }

    const nextQuery = new URLSearchParams(currentQuery.toString());

    nextQuery.set("story", nextStory);

    startTransition(() => {
      const query = nextQuery.toString();

      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  }

  return (
    <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
      <div className="inline-flex min-w-max items-center rounded-full border border-slate-200/80 bg-white/80 p-1 shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
        {STORY_OPTIONS.map((option) => {
          const active = option.value === value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onSelect(option.value)}
              disabled={isPending}
              className={[
                "rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition sm:px-3.5",
                active
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200",
              ].join(" ")}
              aria-pressed={active}
            >
              {t(option.labelKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
}