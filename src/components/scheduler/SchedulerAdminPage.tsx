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
   - ✅ ADD: resolve tenant from URL query when present
   - ✅ ADD: lock tenant selection UI when tenant is supplied in URL context
   - ✅ KEEP: all master/run/results requests bound to selected tenantId state
   - ✅ ADD: schedule date range state (start/end) for admin config
   - ✅ ADD: default range now resolves to current week (Mon-Sun)
   - ✅ UPDATE: admin and workspace context labels now display date range
   - ✅ KEEP: current run/results API compatibility by sending start date as schedule_date
   - ✅ REPLACE: native inline date inputs with Sling-style date range dropdown component
   - ✅ REPLACE: View Results now sends true date range to /api/scheduler/results

   2026-03-11
   - ✅ UPDATE: admin page now defaults to Results Table on initial load
   - ✅ ADD: shared loadResults helper for initial load, tenant/date change, and manual toggle
   - ✅ ADD: master detail drill-down state for Workers / Outlets / Requirements / Availability
   - ✅ ADD: clickable Master Data Summary cards to open single-section detail view
   - ✅ ADD: Back to Master Data Details action from single-section master detail mode
   - ✅ HIDE: Send Notifications button via local feature flag
   - ✅ KEEP: existing workspace generation flow unchanged

   2026-03-11
   - ✅ FIX: keep Schedule Config card title correct after summary UX update
   - ✅ UPDATE: move "Select a card to view details" hint into Master Data Summary card
   - ✅ UPDATE: remove explicit "View →" labels for cleaner enterprise admin UI
   - ✅ UPDATE: unify summary card hover styling with subtle blue clickable affordance
   - ✅ UPDATE: pin back action to right side of detail header

   2026-03-11
   - ✅ FIX: pass admin-owned start/end date range into SchedulerWorkspaceView
   - ✅ FIX: sync workspace date picker changes back into admin page state
   - ✅ KEEP: admin/workspace date context now remains aligned when switching views

   2026-03-12
   - ✅ FIX: workspace date range changes now trigger scheduler rerun via admin-owned output loader
   - ✅ ADD: reusable loadWorkspaceSchedule helper for both Generate Schedule and workspace date refresh
   - ✅ KEEP: admin remains the single owner of tenant/date/workspaceOutput state
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import SchedulerAdminSummary from "./ui/SchedulerAdminSummary";
import SchedulerWorkspaceView from "./SchedulerWorkspaceView";
import SchedulerDateRangePicker from "./ui/SchedulerDateRangePicker";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";

const TENANT_OPTIONS = [
  { value: "infinix", label: "Infinix" },
  { value: "demo", label: "Demo" },
  { value: "alphaxtec", label: "AlphaXtec" },
] as const;

const SHOW_SEND_NOTIFICATIONS_BUTTON = false;

type MasterDetailView =
  | "all"
  | "workers"
  | "outlets"
  | "requirements"
  | "availability";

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
  start_date?: string;
  end_date?: string;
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

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getStartOfWeekIsoDate(input?: Date): string {
  const date = input ? new Date(input) : new Date();
  const day = date.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + diffToMonday);
  return toIsoDate(start);
}

function getEndOfWeekIsoDate(input?: Date): string {
  const date = input ? new Date(input) : new Date();
  const day = date.getDay();
  const diffToSunday = day === 0 ? 0 : 7 - day;
  const end = new Date(date);
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() + diffToSunday);
  return toIsoDate(end);
}

function normalizeDateRange(start: string, end: string): { start: string; end: string } {
  if (!start && !end) {
    return {
      start: getStartOfWeekIsoDate(),
      end: getEndOfWeekIsoDate(),
    };
  }

  if (!start) {
    return { start: end, end };
  }

  if (!end) {
    return { start, end: start };
  }

  return start <= end ? { start, end } : { start: end, end: start };
}

function formatDateRangeLabel(start: string, end: string): string {
  if (!start && !end) return "Not selected";
  if (!start) return end;
  if (!end) return start;
  if (start === end) return start;
  return `${start} → ${end}`;
}

function resolveTenantIdFromUrl(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const params = new URLSearchParams(window.location.search);
  return (params.get("tenant") || "").trim().toLowerCase();
}

function getTenantLabel(value: string): string {
  const matched = TENANT_OPTIONS.find((opt) => opt.value === value);
  if (matched) return matched.label;

  if (!value.trim()) return "Not bound";

  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getMasterPanelTitle(detailView: MasterDetailView): string {
  switch (detailView) {
    case "workers":
      return "Workers";
    case "outlets":
      return "Outlets";
    case "requirements":
      return "Contract Requirements";
    case "availability":
      return "Availability";
    case "all":
    default:
      return "Master Data Details";
  }
}

function summaryCardClass(isActive: boolean): string {
  return [
    "w-full rounded-xl border p-3 text-left cursor-pointer transition-all",
    isActive
      ? "border-blue-300 bg-blue-50 shadow-sm"
      : "border-slate-200 dark:border-slate-800 hover:bg-blue-50 hover:border-blue-300 dark:hover:bg-slate-900/30",
  ].join(" ");
}

export default function SchedulerAdminPage() {
  const urlTenantId = useMemo(() => resolveTenantIdFromUrl(), []);
  const tenantLocked = Boolean(urlTenantId);

  const initialWeekStart = useMemo(() => getStartOfWeekIsoDate(), []);
  const initialWeekEnd = useMemo(() => getEndOfWeekIsoDate(), []);

  const [view, setView] = useState<"admin" | "workspace">("admin");
  const [rightPanelMode, setRightPanelMode] = useState<"master" | "results">(
    "results"
  );
  const [masterDetailView, setMasterDetailView] =
    useState<MasterDetailView>("all");

  const [tenantId, setTenantId] = useState<string>(urlTenantId || "infinix");
  const [scheduleStartDate, setScheduleStartDate] = useState<string>(initialWeekStart);
  const [scheduleEndDate, setScheduleEndDate] = useState<string>(initialWeekEnd);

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
    if (!urlTenantId) return;
    setTenantId(urlTenantId);
  }, [urlTenantId]);

  const normalizedDateRange = useMemo(() => {
    return normalizeDateRange(scheduleStartDate, scheduleEndDate);
  }, [scheduleStartDate, scheduleEndDate]);

  const dateRangeLabel = useMemo(() => {
    return formatDateRangeLabel(normalizedDateRange.start, normalizedDateRange.end);
  }, [normalizedDateRange]);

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

  async function loadResults() {
    try {
      setResultsLoading(true);
      setRunError("");
      setResultsSource("");

      const query = new URLSearchParams({
        tenant_id: tenantId,
        start_date: normalizedDateRange.start,
        end_date: normalizedDateRange.end,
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
      setResultsSource("");
    } finally {
      setResultsLoading(false);
    }
  }

  useEffect(() => {
    if (view !== "admin") return;
    if (rightPanelMode !== "results") return;
    void loadResults();
  }, [tenantId, normalizedDateRange.start, normalizedDateRange.end, view, rightPanelMode]);

  async function loadWorkspaceSchedule(scheduleDate: string) {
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

  async function onGenerateSchedule() {
    await loadWorkspaceSchedule(normalizedDateRange.start);
  }

  async function onToggleResults() {
    if (rightPanelMode === "results") {
      setRightPanelMode("master");
      setMasterDetailView("all");
      return;
    }

    await loadResults();
  }

  function openMasterDetail(detailView: Exclude<MasterDetailView, "all">) {
    setRightPanelMode("master");
    setMasterDetailView(detailView);
  }

  function handleSharedDateRangeChange(start: string, end: string) {
    const nextRange = normalizeDateRange(start, end);

    setScheduleStartDate(nextRange.start);
    setScheduleEndDate(nextRange.end);
    setRightPanelMode("results");
    setMasterDetailView("all");
    setResultsRows([]);
    setResultsSource("");

    if (view === "workspace") {
      void loadWorkspaceSchedule(nextRange.start);
    }
  }

  if (view === "workspace" && workspaceOutput) {
    return (
      <div className="h-full flex flex-col">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold">Scheduler Workspace</div>
            <div className="text-xs text-slate-500 mt-1">
              Plan, review, and adjust weekly schedules for the selected tenant and date range.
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
            startDate={scheduleStartDate}
            endDate={scheduleEndDate}
            onDateRangeChange={handleSharedDateRangeChange}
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
            Review master data and generate schedule for the selected tenant and date range.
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
                : "Results"}
          </button>

          {SHOW_SEND_NOTIFICATIONS_BUTTON ? (
            <button
              className="rounded-lg px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 opacity-50 cursor-not-allowed"
              disabled
              title="MVP next step"
            >
              Send Notifications
            </button>
          ) : null}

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
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-visible">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-sm font-semibold">Schedule Config</div>
              </div>

              <div className="p-4 space-y-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                  <div>
                    <label className="block text-xs text-slate-500 mb-2">Tenant</label>

                    {tenantLocked ? (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm font-medium">
                            {getTenantLabel(tenantId)}
                          </div>
                          <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
                            Locked
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">
                          Tenant is bound from current URL context and cannot be changed here.
                        </div>
                      </div>
                    ) : (
                      <select
                        value={tenantId}
                        onChange={(e) => {
                          setTenantId(e.target.value);
                          setRightPanelMode("results");
                          setMasterDetailView("all");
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
                    )}
                  </div>

                  <div>
                    <label className="block text-xs text-slate-500 mb-2">
                      Date Range
                    </label>

                    <SchedulerDateRangePicker
                      startDate={scheduleStartDate}
                      endDate={scheduleEndDate}
                      onChange={handleSharedDateRangeChange}
                    />

                    <div className="mt-2 text-[11px] text-slate-500">
                      Default range uses the current week (Mon-Sun).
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
                <div className="text-[11px] text-slate-400 mt-1">
                  Select a card to view details
                </div>
              </div>

              <div className="p-4 space-y-3">
                <button
                  type="button"
                  onClick={() => openMasterDetail("workers")}
                  className={summaryCardClass(
                    rightPanelMode === "master" && masterDetailView === "workers"
                  )}
                >
                  <div className="text-xs text-slate-500">Workers</div>
                  <div className="text-lg font-semibold mt-1">
                    {masterLoading ? "Loading..." : masterWorkers.length}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openMasterDetail("outlets")}
                  className={summaryCardClass(
                    rightPanelMode === "master" && masterDetailView === "outlets"
                  )}
                >
                  <div className="text-xs text-slate-500">Outlets</div>
                  <div className="text-lg font-semibold mt-1">
                    {masterLoading ? "Loading..." : masterRestaurants.length}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openMasterDetail("requirements")}
                  className={summaryCardClass(
                    rightPanelMode === "master" && masterDetailView === "requirements"
                  )}
                >
                  <div className="text-xs text-slate-500">Requirements</div>
                  <div className="text-lg font-semibold mt-1">
                    {masterLoading ? "Loading..." : masterShiftRequirements.length}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openMasterDetail("availability")}
                  className={summaryCardClass(
                    rightPanelMode === "master" && masterDetailView === "availability"
                  )}
                >
                  <div className="text-xs text-slate-500">Availability</div>
                  <div className="text-lg font-semibold mt-1">
                    {masterLoading ? "Loading..." : masterAvailability.length}
                  </div>
                </button>
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="text-sm font-semibold min-w-0">
                {rightPanelMode === "master"
                  ? getMasterPanelTitle(masterDetailView)
                  : "Results Table"}
              </div>

              <div className="flex items-center justify-end gap-3 shrink-0 ml-auto">
                {rightPanelMode === "master" && masterDetailView !== "all" ? (
                  <button
                    type="button"
                    className="rounded-lg px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/30"
                    onClick={() => setMasterDetailView("all")}
                  >
                    ← Back to Master Data Details
                  </button>
                ) : null}
              </div>
            </div>

            <div className="p-4">
              {rightPanelMode === "master" ? (
                <SchedulerAdminSummary
                  restaurants={masterRestaurants}
                  workers={masterWorkers}
                  availability={masterAvailability}
                  shiftRequirements={masterShiftRequirements}
                  detailView={masterDetailView}
                />
              ) : (
                <div className="rounded-2xl border p-4">
                  <div className="text-sm font-semibold mb-3">My Schedule</div>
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
                              No results found for the selected tenant and date range.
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