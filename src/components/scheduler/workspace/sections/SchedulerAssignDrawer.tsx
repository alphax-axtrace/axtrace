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

   ====================================================================== */

import type { ReactNode } from "react";
import SchedulerDrawer from "@/components/scheduler/ui/SchedulerDrawer";
import WorkerPicker from "@/components/scheduler/ui/WorkerPicker";
import type { SchedulerPolicy, SchedulerState, JobSlot } from "@/components/scheduler/types";
import type { ManualVsAutoValidationResult } from "@/components/scheduler/application/validateManualVsAutoAssignment";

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
  onAssign: (workerId: string, validation: ManualVsAutoValidationResult) => void;
  onUnassign: () => void;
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
  } = props;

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
          mode="assign"
          currentWorker={null}
          slot={slot}
          workers={workers}
          outlets={outlets}
          policy={policy}
          slots={slots}
          onAssign={onAssign}
          onUnassign={onUnassign}
        />
      ) : null}
    </SchedulerDrawer>
  );
}