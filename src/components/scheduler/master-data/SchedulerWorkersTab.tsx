"use client";

/* ======================================================================
   src/components/scheduler/master-data/SchedulerWorkersTab.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Read-only workers list for Scheduler Master Data MVP.

   This component provides:
   - simple workers table
   - stable read-only rendering
   - input-layer visibility for scheduler workers

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI-only
   - no business logic
   - no API mutation
   - additive-only
   ====================================================================== */

type SchedulerWorkerRow = {
  workerId: string;
  workerName: string;
  employmentType: string;
  status: string;
};

type SchedulerWorkersTabProps = {
  workers: SchedulerWorkerRow[];
};

function getStatusBadgeClass(status: string): string {
  if (status === "active") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300";
  }

  return "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300";
}

export function SchedulerWorkersTab({
  workers,
}: SchedulerWorkersTabProps) {
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Workers
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Read-only worker master data for MVP shell validation.
          </p>
        </div>

        <button
          type="button"
          disabled
          className="inline-flex cursor-not-allowed items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500"
        >
          + Add Worker
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="overflow-auto">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
            <thead className="bg-slate-50/80 dark:bg-slate-900/80">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Worker Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Worker ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Employment Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-950/20">
              {workers.map((worker) => (
                <tr
                  key={worker.workerId}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-slate-900/40"
                >
                  <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {worker.workerName}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
                    {worker.workerId}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
                    {worker.employmentType}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusBadgeClass(
                        worker.status
                      )}`}
                    >
                      {worker.status}
                    </span>
                  </td>
                </tr>
              ))}

              {workers.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No workers found.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}