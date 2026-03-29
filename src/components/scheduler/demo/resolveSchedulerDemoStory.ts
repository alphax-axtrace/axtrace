/* ======================================================================
   src/components/scheduler/demo/resolveSchedulerDemoStory.ts

   PURPOSE
   ----------------------------------------------------------------------
   Resolve active scheduler demo story for demo-only UI overlays.

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - demo-only
   - additive-only
   - no tenant/auth mutation
   - no customer/person name exposure
   - safe fallback to existing default story
   ====================================================================== */

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-28
   - ADD: resolve sanitized scheduler demo story from URL / host context
   - ADD: support generic story keys only
   - KEEP: no change to existing scheduler logic or tenant behavior

   2026-03-29
   - IMPROVE: keep query-first resolution for WeChat story switching
   - ADD: host-safe fallback structure for future story defaults
   - KEEP: no mutation to router, auth, or tenant behavior
   - FIX: retain existing demo as default story instead of replacing it
   - ADD: support 4 subtle demo story options
   ====================================================================== */

import type { ReadonlyURLSearchParams } from "next/navigation";

export type SchedulerDemoStoryKey =
  | "default"
  | "coverage"
  | "dispatch"
  | "fulfillment";

export type SchedulerDemoStoryResolution = {
  story: SchedulerDemoStoryKey;
  source: "default" | "query";
};

const DEFAULT_STORY: SchedulerDemoStoryKey = "default";

function normalizeStory(value: string): SchedulerDemoStoryKey | null {
  const normalized = value.trim().toLowerCase();

  if (
    normalized === "default" ||
    normalized === "coverage" ||
    normalized === "dispatch" ||
    normalized === "fulfillment"
  ) {
    return normalized;
  }

  return null;
}

function getStoryFromWindowQuery(): string {
  if (typeof window === "undefined") {
    return "";
  }

  return new URLSearchParams(window.location.search).get("story") || "";
}

export function resolveSchedulerDemoStory(
  searchParams?: ReadonlyURLSearchParams | URLSearchParams | null
): SchedulerDemoStoryResolution {
  const rawStory = searchParams?.get("story") || getStoryFromWindowQuery() || "";
  const fromQuery = normalizeStory(rawStory);

  if (fromQuery) {
    return {
      story: fromQuery,
      source: "query",
    };
  }

  return {
    story: DEFAULT_STORY,
    source: "default",
  };
}