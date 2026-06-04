/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/sections/SchedulerWorkspaceDesktopLayout.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Desktop layout shell for Scheduler workspace.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-07
   - pass onNotifySlot, onNotifyWorkerSlots, notifyingSlotIds to SchedulerWeeklyBoard
   - align DesktopLayout with updated board contract
   - fix TS build error for missing notify props
   - pass onNotifySlot, onNotifyWorkerSlots, notifyingSlotIds to SchedulerWeeklyBoard
   - align DesktopLayout with updated board contract
   - fix TS build error for missing notify props
   - FIX: remove stale onRespondWorkerSlots prop passed to SchedulerWeeklyBoard
  - FIX: align SchedulerWorkspaceDesktopLayout with current SchedulerWeeklyBoard contract
  - KEEP: notify slot / notify worker batch flow unchanged

  2026-04-08
  - ADD: workspace-owned handleRespondWorkerSlots placeholder handler
  - FIX: pass required onRespondWorkerSlots prop to SchedulerWeeklyBoard
  - KEEP: no new API introduced for respond flow
  - KEEP: no existing notify, publish, drag/drop, or quick add behavior changed
  - PREP: unblock TS build before wiring real accepted / rejected backend flow
   ====================================================================== */

import { useI18n } from "@/i18n/LanguageProvider";
import type { Dispatch, SetStateAction } from "react";
import type {
  JobSlot,
  SchedulerPolicy,
  SchedulerState,
} from "@/components/scheduler/types";
import SchedulerConfigPanel from "@/components/scheduler/ui/SchedulerConfigPanel";
import SchedulerWeeklyBoard from "@/components/scheduler/ui/SchedulerWeeklyBoard";

type FilterStatus = "all" | "assigned" | "open";

export default function SchedulerWorkspaceDesktopLayout(props: {
  leftCollapsed: boolean;
  setLeftCollapsed: Dispatch<SetStateAction<boolean>>;
  rightCollapsed: boolean;
  setRightCollapsed: Dispatch<SetStateAction<boolean>>;
  focusMode: boolean;
  workspaceRailShellClass: string;
  workspaceRailBodyClass: string;
  rightW: string;
  openShiftsPanelTargetId: string;
  weekLabel: string;
  policy: SchedulerPolicy;
  setPolicy: Dispatch<SetStateAction<SchedulerPolicy>>;
  onAutoAssign: () => void;
  onRerun: () => void;
  tenantId: string;
  tenantLocked: boolean;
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
  state: SchedulerState;
  onManualAssign: (slotId: string, workerId: string | null) => void;
  onBoardMoveOrSwap: (
    sourceSlot: JobSlot,
    targetWorkerId: string,
    targetDate: string
  ) => void | Promise<void>;
  boardWorkerSearch: string;
  setBoardWorkerSearch: Dispatch<SetStateAction<string>>;
  highlightedDayKey: string | null;
  focusedSlotId: string | null;
  onOpenShiftFocus: (slotId: string, dayKey: string) => void;
  onNotifySlot: (slotId: string) => Promise<{ ok: boolean; reason?: string }>;
  onNotifyWorkerSlots: (slotIds: string[]) => Promise<{ ok: boolean; reason?: string }>;
  onRespondWorkerSlots: (
    slotIds: string[],
    action: "accepted" | "rejected"
  ) => Promise<{ ok: boolean; reason?: string }>;
  notifyingSlotIds: string[];
}) {
  const { t } = useI18n();

  const {
    leftCollapsed,
    setLeftCollapsed,
    rightCollapsed,
    setRightCollapsed,
    focusMode,
    workspaceRailShellClass,
    workspaceRailBodyClass,
    rightW,
    openShiftsPanelTargetId,
    weekLabel,
    policy,
    setPolicy,
    onAutoAssign,
    onRerun,
    tenantId,
    tenantLocked,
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
    state,
    onManualAssign,
    onBoardMoveOrSwap,
    boardWorkerSearch,
    setBoardWorkerSearch,
    highlightedDayKey,
    focusedSlotId,
    onOpenShiftFocus,
    onNotifySlot,
    onNotifyWorkerSlots,
    onRespondWorkerSlots,
    notifyingSlotIds,
  } = props;

  return (
    <div className="hidden lg:flex h-full min-h-0 items-stretch p-4 gap-4 overflow-hidden">
      <section
        className={workspaceRailShellClass}
        style={{ width: leftCollapsed ? "56px" : "320px", flex: "0 0 auto" }}
        aria-label={t("scheduler.workspace.config")}
      >
        {leftCollapsed ? (
          <button
            type="button"
            className="flex h-full min-h-0 w-full items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-900/30"
            onClick={() => setLeftCollapsed(false)}
            title={t("scheduler.tooltips.openScheduleConfig")}
          >
            <div className="text-[10px] tracking-widest text-slate-500 rotate-90 select-none">
              {t("scheduler.workspace.config")}
            </div>
          </button>
        ) : (
          <div className={`${workspaceRailBodyClass} flex flex-col p-3`}>
            <div className="flex-1 min-h-0">
              <SchedulerConfigPanel
                weekLabel={weekLabel}
                cutoffLabel="Wed 23:59"
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => { }}
                onGenerateSlots={() => { }}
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
            </div>
          </div>
        )}
      </section>

      <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40">
        <div className="flex h-full min-h-0 flex-1 flex-col p-3">
          <div className="mb-2 text-sm font-semibold">
            {t("scheduler.weeklySchedule")}
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            <SchedulerWeeklyBoard
              state={state}
              policy={policy}
              onManualAssign={onManualAssign}
              onBoardMoveOrSwap={onBoardMoveOrSwap}

              onNotifySlot={onNotifySlot}
              onNotifyWorkerSlots={onNotifyWorkerSlots}
              onRespondWorkerSlots={onRespondWorkerSlots}
              notifyingSlotIds={notifyingSlotIds}

              openShiftsPortalTargetId={openShiftsPanelTargetId}
              boardWorkerSearch={boardWorkerSearch}
              setBoardWorkerSearch={setBoardWorkerSearch}
              selectedWorkerType={selectedWorkerType}
              selectedZone={selectedZone}
              selectedOutlet={selectedOutlet}
              selectedStatus={selectedStatus}
              highlightedDayKey={highlightedDayKey}
              focusedSlotId={focusedSlotId}
              onOpenShiftFocus={onOpenShiftFocus}
              startDate={startDate}
              endDate={endDate}
              onDateRangeChange={onDateRangeChange}
            />
          </div>
        </div>
      </section>

      <section
        className={[
          "relative h-full min-h-0 overflow-hidden",
          workspaceRailShellClass,
          focusMode ? "opacity-0 pointer-events-none" : "opacity-100",
        ].join(" ")}
        style={{ width: rightW, flex: "0 0 auto" }}
      >
        <div
          className={[
            "absolute inset-0 transition-opacity duration-200",
            rightCollapsed && !focusMode
              ? "opacity-100"
              : "opacity-0 pointer-events-none",
          ].join(" ")}
        >
          <button
            type="button"
            className="flex h-full w-full items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-900/30"
            onClick={() => setRightCollapsed(false)}
            title={t("scheduler.tooltips.openShiftsPanel")}
          >
            <div className="text-[10px] tracking-widest text-slate-500 -rotate-90">
              {t("scheduler.boardUI.openShifts")}
            </div>
          </button>
        </div>

        <div
          className={[
            "h-full transition-opacity duration-200",
            rightCollapsed || focusMode
              ? "opacity-0 pointer-events-none"
              : "opacity-100",
          ].join(" ")}
        >
          <div className={`${workspaceRailBodyClass} flex flex-col`}>
            <div className="flex flex-1 flex-col p-3">
              <div className="mb-2 text-sm font-semibold">
                {t("scheduler.boardUI.openShifts")}
              </div>

              <div
                id={openShiftsPanelTargetId}
                className="flex-1 overflow-hidden"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}