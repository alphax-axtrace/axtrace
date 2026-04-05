"use client";

/* ======================================================================
   src/components/scheduler/master-data/SchedulerMasterDataShell.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Master Data shell for AxTrace Scheduler MVP.

   This component provides:
   - workspace-level workers page shell
   - top-level tabs for workers / restaurants / requirements
   - workers tab as the first input-layer UI entry
   - page-level header aligned to approved workers design

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI-only
   - no business logic
   - no engine changes
   - additive-only
   - align shell hierarchy to approved workers workspace design

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-05
   - ✅ REFINE: align shell structure to approved workers workspace design
   - ✅ REFINE: remove master-data subtitle framing from shell
   - ✅ REFINE: place page title and tabs on the same header row
   - ✅ REFINE: replace capsule tabs with flat navigation tabs
   - ✅ REFINE: preserve workers tab hero summary as primary content header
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
   UI HELPERS
   ========================= */

function getTabClass(isActive: boolean): string {
  return [
    "relative inline-flex items-center",
    "px-1 pb-4 pt-3",
    "text-[15px] font-semibold leading-none",
    "transition-colors",
    isActive
      ? "text-blue-600 dark:text-blue-400"
      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100",
  ].join(" ");
}

/* =========================
   UI
   ========================= */

export function SchedulerMasterDataShell({
  tenantId,
  workers,
  restaurants = [],
  requirements = [],
}: SchedulerMasterDataShellProps) {
  const [activeTab, setActiveTab] = useState<MasterDataTabKey>("workers");
  const pageTitle =
    activeTab === "workers"
      ? "Workers"
      : activeTab === "restaurants"
        ? "Restaurants"
        : "Requirements";

  const workerRows = useMemo(
    () =>
      workers.map((worker) => ({
        workerId: worker.worker_id,
        workerName:
          worker.name && worker.name.trim().length > 0
            ? worker.name
            : worker.worker_id,
        employmentType: worker.worker_type?.toLowerCase().includes("full")
          ? "full-time"
          : "part-time",
        status: worker.active === true ? "active" : "inactive",
      })),
    [workers]
  );

  return (
    <section className="flex-1 min-h-0 overflow-hidden border-slate-200 bg-white/70 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="flex h-full min-h-0 flex-col">
        {/* Header row: title + tabs */}
        <div className="border-b border-slate-200 px-4 dark:border-slate-800">
          <div className="flex items-end gap-6">
            <div className="py-3 w-[120px] flex-shrink-0">
              <h2 className="text-[20px] font-semibold text-slate-900 dark:text-slate-100">
                {pageTitle}
              </h2>
            </div>

            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setActiveTab("workers")}
                className={getTabClass(activeTab === "workers")}
              >
                Workers
                {activeTab === "workers" ? (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-blue-600 dark:bg-blue-400" />
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("restaurants")}
                className={getTabClass(activeTab === "restaurants")}
              >
                Restaurants
                {activeTab === "restaurants" ? (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-blue-600 dark:bg-blue-400" />
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("requirements")}
                className={getTabClass(activeTab === "requirements")}
              >
                Requirements
                {activeTab === "requirements" ? (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-blue-600 dark:bg-blue-400" />
                ) : null}
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-auto px-4 py-6">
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