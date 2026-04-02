/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/hooks/useSchedulerDemoPresentation.ts

   PURPOSE
   ----------------------------------------------------------------------
   Demo presentation hook for Scheduler workspace.
   Encapsulates demo story selection, KPI display values, and visual accent
   state without changing scheduler workflow or API behavior.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 3 (Workspace Refactor: Demo Presentation Extraction)
   - ADD: extracted demo story and KPI presentation logic from SchedulerWorkspaceView
   - KEEP: no change to scheduler workflow, API, or UI behavior
   - IMPROVE: isolate demo storytelling from core workspace logic

   ====================================================================== */

import { useMemo } from "react";
import { getDemoAccentClasses } from "../utils/workspaceTones";

type TranslateFn = (key: string) => string;

type DemoStoryKey = "default" | "coverage" | "dispatch" | "fulfillment";

export type DemoPresentation = {
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  coverageLabel: string;
  coverageHint: string;
  openShiftLabel: string;
  openShiftHint: string;
  attentionLabel: string;
  attentionHint: string;
  confidenceLabel: string;
  confidenceHint: string;
};

export type DemoKpiValues = {
  coverageValue: string;
  openShiftValue: string;
  attentionValue: string;
  confidenceValue: string;
};

export function useSchedulerDemoPresentation(args: {
  isDemoMode: boolean;
  demoStorySource: string;
  demoStoryFromQuery: string;
  coveragePct: number;
  unassigned: number;
  criticalShiftCount: number;
  assignedCount: number;
  totalSlots: number;
  confidence: number | null;
  t: TranslateFn;
}) {
  const {
    isDemoMode,
    demoStorySource,
    demoStoryFromQuery,
    coveragePct,
    unassigned,
    criticalShiftCount,
    assignedCount,
    totalSlots,
    confidence,
    t,
  } = args;

  const autoDemoStory = useMemo<DemoStoryKey>(() => {
    if (!isDemoMode) {
      return "default";
    }

    if (criticalShiftCount >= 3) {
      return "dispatch";
    }

    if (coveragePct < 85 || unassigned >= 6) {
      return "coverage";
    }

    if (coveragePct >= 92 && unassigned <= 2) {
      return "fulfillment";
    }

    return "default";
  }, [isDemoMode, criticalShiftCount, coveragePct, unassigned]);

  const activeDemoStory = useMemo<DemoStoryKey>(() => {
    if (demoStorySource === "query") {
      if (
        demoStoryFromQuery === "coverage" ||
        demoStoryFromQuery === "dispatch" ||
        demoStoryFromQuery === "fulfillment"
      ) {
        return demoStoryFromQuery;
      }

      return "default";
    }

    return autoDemoStory;
  }, [demoStorySource, demoStoryFromQuery, autoDemoStory]);

  const demoPresentation = useMemo<DemoPresentation>(() => {
    if (activeDemoStory === "coverage") {
      return {
        heroBadge: t("scheduler.demo.coverage.badge"),
        heroTitle: t("scheduler.demo.coverage.title"),
        heroSubtitle: t("scheduler.demo.coverage.subtitle"),
        coverageLabel: t("scheduler.demo.coverage.cards.coverage.label"),
        coverageHint: t("scheduler.demo.coverage.cards.coverage.hint"),
        openShiftLabel: t("scheduler.demo.coverage.cards.openShift.label"),
        openShiftHint: t("scheduler.demo.coverage.cards.openShift.hint"),
        attentionLabel: t("scheduler.demo.coverage.cards.attention.label"),
        attentionHint: t("scheduler.demo.coverage.cards.attention.hint"),
        confidenceLabel: t("scheduler.demo.coverage.cards.confidence.label"),
        confidenceHint: t("scheduler.demo.coverage.cards.confidence.hint"),
      };
    }

    if (activeDemoStory === "dispatch") {
      return {
        heroBadge: t("scheduler.demo.dispatch.badge"),
        heroTitle: t("scheduler.demo.dispatch.title"),
        heroSubtitle: t("scheduler.demo.dispatch.subtitle"),
        coverageLabel: t("scheduler.demo.dispatch.cards.coverage.label"),
        coverageHint: t("scheduler.demo.dispatch.cards.coverage.hint"),
        openShiftLabel: t("scheduler.demo.dispatch.cards.openShift.label"),
        openShiftHint: t("scheduler.demo.dispatch.cards.openShift.hint"),
        attentionLabel: t("scheduler.demo.dispatch.cards.attention.label"),
        attentionHint: t("scheduler.demo.dispatch.cards.attention.hint"),
        confidenceLabel: t("scheduler.demo.dispatch.cards.confidence.label"),
        confidenceHint: t("scheduler.demo.dispatch.cards.confidence.hint"),
      };
    }

    if (activeDemoStory === "fulfillment") {
      return {
        heroBadge: t("scheduler.demo.fulfillment.badge"),
        heroTitle: t("scheduler.demo.fulfillment.title"),
        heroSubtitle: t("scheduler.demo.fulfillment.subtitle"),
        coverageLabel: t("scheduler.demo.fulfillment.cards.coverage.label"),
        coverageHint: t("scheduler.demo.fulfillment.cards.coverage.hint"),
        openShiftLabel: t("scheduler.demo.fulfillment.cards.openShift.label"),
        openShiftHint: t("scheduler.demo.fulfillment.cards.openShift.hint"),
        attentionLabel: t("scheduler.demo.fulfillment.cards.attention.label"),
        attentionHint: t("scheduler.demo.fulfillment.cards.attention.hint"),
        confidenceLabel: t("scheduler.demo.fulfillment.cards.confidence.label"),
        confidenceHint: t("scheduler.demo.fulfillment.cards.confidence.hint"),
      };
    }

    return {
      heroBadge: t("scheduler.demo.default.badge"),
      heroTitle: t("scheduler.demo.default.title"),
      heroSubtitle: t("scheduler.demo.default.subtitle"),
      coverageLabel: t("scheduler.demo.default.cards.coverage.label"),
      coverageHint: t("scheduler.demo.default.cards.coverage.hint"),
      openShiftLabel: t("scheduler.demo.default.cards.openShift.label"),
      openShiftHint: t("scheduler.demo.default.cards.openShift.hint"),
      attentionLabel: t("scheduler.demo.default.cards.attention.label"),
      attentionHint: t("scheduler.demo.default.cards.attention.hint"),
      confidenceLabel: t("scheduler.demo.default.cards.confidence.label"),
      confidenceHint: t("scheduler.demo.default.cards.confidence.hint"),
    };
  }, [activeDemoStory, t]);

  const demoKpiValues = useMemo<DemoKpiValues>(() => {
    if (activeDemoStory === "dispatch") {
      return {
        coverageValue:
          criticalShiftCount > 0 ? `${criticalShiftCount}` : `${coveragePct}%`,
        openShiftValue: `${unassigned}`,
        attentionValue: `${criticalShiftCount}`,
        confidenceValue:
          typeof confidence === "number" ? `${confidence}%` : "—",
      };
    }

    if (activeDemoStory === "fulfillment") {
      return {
        coverageValue: `${assignedCount}/${totalSlots}`,
        openShiftValue: `${unassigned}`,
        attentionValue: criticalShiftCount === 0 ? "OK" : `${criticalShiftCount}`,
        confidenceValue:
          typeof confidence === "number" ? `${confidence}%` : "—",
      };
    }

    if (activeDemoStory === "coverage") {
      return {
        coverageValue: `${coveragePct}%`,
        openShiftValue: `${unassigned}`,
        attentionValue: `${criticalShiftCount}`,
        confidenceValue:
          typeof confidence === "number" ? `${confidence}%` : "—",
      };
    }

    return {
      coverageValue: `${assignedCount}/${totalSlots}`,
      openShiftValue: `${unassigned}`,
      attentionValue: `${criticalShiftCount}`,
      confidenceValue:
        typeof confidence === "number" ? `${confidence}%` : "—",
    };
  }, [
    activeDemoStory,
    assignedCount,
    totalSlots,
    unassigned,
    criticalShiftCount,
    coveragePct,
    confidence,
  ]);

  const actionStrip = useMemo(() => {
    if (criticalShiftCount > 0) {
      return {
        tone: "red",
        message: `${t("scheduler.workspace.messages.highRisk")}: ${criticalShiftCount}`,
      };
    }

    if (unassigned > 0) {
      return {
        tone: "amber",
        message: `${t("scheduler.workspace.messages.remaining")}: ${unassigned}`,
      };
    }

    return {
      tone: "green",
      message: t("scheduler.workspace.messages.ready"),
    };
  }, [criticalShiftCount, unassigned, t]);

  const demoAccent = useMemo(() => {
    return getDemoAccentClasses(activeDemoStory);
  }, [activeDemoStory]);

  return {
    autoDemoStory,
    activeDemoStory,
    demoPresentation,
    demoKpiValues,
    actionStrip,
    demoAccent,
  };
}