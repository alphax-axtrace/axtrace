/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/utils/workspaceBuilders.ts

   PURPOSE
   ----------------------------------------------------------------------
   Builder and state transformation helpers for Scheduler workspace.
   Handles slot assignment updates, initial state construction, and workflow utilities.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 1 (Workspace Refactor: Utils Extraction)
   - ADD: extracted builder and state transformation helpers from SchedulerWorkspaceView
   - KEEP: logic unchanged (refactor only)
   - IMPROVE: centralize state mutation logic for safer maintenance

  2026-04-11
  - FIX: reset dispatch lifecycle fields when assigning or reassigning a slot
  - CLEAR: dispatch_status, worker_response, responded/accepted/rejected timestamps, and notify_sent_at on fresh assignment
  - KEEP: assignment state update behavior unchanged for assigned/unassigned slot transitions
  - FIX: clear response_status and whatsapp_status on fresh assignment/reassignment
  - KEEP: dispatch lifecycle reset on reassignment
  - KEEP: assignment ownership update behavior unchanged
   ====================================================================== */
import type {
  JobSlot,
  SchedulerPolicy,
  SchedulerState,
} from "@/components/scheduler/types";
import type { SchedulerDemoOutputJson } from "@/components/scheduler/demo/runSchedulerDemo";
import {
  addDays,
  fromIsoDate,
  getString,
  toIsoDate,
} from "./workspaceFormatters";
import {
  compareOpenShiftSlotsForNavigation,
  getOutletLabel,
  isSlotUnassigned,
} from "./workspaceSelectors";

export function buildOrderedOpenSlots(slots: JobSlot[]): JobSlot[] {
  return slots
    .filter((slot) => isSlotUnassigned(slot))
    .slice()
    .sort(compareOpenShiftSlotsForNavigation);
}

export function buildOpenShiftAggregateKey(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return [
    String(record["dow"] ?? slot.dow),
    getOutletLabel(slot),
    getString(record["start"]) ?? getString(record["start_time"]) ?? "",
    getString(record["end"]) ?? getString(record["end_time"]) ?? "",
    getString(record["shift"]) ?? "",
  ].join("||");
}

export function firstUnassignedSlotId(state: SchedulerState): string | null {
  const orderedOpenSlots = buildOrderedOpenSlots(state.slots);
  return orderedOpenSlots[0]?.id ?? null;
}

export function nextUnassignedSlotId(
  state: SchedulerState,
  afterId: string,
): string | null {
  const orderedOpenSlots = buildOrderedOpenSlots(state.slots);
  const index = orderedOpenSlots.findIndex((slot) => slot.id === afterId);

  if (index === -1) {
    return orderedOpenSlots[0]?.id ?? null;
  }

  if (index + 1 < orderedOpenSlots.length) {
    return orderedOpenSlots[index + 1].id;
  }

  return null;
}

export function nextUnassignedSlotIdFromSlots(
  slots: JobSlot[],
  afterId: string,
): string | null {
  const orderedOpenSlots = buildOrderedOpenSlots(slots);
  const index = orderedOpenSlots.findIndex((slot) => slot.id === afterId);

  if (index === -1) {
    return orderedOpenSlots[0]?.id ?? null;
  }

  if (index + 1 < orderedOpenSlots.length) {
    return orderedOpenSlots[index + 1].id;
  }

  return null;
}

export function buildAssignedSlots(
  prev: SchedulerState,
  slotId: string,
  workerId: string | null,
): JobSlot[] {
  return prev.slots.map((slot) => {
    if (slot.id !== slotId) return slot;

    const assignedWorker =
      workerId !== null
        ? (prev.workers.find((worker) => worker.id === workerId) ?? null)
        : null;

    const isAssigning = !!workerId;

    return {
      ...slot,

      // ✅ assignment state
      status: workerId ? ("ASSIGNED" as const) : ("UNASSIGNED" as const),
      assigned_worker_id: workerId ?? undefined,
      assigned_worker_label: assignedWorker
        ? `${assignedWorker.id} — ${assignedWorker.name}`
        : undefined,

      // ✅ CRITICAL: reset dispatch lifecycle when reassigning
      ...(isAssigning
        ? {
            dispatch_status: undefined,
            worker_response: undefined,
            response_status: undefined,
            whatsapp_status: undefined,
            dispatch_responded_at: undefined,
            dispatch_rejected_at: undefined,
            dispatch_accepted_at: undefined,
            notify_sent_at: undefined,
          }
        : {}),
    };
  });
}

export function buildAutoAssignSummary(args: {
  assignedBefore: number;
  assignedAfter: number;
  remainingUnassigned: number;
}): string {
  const { assignedBefore, assignedAfter, remainingUnassigned } = args;
  const newlyAssigned = Math.max(0, assignedAfter - assignedBefore);

  return [
    "✅ **Auto Assign completed**",
    `- Assigned: **${newlyAssigned}**`,
    `- Remaining unassigned: **${remainingUnassigned}**`,
  ].join("\n");
}

export function buildInitialWorkspaceState(
  outputJson: SchedulerDemoOutputJson,
): SchedulerState {
  const safeState = outputJson.state ?? ({} as SchedulerState);
  const safeSlots = Array.isArray(safeState.slots) ? safeState.slots : [];
  // console.log(
  //   "[WORKSPACE BUILDER DANU]",
  //   Array.isArray(safeState.workers)
  //     ? safeState.workers.find((worker) => {
  //         const record = worker as unknown as Record<string, unknown>;

  //         return (
  //           String(record["id"] ?? "").includes("DANU") ||
  //           String(record["worker_id"] ?? "").includes("DANU") ||
  //           String(record["name"] ?? "").includes("DANU")
  //         );
  //       })
  //     : null,
  // );
  const normalizedSlots: JobSlot[] = safeSlots.map((slot) => {
    const record = slot as unknown as Record<string, unknown>;

    return {
      ...slot,

      flags: Array.isArray(slot.flags) ? slot.flags : [],

      source_pk:
        getString(record["pk"]) ?? getString(record["source_pk"]) ?? undefined,

      source_sk:
        getString(record["sk"]) ?? getString(record["source_sk"]) ?? undefined,

      worker_phone:
        getString(record["worker_phone"]) ??
        getString(record["phone"]) ??
        undefined,
    };
  });

  return {
    ...safeState,
    workers: Array.isArray(safeState.workers)
      ? safeState.workers.map((worker) => {
          const record = worker as unknown as Record<string, unknown>;

          return {
            ...worker,

            preferred_language:
              getString(record["preferred_language"]) ??
              getString(record["preferredLanguage"]) ??
              undefined,

            preferredLanguage:
              getString(record["preferredLanguage"]) ??
              getString(record["preferred_language"]) ??
              undefined,
          };
        })
      : [],
    outlets: Array.isArray(safeState.outlets) ? safeState.outlets : [],
    assignedHoursByWorker: safeState.assignedHoursByWorker ?? {},
    insights: safeState.insights ?? null,
    week: safeState.week ?? {
      label: outputJson.meta?.weekLabel ?? "Schedule Week",
      week_start: "",
    },
    slots: normalizedSlots,
  };
}

export function resolveTenantIdFromUrl(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const params = new URLSearchParams(window.location.search);
  return (params.get("tenant") || "").trim().toLowerCase();
}

export function resolveInitialDateRange(args: {
  outputJson: SchedulerDemoOutputJson;
  startDate?: string;
  endDate?: string;
}): { start: string; end: string } {
  const propStart = (args.startDate || "").trim();
  const propEnd = (args.endDate || "").trim();

  if (propStart && propEnd) {
    return propStart <= propEnd
      ? { start: propStart, end: propEnd }
      : { start: propEnd, end: propStart };
  }

  const safeWeek = args.outputJson.state?.week;
  const weekStart =
    safeWeek?.week_start ||
    (safeWeek as { start_date?: string } | undefined)?.start_date ||
    "";
  const startDate = fromIsoDate(weekStart);

  if (startDate) {
    return {
      start: toIsoDate(startDate),
      end: toIsoDate(addDays(startDate, 6)),
    };
  }

  return {
    start: propStart,
    end: propEnd || propStart,
  };
}

export function buildAuditId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${randomPart}`;
}

export function buildSafePolicy(
  policy: Partial<SchedulerPolicy> | null | undefined,
): SchedulerPolicy {
  return {
    min_rest_hours_between_shifts: policy?.min_rest_hours_between_shifts ?? 10,
    max_consecutive_days: policy?.max_consecutive_days ?? 6,
    enforce_trained_outlet: policy?.enforce_trained_outlet ?? true,
    enforce_banned_outlet: policy?.enforce_banned_outlet ?? true,
    enforce_halal_rule: policy?.enforce_halal_rule ?? false,
    enforce_student_cap: policy?.enforce_student_cap ?? true,
    fairness_weight: policy?.fairness_weight ?? 0.5,
    distance_weight: policy?.distance_weight ?? 0.3,
    discipline_weight: policy?.discipline_weight ?? 0.2,
  };
}
