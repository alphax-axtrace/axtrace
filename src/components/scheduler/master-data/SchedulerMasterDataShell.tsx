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

import { useEffect, useMemo, useState } from "react";

import { SchedulerWorkersTab } from "./SchedulerWorkersTab";

import { OutletFormModal } from "@/components/mdm/outlets/OutletFormModal";
import {
  fetchOutlets,
  upsertOutlet,
} from "@/components/mdm/outlets/outletMdmClient";
import type { OutletLocationRecord } from "@/components/mdm/outlets/outletMdmTypes";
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
  requirements = [],
}: SchedulerMasterDataShellProps) {

  const t = (key: string, vars?: Record<string, string | number>) => {
    const fallback: Record<string, string> = {
      "scheduler.masterData.tabs.workers": "Workers",
      "scheduler.masterData.tabs.outlets": "Outlets",
      "scheduler.masterData.tabs.requirements": "Requirements",

      "scheduler.masterData.outlets.title": "Outlet Master",
      "scheduler.masterData.outlets.recordsLoaded":
        "{{count}} LOCATION records loaded",
      "scheduler.masterData.outlets.addOutlet": "+ Add Outlet",
      "scheduler.masterData.outlets.searchPlaceholder": "Search outlets...",

      "scheduler.masterData.requirements.title": "Shift Requirements",
      "scheduler.masterData.requirements.recordsLoaded":
        "{{count}} records loaded",
    };

    let value = fallback[key] ?? key;

    Object.entries(vars ?? {}).forEach(([name, replacement]) => {
      value = value.replace(`{{${name}}}`, String(replacement));
    });

    return value;
  };
  const [activeTab, setActiveTab] = useState<MasterDataTabKey>("workers");

  const [outletModalOpen, setOutletModalOpen] = useState(false);
  const [selectedOutlet, setSelectedOutlet] =
    useState<OutletLocationRecord | null>(null);
  const [outlets, setOutlets] = useState<OutletLocationRecord[]>([]);
  const [outletSearch, setOutletSearch] = useState("");

  useEffect(() => {
  void fetchOutlets(tenantId).then(setOutlets);
}, [tenantId]);

const pageTitle =
  activeTab === "workers"
    ? t("scheduler.masterData.tabs.workers")
    : activeTab === "restaurants"
      ? t("scheduler.masterData.tabs.outlets")
      : t("scheduler.masterData.tabs.requirements");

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
                    {t("scheduler.masterData.tabs.workers")}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("restaurants")}
                    className={getTabClass(activeTab === "restaurants")}
                  >
                    {t("scheduler.masterData.tabs.outlets")}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("requirements")}
                    className={getTabClass(activeTab === "requirements")}
                  >
                    {t("scheduler.masterData.tabs.requirements")}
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
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t("scheduler.masterData.outlets.title")}
                  </div>
                  <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {t("scheduler.masterData.outlets.recordsLoaded", {
                      count: outlets.length,
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedOutlet(null);
                    setOutletModalOpen(true);
                  }}
                  className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  {t("scheduler.masterData.outlets.addOutlet")}
                </button>
              </div>

<div className="space-y-3">
  <input
    type="text"
    value={outletSearch}
    onChange={(event) => setOutletSearch(event.target.value)}
    placeholder={t("scheduler.masterData.outlets.searchPlaceholder")}
    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
  />

  <div className="grid gap-3">
    {outlets
      .filter((outlet) =>
        `${outlet.location_label} ${outlet.location_id}`
          .toLowerCase()
          .includes(outletSearch.toLowerCase())
      )
      .map((outlet) => (
        <button
          key={outlet.location_id}
          type="button"
          onClick={() => {
            setSelectedOutlet(outlet);
            setOutletModalOpen(true);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {outlet.location_label}
              </div>

              <div className="mt-1 truncate text-xs text-slate-500">
                {outlet.location_id}
              </div>

              <div className="mt-1 text-xs text-slate-400">
                {outlet.country_code} · {outlet.time_zone}
              </div>
            </div>

            <span
              className={[
                "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                outlet.record_status === "ACTIVE"
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                  : "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
              ].join(" ")}
            >
              {outlet.record_status}
            </span>
          </div>
        </button>
      ))}
  </div>
</div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
<div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
  {t("scheduler.masterData.requirements.title")}
</div>
<div className="mt-2 text-sm text-slate-500 dark:text-slate-400">
  {t("scheduler.masterData.requirements.recordsLoaded", {
    count: requirements.length,
  })}
</div>
            </div>
          )}
        </div>
      </div>

      <OutletFormModal
        key={selectedOutlet?.location_id ?? "new-outlet"}
        open={outletModalOpen}
        mode={selectedOutlet ? "edit" : "create"}
        outlet={selectedOutlet}
        onClose={() => setOutletModalOpen(false)}
        onSave={async (payload) => {
          await upsertOutlet(payload);
          const refreshed = await fetchOutlets(tenantId);
          setOutlets(refreshed);
          setOutletModalOpen(false);
        }}
      />
    </section>
  );
}