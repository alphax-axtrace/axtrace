/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/utils/workspaceTones.ts

   PURPOSE
   ----------------------------------------------------------------------
   UI tone and visual state helpers for Scheduler workspace.
   Handles metric tones, badges, progress styles, and demo accent themes.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 1 (Workspace Refactor: Utils Extraction)
   - ADD: extracted UI tone and styling helpers from SchedulerWorkspaceView
   - KEEP: logic unchanged (refactor only)
   - IMPROVE: separate visual semantics from workspace logic

   ====================================================================== */
type TranslateFn = (key: string) => string;
type WorkflowStep = "generate" | "fix" | "publish" | "confirm";

export type DemoAccentClasses = {
  heroShell: string;
  heroBadge: string;
  actionBadge: string;
  cardRing: string;
};

export function getWorkflowStepMeta(
  step: WorkflowStep,
  t: TranslateFn
): {
  label: string;
  className: string;
} {
  switch (step) {
    case "generate":
      return {
        label: t("scheduler.workflow.generate"),
        className:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200",
      };
    case "fix":
      return {
        label: t("scheduler.workflow.fix"),
        className:
          "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200",
      };
    case "publish":
      return {
        label: t("scheduler.workflow.publish"),
        className:
          "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200",
      };
    case "confirm":
      return {
        label: t("scheduler.workflow.confirm"),
        className:
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200",
      };
    default:
      return {
        label: t("scheduler.workflow.generate"),
        className:
          "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200",
      };
  }
}

export function getMetricTone(
  value: number,
  thresholds: { good: number; warn: number },
  inverse = false
): string {
  if (!inverse) {
    if (value >= thresholds.good) return "green";
    if (value >= thresholds.warn) return "amber";
    return "red";
  }

  if (value <= thresholds.good) return "green";
  if (value <= thresholds.warn) return "amber";
  return "red";
}

export function riskCardClass(tone: string): string {
  const base =
    "rounded-2xl border px-4 py-3 bg-white/80 dark:bg-slate-950/40 transition-all duration-300";

  switch (tone) {
    case "green":
      return `${base} border-green-200 dark:border-green-900/40`;
    case "amber":
      return `${base} border-amber-200 dark:border-amber-900/40`;
    case "red":
      return `${base} border-red-200 dark:border-red-900/40`;
    case "blue":
    default:
      return `${base} border-slate-200 dark:border-slate-800`;
  }
}

export function riskValueClass(tone: string): string {
  switch (tone) {
    case "green":
      return "text-green-700 dark:text-green-300";
    case "amber":
      return "text-amber-700 dark:text-amber-300";
    case "red":
      return "text-red-700 dark:text-red-300";
    case "blue":
    default:
      return "text-slate-900 dark:text-slate-100";
  }
}

export function getToneBadgeClass(tone: string): string {
  switch (tone) {
    case "green":
      return "border-green-200 bg-green-100 text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-200";
    case "amber":
      return "border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200";
    case "red":
      return "border-red-200 bg-red-100 text-red-800 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200";
    case "blue":
    default:
      return "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";
  }
}

export function getToneSoftPanelClass(tone: string): string {
  switch (tone) {
    case "green":
      return "border-green-200/80 bg-green-50/70 dark:border-green-900/40 dark:bg-green-950/10";
    case "amber":
      return "border-amber-200/80 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/10";
    case "red":
      return "border-red-200/80 bg-red-50/70 dark:border-red-900/40 dark:bg-red-950/10";
    case "blue":
    default:
      return "border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40";
  }
}

export function getToneProgressFillClass(tone: string): string {
  switch (tone) {
    case "green":
      return "bg-green-500";
    case "amber":
      return "bg-amber-500";
    case "red":
      return "bg-red-500";
    case "blue":
    default:
      return "bg-slate-500";
  }
}

export function getDemoAccentClasses(story: string): DemoAccentClasses {
  if (story === "dispatch") {
    return {
      heroShell:
        "border-amber-200/80 bg-gradient-to-r from-amber-50 via-white to-white dark:border-amber-900/40 dark:from-amber-950/20 dark:via-slate-950 dark:to-slate-950",
      heroBadge:
        "border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200",
      actionBadge:
        "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200",
      cardRing:
        "hover:ring-2 hover:ring-amber-200/60 dark:hover:ring-amber-900/30",
    };
  }

  if (story === "fulfillment") {
    return {
      heroShell:
        "border-emerald-200/80 bg-gradient-to-r from-emerald-50 via-white to-white dark:border-emerald-900/40 dark:from-emerald-950/20 dark:via-slate-950 dark:to-slate-950",
      heroBadge:
        "border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-200",
      actionBadge:
        "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200",
      cardRing:
        "hover:ring-2 hover:ring-emerald-200/60 dark:hover:ring-emerald-900/30",
    };
  }

  if (story === "coverage") {
    return {
      heroShell:
        "border-blue-200/80 bg-gradient-to-r from-blue-50 via-white to-white dark:border-blue-900/40 dark:from-blue-950/20 dark:via-slate-950 dark:to-slate-950",
      heroBadge:
        "border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200",
      actionBadge:
        "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200",
      cardRing:
        "hover:ring-2 hover:ring-blue-200/60 dark:hover:ring-blue-900/30",
    };
  }

  return {
    heroShell:
      "border-slate-200/80 bg-gradient-to-r from-slate-50 via-white to-white dark:border-slate-800 dark:from-slate-900/60 dark:via-slate-950 dark:to-slate-950",
    heroBadge:
      "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
    actionBadge:
      "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300",
    cardRing: "hover:ring-2 hover:ring-slate-200/60 dark:hover:ring-slate-800/60",
  };
}