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
    "relative inline-flex items-center justify-center whitespace-nowrap",
    "h-10 rounded-xl px-4",
    "text-[14px] font-semibold leading-none",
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
      {/* Mobile-first header */}
      <div className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
                {pageTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Workforce readiness and master data controls
              </p>
            </div>

            <div className="hidden sm:flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              {tenantId.toUpperCase()}
            </div>
          </div>

          <div className="mt-4 -mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
            <div className="flex min-w-max items-center gap-2 pb-1">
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

      {/* Content */}
      <div className="flex-1 min-h-0 px-4 py-4 md:py-6">
        {activeTab === "workers" ? (
          <div className="space-y-4 md:space-y-6">
            <SchedulerWorkersTab
              tenantId={tenantId}
              initialWorkers={workerRows}
            />
          </div>
        ) : activeTab === "restaurants" ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-slate-900">
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Restaurants
            </div>
            <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {restaurants.length} records loaded
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-slate-900">
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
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