"use client";

/* ======================================================================
   src/components/scheduler/SchedulerAdminPage.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler admin landing page for MVP.

   This page provides:
   - tenant selector
   - schedule date selector
   - workspace-style admin header
   - top-right action buttons
   - left-side admin controls + summary
   - right-side detailed master data tables
   - dedicated Scheduler Admin run/results flow

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ ADD: tenant selector for Scheduler Admin MVP
   - ✅ ADD: schedule date selector for Scheduler Admin MVP
   - ✅ ADD: workspace-style Scheduler Admin header
   - ✅ ADD: top-right action buttons
       • Generate Schedule
       • View Results
       • Send Notifications (disabled placeholder)
   - ✅ UPDATE: convert admin page into true split-workspace layout
       • left  = Scheduler Run Controls + Master Data Summary
       • right = detailed master data tables
   - ✅ UPDATE: align Scheduler Admin visual style with Scheduler Workspace
   - ✅ UPDATE: normalize left/right panel body structure for better visual alignment
   - ✅ ADD: Generate Schedule calls /api/scheduler/run
   - ✅ ADD: View Results calls /api/scheduler/results
   - ✅ ADD: shared workspace output state for run/results responses
   - ✅ ADD: loading + error state for scheduler run/results
   - ✅ ADD: workspace renders API-returned output_json
   - ✅ REMOVE: duplicated lower summary section
   - ✅ REMOVE: left-rail actions block
   - ✅ KEEP: Back to Admin / workspace switching behavior
   - ✅ KEEP: mobile-safe responsive stacking
   - ✅ KEEP: Send Notifications as disabled placeholder
   ====================================================================== */

import { useState } from "react";
import SchedulerAdminSummary from "./ui/SchedulerAdminSummary";
import SchedulerWorkspaceView from "./SchedulerWorkspaceView";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";
import {
  workers,
  outlets,
  contract_requirements,
} from "./demo/schedulerDemoData";

const TENANT_OPTIONS = [
  { value: "infinix", label: "Infinix" },
  { value: "demo", label: "Demo" },
  { value: "alphaxtec", label: "AlphaXtec" },
] as const;

type SchedulerApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  output_json?: SchedulerDemoOutputJson;
  reason?: string;
};

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function SchedulerAdminPage() {
  const [view, setView] = useState<"admin" | "workspace">("admin");
  const [tenantId, setTenantId] = useState<string>("infinix");
  const [scheduleDate, setScheduleDate] = useState<string>(getTodayIsoDate());

  const [runLoading, setRunLoading] = useState<boolean>(false);
  const [resultsLoading, setResultsLoading] = useState<boolean>(false);
  const [runError, setRunError] = useState<string>("");
  const [runSource, setRunSource] = useState<string>("");
  const [workspaceOutput, setWorkspaceOutput] =
    useState<SchedulerDemoOutputJson | null>(null);

  async function onGenerateSchedule() {
    try {
      setRunLoading(true);
      setRunError("");
      setRunSource("");

      const resp = await fetch("/api/scheduler/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantId,
          schedule_date: scheduleDate,
        }),
      });

      const json = (await resp.json()) as SchedulerApiResponse;

      if (!resp.ok || !json.ok || !json.output_json) {
        throw new Error(json.reason || "Failed to generate schedule.");
      }

      setWorkspaceOutput(json.output_json);
      setRunSource(json.source || "");
      setView("workspace");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to generate schedule.";
      setRunError(message);
    } finally {
      setRunLoading(false);
    }
  }

  async function onViewResults() {
    try {
      setResultsLoading(true);
      setRunError("");

      const query = new URLSearchParams({
        tenant_id: tenantId,
        schedule_date: scheduleDate,
      });

      const resp = await fetch(`/api/scheduler/results?${query.toString()}`, {
        method: "GET",
      });

      const json = (await resp.json()) as SchedulerApiResponse;

      if (!resp.ok || !json.ok || !json.output_json) {
        throw new Error(json.reason || "Failed to load scheduler results.");
      }

      setWorkspaceOutput(json.output_json);
      setRunSource(json.source || "");
      setView("workspace");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load scheduler results.";
      setRunError(message);
    } finally {
      setResultsLoading(false);
    }
  }

  if (view === "workspace" && workspaceOutput) {
    return (
      <div className="h-full flex flex-col">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold">Scheduler Workspace</div>
            <div className="text-xs text-slate-500 mt-1">
              Tenant: {tenantId} • Schedule Date: {scheduleDate}
              {runSource ? ` • Source: ${runSource}` : ""}
            </div>
          </div>

          <button
            className="rounded-lg px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800"
            onClick={() => setView("admin")}
          >
            ← Back to Admin
          </button>
        </div>

        <div className="flex-1 min-h-0">
          <SchedulerWorkspaceView outputJson={workspaceOutput} />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold">Scheduler Admin</div>
          <div className="text-xs text-slate-500 mt-1">
            Review master data and generate schedule for the selected tenant and date.
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          <button
            className="rounded-lg px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 disabled:opacity-60"
            onClick={onViewResults}
            disabled={resultsLoading}
          >
            {resultsLoading ? "Loading Results..." : "View Results"}
          </button>

          <button
            className="rounded-lg px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 opacity-50 cursor-not-allowed"
            disabled
            title="MVP next step"
          >
            Send Notifications
          </button>

          <button
            className="rounded-lg px-3 py-1.5 text-xs bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 disabled:opacity-60"
            onClick={onGenerateSchedule}
            disabled={runLoading}
          >
            {runLoading ? "Generating..." : "Generate Schedule"}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-4">
        <div className="grid grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)] gap-4 items-start">
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-sm font-semibold">Schedule Config</div>
              </div>

              <div className="p-4 space-y-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                  <div>
                    <label className="block text-xs text-slate-500 mb-2">Tenant</label>
                    <select
                      value={tenantId}
                      onChange={(e) => setTenantId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      {TENANT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-500 mb-2">
                      Schedule Date
                    </label>
                    <input
                      type="date"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/60 dark:bg-slate-900/30">
                  <div className="text-xs text-slate-500">Selected Run Context</div>
                  <div className="text-sm font-medium mt-1">
                    Tenant: {tenantId} • Date: {scheduleDate}
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    Current MVP behavior:
                    <div className="mt-1">
                      • Generate Schedule → <span className="font-semibold">/api/scheduler/run</span>
                    </div>
                    <div>
                      • View Results → <span className="font-semibold">/api/scheduler/results</span>
                    </div>
                  </div>
                </div>

                {runError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                    {runError}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-sm font-semibold">Master Data Summary</div>
              </div>

              <div className="p-4 space-y-3">
                <div className="rounded-xl border p-3 border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500">Workers</div>
                  <div className="text-lg font-semibold mt-1">{workers.length}</div>
                </div>

                <div className="rounded-xl border p-3 border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500">Outlets</div>
                  <div className="text-lg font-semibold mt-1">{outlets.length}</div>
                </div>

                <div className="rounded-xl border p-3 border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500">Requirements</div>
                  <div className="text-lg font-semibold mt-1">
                    {contract_requirements.length}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">Master Data Details</div>
              <div className="text-xs text-slate-500">
                Tenant: {tenantId} • Date: {scheduleDate}
              </div>
            </div>

            <div className="p-4">
              <SchedulerAdminSummary />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}