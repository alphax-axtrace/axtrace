/* ======================================================================
   src/components/scheduler/SchedulerWorkspaceShell.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Entry shell for Scheduler Calendar Workspace (default landing view).

   This component is responsible for:

   - Rendering Scheduler Calendar as the DEFAULT Scheduler experience
     (replaces Admin-first entry in WorkspaceCanvas)

   - Managing workspace-level state:
       • tenant context (resolved from URL / host)
       • schedule date range (start / end)
       • loading / error states

   - Loading current-week scheduler workspace via API:
  • POST /api/scheduler/run
  • auto-load current selected week on entry
  • supports manual reload for refresh / rerun

   - Passing normalized data into:
       → SchedulerWorkspaceView (UI layer)

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI-first rendering (no blocking API before mount)
   - deterministic API triggering (single source, controlled timing)
   - no business logic (engine logic stays in scheduler engine layer)
   - no scoring / eligibility logic here
   - additive-only (no breaking existing admin / engine behavior)

   ARCHITECTURE ROLE
   ----------------------------------------------------------------------
   Layer: Application / Workspace Shell

   This file:
   - orchestrates API interaction
   - prepares UI state
   - bridges backend → UI

   This file DOES NOT:
   - evaluate candidates
   - assign workers
   - implement rules / scoring

   Those belong to:
   → assignSchedulerV1 (engine)
   → evaluateCandidateForSlot (engine)
   → application helpers (Phase 2 outputs)

   PHASE
   ----------------------------------------------------------------------
   Phase 3 — Domain Extraction (Workspace Entry Stabilization)

   This marks the transition:
   ❌ Admin-first navigation
   ✅ Calendar-first operational workspace

   ======================================================================

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-20

   - ADD: SchedulerWorkspaceShell as default Scheduler entry point
   - ADD: UI-first rendering (Calendar loads before API call)
   - ADD: controlled API trigger via useEffect (post-mount only)
   - ADD: duplicate-call guard (useRef) for React Strict Mode safety

   - ADD: tenant context resolver
       • supports demo / localhost / production host
       • supports URL param override (?tenant=)

   - ADD: date range normalization
       • start/end auto correction
       • default = current week (Mon–Sun)

   - ADD: API integration
       • POST /api/scheduler/run
       • safe error handling
       • structured response validation

   - ADD: reload capability (manual refresh button)

   - ADD: SchedulerWorkspaceView integration
       • passes outputJson + tenant + date range
       • keeps UI fully decoupled from API logic

   - UPDATE: replaces SchedulerAdminPage as default workspace entry
   - KEEP: SchedulerAdminPage unchanged (still accessible separately)

   - SAFE:
       • no engine changes
       • no scoring changes
       • no rule duplication
       • no breaking API changes

- ✅ UPDATE: restore automatic current-week workspace load on entry
- ✅ UPDATE: date-range changes now auto-load the selected scheduler week
- ✅ REMOVE: Generate Calendar as an entry gate for workspace rendering
- ✅ KEEP: current week remains the default selected calendar range
- ✅ ALIGN: SchedulerWorkspaceView remains the default landing experience

   ====================================================================== */

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import SchedulerWorkspaceView from "./SchedulerWorkspaceView";
import SchedulerDateRangePicker from "./ui/SchedulerDateRangePicker";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";
import SchedulerWorkspaceSkeleton from "./SchedulerWorkspaceSkeleton";

type SchedulerApiResponse = {
    ok: boolean;
    source?: string;
    tenant_id?: string;
    schedule_date?: string;
    output_json?: SchedulerDemoOutputJson;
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

    if (!start) return { start: end, end };
    if (!end) return { start, end: start };

    return start <= end ? { start, end } : { start: end, end: start };
}

function resolveTenantContextFromUrl(): {
    tenantId: string;
    tenantLocked: boolean;
} {
    if (typeof window === "undefined") {
        return {
            tenantId: "",
            tenantLocked: false,
        };
    }

    const host = window.location.host.trim().toLowerCase();
    const params = new URLSearchParams(window.location.search);

    const rawTenant = (params.get("tenant") || "").trim().toLowerCase();
    const rawDevHost = (params.get("dev_host") || "").trim().toLowerCase();

    const isLocalhost =
        host === "localhost:3000" ||
        host === "localhost" ||
        host.startsWith("localhost:");

    const isDemoHost =
        host === "staging-demo.axtrace.ai" ||
        host === "demo.axtrace.ai";

    const isDemoDevHost =
        rawDevHost === "staging-demo.axtrace.ai" ||
        rawDevHost === "demo.axtrace.ai" ||
        rawDevHost === "staging-demo";

    const shouldForceDemo =
        isDemoHost ||
        isDemoDevHost ||
        (isLocalhost && !rawDevHost);

    if (shouldForceDemo) {
        return {
            tenantId: "demo",
            tenantLocked: true,
        };
    }

    if (rawTenant) {
        return {
            tenantId: rawTenant,
            tenantLocked: true,
        };
    }

    return {
        tenantId: "",
        tenantLocked: false,
    };
}

function getTenantLabel(value: string): string {
    if (!value.trim()) return "Not bound";

    return value
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
}

export default function SchedulerWorkspaceShell() {
    const tenantContext = useMemo(() => resolveTenantContextFromUrl(), []);
    const initialWeekStart = useMemo(() => getStartOfWeekIsoDate(), []);
    const initialWeekEnd = useMemo(() => getEndOfWeekIsoDate(), []);

    const [tenantId] = useState<string>(tenantContext.tenantId || "infinix");
    const [scheduleStartDate, setScheduleStartDate] = useState<string>(initialWeekStart);
    const [scheduleEndDate, setScheduleEndDate] = useState<string>(initialWeekEnd);

    const [runLoading, setRunLoading] = useState<boolean>(false);
    const [runError, setRunError] = useState<string>("");
    const [workspaceOutput, setWorkspaceOutput] = useState<SchedulerDemoOutputJson | null>(null);
    const hasAutoLoadedRef = useRef<boolean>(false);
    const normalizedDateRange = useMemo(() => {
        return normalizeDateRange(scheduleStartDate, scheduleEndDate);
    }, [scheduleStartDate, scheduleEndDate]);

    async function loadWorkspaceSchedule(weekStartDate: string) {
        try {
            setRunLoading(true);
            setRunError("");

            const resp = await fetch("/api/scheduler/run", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    tenant_id: tenantId,
                    schedule_date: weekStartDate,
                }),
            });

            const json = (await resp.json()) as SchedulerApiResponse;

            if (!resp.ok || !json.ok || !json.output_json) {
                throw new Error(json.reason || "Failed to generate schedule.");
            }

            setWorkspaceOutput(json.output_json);
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Failed to generate schedule.";
            setRunError(message);
            setWorkspaceOutput(null);
        } finally {
            setRunLoading(false);
        }
    }

    useEffect(() => {
        if (!tenantId.trim()) return;
        if (!normalizedDateRange.start.trim()) return;
        if (hasAutoLoadedRef.current) return;

        hasAutoLoadedRef.current = true;

        void loadWorkspaceSchedule(normalizedDateRange.start);
    }, [tenantId, normalizedDateRange.start]);

    function handleDateRangeChange(start: string, end: string) {
        const startDate = new Date(start);

        const autoEnd = new Date(startDate);
        autoEnd.setDate(startDate.getDate() + 6);

        const nextRange = normalizeDateRange(
            start,
            toIsoDate(autoEnd)
        );

        setScheduleStartDate(nextRange.start);
        setScheduleEndDate(nextRange.end);
        setRunError("");

        hasAutoLoadedRef.current = true;

        // MVP: week-start driven scheduler
        void loadWorkspaceSchedule(nextRange.start);
    }

    async function onReload() {
        if (!tenantId.trim()) return;
        if (!normalizedDateRange.start.trim()) return;

        await loadWorkspaceSchedule(normalizedDateRange.start);
    }

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <div className="text-sm font-semibold">Scheduler Calendar</div>
                    <div className="text-xs text-slate-500 mt-1">
                        Weekly schedule workspace for the selected tenant (week-based view).
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="text-xs text-slate-500">
                        Tenant: {getTenantLabel(tenantId)}
                    </div>

                    <button
                        type="button"
                        onClick={onReload}
                        disabled={runLoading || !tenantId.trim() || !normalizedDateRange.start.trim()}
                        className="inline-flex h-9 items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900/30 disabled:opacity-50"
                    >
                        {runLoading ? "Loading..." : "Reload"}
                    </button>
                </div>
            </div>

            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <SchedulerDateRangePicker
                    startDate={scheduleStartDate}
                    endDate={scheduleEndDate}
                    onChange={handleDateRangeChange}
                />
            </div>

            {runError ? (
                <div className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-700">
                    {runError}
                </div>
            ) : null}

            <div className="flex-1 min-h-0">
                {workspaceOutput ? (
                    <SchedulerWorkspaceView
                        outputJson={workspaceOutput}
                        tenantId={tenantId}
                        startDate={scheduleStartDate}
                        endDate={scheduleEndDate}
                        onDateRangeChange={handleDateRangeChange}
                    />
                ) : (
                    <SchedulerWorkspaceSkeleton />
                )}
            </div>
        </div>
    );
}