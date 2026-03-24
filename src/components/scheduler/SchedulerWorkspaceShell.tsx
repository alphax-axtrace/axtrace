/* ======================================================================
src/components/scheduler/SchedulerWorkspaceShell.tsx

PURPOSE
   ----------------------------------------------------------------------
   Entry shell for Scheduler Calendar Workspace (default landing view).

   This component is responsible for:

   - Rendering Scheduler Calendar as the DEFAULT Scheduler experience
     (weekly board with worker rows + day columns)

   - Managing workspace-level state:
       • tenant context (resolved from URL / host)
       • schedule date range (week-based: Mon–Sun)
       • loading / error states

   - Loading scheduler workspace state via API:
       • GET /api/scheduler/master
       • GET /api/scheduler/results
       • UI-first render, fetch after mount
       • supports reload and date range switching
       • restores already-scheduled assignments on refresh

   - Passing normalized workspace output into:
       → SchedulerWorkspaceView (UI layer)

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - Gateway-first architecture:
       UI → Next API (/api/*) → API Gateway → Lambda

   - Workspace entry should LOAD existing state first
     (not regenerate schedule by default)

   - NO direct API Gateway calls from frontend
   - NO domain-based routing inside UI
   - transport handled by Next API route adapter layer

   - deterministic data loading
   - additive-only changes (no breaking behavior)

   ARCHITECTURE ROLE
   ----------------------------------------------------------------------
   Layer: Application / Workspace Shell

   This file:
   - orchestrates UI → API interaction
   - manages workspace state lifecycle
   - merges master data + results into workspace model

   This file DOES NOT:
   - contain scheduling logic
   - perform scoring / eligibility
   - call API Gateway directly
   - resolve domain routing
   - auto-run scheduler engine on page entry

   PHASE
   ----------------------------------------------------------------------
   Phase 3 — Workspace State Loading Alignment
   ====================================================================== */

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23

   - ✅ ALIGN: workspace default entry now loads existing schedule state
              from /api/scheduler/results instead of calling /api/scheduler/run

   - ✅ ADD: merge /api/scheduler/master + /api/scheduler/results
            into a single SchedulerWorkspaceView-compatible output model

   - ✅ FIX: refresh now restores already-scheduled assignments by reading
            persisted scheduler results rather than regenerating schedule

   - ✅ FIX: board now uses master workers as source of truth so all workers
            can be rendered even when they have no assignments

   - ✅ FIX: board now uses master restaurants as source of truth for outlets
   - ✅ FIX: add required week_end field
   - ✅ FIX: normalize dow into scheduler-compatible numeric union
   - ✅ FIX: keep output kind compatible with imported demo output type

   - ✅ KEEP: gateway-first architecture
              UI → Next API route → API Gateway → Lambda

   - ✅ KEEP: frontend does not call API Gateway directly
   - ✅ KEEP: tenant + week state management
   - ✅ KEEP: reload + date range switching behavior

   RESULT
   ----------------------------------------------------------------------
   - workspace behaves as a state view, not a generation view
   - existing assignments are shown by default on load / refresh
   - full worker list can be rendered from master data
   ====================================================================== */

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import SchedulerWorkspaceView from "./SchedulerWorkspaceView";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";
import SchedulerWorkspaceSkeleton from "./SchedulerWorkspaceSkeleton";

type SchedulerResultsRow = {
    tenant_id: string;
    restaurant_id: string;
    restaurant_name: string;
    date: string;
    shift: string;
    worker_id: string;
    worker_name: string;
    worker_phone: string;
    status: string;
};

type SchedulerResultsApiResponse = {
    ok: boolean;
    source?: string;
    tenant_id?: string;
    schedule_date?: string;
    start_date?: string;
    end_date?: string;
    schedule_rows?: SchedulerResultsRow[];
    reason?: string;
};

type MasterRestaurant = {
    restaurant_id: string;
    name: string;
    location: string;
    priority: string;
    active: boolean;
};

type MasterWorker = {
    worker_id: string;
    name: string;
    worker_type: string;
    skills: string[];
    preferred_locations: string[];
    phone: string;
    active: boolean;
    worker_code?: string;
    employer?: string;
    permit_type?: string;
    payment_type?: string;
    remark?: string;
    worker_display_label?: string;
};

type MasterAvailability = {
    worker_id: string;
    date: string;
    available: boolean;
    preferred_shift: string;
};

type MasterShiftRequirement = {
    restaurant_id: string;
    date: string;
    shift: string;
    required_workers: number;
    required_skill: string;
};

type MasterPayload = {
    restaurants: MasterRestaurant[];
    workers: MasterWorker[];
    availability: MasterAvailability[];
    shift_requirements: MasterShiftRequirement[];
};

type MasterApiResponse = {
    ok: boolean;
    tenant_id?: string;
    week_label?: string;
    payload?: MasterPayload;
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

function normalizeDateRange(start: string, end: string) {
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

function deriveWeekLabel(dateStr: string): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "";

    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    const utcDay = date.getUTCDay();
    const daysFromMonday = utcDay === 0 ? 6 : utcDay - 1;

    date.setUTCDate(date.getUTCDate() - daysFromMonday);

    const mondayIso = date.toISOString().slice(0, 10);
    return `Schedule ${mondayIso}`;
}

function resolveTenantContextFromUrl() {
    if (typeof window === "undefined") {
        return { tenantId: "", tenantLocked: false };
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
        host === "staging-demo.axtrace.ai" || host === "demo.axtrace.ai";

    const isDemoDevHost =
        rawDevHost === "staging-demo.axtrace.ai" ||
        rawDevHost === "demo.axtrace.ai" ||
        rawDevHost === "staging-demo";

    const shouldForceDemo =
        isDemoHost || isDemoDevHost || (isLocalhost && !rawDevHost);

    if (shouldForceDemo) {
        return { tenantId: "demo", tenantLocked: true };
    }

    if (rawTenant) {
        return { tenantId: rawTenant, tenantLocked: true };
    }

    return { tenantId: "", tenantLocked: false };
}

function getTenantLabel(value: string): string {
    if (!value.trim()) return "Not bound";

    return value
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
}

function getDowFromIsoDate(dateText: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return 0;

    const [year, month, day] = dateText.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const utcDay = date.getUTCDay();

    return (utcDay === 0 ? 6 : utcDay - 1) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

function normalizeShiftTimeParts(shift: string): { start: string; end: string } {
    const text = shift.trim();

    if (!text) {
        return { start: "", end: "" };
    }

    if (text.includes("-")) {
        const [start, end] = text.split("-", 2).map((part) => part.trim());
        return {
            start: start || "",
            end: end || "",
        };
    }

    switch (text.toLowerCase()) {
        case "morning":
            return { start: "09:00", end: "13:00" };
        case "afternoon":
            return { start: "13:00", end: "17:00" };
        case "evening":
            return { start: "17:00", end: "22:00" };
        case "full":
        case "full_day":
        case "fullday":
            return { start: "09:00", end: "18:00" };
        default:
            return { start: "", end: "" };
    }
}

function inferFromResults(rows: SchedulerResultsRow[]) {
    const map = new Map<string, MasterShiftRequirement>();

    for (const r of rows) {
        const key = `${r.restaurant_id}-${r.date}-${r.shift}`;

        if (!map.has(key)) {
            map.set(key, {
                restaurant_id: r.restaurant_id,
                date: r.date,
                shift: r.shift,
                required_workers: 0,
                required_skill: "",
            });
        }

        map.get(key)!.required_workers += 1;
    }

    return Array.from(map.values());
}

function buildWorkspaceOutput(args: {
    weekStartDate: string;
    weekEndDate: string;
    masterWorkers: MasterWorker[];
    masterRestaurants: MasterRestaurant[];
    masterShiftRequirements: MasterShiftRequirement[];
    resultsRows: SchedulerResultsRow[];
    weekLabel?: string;
}): SchedulerDemoOutputJson {
    const {
        weekStartDate,
        weekEndDate,
        masterWorkers,
        masterRestaurants,
        masterShiftRequirements,
        resultsRows,
        weekLabel: masterWeekLabel,
    } = args;

    const workers = masterWorkers.map((worker) => ({
        id: worker.worker_id,
        name: worker.name || worker.worker_id,
        phone: worker.phone || undefined,

        type: worker.worker_type || "part_time",
        home_postal: "",
        home_zone: "",
        max_weekly_hours: 44,
        max_daily_hours: 12,
        preferred_outlet_ids: worker.preferred_locations || [],
        trained_outlet_ids: [],
        banned_outlet_ids: [],
        skill_tags: worker.skills || [],
        availability: [],
    }));

    const outlets = masterRestaurants.map((restaurant) => ({
        id: restaurant.restaurant_id,
        name: restaurant.name || restaurant.restaurant_id,
        address: "",
        postal: "",
        zone: restaurant.location || "",
    }));

    // 1️⃣ build outlet map
    const outletNameById = new Map<string, string>();
    for (const outlet of outlets) {
        outletNameById.set(outlet.id, outlet.name);
    }

    const slotMap = new Map<string, any>();

    const effectiveRequirements = masterShiftRequirements || [];

    for (const req of effectiveRequirements) {
        const baseKey = `${req.date}-${req.restaurant_id}-${req.shift}`;
        const timeParts = normalizeShiftTimeParts(req.shift);

        for (let i = 0; i < (req.required_workers || 1); i++) {
            const slotId = `${baseKey}-${i}`;

            slotMap.set(slotId, {
                id: slotId,
                date: req.date,
                dow: getDowFromIsoDate(req.date),
                outlet_id: req.restaurant_id,
                outlet_name:
                    outletNameById.get(req.restaurant_id) || req.restaurant_id,
                shift: req.shift,
                start: timeParts.start,
                end: timeParts.end,
                status: "UNASSIGNED",
                assigned_worker_id: undefined,
                assigned_worker_label: undefined,
                flags: [],
            });
        }
    }
    const slotBuckets = new Map<string, any[]>();

    for (const slot of slotMap.values()) {
        const baseKey = `${slot.date}-${slot.outlet_id}-${slot.shift}`;

        if (!slotBuckets.has(baseKey)) {
            slotBuckets.set(baseKey, []);
        }

        slotBuckets.get(baseKey)!.push(slot);
    }

    const assignmentIndexMap = new Map<string, number>();

    for (const row of resultsRows) {
        const baseKey = `${row.date}-${row.restaurant_id}-${row.shift}`;

        const slots = slotBuckets.get(baseKey);
        if (!slots || slots.length === 0) continue;

        const index = assignmentIndexMap.get(baseKey) || 0;

        if (index >= slots.length) continue;

        const targetSlot = slots[index];

        targetSlot.status = "ASSIGNED";
        targetSlot.assigned_worker_id = row.worker_id;
        targetSlot.assigned_worker_label =
            row.worker_name || row.worker_id;

        assignmentIndexMap.set(baseKey, index + 1);
    }

    const slots = Array.from(slotMap.values());

    const assignedSlots = slots.filter((slot) => slot.status === "ASSIGNED").length;
    const unassignedSlots = slots.length - assignedSlots;
    const resolvedWeekLabel = masterWeekLabel || deriveWeekLabel(weekStartDate);

    const outputJson = {
        kind: "scheduler_demo_v1",
        state: {
            week: {
                label: resolvedWeekLabel,
                week_start: weekStartDate,
                week_end: weekEndDate,
            },
            workers,
            outlets,
            slots,
            assignedHoursByWorker: {},
            insights: null,
        },
        policy: {
            min_rest_hours_between_shifts: 10,
            max_consecutive_days: 6,
            enforce_trained_outlet: true,
            enforce_banned_outlet: true,
            enforce_halal_rule: false,
            enforce_student_cap: true,
            fairness_weight: 0.5,
            distance_weight: 0.3,
            discipline_weight: 0.2,
        },
        insights: {
            total_slots: slots.length,
            assigned_slots: assignedSlots,
            unassigned_slots: unassignedSlots,
            confidence: 0,
        },
        meta: {
            weekLabel: resolvedWeekLabel,
            confidencePct: 0,
            unassignedSlots,
        },
    } as unknown as SchedulerDemoOutputJson;

    return outputJson;
}

export default function SchedulerWorkspaceShell() {
    const tenantContext = useMemo(() => resolveTenantContextFromUrl(), []);
    const initialWeekStart = useMemo(() => getStartOfWeekIsoDate(), []);
    const initialWeekEnd = useMemo(() => getEndOfWeekIsoDate(), []);

    const [tenantId] = useState<string>(tenantContext.tenantId || "infinix");
    const [scheduleStartDate, setScheduleStartDate] =
        useState<string>(initialWeekStart);
    const [scheduleEndDate, setScheduleEndDate] =
        useState<string>(initialWeekEnd);

    const [runLoading, setRunLoading] = useState<boolean>(false);
    const [runError, setRunError] = useState<string>("");
    const [workspaceOutput, setWorkspaceOutput] =
        useState<SchedulerDemoOutputJson | null>(null);

    const hasAutoLoadedRef = useRef<boolean>(false);

    const normalizedDateRange = useMemo(() => {
        return normalizeDateRange(scheduleStartDate, scheduleEndDate);
    }, [scheduleStartDate, scheduleEndDate]);

    async function loadWorkspaceSchedule(
        weekStartDate: string,
        weekEndDate: string
    ) {
        try {
            setRunLoading(true);
            setRunError("");

            const masterParams = new URLSearchParams({
                tenant_id: tenantId,
                schedule_date: weekStartDate,
            });

            const resultsParams = new URLSearchParams({
                tenant_id: tenantId,
                start_date: weekStartDate,
                end_date: weekEndDate,
            });

            const [masterResp, resultsResp] = await Promise.all([
                fetch(`/api/scheduler/master?${masterParams.toString()}`, {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }),
                fetch(`/api/scheduler/results?${resultsParams.toString()}`, {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }),
            ]);

            const masterJson = (await masterResp.json()) as MasterApiResponse;
            const resultsJson = (await resultsResp.json()) as SchedulerResultsApiResponse;

            if (!masterResp.ok || !masterJson.ok || !masterJson.payload) {
                throw new Error(masterJson.reason || "Failed to load scheduler master.");
            }

            if (!resultsResp.ok || !resultsJson.ok) {
                throw new Error(resultsJson.reason || "Failed to load scheduler results.");
            }

            const resultsRows = resultsJson.schedule_rows || [];

            const outputJson = buildWorkspaceOutput({
                weekStartDate,
                weekEndDate,
                masterWorkers: masterJson.payload.workers || [],
                masterRestaurants: masterJson.payload.restaurants || [],
                masterShiftRequirements: masterJson.payload.shift_requirements || [],
                resultsRows: resultsRows,
                weekLabel: masterJson.week_label,
            });

            setWorkspaceOutput(outputJson);
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Failed to load scheduler workspace.";
            setRunError(message);
            setWorkspaceOutput(null);
        } finally {
            setRunLoading(false);
        }
    }

    useEffect(() => {
        if (!tenantId.trim()) return;
        if (!normalizedDateRange.start.trim()) return;
        if (!normalizedDateRange.end.trim()) return;
        if (hasAutoLoadedRef.current) return;

        hasAutoLoadedRef.current = true;

        void loadWorkspaceSchedule(
            normalizedDateRange.start,
            normalizedDateRange.end
        );
    }, [tenantId, normalizedDateRange.start, normalizedDateRange.end]);

    function handleDateRangeChange(start: string, end: string) {
        const startDate = new Date(start);

        const autoEnd = new Date(startDate);
        autoEnd.setDate(startDate.getDate() + 6);

        const nextRange = normalizeDateRange(start, toIsoDate(autoEnd));

        setScheduleStartDate(nextRange.start);
        setScheduleEndDate(nextRange.end);
        setRunError("");

        hasAutoLoadedRef.current = false;

        void loadWorkspaceSchedule(nextRange.start, nextRange.end);
    }

    async function onReload() {
        if (!tenantId.trim()) return;
        if (!normalizedDateRange.start.trim()) return;
        if (!normalizedDateRange.end.trim()) return;

        await loadWorkspaceSchedule(
            normalizedDateRange.start,
            normalizedDateRange.end
        );
    }

    const workspaceIconButtonClass =
        "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/30";

    return (
        <div className="h-full flex flex-col">
            <div className="px-4 py-3 border-b flex items-center justify-between">
                <div>
                    <div className="text-sm font-semibold">Scheduler Calendar</div>
                    <div className="text-xs text-slate-500">
                        Weekly schedule workspace for {getTenantLabel(tenantId)}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div
                        id="scheduler-workspace-header-actions"
                        className="hidden lg:flex items-center gap-2"
                    />

                    <button
                        type="button"
                        onClick={onReload}
                        disabled={runLoading}
                        className={workspaceIconButtonClass}
                        title="Reload data"
                        aria-label="Reload data"
                    >
                        <RefreshCw
                            size={16}
                            className={runLoading ? "animate-spin text-slate-400" : ""}
                        />
                    </button>
                </div>
            </div>

            {runError ? (
                <div className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-700">
                    {runError}
                </div>
            ) : null}

            <div className="flex-1">
                {workspaceOutput ? (
                    <SchedulerWorkspaceView
                        outputJson={workspaceOutput}
                        tenantId={tenantId}
                        startDate={scheduleStartDate}
                        endDate={scheduleEndDate}
                        onDateRangeChange={handleDateRangeChange}
                        onRerun={onReload}
                    />
                ) : (
                    <SchedulerWorkspaceSkeleton />
                )}
            </div>
        </div>
    );
}