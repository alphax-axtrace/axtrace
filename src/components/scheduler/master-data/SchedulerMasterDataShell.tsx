"use client";

/* ======================================================================
   src/components/scheduler/master-data/SchedulerMasterDataShell.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Master Data shell for AxTrace Scheduler MVP.

   This component provides:
   - workspace-level master data shell
   - top-level tabs for workers / restaurants / requirements
   - compact workspace-aligned page header
   - workers tab as the primary content surface

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI-only
   - no business logic
   - no engine changes
   - additive-only
   - align shell hierarchy to workspace compact header language
   - keep WorkersTab strip as the primary page summary
   - remove repeated page framing and duplicate identity cues

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - REFINE: compress shell header to workspace-style compact nav
   - REMOVE: subtitle framing from shell header
   - REMOVE: duplicate tenant badge near page title
   - KEEP: workers tab strip as the primary summary layer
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
    "relative inline-flex items-center justify-center whitespace-nowrap",
    "h-9 rounded-lg px-3",
    "text-sm font-semibold leading-none",
    "transition-all",
    isActive
      ? "bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20"
      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100",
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
    <section className="flex-1 min-h-0 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] dark:bg-slate-950/40">
      <div className="flex min-h-full flex-col">
        <div className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
          <div className="px-4 py-2">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {pageTitle}
                </h2>
              </div>

              <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none]">
                <div className="flex min-w-max items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab("workers")}
                    className={getTabClass(activeTab === "workers")}
                  >
                    Workers
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("restaurants")}
                    className={getTabClass(activeTab === "restaurants")}
                  >
                    Restaurants
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("requirements")}
                    className={getTabClass(activeTab === "requirements")}
                  >
                    Requirements
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 px-4 py-4">
          {activeTab === "workers" ? (
            <div className="space-y-4">
              <SchedulerWorkersTab
                tenantId={tenantId}
                initialWorkers={workerRows}
              />
            </div>
          ) : activeTab === "restaurants" ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Restaurants
              </div>
              <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {restaurants.length} records loaded
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Shift Requirements
              </div>
              <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {requirements.length} records loaded
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}