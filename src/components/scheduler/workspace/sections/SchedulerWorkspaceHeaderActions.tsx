"use client";

/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/sections/SchedulerWorkspaceHeaderActions.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Centralized Scheduler workspace header action bar.

   Responsible for:
   - rendering Runtime / Plan switch
   - rendering Refresh, Filter, Master Data, Rerun, Auto Assign, Confirm & Notify
   - keeping header button order consistent
   - keeping UI composition separate from SchedulerWorkspaceView and SchedulerWorkspaceShell

   CHANGELOG
   ----------------------------------------------------------------------

   2026-05-26
    - ADD: new SchedulerWorkspaceHeaderActions component
    - ADD: centralized header button order for scheduler workspace
    - CHANGE: separate header UI composition from SchedulerWorkspaceView and SchedulerWorkspaceShell
    - KEEP: all action handlers passed in from parent components
    - KEEP: no backend, dispatch, or scheduler logic changes
    - RESULT: consistent header order and easier future maintenance
    - ADD: centralize all scheduler header actions into a single component with fixed button order
    - ADD: support refreshLoading state and preserve existing handlers via props (no logic changes)
    - CHANGE: refine Runtime/Plan toggle to use transform-based sliding indicator for smoother interaction
    - CHANGE: remove color transition and make text state switch instant to eliminate lag perception
    ====================================================================== */

import React from "react";
import { Database, Filter, RefreshCw, Send, Sparkles } from "lucide-react";

export type SchedulerWorkspaceViewMode = "quickload" | "board";

type SchedulerWorkspaceHeaderActionsProps = {
    viewMode: SchedulerWorkspaceViewMode;
    onViewModeChange: (mode: SchedulerWorkspaceViewMode) => void;

    onRefresh: () => void;
    onToggleFilter: () => void;
    onOpenMasterData: () => void;
    onRerun: () => void;
    onAutoAssign: () => void;
    onConfirmNotify: () => void | Promise<void>;

    refreshLoading?: boolean;
    rerunLoading?: boolean;
    autoAssignLoading?: boolean;
    confirmNotifyLoading?: boolean;

    autoAssignDisabled?: boolean;
    confirmNotifyDisabled?: boolean;

    notifyReadyCount?: number;

    labels: {
        runtime: string;
        plan: string;
        refresh: string;
        filter: string;
        masterData: string;
        rerun: string;
        rerunning: string;
        autoAssign: string;
        assigning: string;
        confirmNotify: string;
        loadingPreview: string;
    };
};

const iconButtonClass =
    "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900/30";

const secondaryButtonClass =
    "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900/30";

const primaryButtonClass =
    "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[0.98]";

const successButtonClass =
    "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700 active:scale-[0.98]";

const disabledButtonClass =
    "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm font-semibold text-slate-400 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500";

export default function SchedulerWorkspaceHeaderActions({
    viewMode,
    onViewModeChange,
    onRefresh,
    refreshLoading = false,
    onToggleFilter,
    onOpenMasterData,
    onRerun,
    onAutoAssign,
    onConfirmNotify,
    rerunLoading = false,
    autoAssignLoading = false,
    confirmNotifyLoading = false,
    autoAssignDisabled = false,
    confirmNotifyDisabled = false,
    notifyReadyCount = 0,
    labels,
}: SchedulerWorkspaceHeaderActionsProps) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            {/*Runtime / Plan */}
            {/* Runtime / Plan (Hidden during Soft Launch) */}
            {false && (
                <div className="relative inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                    <span
                        aria-hidden="true"
                        className={[
                            "absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-lg bg-blue-600 shadow-sm",
                            "transition-transform duration-200 ease-out",
                            viewMode === "quickload"
                                ? "translate-x-0"
                                : "translate-x-full",
                        ].join(" ")}
                    />

                    <button
                        type="button"
                        onClick={() => onViewModeChange("quickload")}
                        className={[
                            "relative z-10 h-7 w-[72px] rounded-lg text-xs font-semibold transition-none",
                            viewMode === "quickload"
                                ? "text-white"
                                : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200",
                        ].join(" ")}
                    >
                        {labels.runtime}
                    </button>

                    <button
                        type="button"
                        onClick={() => onViewModeChange("board")}
                        className={[
                            "relative z-10 h-7 w-[72px] rounded-lg text-xs font-semibold transition-none",
                            viewMode === "board"
                                ? "text-white"
                                : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200",
                        ].join(" ")}
                    >
                        {labels.plan}
                    </button>
                </div>
            )}

            {/*Filter */}
            <button
                type="button"
                className={secondaryButtonClass}
                onClick={onToggleFilter}
                title={labels.filter}
            >
                <Filter className="h-4 w-4" />
                {/* {labels.filter} */}
            </button>

            {/*Master Data */}
            <button
                type="button"
                className={secondaryButtonClass}
                onClick={onOpenMasterData}
                title={labels.masterData}
            >
                <Database className="h-4 w-4" />
                {/* {labels.masterData} */}
            </button>

            {/*Refresh */}
            <button
                type="button"
                className={iconButtonClass}
                onClick={onRefresh}
                disabled={refreshLoading}
                title={labels.refresh}
                aria-label={labels.refresh}
            >
                <RefreshCw
                    size={16}
                    className={refreshLoading ? "animate-spin text-slate-400" : ""}
                />
            </button>
            {/* Rerun */}
            {/* <button
                type="button"
                className={rerunLoading ? disabledButtonClass : secondaryButtonClass}
                onClick={onRerun}
                disabled={rerunLoading}
                title={labels.rerun}
            >
                <RefreshCw
                    className={`h-4 w-4 ${rerunLoading ? "animate-spin" : ""}`}
                />
                {rerunLoading ? labels.rerunning : labels.rerun}
            </button> */}

            {/*Auto Assign */}
            <button
                type="button"
                className={
                    autoAssignDisabled || autoAssignLoading
                        ? disabledButtonClass
                        : primaryButtonClass
                }
                onClick={onAutoAssign}
                disabled={autoAssignDisabled || autoAssignLoading}
                title={labels.autoAssign}
            >
                {autoAssignLoading ? (
                    <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        {/* {labels.assigning} */}
                    </>
                ) : (
                    <>
                        <Sparkles className="h-4 w-4" />
                        {/* {labels.autoAssign} */}
                    </>
                )}
            </button>

            {/*Confirm & Notify */}
            <button
                type="button"
                className={
                    confirmNotifyDisabled || confirmNotifyLoading
                        ? disabledButtonClass
                        : successButtonClass
                }
                onClick={onConfirmNotify}
                disabled={confirmNotifyDisabled || confirmNotifyLoading}
                title={labels.confirmNotify}
            >
                {confirmNotifyLoading ? (
                    <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        {/* {labels.loadingPreview} */}
                    </>
                ) : (
                    <>
                        <Send className="h-4 w-4" />
                        {/* {labels.confirmNotify}
                        {notifyReadyCount > 0 ? ` (${notifyReadyCount})` : ""} */}
                    </>
                )}
            </button>
        </div>
    );
}