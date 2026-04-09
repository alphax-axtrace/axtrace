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

type WhatsappUiState =
  | "idle"
  | "pending"
  | "accepted"
  | "rejected"
  | "no_response";

function getString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function getNotifyGuard(args: {
  whatsappUiState: WhatsappUiState;
  notifyLoading: boolean;
  respondLoading: boolean;
}): { disabled: boolean; reason: string } {
  const { whatsappUiState, notifyLoading, respondLoading } = args;

  if (notifyLoading || respondLoading) {
    return {
      disabled: true,
      reason: "Action in progress",
    };
  }

  if (whatsappUiState === "accepted") {
    return {
      disabled: true,
      reason: "Worker already confirmed",
    };
  }

  if (whatsappUiState === "rejected") {
    return {
      disabled: true,
      reason: "Worker already rejected",
    };
  }

  if (whatsappUiState === "pending") {
    return {
      disabled: true,
      reason: "Pending worker response",
    };
  }

  return {
    disabled: false,
    reason: "",
  };
}

function getRespondGuard(args: {
  whatsappUiState: WhatsappUiState;
  notifyLoading: boolean;
  respondLoading: boolean;
  action: "accepted" | "rejected";
}): { disabled: boolean; reason: string } {
  const { whatsappUiState, notifyLoading, respondLoading, action } = args;

  if (notifyLoading || respondLoading) {
    return {
      disabled: true,
      reason: "Action in progress",
    };
  }

  if (whatsappUiState === "idle") {
    return {
      disabled: true,
      reason: "Notify worker first",
    };
  }

  if (whatsappUiState === "accepted") {
    return {
      disabled: true,
      reason:
        action === "accepted"
          ? "Worker already confirmed"
          : "Confirmed assignment cannot be changed here",
    };
  }

  if (whatsappUiState === "rejected") {
    return {
      disabled: true,
      reason:
        action === "rejected"
          ? "Worker already rejected"
          : "Rejected assignment cannot be changed here",
    };
  }

  if (whatsappUiState === "pending" || whatsappUiState === "no_response") {
    return {
      disabled: false,
      reason: "",
    };
  }

  return {
    disabled: true,
    reason: "Action unavailable",
  };
}

function getStatusBannerCopy(
  whatsappUiState: WhatsappUiState,
  blockedReason: string
): {
  toneClass: string;
  title: string;
  description: string;
} {
  if (blockedReason) {
    return {
      toneClass:
        "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200",
      title: "Interaction guarded",
      description: blockedReason,
    };
  }

  switch (whatsappUiState) {
    case "pending":
      return {
        toneClass:
          "border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-900/40 dark:bg-yellow-950/20 dark:text-yellow-200",
        title: "Pending worker response",
        description: "Wait for the current response before taking another action.",
      };
    case "accepted":
      return {
        toneClass:
          "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200",
        title: "Worker confirmed",
        description: "This assignment has already been confirmed.",
      };
    case "rejected":
      return {
        toneClass:
          "border-red-200 bg-red-50 text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200",
        title: "Worker rejected",
        description: "This assignment has already been rejected.",
      };
    case "no_response":
      return {
        toneClass:
          "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900/40 dark:bg-orange-950/20 dark:text-orange-200",
        title: "No worker response",
        description:
          "The worker has not responded yet. You can notify again if needed.",
      };
    case "idle":
    default:
      return {
        toneClass:
          "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200",
        title: "Ready to notify",
        description: "Current assignment can be notified.",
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
  whatsappUiState?: WhatsappUiState;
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
    whatsappUiState = "idle",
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

  const notifyGuard = useMemo(
    () =>
      getNotifyGuard({
        whatsappUiState,
        notifyLoading,
        respondLoading,
      }),
    [whatsappUiState, notifyLoading, respondLoading]
  );

  const acceptedRespondGuard = useMemo(
    () =>
      getRespondGuard({
        whatsappUiState,
        notifyLoading,
        respondLoading,
        action: "accepted",
      }),
    [whatsappUiState, notifyLoading, respondLoading]
  );

  const rejectedRespondGuard = useMemo(
    () =>
      getRespondGuard({
        whatsappUiState,
        notifyLoading,
        respondLoading,
        action: "rejected",
      }),
    [whatsappUiState, notifyLoading, respondLoading]
  );

  const blockedReason =
    notifyGuard.reason ||
    acceptedRespondGuard.reason ||
    rejectedRespondGuard.reason;

  const bannerCopy = getStatusBannerCopy(whatsappUiState, blockedReason);

  async function handleNotifyCurrentAssignmentGuarded() {
    if (!slot || !onNotifyCurrentAssignment) return;
    if (notifyGuard.disabled) return;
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

    const guard =
      action === "accepted" ? acceptedRespondGuard : rejectedRespondGuard;

    if (guard.disabled) {
      return { ok: false, reason: guard.reason };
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
              showBulkTip={true}
              mode={pickerMode}
              currentWorker={currentWorker}
              slot={slot}
              workers={workers}
              outlets={outlets}
              policy={policy}
              slots={slots}
              whatsappUiState={whatsappUiState}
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