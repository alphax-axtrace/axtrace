/* ======================================================================
   src/components/scheduler/demo/getSchedulerDemoStoryUi.ts

   PURPOSE
   ----------------------------------------------------------------------
   Provide demo-only scheduler story UI metadata.

   This file centralizes story-based demo copy and visual emphasis
   so the rest of the scheduler UI can stay logic-safe.

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - demo-only
   - additive-only
   - no scheduler core logic mutation
   - safe generic storytelling only
   - i18n-safe
   ====================================================================== */

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-29
   - ADD: centralized story-based UI metadata for scheduler demo
   - ADD: coverage / dispatch / fulfillment story variants
   - KEEP: generic wording only, no customer/person exposure

   2026-03-29
   - FIX: replace hardcoded English with i18n-driven labels
   - ADD: support default story to retain existing demo
   - KEEP: scheduler agent logic untouched
   ====================================================================== */

import type { SchedulerDemoStoryKey } from "./resolveSchedulerDemoStory";

type TranslateFn = (key: string) => string;

export type SchedulerDemoStoryUi = {
  badge: string;
  title: string;
  subtitle: string;
  primaryKpiLabel: string;
  primaryKpiValue: string;
  secondaryKpiLabel: string;
  secondaryKpiValue: string;
  highlightLabel: string;
  highlightValue: string;
};

export function getSchedulerDemoStoryUi(
  story: SchedulerDemoStoryKey,
  t: TranslateFn
): SchedulerDemoStoryUi {
  if (story === "default") {
    return {
      badge: t("scheduler.demo.default.badge"),
      title: t("scheduler.demo.default.title"),
      subtitle: t("scheduler.demo.default.subtitle"),
      primaryKpiLabel: t("scheduler.demo.default.kpi.primary.label"),
      primaryKpiValue: t("scheduler.demo.default.kpi.primary.value"),
      secondaryKpiLabel: t("scheduler.demo.default.kpi.secondary.label"),
      secondaryKpiValue: t("scheduler.demo.default.kpi.secondary.value"),
      highlightLabel: t("scheduler.demo.default.kpi.highlight.label"),
      highlightValue: t("scheduler.demo.default.kpi.highlight.value"),
    };
  }

  if (story === "dispatch") {
    return {
      badge: t("scheduler.demo.dispatch.badge"),
      title: t("scheduler.demo.dispatch.title"),
      subtitle: t("scheduler.demo.dispatch.subtitle"),
      primaryKpiLabel: t("scheduler.demo.dispatch.kpi.primary.label"),
      primaryKpiValue: t("scheduler.demo.dispatch.kpi.primary.value"),
      secondaryKpiLabel: t("scheduler.demo.dispatch.kpi.secondary.label"),
      secondaryKpiValue: t("scheduler.demo.dispatch.kpi.secondary.value"),
      highlightLabel: t("scheduler.demo.dispatch.kpi.highlight.label"),
      highlightValue: t("scheduler.demo.dispatch.kpi.highlight.value"),
    };
  }

  if (story === "fulfillment") {
    return {
      badge: t("scheduler.demo.fulfillment.badge"),
      title: t("scheduler.demo.fulfillment.title"),
      subtitle: t("scheduler.demo.fulfillment.subtitle"),
      primaryKpiLabel: t("scheduler.demo.fulfillment.kpi.primary.label"),
      primaryKpiValue: t("scheduler.demo.fulfillment.kpi.primary.value"),
      secondaryKpiLabel: t("scheduler.demo.fulfillment.kpi.secondary.label"),
      secondaryKpiValue: t("scheduler.demo.fulfillment.kpi.secondary.value"),
      highlightLabel: t("scheduler.demo.fulfillment.kpi.highlight.label"),
      highlightValue: t("scheduler.demo.fulfillment.kpi.highlight.value"),
    };
  }

  return {
    badge: t("scheduler.demo.coverage.badge"),
    title: t("scheduler.demo.coverage.title"),
    subtitle: t("scheduler.demo.coverage.subtitle"),
    primaryKpiLabel: t("scheduler.demo.coverage.kpi.primary.label"),
    primaryKpiValue: t("scheduler.demo.coverage.kpi.primary.value"),
    secondaryKpiLabel: t("scheduler.demo.coverage.kpi.secondary.label"),
    secondaryKpiValue: t("scheduler.demo.coverage.kpi.secondary.value"),
    highlightLabel: t("scheduler.demo.coverage.kpi.highlight.label"),
    highlightValue: t("scheduler.demo.coverage.kpi.highlight.value"),
  };
}