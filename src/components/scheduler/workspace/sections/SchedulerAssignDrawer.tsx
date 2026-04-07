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
   ====================================================================== */

import { useMemo } from "react";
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

  console.log("[SchedulerAssignDrawer DEBUG]", {
    slotId: slot?.id ?? null,
    hasRespondHandler: !!onRespondWorkerSlots,
    hasNotifyHandler: !!onNotifyCurrentAssignment,
    whatsappUiState,
    notifyLoading,
    currentWorkerId: currentWorker?.id ?? null,
    pickerMode,
  });

  return (
    <SchedulerDrawer
      open={open}
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      actions={actions}
    >
      {slot ? (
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
          notifyLoading={notifyLoading}
          onNotifyCurrentAssignment={onNotifyCurrentAssignment}
          onRespondWorkerSlots={onRespondWorkerSlots}
          onAssign={onAssign}
          onUnassign={onUnassign}
        />
      ) : null}
    </SchedulerDrawer>
  );
}