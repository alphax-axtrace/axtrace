"use client";

/* ======================================================================
   src/components/scheduler/master-data/DisableWorkerDialog.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Reusable confirmation dialog for archiving / disabling a worker.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ✅ ADD: extracted disable worker dialog component
   ====================================================================== */

import type { SchedulerWorkerRow } from "./WorkerFormModal";

type DisableWorkerDialogProps = {
  worker: SchedulerWorkerRow | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DisableWorkerDialog({
  worker,
  onCancel,
  onConfirm,
}: DisableWorkerDialogProps) {
  if (!worker) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Disable Worker
        </h3>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This worker will be archived and excluded from scheduling.
        </p>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {worker.workerName}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {worker.workerId}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700"
          >
            Confirm Disable
          </button>
        </div>
      </div>
    </div>
  );
}