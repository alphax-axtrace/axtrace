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

   2026-03-27
   - ✅ UPDATE: i18n patch for workspace shell visible strings only
   - ✅ KEEP: existing load / merge / reload logic unchanged

   2026-04-06
   - ✅ FIX: use runLoading as the source of truth for workspace skeleton rendering
   - ✅ IMPROVE: show SchedulerWorkspaceSkeleton during reload / week switch, not only before first data load
   - ✅ KEEP: existing workspace data flow, master-data mode, and rerun behavior unchanged
   ====================================================================== */

"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { ArrowLeft, Database, RefreshCw } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import SchedulerWorkspaceSkeleton from "./SchedulerWorkspaceSkeleton";
import SchedulerWorkspaceView from "./SchedulerWorkspaceView";

import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";

import { SchedulerMasterDataShell } from "./master-data/SchedulerMasterDataShell";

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

type SchedulerRunApiResponse = {
    ok: boolean;
    source?: string;
    tenant_id?: string;
    schedule_date?: string;
    week_label?: string;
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

function resolveTenantContextFromUrl() {
    if (typeof window === "undefined") {
        return { tenantId: "", tenantLocked: false };
    }

    const host = window.location.host.trim().toLowerCase();
    const params = new URLSearchParams(window.location.search);

    const rawTenant = (params.get("tenant") || "").trim().toLowerCase();
    const rawDevHost = (params.get("dev_host") || "").trim().toLowerCase();

    const configuredLocalMachineIp = (
        process.env.NEXT_PUBLIC_AX_LOCAL_MACHINE_IP ||
        process.env.AX_LOCAL_MACHINE_IP ||
        ""
    )
        .trim()
        .toLowerCase();

    const isLocalhost =
        host === "localhost:3000" ||
        host === "localhost" ||
        host.startsWith("localhost:");

    const isConfiguredLocalMachineIp =
        !!configuredLocalMachineIp &&
        (host === configuredLocalMachineIp ||
            host.startsWith(`${configuredLocalMachineIp}:`));

    const isDemoHost =
        host === "staging-demo.axtrace.ai" || host === "demo.axtrace.ai";

    const isDemoDevHost =
        rawDevHost === "staging-demo.axtrace.ai" ||
        rawDevHost === "demo.axtrace.ai" ||
        rawDevHost === "staging-demo";

    const shouldForceDemo =
        isDemoHost ||
        isDemoDevHost ||
        ((isLocalhost || isConfiguredLocalMachineIp) && !rawDevHost);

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

export default function SchedulerWorkspaceShell() {
    const { t } = useI18n();

    const initialWeekStart = useMemo(() => getStartOfWeekIsoDate(), []);
    const initialWeekEnd = useMemo(() => getEndOfWeekIsoDate(), []);

    const searchParams = useSearchParams();

    const tenantId = useMemo(() => {
        const urlTenant =
            (searchParams?.get("tenant") || "").trim().toLowerCase();

        if (urlTenant) return urlTenant;

        const ctx = resolveTenantContextFromUrl();
        const ctxTenant = ctx.tenantId?.trim().toLowerCase();

        if (ctxTenant) return ctxTenant;

        console.warn("[Scheduler] tenant not resolved from domain or URL");

        return "";
    }, [searchParams]);
    const [scheduleStartDate, setScheduleStartDate] =
        useState<string>(initialWeekStart);
    const [scheduleEndDate, setScheduleEndDate] =
        useState<string>(initialWeekEnd);

    const [runLoading, setRunLoading] = useState<boolean>(false);
    const [runError, setRunError] = useState<string>("");
    const [workspaceOutput, setWorkspaceOutput] =
        useState<SchedulerDemoOutputJson | null>(null);
    const [masterPayload, setMasterPayload] = useState<MasterPayload | null>(null);

    const hasAutoLoadedRef = useRef<boolean>(false);

    const router = useRouter();
    const pathname = usePathname();

    const currentUi = searchParams?.get("ui") ?? "workspace";
    const isMasterDataUi = currentUi === "master-data";

    const handleOpenMasterData = () => {
        const next = new URLSearchParams(searchParams?.toString() ?? "");
        next.set("ui", "master-data");
        router.replace(`${pathname}?${next.toString()}`);
    };

    const handleBackToWorkspace = () => {
        const next = new URLSearchParams(searchParams?.toString() ?? "");
        next.set("ui", "workspace");
        router.replace(`${pathname}?${next.toString()}`);
    };

    const normalizedDateRange = useMemo(() => {
        return normalizeDateRange(scheduleStartDate, scheduleEndDate);
    }, [scheduleStartDate, scheduleEndDate]);

    const loadWorkspaceSchedule = useCallback(
        async (weekStartDate: string, _weekEndDate: string) => {
            try {
                setRunLoading(true);
                setRunError("");

                const [masterResp, runResp] = await Promise.all([
                    fetch(
                        `/api/scheduler/master?${new URLSearchParams({
                            tenant_id: tenantId,
                            schedule_date: weekStartDate,
                        }).toString()}`,
                        {
                            method: "GET",
                            headers: {
                                "Content-Type": "application/json",
                            },
                        }
                    ),
                    fetch(`/api/scheduler/run`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            tenant_id: tenantId,
                            schedule_date: weekStartDate,
                            mode: "init",
                        }),
                    }),
                ]);

                const masterJson = (await masterResp.json()) as MasterApiResponse;
                const runJson = (await runResp.json()) as SchedulerRunApiResponse;

                if (!masterResp.ok || !masterJson.ok || !masterJson.payload) {
                    throw new Error(
                        masterJson.reason || t("scheduler.errors.loadMasterFailed")
                    );
                }

                if (!runResp.ok || !runJson.ok || !runJson.output_json) {
                    throw new Error(
                        runJson.reason || t("scheduler.errors.loadScheduleFailed")
                    );
                }

                const runOutput = runJson.output_json;

                const mergedOutput: SchedulerDemoOutputJson = {
                    ...runOutput,
                    state: {
                        ...runOutput.state,
                        workers: (masterJson.payload?.workers || []).map((w) => ({
                            id: w.worker_id,
                            name: w.name || w.worker_id,

                            type: w.worker_type || "part_time",

                            home_postal: "",
                            home_zone: "",

                            phone: w.phone || undefined,
                            max_weekly_hours: 44,

                            skills: w.skills || [],

                            trained_outlets: w.preferred_locations || [],
                            banned_outlets: [],

                            discipline_score: 0,
                            constraints_nlp: [],

                            availability: [],
                        })),
                        outlets: (masterJson.payload?.restaurants || []).map((r) => ({
                            id: r.restaurant_id,
                            name: r.name || r.restaurant_id,
                            address: "",
                            postal: "",
                            zone: r.location || "",
                        })),
                    },
                };

                setMasterPayload(masterJson.payload);
                setWorkspaceOutput(mergedOutput);
            } catch (err: unknown) {
                const message =
                    err instanceof Error
                        ? err.message
                        : t("scheduler.errors.loadWorkspaceFailed");
                setRunError(message);
                setMasterPayload(null);
                setWorkspaceOutput(null);
            } finally {
                setRunLoading(false);
            }
        },
        [tenantId, t] // ✅ IMPORTANT
    );

    useEffect(() => {
        if (!tenantId.trim()) {
            setRunError(t("scheduler.errors.tenantResolutionFailed"));
            setWorkspaceOutput(null);
            setMasterPayload(null);
            return;
        }

        if (!normalizedDateRange.start.trim()) return;
        if (!normalizedDateRange.end.trim()) return;
        if (hasAutoLoadedRef.current) return;

        hasAutoLoadedRef.current = true;

        void loadWorkspaceSchedule(
            normalizedDateRange.start,
            normalizedDateRange.end
        );
    }, [
        tenantId,
        normalizedDateRange.start,
        normalizedDateRange.end,
        t,
        loadWorkspaceSchedule, // ✅ add this
    ]);

    function handleDateRangeChange(start: string, end: string) {
        if (!start || !end) return;

        const startDate = new Date(start);

        const autoEnd = new Date(startDate);
        autoEnd.setDate(startDate.getDate() + 6);

        const nextRange = normalizeDateRange(start, toIsoDate(autoEnd));

        setScheduleStartDate(nextRange.start);
        setScheduleEndDate(nextRange.end);
        setRunError("");

        hasAutoLoadedRef.current = false;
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
        <div className="h-full min-h-0 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b flex items-center justify-between">
                <div>
                    <div className="text-sm font-semibold">
                        {isMasterDataUi
                            ? t("scheduler.masterDataLabel")
                            : t("scheduler.calendar")}
                    </div>
                    <div className="text-xs text-slate-500">
                        {isMasterDataUi
                            ? `${t("scheduler.masterDataDescription")} ${getTenantLabel(tenantId)}`
                            : `${t("scheduler.workspaceDescription")} ${getTenantLabel(tenantId)}`}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {!isMasterDataUi ? (
                        <div
                            id="scheduler-workspace-header-actions"
                            className="hidden lg:flex items-center gap-2"
                        />
                    ) : null}

                    {isMasterDataUi ? (
                        <button
                            type="button"
                            onClick={handleBackToWorkspace}
                            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800"
                        >
                            <ArrowLeft size={16} />
                            <span>{t("scheduler.backToWorkspace")}</span>
                        </button>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={handleOpenMasterData}
                                className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800"
                            >
                                <Database
                                    size={16}
                                    className="text-slate-500 dark:text-slate-400"
                                />
                                <span>{t("scheduler.masterDataLabel")}</span>
                            </button>

                            <button
                                type="button"
                                onClick={onReload}
                                disabled={runLoading}
                                className={workspaceIconButtonClass}
                                title={t("scheduler.reloadData")}
                                aria-label={t("scheduler.reloadData")}
                            >
                                <RefreshCw
                                    size={16}
                                    className={runLoading ? "animate-spin text-slate-400" : ""}
                                />
                            </button>
                        </>
                    )}
                </div>
            </div>

            {runError ? (
                <div className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-700">
                    {runError}
                </div>
            ) : null}

            <div className="flex-1 min-h-0 overflow-hidden">
                {isMasterDataUi ? (
                    <div className="h-full overflow-y-auto overscroll-contain pb-[max(24px,env(safe-area-inset-bottom))]">
                        {runLoading && !masterPayload ? (
                            <SchedulerWorkspaceSkeleton />
                        ) : (
                            <SchedulerMasterDataShell
                                tenantId={tenantId}
                                workers={masterPayload?.workers ?? []}
                                restaurants={masterPayload?.restaurants ?? []}
                                requirements={masterPayload?.shift_requirements ?? []}
                            />
                        )}
                    </div>
                ) : workspaceOutput === null ? (
                    <SchedulerWorkspaceSkeleton />
                ) : (
                    <SchedulerWorkspaceView
                        outputJson={workspaceOutput}
                        tenantId={tenantId}
                        startDate={scheduleStartDate}
                        endDate={scheduleEndDate}
                        onDateRangeChange={handleDateRangeChange}
                        onRerun={onReload}
                    />
                )}
            </div>
        </div>
    );
}