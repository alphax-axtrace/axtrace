/* ======================================================================
   Scheduler Governance Event Logger (Phase 6)

   PURPOSE
   ----------------------------------------------------------------------
   Centralized logging for manual override / assignment decisions.

   DESIGN
   ----------------------------------------------------------------------
   - no side effects (console only for MVP)
   - no external dependency
   - additive only
   - future: replace with API / analytics sink
   ====================================================================== */

export type SchedulerGovernanceEvent = {
    kind: "scheduler_manual_override_review_v1";

    source:
    | "replace_drawer"
    | "assign_open_shift_drawer"
    | "drag_open_shift"
    | "drag_assigned_swap";

    slotId: string;
    selectedWorkerId: string | null;
    targetDayKey?: string;

    overrideLevel: string;
    summary: string;

    bestMatchWorkerId: string | null;
    isValidated: boolean;

    status?: "review_open" | "confirmed" | "cancelled";

    timestamp: string;

    cancelled?: boolean;
};

export function logSchedulerGovernanceEvent(
    event: SchedulerGovernanceEvent
): void {
    // MVP: console only
    console.log("[SchedulerGovernance]", event);
}