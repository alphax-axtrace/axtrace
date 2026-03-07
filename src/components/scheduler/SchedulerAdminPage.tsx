"use client";

import { useState } from "react";
import SchedulerAdminSummary from "./ui/SchedulerAdminSummary";
import SchedulerWorkspaceView from "./SchedulerWorkspaceView";
import { runSchedulerDemo } from "./demo/runSchedulerDemo";

export default function SchedulerAdminPage() {
  const [view, setView] = useState<"admin" | "workspace">("admin");

  const demo = runSchedulerDemo("init");

  if (view === "workspace") {
    return (
      <div className="h-full flex flex-col">

        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="text-sm font-semibold">
            Scheduler Workspace
          </div>

          <button
            className="rounded-lg px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800"
            onClick={() => setView("admin")}
          >
            ← Back to Admin
          </button>
        </div>

        <div className="flex-1 min-h-0">
          <SchedulerWorkspaceView
            outputJson={demo.outputs.output_json}
          />
        </div>

      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">

      <div className="flex items-start justify-between">
        <div>
          <div className="text-lg font-semibold">
            Scheduler Admin
          </div>

          <div className="text-sm text-slate-500 mt-1">
            Review master data before generating schedule.
          </div>
        </div>

        <button
          className="rounded-lg px-3 py-1.5 text-xs bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
          onClick={() => setView("workspace")}
        >
          Open Scheduler
        </button>
      </div>

      <SchedulerAdminSummary />

    </div>
  );
}