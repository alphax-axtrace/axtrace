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
import {
  RefreshCw,
  ArrowLeft,
  Ban,
  Pencil,
  Link2,
  MessageCircle,
  Check,
  RotateCcw,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import { SchedulerWorkersTab } from "./SchedulerWorkersTab";

import { useWorkerMasterActionController } from "@/components/scheduler/shared/workerMasterActionController";
import {
  buildWorkerMasterActions,
  type WorkerMasterActionConfig,
} from "@/components/scheduler/workspace/utils/workerMasterActions";
import WorkerProfileView from "./WorkerProfileView";

import { MdmEntityPage } from "@/components/mdm/core/MdmEntityPage";
import { createOutletMdmConfig } from "@/components/mdm/outlets/outletMdmConfig";
/* =========================
   TYPES
   ========================= */

type MasterDataTabKey = "workers" | "restaurants" | "requirements";

type SchedulerMasterWorker = {
  worker_id: string;
  name?: string;
  worker_type?: string;
  active?: boolean;
  preferred_location?: string;
  preferred_locations?: string[];
  skills?: string[];
  phone?: string;
  employer?: string;
  permit_type?: string;
  payment_type?: string;
  school?: string;
  planning_label?: string;
  worker_display_label?: string;
  preferred_language?: string;
  join_date?: string;
  end_date?: string;
  gender?: string;
  remark?: string;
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
  onBackToWorkspace?: () => void;
};
type RestaurantCoverageRequirement = {
  coverage_id?: string;
  operating_start_time?: string;
  operating_end_time?: string;
  start_time?: string;
  end_time?: string;
  required_skill?: string;
  skill?: string;
  required_workers?: string;
  label?: string;
  record_status?: string;
};

type RestaurantShiftOption = {
  startTime: string;
  endTime: string;
  skill?: string;
  label?: string;
};

type RestaurantOptionItem = {
  restaurant_id: string;
  name: string;
  location?: string;
  priority?: string;
  active?: boolean;

  coverage_requirements?: RestaurantCoverageRequirement[];

  shifts?: RestaurantShiftOption[];
};
type LocationListItem = {
  location_id?: string;
  location_label?: string;
  location_name_raw?: string;
  country_code?: string;
  record_status?: string;
  coverage_requirements?: RestaurantCoverageRequirement[];
  operating_slots?: RestaurantCoverageRequirement[];
};

type LocationListApiResponse = {
  ok?: boolean;
  items?: LocationListItem[];
  data?: LocationListItem[];
  reason?: string;
};
type WrappedLocationListApiResponse = {
  statusCode?: number;
  body?: string;
};

/* =========================
   CACHE
   ========================= */

let cachedRestaurants: RestaurantOptionItem[] = [];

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
  onBackToWorkspace,
}: SchedulerMasterDataShellProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<MasterDataTabKey>("workers");
  const [selectedWorkerProfileId, setSelectedWorkerProfileId] =
    useState<string | null>(null);
  const [reloadLoading, setReloadLoading] = useState(false);
  const [masterDataRefreshSeq, setMasterDataRefreshSeq] = useState(0);

  const [copiedWorkerId, setCopiedWorkerId] = useState<string | null>(null);
  const [sentWorkerId, setSentWorkerId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const pageTitle =
    activeTab === "workers"
      ? t("scheduler.masterData.tabs.workers")
      : activeTab === "restaurants"
        ? t("scheduler.masterData.tabs.outlets")
        : t("scheduler.masterData.tabs.requirements");

  const [restaurants, setRestaurants] =
    useState<RestaurantOptionItem[]>(cachedRestaurants);
  const workerActionController = useWorkerMasterActionController({
    tenantId,
    t,
    restaurants,
    onReloadWorkers: async () => {
      setMasterDataRefreshSeq((prev) => prev + 1);
    },
    onError: showActionError,
  });
  const workerRows = useMemo(
    () =>
      workers.map((worker) => ({
        workerId: worker.worker_id,
        workerCode: worker.worker_id,

        workerName:
          worker.name && worker.name.trim().length > 0
            ? worker.name
            : worker.worker_id,

        employmentType: worker.worker_type?.toLowerCase().includes("full")
          ? "full-time"
          : "part-time",

        status: worker.active === true ? "active" : "inactive",

        // ✅ ADD THESE (important for inline edit stability)
        reliability: worker.active === true ? ("good" as const) : ("risk" as const),
        preferredLocation: worker.preferred_location ?? "",
        preferredLocations: worker.preferred_locations ?? [],
        preferredLanguage: worker.preferred_language ?? "",
        skills: worker.skills ?? [],
        phone: worker.phone ?? "",
        employer: worker.employer ?? "",
        permitType: worker.permit_type ?? "",
        paymentType: worker.payment_type ?? "",
        school: worker.school ?? "",
        planningLabel: worker.planning_label ?? "",
        workerDisplayLabel: worker.worker_display_label ?? "",
        joinDate: worker.join_date ?? "",
        endDate: worker.end_date ?? "",
        gender: worker.gender ?? "",
        remarks: worker.remark ?? "",
      })),
    [workers]
  );

  const selectedWorkerProfile = useMemo(
    () =>
      selectedWorkerProfileId
        ? workerRows.find(
          (worker) => worker.workerId === selectedWorkerProfileId
        ) ?? null
        : null,
    [selectedWorkerProfileId, workerRows]
  );

  const workerActions = useMemo(
    () =>
      buildWorkerMasterActions(t).filter(
        (action) =>
          action.key !== "viewProfile" &&
          action.key !== "edit"
      ),
    [t]
  );

  function showActionError(message: string): void {
    setActionError(message);
    setTimeout(() => setActionError(null), 2500);
  }

  function flashCopied(workerId: string): void {
    setCopiedWorkerId(workerId);
    setTimeout(() => setCopiedWorkerId(null), 1500);
  }

  function flashRequested(workerId: string): void {
    setSentWorkerId(workerId);
    setTimeout(() => setSentWorkerId(null), 1500);
  }

  function renderProfileActionIcon(
    action: WorkerMasterActionConfig,
    workerId: string
  ) {
    if (action.key === "edit") return <Pencil className="h-4 w-4" />;
    if (action.key === "disable") return <Ban className="h-4 w-4" />;
    if (action.key === "enable") return <RotateCcw className="h-4 w-4" />;

    if (action.key === "copyAvailabilityLink") {
      return copiedWorkerId === workerId ? (
        <Check className="h-4 w-4" />
      ) : (
        <Link2 className="h-4 w-4" />
      );
    }

    if (action.key === "requestAvailability") {
      return sentWorkerId === workerId ? (
        <Check className="h-4 w-4" />
      ) : (
        <MessageCircle className="h-4 w-4" />
      );
    }

    return null;
  }

  function getProfileActionClass(action: WorkerMasterActionConfig): string {
    if (action.key === "disable") {
      return "inline-flex h-9 items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 text-sm font-medium text-rose-600 shadow-sm transition hover:bg-rose-50";
    }

    if (action.key === "enable") {
      return "inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 text-sm font-medium text-emerald-600 shadow-sm transition hover:bg-emerald-50";
    }

    return "inline-flex h-9 items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 text-sm font-medium text-blue-700 shadow-sm transition hover:bg-blue-50";
  }

  const isWorkerProfileView =
    activeTab === "workers" && selectedWorkerProfile !== null;

  const outletConfig = useMemo(
    () =>
      createOutletMdmConfig({
        tenantId,
        t,
      }),
    [tenantId, t]
  );
  async function handleReload(): Promise<void> {
    try {
      setReloadLoading(true);

      // cachedRestaurants = [];

      const response = await fetch("/api/mdm/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tenant_id: tenantId,
          action: "location.list",
        }),
      });

      const raw =
        (await response.json()) as
        | LocationListApiResponse
        | WrappedLocationListApiResponse;

      if (!response.ok) {
        throw new Error(
          raw && typeof raw === "object" && "error" in raw && typeof raw.error === "string"
            ? raw.error
            : `Failed to reload locations (${response.status})`
        );
      }

      const data: LocationListApiResponse =
        "body" in raw && typeof raw.body === "string"
          ? (JSON.parse(raw.body) as LocationListApiResponse)
          : (raw as LocationListApiResponse);

      const items: LocationListItem[] = Array.isArray(data.data)
        ? data.data
        : Array.isArray(data.items)
          ? data.items
          : [];

      const nextRestaurants: RestaurantOptionItem[] = items
        .filter((item) => item.record_status === "ACTIVE")
        .map((item) => {
          const id = item.location_id?.trim() ?? "";

          const name =
            item.location_label?.trim() ||
            item.location_name_raw?.trim() ||
            id;

          const coverageRequirements =
            item.coverage_requirements ?? item.operating_slots ?? [];

          const shifts = coverageRequirements
            .filter(
              (requirement) =>
                requirement.record_status !== "INACTIVE"
            )
            .map((requirement) => {
              const startTime =
                requirement.operating_start_time ??
                requirement.start_time ??
                "11:00";

              const endTime =
                requirement.operating_end_time ??
                requirement.end_time ??
                "23:00";

              const skill =
                requirement.required_skill ??
                requirement.skill ??
                "";

              return {
                startTime,
                endTime,
                skill,
                label:
                  requirement.label ??
                  [
                    `${startTime} - ${endTime}`,
                    skill,
                    requirement.required_workers,
                  ]
                    .filter(Boolean)
                    .join(" · "),
              };
            });

          return {
            restaurant_id: id,
            name,
            location: item.country_code?.trim(),
            priority: item.record_status,
            active: item.record_status === "ACTIVE",
            coverage_requirements: coverageRequirements,
            shifts,
          };
        })
        .filter(
          (item) =>
            item.restaurant_id.length > 0 &&
            item.name.length > 0
        );

      cachedRestaurants = nextRestaurants;
      setRestaurants(nextRestaurants);
      setMasterDataRefreshSeq((prev) => prev + 1);
    } catch (error) {
      console.error(
        "[SchedulerMasterDataShell] Failed to reload outlets",
        error
      );
    } finally {
      setReloadLoading(false);
    }
  }
  useEffect(() => {
    let isMounted = true;

    async function loadRestaurants(): Promise<void> {
      try {
        const response = await fetch("/api/mdm/run", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tenant_id: tenantId,
            action: "location.list",
          }),
        });

        const raw =
          (await response.json()) as
          LocationListApiResponse |
          WrappedLocationListApiResponse;

        if (!response.ok) {
          throw new Error(
            raw &&
              typeof raw === "object" &&
              "error" in raw &&
              typeof raw.error === "string"
              ? raw.error
              : `Failed to load locations (${response.status})`
          );
        }

        const data: LocationListApiResponse =
          "body" in raw &&
            typeof raw.body === "string"
            ? (JSON.parse(raw.body) as LocationListApiResponse)
            : (raw as LocationListApiResponse);

        const items: LocationListItem[] = Array.isArray(data.data)
          ? data.data
          : Array.isArray(data.items)
            ? data.items
            : [];

        const nextRestaurants: RestaurantOptionItem[] = items
          .filter((item) => item.record_status === "ACTIVE")
          .map((item) => {
            const id = item.location_id?.trim() ?? "";
            const name =
              item.location_label?.trim() ||
              item.location_name_raw?.trim() ||
              id;

            const coverageRequirements =
              item.coverage_requirements ?? item.operating_slots ?? [];

            const shifts = coverageRequirements
              .filter((requirement) => requirement.record_status !== "INACTIVE")
              .map((requirement, index) => {
                const startTime =
                  requirement.operating_start_time ??
                  requirement.start_time ??
                  "11:00";

                const endTime =
                  requirement.operating_end_time ??
                  requirement.end_time ??
                  "23:00";

                const skill =
                  requirement.required_skill ??
                  requirement.skill ??
                  "";

                return {
                  startTime,
                  endTime,
                  skill,
                  label:
                    requirement.label ??
                    [
                      `${startTime} - ${endTime}`,
                      skill,
                      requirement.required_workers,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                };
              });

            return {
              restaurant_id: id,
              name,
              location: item.country_code?.trim(),
              priority: item.record_status,
              active: item.record_status === "ACTIVE",
              coverage_requirements: coverageRequirements,
              shifts,
            };
          })
          .filter((item) => item.restaurant_id.length > 0 && item.name.length > 0);

        if (isMounted && nextRestaurants.length > 0) {
          cachedRestaurants = nextRestaurants;
          setRestaurants(nextRestaurants);
        }
      } catch (error) {
        console.error("[SchedulerMasterDataShell] Failed to load outlets", error);
      }
    }

    void loadRestaurants();

    return () => {
      isMounted = false;
    };
  }, [tenantId]);
  return (
    <section className="flex-1 min-h-0 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] dark:bg-slate-950/40">
      <div className="flex min-h-full flex-col">
        <div className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
          <div className="px-4 py-2">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                {/* <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {pageTitle}
                </h2> */}
                <div className="flex items-center gap-2">
                  {isWorkerProfileView ? (
                    <div className="flex items-center gap-2 text-sm">
                      <button
                        type="button"
                        onClick={() => setSelectedWorkerProfileId(null)}
                        className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-semibold text-blue-600 hover:bg-blue-50"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        {t("scheduler.masterData.workers.profile.actions.backToWorkers")}
                      </button>

                      <span className="text-slate-400">/</span>

                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {selectedWorkerProfile.workerName}
                      </span>
                    </div>
                  ) : (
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
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {selectedWorkerProfile ? (
                  <>
                    {workerActions
                      .filter((action) => action.visible(selectedWorkerProfile))
                      .map((action) => (
                        <button
                          key={action.key}
                          type="button"
                          onClick={() => {
                            void action.execute(selectedWorkerProfile, {
                              onEdit: workerActionController.openEditWorkerModal,

                              onDisable: workerActionController.openDisableWorkerDialog,

                              onEnable: workerActionController.enableWorker,
                              onCopied: flashCopied,
                              onRequested: flashRequested,
                              onError: showActionError,
                            });
                          }}
                          className={getProfileActionClass(action)}
                          title={action.title}
                          aria-label={action.label}
                        >
                          {renderProfileActionIcon(action, selectedWorkerProfile.workerId)}
                          {/* <span className="hidden lg:inline">{action.label}</span> */}
                        </button>
                      ))}
                  </>
                ) : null}

                <button
                  type="button"
                  onClick={() => {
                    void handleReload();
                  }}
                  disabled={reloadLoading}
                  className={[
                    "inline-flex h-9 w-9 items-center justify-center rounded-lg",
                    "border border-slate-200 bg-white",
                    "text-slate-600 shadow-sm transition-all",
                    "hover:bg-slate-50 hover:text-slate-900",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    "dark:border-slate-700 dark:bg-slate-900",
                    "dark:text-slate-300 dark:hover:bg-slate-800",
                  ].join(" ")}
                  aria-label={t("common.reload")}
                >
                  <RefreshCw
                    className={[
                      "h-4 w-4",
                      reloadLoading ? "animate-spin" : "",
                    ].join(" ")}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 px-4 py-4">
          {actionError ? (
            <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 shadow-sm">
              {actionError}
            </div>
          ) : null}
          {activeTab === "workers" ? (
            <div className="space-y-4">
              {!selectedWorkerProfile && (
                <SchedulerWorkersTab
                  tenantId={tenantId}
                  initialWorkers={workerRows}
                  restaurants={restaurants}
                  refreshSeq={masterDataRefreshSeq}
                  workerActionController={workerActionController}
                  onViewWorkerProfile={(workerId) => {
                    setSelectedWorkerProfileId(workerId);
                  }}
                />
              )}

              {selectedWorkerProfile ? (
                <WorkerProfileView
                  worker={selectedWorkerProfile}
                />
              ) : null}
            </div>
          ) : activeTab === "restaurants" ? (
            <MdmEntityPage config={outletConfig} />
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
      {workerActionController.dialogs}
    </section>
  );
}