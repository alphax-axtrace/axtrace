/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/sections/SchedulerAssignDrawer.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Presentational assign drawer for Scheduler workspace.
   Keeps drawer rendering separate from workspace orchestration logic.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 4 (Workspace Refactor: Drawer Extraction)
   - ADD: extracted assign drawer UI from SchedulerWorkspaceView
   - KEEP: no change to assignment workflow or scheduler logic
   - IMPROVE: reduce workspace file size and isolate drawer rendering

   2026-04-08
   - FIX: derive assigned worker from slot when opening drawer on existing assignment
   - FIX: switch WorkerPicker to replace mode for assigned slots
   - ADD: pass WhatsApp notify/respond props through assign drawer
   - ALIGN: desktop assign drawer with pending/confirmed/rejected worker response flow

   2026-04-09 — Phase 3.2 (UI Guard + Interaction Hardening)
   - ADD: drawer-level notify/respond UI guard wrappers
   - ADD: prevent duplicate respond actions while request is in flight
   - ADD: surface current dispatch state / blocked-action reason above WorkerPicker
   - KEEP: no API contract change and no workflow logic moved into UI
   - FIX: allow notify action for no_response assignments in drawer guard
   - FIX: align drawer notify blocking rules with workspace dispatch execution guard
   - IMPROVE: update no_response banner copy to clarify re-notify is allowed
   - KEEP: existing drawer structure, respond flow, and UI layout unchanged

   2026-04-10 — Phase 4 (Contract-Driven Dispatch Primary)
   - REMOVE: drawer-owned dispatch business guard logic
   - CHANGE: consume backend-driven dispatch actionability from parent
   - KEEP: in-flight disable wrapper only

   2026-04-10 — Phase 4 (Contract-Driven Dispatch Primary)
   - REMOVE: drawer-owned notify/respond business guard logic
   - CHANGE: consume parent-provided dispatch display state and actionability
   - KEEP: in-flight UI disable wrapper only

   2026-04-11
   - REFACTOR: make drawer dispatch props fully contract-driven
   - REMOVE: boolean-based canNotify / canAccept / canReject props
   - CHANGE: consume parent-provided allowedActions directly
   - ALIGN: WorkerPicker dispatch payload with workspace dispatch contract
   - FIX: remount drawer content when slot target changes to prevent stacked drawer state
   - KEEP: contract-driven dispatch props unchanged
   - KEEP: WorkerPicker replace/assign behavior unchanged

   2026-04-13 — Phase 2 FINAL (Drawer Dispatch State Alignment)
   - REMOVE: legacy drawer banner handling for rejected / skipped / already_dispatched display states
   - CHANGE: derive rejected drawer state from assignment.status instead of display_state
   - CHANGE: derive already-notified and blocked banner states from blocked_reason
   - ALIGN: restrict drawer dispatch UI to Phase 2 display_state model (sendable / pending / accepted)
   - FIX: keep drawer banner behavior consistent with board card and notify modal
   - HARDEN: prevent drawer UI from diverging from backend dispatch contract
   
   ====================================================================== */

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import SchedulerDrawer from "@/components/scheduler/ui/SchedulerDrawer";
import WorkerPicker from "@/components/scheduler/ui/WorkerPicker";
import type {
  SchedulerPolicy,
  SchedulerState,
  JobSlot,
} from "@/components/scheduler/types";
import type { ManualVsAutoValidationResult } from "@/components/scheduler/application/validateManualVsAutoAssignment";
import type {
  FrontendDispatchAction,
  FrontendDispatchDisplayState,
} from "@/components/scheduler/workspace/dispatch/dispatchTypes";

function getString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function getStatusBannerCopy(args: {
  displayState: FrontendDispatchDisplayState;
  blockedReason?: string;
  slot?: JobSlot | null;
}): {
  toneClass: string;
  title: string;
  description: string;
} {
  const { displayState, blockedReason, slot } = args;

  const assignmentStatus =
    typeof slot === "object" && slot
      ? (slot as unknown as Record<string, unknown>)["status"]
      : undefined;

  // ✅ BLOCKED (highest priority)
  if (blockedReason) {
    if (
      blockedReason === "already_notified" ||
      blockedReason === "already_dispatched"
    ) {
      return {
        toneClass:
          "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-200",
        title: "Already notified",
        description: "This assignment has already been dispatched.",
      };
    }

    return {
      toneClass:
        "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900/40 dark:bg-orange-950/20 dark:text-orange-200",
      title: "Blocked",
      description: blockedReason,
    };
  }

  // ✅ REJECTED (from assignment.status)
  if (assignmentStatus === "REJECTED") {
    return {
      toneClass:
        "border-red-200 bg-red-50 text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200",
      title: "Worker rejected",
      description: "This assignment has been rejected.",
    };
  }

  // ✅ DISPLAY STATE (ONLY 3 VALID STATES)
  switch (displayState) {
    case "pending":
      return {
        toneClass:
          "border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-900/40 dark:bg-yellow-950/20 dark:text-yellow-200",
        title: "Pending worker response",
        description: "Awaiting worker response.",
      };

    case "accepted":
      return {
        toneClass:
          "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200",
        title: "Worker confirmed",
        description: "This assignment is confirmed.",
      };

    case "sendable":
    default:
      return {
        toneClass:
          "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200",
        title: "Ready to notify",
        description: "This assignment is dispatchable.",
      };
  }
}

export default function SchedulerAssignDrawer(props: {
  open: boolean;
  slot: JobSlot | null;
  title: string;
  subtitle: string;
  actions: ReactNode;
  workers: SchedulerState["workers"];
  outlets: SchedulerState["outlets"];
  policy: SchedulerPolicy;
  slots: JobSlot[];
  onClose: () => void;
  onAssign: (
    workerId: string,
    validation: ManualVsAutoValidationResult
  ) => void;
  onUnassign: () => void;

  dispatchDisplayState?: FrontendDispatchDisplayState;
  blockedReason?: string;
  allowedActions?: FrontendDispatchAction[];

  notifyLoading?: boolean;
  onNotifyCurrentAssignment?: () => void;
  onRespondWorkerSlots?: (
    slotIds: string[],
    action: "accepted" | "rejected"
  ) => Promise<{ ok: boolean; reason?: string }>;
}) {
  const {
    open,
    slot,
    title,
    subtitle,
    actions,
    workers,
    outlets,
    policy,
    slots,
    onClose,
    onAssign,
    onUnassign,
    dispatchDisplayState = "sendable",
    blockedReason,
    allowedActions = [],
    notifyLoading = false,
    onNotifyCurrentAssignment,
    onRespondWorkerSlots,
  } = props;

  const [respondLoading, setRespondLoading] = useState(false);

  const currentWorker = useMemo(() => {
    if (!slot) return null;

    const record = slot as unknown as Record<string, unknown>;
    const assignedWorkerId =
      getString(record["assigned_worker_id"]) ||
      getString(record["worker_id"]);

    if (!assignedWorkerId) {
      return null;
    }

    return workers.find((worker) => worker.id === assignedWorkerId) ?? null;
  }, [slot, workers]);

  const pickerMode: "assign" | "replace" = currentWorker ? "replace" : "assign";

  const bannerCopy = getStatusBannerCopy({
    displayState: dispatchDisplayState,
    blockedReason,
    slot,
  });

  async function handleNotifyCurrentAssignmentGuarded() {
    if (!slot || !onNotifyCurrentAssignment) return;
    if (!allowedActions.includes("notify")) return;
    if (notifyLoading || respondLoading) return;
    onNotifyCurrentAssignment();
  }

  async function handleRespondWorkerSlotsGuarded(
    slotIds: string[],
    action: "accepted" | "rejected"
  ): Promise<{ ok: boolean; reason?: string }> {
    if (!slotIds.length) {
      return { ok: false, reason: "No slot ids provided" };
    }

    if (!onRespondWorkerSlots) {
      return { ok: false, reason: "Respond action unavailable" };
    }

    if (notifyLoading || respondLoading) {
      return { ok: false, reason: "Action in progress" };
    }

    if (action === "accepted" && !allowedActions.includes("accept")) {
      return { ok: false, reason: blockedReason || "Accept unavailable" };
    }

    if (action === "rejected" && !allowedActions.includes("reject")) {
      return { ok: false, reason: blockedReason || "Reject unavailable" };
    }

    setRespondLoading(true);

    try {
      return await onRespondWorkerSlots(slotIds, action);
    } finally {
      setRespondLoading(false);
    }
  }

  return (
    <SchedulerDrawer
      key={slot ? slot.id : "empty-drawer"}
      open={open}
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      actions={actions}
    >
      {slot ? (
        <div className="flex h-full min-h-0 flex-col gap-3">
          <section
            className={[
              "rounded-2xl border px-3 py-3 shadow-sm",
              bannerCopy.toneClass,
            ].join(" ")}
          >
            <div className="text-[11px] font-semibold uppercase tracking-wide">
              {bannerCopy.title}
            </div>
            <div className="mt-1 text-sm leading-5">{bannerCopy.description}</div>
          </section>

          <div className="min-h-0 flex-1">
            <WorkerPicker
              key={slot.id}
              showBulkTip={true}
              mode={pickerMode}
              currentWorker={currentWorker}
              slot={slot}
              workers={workers}
              outlets={outlets}
              policy={policy}
              slots={slots}
              dispatch={{
                slot_id: slot.id,
                display_state: dispatchDisplayState,
                blocked_reason: blockedReason ?? undefined,
                allowed_actions: allowedActions,
              }}
              notifyLoading={notifyLoading || respondLoading}
              onNotifyCurrentAssignment={
                onNotifyCurrentAssignment
                  ? handleNotifyCurrentAssignmentGuarded
                  : undefined
              }
              onRespondWorkerSlots={
                onRespondWorkerSlots
                  ? handleRespondWorkerSlotsGuarded
                  : undefined
              }
              onAssign={onAssign}
              onUnassign={onUnassign}
            />
          </div>
        </div>
      ) : null}
    </SchedulerDrawer>
  );
}