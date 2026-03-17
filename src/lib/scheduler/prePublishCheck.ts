/* ======================================================================
   src/lib/scheduler/prePublishCheck.ts

   PURPOSE
   ----------------------------------------------------------------------
   Pre-publish validation utility for Scheduler workflow.

   This module performs lightweight validation before publish to:
   - detect unassigned slots
   - identify potential worker over-assignment
   - flag workers missing mobile numbers (affects notification step)

   This supports both:
   - warning mode
   - feature-flagged blocking mode

   Used in:
   - SchedulerWorkspaceView (Publish action)

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-17
   - ✅ ADD: initial pre-publish check utility (MVP)
       • detects unassigned slots
       • detects simple over-assignment (>6 slots per worker)
       • detects workers missing mobile number
   - ✅ ADD: severity support for warning vs blocking behavior
       • UNASSIGNED = blocking
       • OVER_ASSIGNED = warning
       • MISSING_MOBILE = warning
   - ✅ KEEP: validation remains frontend-only for MVP safety
   ====================================================================== */

export type PrePublishIssueType =
  | "UNASSIGNED"
  | "OVER_ASSIGNED"
  | "MISSING_MOBILE";

export type PrePublishSeverity = "warning" | "blocking";

export type PrePublishIssue = {
  type: PrePublishIssueType;
  message: string;
  count: number;
  severity: PrePublishSeverity;
};

type RunPrePublishCheckInput = {
  slots: Array<{
    status?: string;
    assigned_worker_id?: string;
  }>;
  workers: Array<{
    id?: string;
    phone?: string;
    mobile?: string;
  }>;
};

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function normalizeStatus(v: unknown): string {
  return asString(v).toUpperCase();
}

export function runPrePublishCheck(
  input: RunPrePublishCheckInput
): PrePublishIssue[] {
  const issues: PrePublishIssue[] = [];

  const slots = Array.isArray(input.slots) ? input.slots : [];
  const workers = Array.isArray(input.workers) ? input.workers : [];

  const unassignedCount = slots.filter(
    (s) => normalizeStatus(s.status) !== "ASSIGNED"
  ).length;

  if (unassignedCount > 0) {
    issues.push({
      type: "UNASSIGNED",
      message: `${unassignedCount} slots are unassigned`,
      count: unassignedCount,
      severity: "blocking",
    });
  }

  const workerAssignmentCount: Record<string, number> = {};

  for (const slot of slots) {
    const workerId = asString(slot.assigned_worker_id);
    if (!workerId) continue;

    workerAssignmentCount[workerId] =
      (workerAssignmentCount[workerId] || 0) + 1;
  }

  const OVER_ASSIGN_THRESHOLD = 6;

  const overAssignedWorkers = Object.entries(workerAssignmentCount).filter(
    ([, count]) => count > OVER_ASSIGN_THRESHOLD
  );

  if (overAssignedWorkers.length > 0) {
    issues.push({
      type: "OVER_ASSIGNED",
      message: `${overAssignedWorkers.length} workers may be over-assigned`,
      count: overAssignedWorkers.length,
      severity: "warning",
    });
  }

  const missingMobileCount = workers.filter((w) => {
    const phone = asString(w.phone);
    const mobile = asString(w.mobile);
    return !phone && !mobile;
  }).length;

  if (missingMobileCount > 0) {
    issues.push({
      type: "MISSING_MOBILE",
      message: `${missingMobileCount} workers missing mobile`,
      count: missingMobileCount,
      severity: "warning",
    });
  }

  return issues;
}