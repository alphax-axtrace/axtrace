/* ======================================================================
   src/components/scheduler/ui/openShiftPriority.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared priority and ranking logic for Open Shifts across Scheduler.

   This module provides:
   - single source of truth for Open Shift priority classification
   - consistent priority rules across:
       • SchedulerWeeklyBoard (aggregation + sorting)
       • SchedulerWorkspaceView (mobile grouping)
       • SchedulerOpenShiftsContent (UI display)
   - deterministic priority ranking for sorting and focus selection
   - helper functions for scheduler-relative day calculations (Mon–Sun)

   DESIGN INTENT
   ----------------------------------------------------------------------
   - avoid duplicated priority logic across components
   - ensure mobile and desktop use identical priority rules
   - enable future extensibility (AI scoring / config-driven rules)
   - keep logic lightweight and MVP-safe (no external dependencies)
   - support additive evolution without breaking existing behavior

   PRIORITY RULES (MVP)
   ----------------------------------------------------------------------
   urgent:
   - today OR tomorrow
   - AND assignedCount === 0

   high:
   - openCount >= 2
   - OR assignedCount === 0

   normal:
   - all other cases

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-19
   - ✅ ADD: initial shared Open Shift priority module
   - ✅ ADD: getOpenShiftPriority (urgent / high / normal classification)
   - ✅ ADD: compareOpenShiftPriority for deterministic sorting
   - ✅ ADD: scheduler-relative day helpers (Mon-first week logic)
   - ✅ FIX: eliminate duplicated priority logic across:
       • SchedulerWeeklyBoard
       • SchedulerWorkspaceView
   - ✅ KEEP: rules aligned with current MVP behavior (no breaking change)
   - ✅ ADD: shared Open Shift priority badge label helper for scheduler-wide UI consistency
   - ✅ KEEP: priority classification and ranking remain the single source of truth
   - ✅ ADD: expired Open Shift priority state for past-day open shifts
   - ✅ UPDATE: getOpenShiftPriority now supports additive isPastDay override
   - ✅ UPDATE: priority sorting and badge helpers now include expired state
   ====================================================================== */

export type OpenShiftPriority = "urgent" | "high" | "normal" | "expired";

/* ----------------------------------------------------------------------
   Day Helpers (Scheduler uses Mon=0 ... Sun=6)
---------------------------------------------------------------------- */
export function getTodaySchedulerDayKey(): string {
    const jsDay = new Date().getDay(); // Sun=0
    const schedulerDay = (jsDay + 6) % 7; // Mon=0
    return String(schedulerDay);
}

export function getTomorrowSchedulerDayKey(): string {
    const jsDay = new Date().getDay();
    const schedulerDay = (jsDay + 6) % 7;
    return String((schedulerDay + 1) % 7);
}

/* ----------------------------------------------------------------------
   Priority Classification
---------------------------------------------------------------------- */
export function getOpenShiftPriority(args: {
    dayKey: string;
    assignedCount: number;
    openCount: number;
    isPastDay?: boolean;
}): OpenShiftPriority {
    const { dayKey, assignedCount, openCount, isPastDay = false } = args;

    const todayKey = getTodaySchedulerDayKey();
    const tomorrowKey = getTomorrowSchedulerDayKey();

    // ⏰ EXPIRED: already passed in current scheduler context
    if (isPastDay) {
        return "expired";
    }

    // 🚨 URGENT: today/tomorrow AND no one assigned
    if (
        (dayKey === todayKey || dayKey === tomorrowKey) &&
        assignedCount === 0
    ) {
        return "urgent";
    }

    // ⚠️ HIGH RISK
    if (openCount >= 2 || assignedCount === 0) {
        return "high";
    }

    // ✅ NORMAL
    return "normal";
}

/* ----------------------------------------------------------------------
   Priority Sorting (lower = higher priority)
---------------------------------------------------------------------- */
export function compareOpenShiftPriority(
    a: OpenShiftPriority,
    b: OpenShiftPriority
): number {
    const rank: Record<OpenShiftPriority, number> = {
        urgent: 0,
        high: 1,
        normal: 2,
        expired: 3,
    };

    return rank[a] - rank[b];
}

export function getOpenShiftPriorityLabel(priority: OpenShiftPriority): string {
    switch (priority) {
        case "urgent":
            return "Urgent";
        case "high":
            return "High Risk";
        case "expired":
            return "Expired";
        case "normal":
        default:
            return "Normal";
    }
}

export function getOpenShiftPriorityBadgeClass(priority: OpenShiftPriority): string {
    const base =
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border";

    switch (priority) {
        case "urgent":
            return `${base} border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300`;
        case "high":
            return `${base} border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300`;
        case "expired":
            return `${base} border-slate-300 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400`;
        case "normal":
        default:
            return `${base} border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300`;
    }
}