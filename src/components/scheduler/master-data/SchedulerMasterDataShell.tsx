"use client";

/* ======================================================================
   src/components/scheduler/master-data/SchedulerMasterDataShell.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Master Data shell for AxTrace Scheduler MVP.

   This component provides:
   - master data page layout
   - top-level tabs
   - workers tab as the first input-layer UI entry

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI-only
   - no business logic
   - no engine changes
   - additive-only
   ====================================================================== */

import { useMemo, useState } from "react";

import { SchedulerWorkersTab } from "./SchedulerWorkersTab";

/* =========================
   TYPES
   ========================= */

type MasterDataTabKey = "workers" | "restaurants" | "requirements";

type SchedulerMasterWorker = {
  worker_id: string;
  name?: string;
  worker_type?: string;
  active?: boolean;
};

type SchedulerMasterRestaurant = {
  restaurant_id: string;
  name: string;
  location: string;
  priority: string;
  active: boolean;
};

type SchedulerMasterRequirement = {
  restaurant_id: string;
  date: string;
  shift: string;
  required_workers: number;
  required_skill: string;
};

type SchedulerMasterDataShellProps = {
  tenantId: string;
  workers: SchedulerMasterWorker[];
  restaurants?: SchedulerMasterRestaurant[];
  requirements?: SchedulerMasterRequirement[];
};

/* =========================
   UI
   ========================= */

const masterDataTabClass =
  "inline-flex items-center rounded-xl border px-3 py-2 text-sm font-medium transition";

export function SchedulerMasterDataShell({
  tenantId,
  workers,
  restaurants = [],
  requirements = [],
}: SchedulerMasterDataShellProps) {
  const [activeTab, setActiveTab] =
    useState<MasterDataTabKey>("workers");

  /* =========================
     MAP WORKERS → UI ROWS
     ========================= */

  const workerRows = useMemo(
    () =>
      workers.map((worker) => ({
        workerId: worker.worker_id,
        workerName:
          worker.name && worker.name.trim().length > 0
            ? worker.name
            : worker.worker_id,
        employmentType:
          worker.worker_type?.toLowerCase().includes("full")
            ? "full-time"
            : "part-time",
        status: worker.active === true ? "active" : "inactive",
      })),
    [workers]
  );

  /* =========================
     RENDER
     ========================= */

  return (
    <section className="flex-1 min-h-0 overflow-hidden rounded-2xl border border-slate-200 bg-white/70 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="flex h-full min-h-0 flex-col">
        {/* Tabs */}
        <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex flex-wrap gap-2">
            {/* Workers */}
            <button
              type="button"
              onClick={() => setActiveTab("workers")}
              className={`${masterDataTabClass} ${activeTab === "workers"
                ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800"
                }`}
            >
              Workers
            </button>

            {/* Restaurants */}
            <button
              type="button"
              onClick={() => setActiveTab("restaurants")}
              className={`${masterDataTabClass} ${activeTab === "restaurants"
                ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800"
                }`}
            >
              Restaurants
            </button>

            {/* Requirements */}
            <button
              type="button"
              onClick={() => setActiveTab("requirements")}
              className={`${masterDataTabClass} ${activeTab === "requirements"
                ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800"
                }`}
            >
              Requirements
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-auto p-4">
          {activeTab === "workers" ? (
            <SchedulerWorkersTab
              tenantId={tenantId}
              initialWorkers={workerRows}
            />
          ) : activeTab === "restaurants" ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Restaurants: {restaurants.length} records loaded
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Shift Requirements: {requirements.length} records loaded
            </div>
          )}
        </div>
      </div>
    </section>
  );
}