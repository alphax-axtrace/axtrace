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
   - ✅ ADD: workspace-style admin header
   - ✅ ADD: top-right action buttons
       • Generate Schedule
       • View Results / Master Data toggle
       • Send Notifications (disabled placeholder)
   - ✅ UPDATE: convert admin page into true split-workspace layout
       • left  = Scheduler Run Controls + Master Data Summary
       • right = detailed master data tables / results table
   - ✅ UPDATE: align Scheduler Admin visual style with Scheduler Workspace
   - ✅ UPDATE: normalize left/right panel body structure for better visual alignment
   - ✅ ADD: Generate Schedule calls /api/scheduler/run
   - ✅ ADD: View Results calls /api/scheduler/results
   - ✅ ADD: shared workspace output state for run responses
   - ✅ ADD: loading + error state for scheduler run/results/master
   - ✅ ADD: load real master data from /api/scheduler/master for selected tenant
   - ✅ ADD: right panel toggle between Master Data Details and Scheduler Results
   - ✅ UPDATE: View Results button now toggles to Master Data after results are shown
   - ✅ UPDATE: right-side admin detail panel now renders real master data by default
   - ✅ UPDATE: left-side master data summary now reflects real backend counts
   - ✅ REMOVE: duplicated lower summary section
   - ✅ REMOVE: left-rail actions block
   - ✅ KEEP: Back to Admin / workspace switching behavior
   - ✅ KEEP: mobile-safe responsive stacking
   - ✅ KEEP: Send Notifications as disabled placeholder
   - ✅ KEEP: existing UI style and Generate Schedule workspace flow

   2026-03-10
   - ✅ ADD: Worker Phone column in results table for WhatsApp notification readiness

   2026-03-11
   - ✅ FIX: pass selected tenantId into SchedulerWorkspaceView for publish flow
   ====================================================================== */

import { useEffect, useState } from "react";
import SchedulerAdminSummary from "./ui/SchedulerAdminSummary";
import SchedulerWorkspaceView from "./SchedulerWorkspaceView";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";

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

type SchedulerResultsRow = {
  restaurant_id: string;
  restaurant_name: string;
  date: string;
  shift: string;
  worker_id: string;
  worker_name: string;
  worker_phone?: string;
  status: string;
};

type SchedulerResultsApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  output_json?: SchedulerDemoOutputJson;
  schedule_rows?: SchedulerResultsRow[];
  reason?: string;
};

type SchedulerMasterRestaurant = {
  restaurant_id: string;
  name: string;
  location: string;
  priority: string;
  active: boolean;
};

type SchedulerMasterWorker = {
  worker_id: string;
  name: string;
  worker_type: string;
  skills: string[];
  preferred_locations: string[];
  phone: string;
  active: boolean;
};

type SchedulerMasterAvailability = {
  worker_id: string;
  date: string;
  available: boolean;
  preferred_shift: string;
};

type SchedulerMasterShiftRequirement = {
  restaurant_id: string;
  date: string;
  shift: string;
  required_workers: number;
  required_skill: string;
};

type SchedulerMasterApiResponse = {
  ok: boolean;
  tenant_id?: string;
  payload?: {
    restaurants: SchedulerMasterRestaurant[];
    workers: SchedulerMasterWorker[];
    availability: SchedulerMasterAvailability[];
    shift_requirements: SchedulerMasterShiftRequirement[];
  };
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
  const [rightPanelMode, setRightPanelMode] = useState<"master" | "results">(
    "master"
  );

  const [tenantId, setTenantId] = useState<string>("infinix");
  const [scheduleDate, setScheduleDate] = useState<string>(getTodayIsoDate());

  const [runLoading, setRunLoading] = useState<boolean>(false);
  const [resultsLoading, setResultsLoading] = useState<boolean>(false);
  const [masterLoading, setMasterLoading] = useState<boolean>(false);

  const [runError, setRunError] = useState<string>("");
  const [masterError, setMasterError] = useState<string>("");
  const [runSource, setRunSource] = useState<string>("");
  const [resultsSource, setResultsSource] = useState<string>("");

  const [workspaceOutput, setWorkspaceOutput] =
    useState<SchedulerDemoOutputJson | null>(null);

  const [resultsRows, setResultsRows] = useState<SchedulerResultsRow[]>([]);

  const [masterRestaurants, setMasterRestaurants] = useState<
    SchedulerMasterRestaurant[]
  >([]);
  const [masterWorkers, setMasterWorkers] = useState<SchedulerMasterWorker[]>([]);
  const [masterAvailability, setMasterAvailability] = useState<
    SchedulerMasterAvailability[]
  >([]);
  const [masterShiftRequirements, setMasterShiftRequirements] = useState<
    SchedulerMasterShiftRequirement[]
  >([]);

  useEffect(() => {
    let cancelled = false;

    async function loadMasterData() {
      try {
        setMasterLoading(true);
        setMasterError("");

        const query = new URLSearchParams({
          tenant_id: tenantId,
        });

        const resp = await fetch(`/api/scheduler/master?${query.toString()}`, {
          method: "GET",
          cache: "no-store",
        });

        const json = (await resp.json()) as SchedulerMasterApiResponse;

        if (!resp.ok || !json.ok || !json.payload) {
          throw new Error(json.reason || "Failed to load scheduler master data.");
        }

        if (cancelled) return;

        setMasterRestaurants(json.payload.restaurants || []);
        setMasterWorkers(json.payload.workers || []);
        setMasterAvailability(json.payload.availability || []);
        setMasterShiftRequirements(json.payload.shift_requirements || []);
      } catch (err: unknown) {
        if (cancelled) return;

        const message =
          err instanceof Error
            ? err.message
            : "Failed to load scheduler master data.";

        setMasterError(message);
        setMasterRestaurants([]);
        setMasterWorkers([]);
        setMasterAvailability([]);
        setMasterShiftRequirements([]);
      } finally {
        if (!cancelled) {
          setMasterLoading(false);
        }
      }
    }

    void loadMasterData();

    return () => {
      cancelled = true;
    };
  }, [tenantId]);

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

  async function onToggleResults() {
    if (rightPanelMode === "results") {
      setRightPanelMode("master");
      return;
    }

    try {
      setResultsLoading(true);
      setRunError("");
      setResultsSource("");

      const query = new URLSearchParams({
        tenant_id: tenantId,
        schedule_date: scheduleDate,
      });

      const resp = await fetch(`/api/scheduler/results?${query.toString()}`, {
        method: "GET",
        cache: "no-store",
      });

      const json = (await resp.json()) as SchedulerResultsApiResponse;

      if (!resp.ok || !json.ok) {
        throw new Error(json.reason || "Failed to load scheduler results.");
      }

      setResultsRows(Array.isArray(json.schedule_rows) ? json.schedule_rows : []);
      setResultsSource(json.source || "");
      setRightPanelMode("results");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load scheduler results.";
      setRunError(message);
      setResultsRows([]);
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
          <SchedulerWorkspaceView
            outputJson={workspaceOutput}
            tenantId={tenantId}
          />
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
            onClick={onToggleResults}
            disabled={resultsLoading}
          >
            {resultsLoading
              ? "Loading Results..."
              : rightPanelMode === "results"
                ? "Master Data"
                : "View Results"}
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
                      onChange={(e) => {
                        setTenantId(e.target.value);
                        setRightPanelMode("master");
                        setResultsRows([]);
                        setResultsSource("");
                      }}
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
                      onChange={(e) => {
                        setScheduleDate(e.target.value);
                        setRightPanelMode("master");
                        setResultsRows([]);
                        setResultsSource("");
                      }}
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
                      • View Results ↔ <span className="font-semibold">Results / Master Data toggle</span>
                    </div>
                  </div>
                </div>

                {runError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                    {runError}
                  </div>
                ) : null}

                {masterError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                    {masterError}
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
                  <div className="text-lg font-semibold mt-1">
                    {masterLoading ? "Loading..." : masterWorkers.length}
                  </div>
                </div>

                <div className="rounded-xl border p-3 border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500">Outlets</div>
                  <div className="text-lg font-semibold mt-1">
                    {masterLoading ? "Loading..." : masterRestaurants.length}
                  </div>
                </div>

                <div className="rounded-xl border p-3 border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500">Requirements</div>
                  <div className="text-lg font-semibold mt-1">
                    {masterLoading ? "Loading..." : masterShiftRequirements.length}
                  </div>
                </div>

                <div className="rounded-xl border p-3 border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500">Availability</div>
                  <div className="text-lg font-semibold mt-1">
                    {masterLoading ? "Loading..." : masterAvailability.length}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">
                {rightPanelMode === "master" ? "Master Data Details" : "Results Table"}
              </div>
              <div className="text-xs text-slate-500">
                Tenant: {tenantId} • Date: {scheduleDate}
                {rightPanelMode === "results" && resultsSource
                  ? ` • Source: ${resultsSource}`
                  : ""}
              </div>
            </div>

            <div className="p-4">
              {rightPanelMode === "master" ? (
                <SchedulerAdminSummary
                  restaurants={masterRestaurants}
                  workers={masterWorkers}
                  shiftRequirements={masterShiftRequirements}
                />
              ) : (
                <div className="rounded-2xl border p-4">
                  <div className="text-sm font-semibold mb-3">Results Table</div>
                  <div className="overflow-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left border-b">
                          <th className="py-2 pr-3">Restaurant ID</th>
                          <th className="py-2 pr-3">Restaurant Name</th>
                          <th className="py-2 pr-3">Date</th>
                          <th className="py-2 pr-3">Shift</th>
                          <th className="py-2 pr-3">Worker ID</th>
                          <th className="py-2 pr-3">Worker Name</th>
                          <th className="py-2 pr-3">Worker Phone</th>
                          <th className="py-2 pr-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {resultsRows.length > 0 ? (
                          resultsRows.map((row, index) => (
                            <tr
                              key={`${row.restaurant_id}-${row.date}-${row.shift}-${row.worker_id || "none"}-${index}`}
                              className="border-b"
                            >
                              <td className="py-2 pr-3">{row.restaurant_id || "—"}</td>
                              <td className="py-2 pr-3">{row.restaurant_name || "—"}</td>
                              <td className="py-2 pr-3">{row.date || "—"}</td>
                              <td className="py-2 pr-3">{row.shift || "—"}</td>
                              <td className="py-2 pr-3">{row.worker_id || "—"}</td>
                              <td className="py-2 pr-3">{row.worker_name || "—"}</td>
                              <td className="py-2 pr-3">{row.worker_phone || "—"}</td>
                              <td className="py-2 pr-3">{row.status || "—"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td className="py-3 pr-3 text-slate-500" colSpan={8}>
                              No results found for the selected tenant and date.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}