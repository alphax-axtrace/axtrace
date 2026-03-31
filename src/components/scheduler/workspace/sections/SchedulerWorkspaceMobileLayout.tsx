/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/sections/SchedulerWorkspaceMobileLayout.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Mobile layout shell for Scheduler workspace.

   ====================================================================== */

import { useI18n } from "@/i18n/LanguageProvider";
import type { Dispatch, SetStateAction } from "react";
import type {
  SchedulerPolicy,
  SchedulerState,
  JobSlot,
} from "@/components/scheduler/types";
import type { SchedulerMiniDetailData } from "@/components/scheduler/ui/SchedulerMiniDetailSheet";
import type { SchedulerAuditItem } from "@/components/scheduler/ui/SchedulerInspectorPanel";
import type { OpenShiftGroup } from "@/components/scheduler/ui/SchedulerOpenShiftsContent";

import ScheduleBoardMobile from "@/components/scheduler/ui/SchedulerBoardMobile";
import SchedulerInspectorPanel from "@/components/scheduler/ui/SchedulerInspectorPanel";
import SchedulerConfigPanel from "@/components/scheduler/ui/SchedulerConfigPanel";
import SchedulerOpenShiftsContent from "@/components/scheduler/ui/SchedulerOpenShiftsContent";

type Tab = "board" | "gaps" | "insights" | "config";
type FilterStatus = "all" | "assigned" | "open";

export default function SchedulerWorkspaceMobileLayout(props: {
  tab: Tab;
  setTab: Dispatch<SetStateAction<Tab>>;
  mobileTabs: Array<{ key: Tab; label: string }>;
  autoAssignLoading: boolean;
  onAutoAssign: () => void;
  state: SchedulerState;
  policy: SchedulerPolicy;
  setPolicy: Dispatch<SetStateAction<SchedulerPolicy>>;
  mobileOpenShiftGroups: OpenShiftGroup[];
  auditItems: SchedulerAuditItem[];
  onRerun: () => void;
  tenantId: string;
  tenantLocked: boolean;
  weekLabel: string;
  startDate: string;
  endDate: string;
  onDateRangeChange: (start: string, end: string) => void;
  workerTypeOptions: string[];
  zoneOptions: string[];
  outletOptions: string[];
  selectedWorkerType: string;
  setSelectedWorkerType: Dispatch<SetStateAction<string>>;
  selectedZone: string;
  setSelectedZone: Dispatch<SetStateAction<string>>;
  selectedOutlet: string;
  setSelectedOutlet: Dispatch<SetStateAction<string>>;
  selectedStatus: FilterStatus;
  setSelectedStatus: Dispatch<SetStateAction<FilterStatus>>;
  onOpenMiniDetail: (detail: SchedulerMiniDetailData) => void;
  buildMiniDetailFromSlot: (slotItem: JobSlot) => SchedulerMiniDetailData;
}) {
  const { t } = useI18n();

  const {
    tab,
    setTab,
    mobileTabs,
    autoAssignLoading,
    onAutoAssign,
    state,
    policy,
    setPolicy,
    mobileOpenShiftGroups,
    auditItems,
    onRerun,
    tenantId,
    tenantLocked,
    weekLabel,
    startDate,
    endDate,
    onDateRangeChange,
    workerTypeOptions,
    zoneOptions,
    outletOptions,
    selectedWorkerType,
    setSelectedWorkerType,
    selectedZone,
    setSelectedZone,
    selectedOutlet,
    setSelectedOutlet,
    selectedStatus,
    setSelectedStatus,
    onOpenMiniDetail,
    buildMiniDetailFromSlot,
  } = props;

  return (
    <div className="lg:hidden h-full min-h-0 overflow-auto">
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-slate-950/95 px-4 pb-2 backdrop-blur">
        <div className="inline-flex w-full rounded-full bg-slate-100 p-1 dark:bg-slate-900/70">
          {mobileTabs.map((item) => {
            const active = tab === item.key;

            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={[
                  "flex-1 rounded-full py-2 text-xs font-medium transition",
                  active
                    ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                    : "text-slate-500",
                ].join(" ")}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {tab === "board" && (
          <>
            <button
              className={[
                "w-full h-11 rounded-xl text-sm font-semibold transition",
                autoAssignLoading
                  ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                  : "bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.99]",
              ].join(" ")}
              onClick={onAutoAssign}
              disabled={autoAssignLoading}
            >
              {autoAssignLoading
                ? t("scheduler.status.assigning")
                : t("scheduler.autoAssign")}
            </button>

            <ScheduleBoardMobile
              state={state}
              policy={policy}
              setPolicy={setPolicy}
              onLoadDemo={() => {}}
              onGenerateSlots={() => {}}
              onAutoAssign={onAutoAssign}
              onManualAssign={() => {}}
            />
          </>
        )}

        {tab === "gaps" && (
          <SchedulerOpenShiftsContent
            showOpenShifts
            groups={mobileOpenShiftGroups}
            canUnassignDrop={false}
            showUnassignDropHint={false}
            enableDrag={false}
            showInstructionBanner={false}
            emptyMessage={t("scheduler.boardUI.empty.noShifts")}
            onAssignClick={(slotId) => {
              const slotItem =
                state.slots.find((slot) => slot.id === slotId) ?? null;

              if (!slotItem) return;

              const detail = buildMiniDetailFromSlot(slotItem);
              onOpenMiniDetail(detail);
            }}
          />
        )}

        {tab === "insights" && (
          <SchedulerInspectorPanel
            insights={state.insights}
            auditItems={auditItems}
            onRelaxRule={() =>
              setPolicy({ ...policy, enforce_trained_outlet: false })
            }
            onRebalance={() =>
              setPolicy({
                ...policy,
                fairness_weight: Math.min(0.9, policy.fairness_weight + 0.1),
              })
            }
            onRerun={onAutoAssign}
          />
        )}

        {tab === "config" && (
          <SchedulerConfigPanel
            weekLabel={weekLabel}
            cutoffLabel="Wed 23:59"
            policy={policy}
            setPolicy={setPolicy}
            onLoadDemo={() => {}}
            onGenerateSlots={() => {}}
            onAutoAssign={onAutoAssign}
            onRerun={onRerun}
            tenantId={tenantId}
            tenantLocked={tenantLocked}
            startDate={startDate}
            endDate={endDate}
            onDateRangeChange={onDateRangeChange}
            workerTypeOptions={workerTypeOptions}
            zoneOptions={zoneOptions}
            outletOptions={outletOptions}
            selectedWorkerType={selectedWorkerType}
            setSelectedWorkerType={setSelectedWorkerType}
            selectedZone={selectedZone}
            setSelectedZone={setSelectedZone}
            selectedOutlet={selectedOutlet}
            setSelectedOutlet={setSelectedOutlet}
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
          />
        )}
      </div>
    </div>
  );
}