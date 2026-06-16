"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerWeeklyBoardGrid.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-18
   - INIT: extracted heavy weekly board grid from SchedulerWeeklyBoard
   - IMPROVE: heavy slot grouping, worker windowing, drawers, and DnD now mount after parent shell paint
   - KEEP: existing board UI behaviors, quick add, delete, notify, copy, and drawer flows

   2026-05-08
    - FIX: prevent progressiveWorkers fallback recovery from bypassing active board search filtering
    - FIX: ensure SchedulerWeeklyBoardGrid only restores missing assigned workers when search is inactive
    - FIX: align worker summary count with actual rendered board rows during search mode
    - KEEP: existing projection recovery behavior for partial /results refresh and missing worker hydration
    - KEEP: existing board rendering, DnD, notify, copy-week, open-shift, and virtualization flows unchanged
    - RESULT: worker search now correctly filters visible scheduler rows without ghost worker reinjection
    - FIX: prioritize worker master phone number when opening single worker notify modal
    - FIX: prevent false "No phone number" state when worker master already contains contact data
    - IMPROVE: notify runtime now resolves phone from worker entity before slot projection fallback
    - KEEP: existing temporary phone override flow and slot-level fallback behavior unchanged
    - KEEP: existing notify modal UX, dispatch flow, and worker assignment projection unchanged
    - RESULT: notify modal now correctly reflects worker master contact information
    - ADD: onPreviewNotifySlot support for worker-row Single Send WhatsApp
    - ADD: backend previewItems/skippedItems storage in confirmWorkerNotify state
    - ADD: normalizePreviewDispatchItems type guard for safe preview result consumption
    - ADD: handleOpenWorkerNotifyModal to load backend preview before opening modal
    - CHANGE: worker-row Send WhatsApp now opens backend-driven preview modal
    - CHANGE: confirm send uses onNotifySlot for worker-scoped dispatch instead of batch worker notify path
    - KEEP: local sendableSlots fallback for backward compatibility
    - KEEP: batch notify, card notify, DnD, copy-week, quick add, and drawer flows unchanged
    - RESULT: supervisor can preview current worker weekly WhatsApp schedule and skipped reasons before confirming send

    2026-05-09
    - FIX: worker-row WhatsApp confirm flow no longer dispatches only the first sendable slot
    - FIX: align previewed weekly assignments with actual dispatch payload during worker-level notify
    - CHANGE: replace single-slot onNotifySlot(firstSendableSlot.id) execution with multi-slot onNotifyWorkerSlots(slotIds) dispatch
    - ADD: normalized slotIds collection from worker weekly runtime scope before dispatch execution
    - ADD: weeklyVisibleSlots runtime projection for worker-level weekly WhatsApp flow
    - ADD: strict worker ownership validation before board slot projection rendering
    - FIX: prevent stale assigned_worker_id / worker_label projection leakage across worker rows
    - FIX: isolate assignedSlotsIndex rendering to resolved worker ownership only
    - FIX: isolate assignedSlotsByWorker notify scope to resolved worker ownership only
    - KEEP: existing card-level single notify flow unchanged
    - KEEP: existing drawer notify flow unchanged
    - KEEP: existing sendableSlots dispatch semantics unchanged
    - KEEP: existing OFF / pending / accepted projection visibility unchanged
    - KEEP: existing DnD, copy-week, open-shift, quick-add, and batch notify flows unchanged
    - KEEP: backward compatibility for legacy notify runtime paths unchanged
    - RESULT: worker-level “Send WhatsApp” now correctly sends the full worker weekly runtime scope instead of only one assignment card
    - RESULT: preview runtime semantics now align with actual dispatch execution semantics
    - RESULT: worker rows remain strictly single-worker scoped and no longer leak assignments between workers
    - FIX: align worker-row Send WhatsApp with single-worker weekly notify scope
    - ADD: pass mode="worker_weekly" and workerId through onNotifyWorkerSlots
    - ADD: preserve weeklyVisibleSlots as the runtime send scope including OFF / pending / accepted rows
    - FIX: worker row notify guard now depends on weekly assigned slots instead of sendable-only slots
    - KEEP: card-level single notify, drawer notify, batch notify, DnD, copy-week, quick-add, and open-shift flows unchanged
    - RESULT: worker-row Send WhatsApp now sends the selected worker's weekly schedule instead of degrading to single-slot notify
    
  2026-05-18
   - ADD: support Resend WhatsApp label in worker-row notify action (UI-only, additive)
   - ADD: detect dispatch history via notify_sent_at, current_attempt_no, and attempt-level fields
   - ADD: exclude invalid history records (is_deleted=true, dispatch_status=rolled_back)
   - CHANGE: allow resend when pending slots exist but new notify-able slots are present (Pending + Ready → sendable)
   - KEEP: existing send flow (modal preview → confirm → /notify → messaging-service → Twilio)
   - KEEP: existing status mapping (pending → Waiting for response, accepted → All confirmed)
   - KEEP: prevent duplicate submission via confirmWorkerNotifySubmitting guard
   - KEEP: backward compatibility for slot dispatch, worker-row rendering, and notify behavior
   - ADD: pass confirmWorkerNotifySubmitting to SchedulerSingleNotifyConfirmModal as submitting
   - KEEP: existing notify flow (modal preview → confirm → /notify → messaging-service → Twilio)
   - KEEP: existing duplicate submit guard and close guard logic
   - RESULT: modal can reflect loading state during notify API execution

  2026-05-19
    - ADD: worker-level resend detection based on attempt history
    - ADD: pass isResend flag into notify modal flow
    - KEEP: existing notify flow and backend contract unchanged
    - ADD: selectedSlots support in confirmWorkerNotify state (additive, optional)
    - ADD: accept selectedSlots in notify modal onConfirm handler
    - CHANGE: dispatch scope prioritizes selectedSlots over weeklyVisibleSlots
    - CHANGE: slotIds derived from runtimeNotifySlots (aligned with UI selection)
    - FIX: worker-level resend detection refined (exclude non-sent statuses)
    - KEEP: existing notify flow, API contract, and fallback full-week behavior unchanged

    2026-05-23
   - FIX: ensure slot dispatch view passed into WorkerPicker uses getSlotDispatchViewFromBoard
   - FIX: align board → drawer data contract using dispatch.display_state as source of truth
   - FIX: preserve runtime_state → display_state mapping consistency
   - KEEP: slot rendering, grouping, and board UI behavior unchanged
   - KEEP: interaction model (click → open drawer) unchanged
   - RESULT: Board and Drawer now share the same dispatch state semantics without divergence

     2026-05-26
    - CHANGE: Add Shift button redesign
    - CHANGE: replaced remaining hardcoded labels/helper text with existing translation keys
    - KEEP: existing drawer state logic, dispatch rules, timeline behavior, and action guards unchanged
    - FIX: Open Shifts "Assign" action incorrectly opened Shift Action (WorkerPicker replace mode) drawer
    - CHANGE: introduce dedicated openShiftAssignSlotId state to separate Open Shift assign flow from worker shift action flow
    - CHANGE: update Open Shifts onAssignClick to use openShiftAssignSlotId instead of pickerSlotId
    - ADD: new SchedulerDrawer for Open Shift assignment using WorkerPicker in "assign" mode
    - RESULT: Open Shift Assign now opens correct drawer with proper translation context and UI state isolation

    2026-05-27
    - FIX: pass workerId and workerType from SchedulerWeeklyBoardGrid to single notify modal
    - FIX: type confirmWorkerNotify state to include workerType
    - REMOVE: JSX console.log payload debug block

    2026-05-31
    - CHANGE: use buildWorkerWeekNotifySummary() as the single source of truth for worker-level notify status calculation
    - CHANGE: derive worker-row sendableSlots and resend detection from shared notify helper instead of local board logic
    - FIX: OFF shifts no longer affect worker-week accepted / pending / sendable status evaluation
    - FIX: align SchedulerWeeklyBoardGrid notify behavior with QuickLoadRoot and SchedulerSingleNotifyConfirmModal notify semantics

    2026-06-02
    - UI: reduce weekly board day header vertical padding
    - Added support for selectedWorkerIds and selectedOutletIds.
    - Implemented worker-level filtering based on selected worker IDs.
    - Implemented outlet-level filtering for assigned and unassigned shifts.
    - Refined progressive worker projection to prevent worker ID fallback overriding worker display names.
    - FIX: respect hiddenDeletedSlotIds during merged slot projection
    - FIX: immediately remove deleted cards from board without refresh
    - ADD: support id/sk/source_sk/slot_id hidden matching
    - KEEP: existing quick add, notify, copy week, and runtime overlay behavior unchanged
    
    2026-06-03
    - ADD worker weekly schedule capture action to Plan Board
    - ADD hidden snapshot rendering for worker schedule export
    - REFACTOR use shared worker snapshot capture hook
    - REUSE existing WorkerWeekSnapshot renderer across Plan and QuickLoad
   ====================================================================== */

import React, { useCallback, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Check, Maximize2, Send } from "lucide-react";

import type {
  DayOfWeek,
  JobSlot,
  SchedulerPolicy,
  SchedulerState,
} from "../types";
import type { ManualVsAutoValidationResult } from "../application/validateManualVsAutoAssignment";
import type {
  FrontendDispatchItem,
  FrontendDispatchPreview,
  FrontendSlotDispatchView,
} from "../workspace/dispatch/dispatchTypes";
import {
  addDaysUtc,
  formatHoursLabel,
  getEligibleOpenSlotsForWorkerDay,
  getOutletLabel,
  getOutletZoneBySlot,
  getSlotDurationHours,
  getString,
  getWorkerDisplayLabel,
  getWorkerLabel,
  getWorkerPersonName,
  getWorkerType,
  isTodayBoardDay,
  isUnassignedSlot,
  parseIsoDateAsUtc,
  sortAssignedSlots,
  type WeeklyBoardDay,
} from "../workspace/utils/weeklyBoardHelpers";
import {
  buildAggregatedOpenShiftCardsForDay,
  buildAggregatedOpenShiftGroups,
} from "../workspace/sections/weeklyBoardOpenShift";
import {
  getDispatchDrawerSubtitle,
  getSlotDispatchViewFromBoard,
} from "../workspace/sections/weeklyBoardDispatch";
import {
  QUICK_ADD_TIME_OPTIONS,
  addHoursToTimeOption,
  getEndTimeOptionsAfter,
} from "../workspace/utils/quickAddTime";
import { quickAddSchedulerApi } from "../workspace/api/schedulerWorkspaceApi";
import { validateManualVsAutoAssignment } from "../application/validateManualVsAutoAssignment";
import {
  logSchedulerGovernanceEvent,
  type SchedulerGovernanceEvent,
} from "../application/logSchedulerGovernanceEvent";
import { useI18n } from "@/i18n/LanguageProvider";

import WorkerPicker from "./WorkerPicker";
import WeeklyBoardCell from "./WeeklyBoardCell";
import WeeklyBoardAssignmentCard from "./WeeklyBoardAssignmentCard";
import SchedulerOpenShiftsContent, {
  type OpenShiftGroup,
} from "./SchedulerOpenShiftsContent";
import SchedulerAssignOpenShiftContent from "./SchedulerAssignOpenShiftContent";
import SchedulerDrawer from "./SchedulerDrawer";
import ConfirmModal from "./ConfirmModal";
import SchedulerQuickAddModal from "./SchedulerQuickAddModal";
import type {
  QuickAddDraft,
  QuickAddFieldErrors,
  SchedulerQuickAddWorkerOption,
} from "./SchedulerQuickAddModal";
import SchedulerSingleNotifyConfirmModal from "@/components/scheduler/workspace/sections/SchedulerSingleNotifyConfirmModal";
import { buildWorkerWeekNotifySummary } from "@/components/scheduler/workspace/utils/notifyHelper";

import { WorkerWeekSnapshot } from "@/components/scheduler/quickload/WorkerWeekSnapshot";
import { useWorkerSnapshotCapture } from "../workspace/utils/useWorkerSnapshotCapture";
import type {
  QuickLoadShift,
  QuickLoadWorkerWeekRow,
} from "@/components/scheduler/quickload/types";
import { getQuickLoadPayRateOptions } from "../quickload/quickLoadPayRateConfig";
import { getQuickLoadRemarkOptions } from "../quickload/quickLoadRemarksConfig";
type FilterStatus = "all" | "assigned" | "open";

type WorkerNotifySummaryState =
  | "sendable"
  | "pending"
  | "accepted"
  | "unavailable";

type CellAssignTarget = {
  workerId: string;
  dayKey: string;
};

const WorkerRow = React.memo(function WorkerRow({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
});

const MAX_HOURS_PER_DAY = 12;

function createEmptyQuickCreateDraft(): QuickAddDraft {
  return {
    mode: "shift",
    category: "SHIFT",
    locationId: "",
    startTime: "",
    endTime: "",
    remarks: "",
    payRate: "",
  };
}

function getResolvedAssignedWorkerId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["assigned_worker_id"]).trim() ||
    getString(record["worker_id"]).trim() ||
    ""
  );
}

function getSlotBoardDate(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  const directDate =
    getString(record["date"]).trim() ||
    getString(record["schedule_date"]).trim() ||
    getString(record["shift_date"]).trim() ||
    getString(record["slot_date"]).trim() ||
    getString(record["work_date"]).trim();

  if (directDate) return directDate;

  const candidateText = [
    getString(record["sk"]).trim(),
    getString(record["source_sk"]).trim(),
    getString(record["id"]).trim(),
    getString(record["slot_id"]).trim(),
    getString(record["original_slot_id"]).trim(),
  ].join(" ");

  return candidateText.match(/\d{4}-\d{2}-\d{2}/)?.[0] || "";
}

function getSlotSnapshotShift(slot: JobSlot): QuickLoadShift {
  const record = slot as unknown as Record<string, unknown>;

  const slotDate = getSlotBoardDate(slot);
  const start = getString(record["start"]).trim();
  const end = getString(record["end"]).trim();

  const outletId =
    getString(record["outlet_id"]).trim() ||
    getString(record["restaurant_id"]).trim();

  const outletName =
    getString(record["outlet_name"]).trim() ||
    getString(record["restaurant_name"]).trim() ||
    outletId;

  const shift =
    getString(record["category"]).trim() ||
    getString(record["shift"]).trim() ||
    "SHIFT";

  const workerId = getResolvedAssignedWorkerId(slot);

  const workerName =
    getString(record["assigned_worker_name"]).trim() ||
    getString(record["worker_name"]).trim() ||
    workerId;

  const isOff =
    shift.toUpperCase() === "OFF" ||
    outletId.toUpperCase() === "OFF" ||
    outletName.toUpperCase() === "OFF";

  return {
    id: getString(record["id"]).trim() || getString(record["slot_id"]).trim(),
    original_slot_id: getString(record["original_slot_id"]).trim() || undefined,
    date: slotDate,
    outletId,
    outletName,
    outletShortCode: outletId,
    workerId,
    workerName,
    shift,
    start,
    end,
    durationHours: getSlotDurationHours(slot),
    status: "ASSIGNED",
    remarks: getString(record["remarks"]).trim() || undefined,
    isOff,
    isClosed: false,
  };
}

function normalizeId(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

function isAssignedLikeSlot(slot: JobSlot): boolean {
  const record = slot as unknown as Record<string, unknown>;

  const sk = getString(record["sk"]).trim();
  const id = getString(record["id"]).trim();

  if (isDispatchAttemptRow(slot)) {
    return false;
  }

  return !!getResolvedAssignedWorkerId(slot).trim();
}

function isDispatchAttemptRow(slot: JobSlot): boolean {
  const record = slot as unknown as Record<string, unknown>;

  const entityType = getString(record["entity_type"]).trim().toUpperCase();
  const sk = getString(record["sk"]).trim();
  const sourceSk = getString(record["source_sk"]).trim();
  const id = getString(record["id"]).trim();

  return (
    entityType === "DISPATCH_ATTEMPT" ||
    sk.startsWith("ATTEMPT#") ||
    sourceSk.startsWith("ATTEMPT#") ||
    id.startsWith("ATTEMPT#")
  );
}

function getWorkerKey(workerId: string): string {
  return normalizeId(workerId);
}

function getWorkerDayKey(workerId: string, dayKey: string): string {
  return `${getWorkerKey(workerId)}__${dayKey}`;
}
function getRuntimeMoveSlotId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["source_sk"]).trim() ||
    getString(record["sk"]).trim() ||
    getString(record["slot_id"]).trim() ||
    getString(record["id"]).trim() ||
    slot.id
  );
}

function isSlotDeleting(slot: JobSlot, deletingSlotIds: string[]): boolean {
  const record = slot as unknown as Record<string, unknown>;

  const slotKeys = [
    getString(slot.id),
    getString(record["id"]),
    getString(record["sk"]),
    getString(record["source_sk"]),
    getString(record["slot_id"]),
    getString(record["original_slot_id"]),
  ]
    .map((value) => value.trim())
    .filter(Boolean);

  const deletingKeys = deletingSlotIds
    .map((value) => getString(value).trim())
    .filter(Boolean);

  return deletingKeys.some((id) => slotKeys.includes(id));
}

function getRenderRowKey(slot: JobSlot, index: number): string {
  const record = slot as unknown as Record<string, unknown>;

  const sk = getString(record["sk"]).trim();
  const sourceSk = getString(record["source_sk"]).trim();
  const id = getString(record["id"]).trim();

  const workerId = getResolvedAssignedWorkerId(slot);
  const date = getSlotBoardDate(slot);

  const outlet =
    getString(record["outlet_id"]).trim() ||
    getString(record["restaurant_id"]).trim();

  const start = getString(record["start"]).trim();
  const end = getString(record["end"]).trim();

  const identity =
    sk || sourceSk || `${workerId}|${date}|${outlet}|${start}|${end}|${id}`;

  return `${identity}__${index}`;
}

function normalizeWorkerType(value: string): string {
  const normalized = value.trim().toLowerCase();

  if (
    normalized === "ft" ||
    normalized === "full_time" ||
    normalized === "full-time" ||
    normalized === "full time"
  ) {
    return "full_time";
  }

  if (
    normalized === "pt" ||
    normalized === "part_time" ||
    normalized === "part-time" ||
    normalized === "part time"
  ) {
    return "part_time";
  }

  return normalized;
}
function getWorkerNotifySummaryState(
  slots: JobSlot[],
): WorkerNotifySummaryState {
  const summary = buildWorkerWeekNotifySummary(slots);

  if (!summary.dispatchableSlots.length) {
    return "unavailable";
  }

  if (summary.status === "PENDING") {
    return "pending";
  }

  if (summary.status === "ACCEPTED") {
    return "accepted";
  }

  if (summary.status === "SENDABLE") {
    return "sendable";
  }

  return "unavailable";
}

function getWorkerNotifyButtonClassName(
  summaryState: WorkerNotifySummaryState,
  disabled: boolean,
): string {
  const base =
    "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-all duration-150";

  if (disabled) {
    switch (summaryState) {
      case "pending":
        return [
          base,
          "cursor-not-allowed border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300",
        ].join(" ");
      case "accepted":
        return [
          base,
          "cursor-not-allowed border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300",
        ].join(" ");
      default:
        return [
          base,
          "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500",
        ].join(" ");
    }
  }

  return [
    base,
    "border-emerald-200 bg-emerald-50 text-emerald-700 hover:-translate-y-0.5 hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300 dark:hover:bg-emerald-950/40",
  ].join(" ");
}

function getWorkerNotifySummaryCopy(
  t: (key: string, values?: Record<string, string | number>) => string,
  summaryState: WorkerNotifySummaryState,
  options?: {
    isResend?: boolean;
  },
): {
  buttonLabel: string;
  helperText: string;
} {
  const isResend = options?.isResend === true;
  switch (summaryState) {
    case "sendable":
      return {
        buttonLabel: isResend
          ? t("scheduler.shiftAction.resendMessage")
          : t("scheduler.sendWhatsapp"),
        helperText: isResend
          ? t("scheduler.shiftAction.alreadyNotifiedHelp")
          : "",
      };
    case "pending":
      return {
        buttonLabel: t("scheduler.shiftAction.waitingForResponse"),
        helperText: t("scheduler.shiftAction.waitingForWorkerResponseHelp"),
      };
    case "accepted":
      return {
        buttonLabel: t("scheduler.shiftAction.confirmed"),
        helperText: t("scheduler.shiftAction.workerConfirmedHelp"),
      };
    default:
      return {
        buttonLabel: t("scheduler.sendWhatsapp"),
        helperText: t("scheduler.tooltips.noWorkersEligibleToNotify"),
      };
  }
}

export default function SchedulerWeeklyBoardGrid(props: {
  showRemarks?: boolean;
  state: SchedulerState;
  policy: SchedulerPolicy;
  onManualAssign: (slotId: string, workerId: string | null) => void;
  onBoardMoveOrSwap: (
    sourceSlot: JobSlot,
    targetWorkerId: string,
    targetDate: string,
  ) => void | Promise<void>;
  onNotifySlot: (
    slotId: string,
    options?: { phoneOverride?: string },
  ) => Promise<{ ok: boolean; reason?: string }>;

  onPreviewNotifySlot?: (
    slotId: string,
    options?: { phoneOverride?: string },
  ) => Promise<FrontendDispatchPreview>;
  onNotifyWorkerSlots: (
    slotIds: string[],
    options?: {
      phoneOverride?: string;
      mode?: "worker_weekly" | "generic_batch";
      workerId?: string;
    },
  ) => Promise<{ ok: boolean; reason?: string }>;
  onRespondWorkerSlots: (
    slotIds: string[],
    action: "accepted" | "rejected",
  ) => Promise<{ ok: boolean; reason?: string }>;
  notifyingSlotIds: string[];
  openShiftsPortalTargetId?: string;
  boardWorkerSearch?: string;
  selectedWorkerType: string;
  selectedZone: string;
  selectedOutlet: string;

  selectedWorkerIds?: string[];
  selectedOutletIds?: string[];

  selectedStatus: FilterStatus;
  highlightedDayKey?: string | null;
  focusedSlotId?: string | null;
  onOpenShiftFocus?: (slotId: string, dayKey: string) => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
  injectedSlots: JobSlot[];
  hiddenDeletedSlotIds: string[];
  deletingSlotIds: string[];
  onDeleteSlot: (slot: JobSlot) => void | Promise<void>;
  onCopyPreviousWeek: (
    worker: SchedulerState["workers"][number],
  ) => void | Promise<void>;
  copyingWorkerId: string | null;
  bulkCopying: boolean;
  boardScrollRef: React.MutableRefObject<HTMLDivElement | null>;
  days: WeeklyBoardDay[];
  weekStartIso: string;
  onQuickAddRuntime?: (payload: {
    workerId: string;
    workerName: string;
    date: string;
    category: string;
    outletId: string;
    outletName: string;
    start: string;
    end: string;
    remarks?: string;
  }) => Promise<{
    ok: boolean;
    reason?: string;
  }>;
  onInjectQuickCreatedSlot: (slot: JobSlot) => void;
  autoAssignFeedbackMessage?: string;
  autoAssignFeedbackTone?: "success" | "warning" | "error";
  autoAssignUndoVisible?: boolean;
  autoAssignUndoLoading?: boolean;
  onUndoLastAutoAssign?: () => Promise<void>;
  onDismissAutoAssignFeedback?: () => void;
}) {
  const {
    showRemarks = false,
    state,
    policy,
    onManualAssign,
    onBoardMoveOrSwap,
    onNotifySlot,
    onPreviewNotifySlot,
    onNotifyWorkerSlots,
    onRespondWorkerSlots,
    notifyingSlotIds,
    openShiftsPortalTargetId,
    boardWorkerSearch,
    selectedWorkerType,
    selectedWorkerIds,
    selectedZone,
    selectedOutlet,
    selectedOutletIds,
    selectedStatus,
    highlightedDayKey = null,
    onOpenShiftFocus,
    injectedSlots,
    hiddenDeletedSlotIds,
    deletingSlotIds,
    onDeleteSlot,
    onCopyPreviousWeek,
    copyingWorkerId,
    bulkCopying,
    boardScrollRef,
    days,
    weekStartIso,
    onQuickAddRuntime,
    onInjectQuickCreatedSlot,
    autoAssignFeedbackMessage = "",
    autoAssignFeedbackTone = "success",
    autoAssignUndoVisible = false,
    autoAssignUndoLoading = false,
    onUndoLastAutoAssign,
    onDismissAutoAssignFeedback,
  } = props;

  const { t } = useI18n();
  const tenantId =
    getString((state as unknown as Record<string, unknown>)["tenant_id"]) ||
    "infinix";

  const payRateOptions = getQuickLoadPayRateOptions(tenantId);

  const remarkOptions = getQuickLoadRemarkOptions(tenantId);
  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);
  const [openShiftAssignSlotId, setOpenShiftAssignSlotId] = useState<
    string | null
  >(null);
  const [cellAssignTarget, setCellAssignTarget] =
    useState<CellAssignTarget | null>(null);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    payload?: {
      type:
      | "replace_assign"
      | "open_shift_assign"
      | "drag_open_shift"
      | "drag_assigned_swap";
      slotId: string;
      workerId: string | null;
      targetDayKey?: string;
      validation: ManualVsAutoValidationResult;
      governanceEvent: SchedulerGovernanceEvent & {
        status?: "review_open" | "confirmed" | "cancelled";
      };
      onConfirmAction: () => void;
    };
  }>({ open: false });

  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickCreateTarget, setQuickCreateTarget] = useState<{
    workerId: string;
    workerName: string;
    dateKey: string;
  } | null>(null);
  const [quickCreateDraft, setQuickCreateDraft] = useState<QuickAddDraft>(
    createEmptyQuickCreateDraft(),
  );
  const [quickAddOutletQuery, setQuickAddOutletQuery] = useState("");
  const [quickCreateSaving, setQuickCreateSaving] = useState(false);
  const [quickAddError, setQuickAddError] = useState("");
  const [quickAddFieldErrors, setQuickAddFieldErrors] =
    useState<QuickAddFieldErrors>({});
  const [respondingSlotIds, setRespondingSlotIds] = useState<string[]>([]);

  const [confirmWorkerNotify, setConfirmWorkerNotify] = useState<{
    workerId: string;
    workerName: string;
    workerType?: string;

    phone?: string;
    phoneOverride?: string;
    slots: JobSlot[];

    sendableSlots: JobSlot[];
    weeklyVisibleSlots?: JobSlot[];
    selectedSlots?: JobSlot[];
    previewItems?: FrontendDispatchItem[];
    skippedItems?: FrontendDispatchItem[];
    isResend?: boolean;
  } | null>(null);
  const [confirmWorkerNotifySubmitting, setConfirmWorkerNotifySubmitting] =
    useState(false);

  const {
    registerSnapshotRef,
    handleCaptureWorkerSchedule,
    isWorkerCaptured,
    isWorkerCapturing,
  } = useWorkerSnapshotCapture();

  const dayHeaderRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [hoverDayKey, setHoverDayKey] = useState<string | null>(null);
  const [activeDayKey, setActiveDayKey] = useState<string | null>(null);

  const registerDayHeaderRef = useCallback(
    (dayKey: string) => (node: HTMLDivElement | null) => {
      if (dayHeaderRefs.current[dayKey] === node) return;
      dayHeaderRefs.current[dayKey] = node;
    },
    [],
  );

  const effectiveHighlightedDayKey =
    highlightedDayKey ?? activeDayKey ?? hoverDayKey;

  function getBoardDateIso(weekStartIsoValue: string, dayKey: string): string {
    const base = parseIsoDateAsUtc(weekStartIsoValue);
    if (!base) return "";

    const next = addDaysUtc(base, Number(dayKey));
    const y = next.getUTCFullYear();
    const m = String(next.getUTCMonth() + 1).padStart(2, "0");
    const d = String(next.getUTCDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
  }

  function getBoardDayKeyFromSlotDate(
    weekStartIsoValue: string,
    slotDate: string,
  ): string {
    const weekStart = parseIsoDateAsUtc(weekStartIsoValue);
    const date = parseIsoDateAsUtc(slotDate);

    if (!weekStart || !date) return "";

    const diffMs = date.getTime() - weekStart.getTime();
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

    if (diffDays < 0 || diffDays > 6) return "";

    return String(diffDays);
  }

  const mergedSlots = useMemo(() => {
    const hiddenSet = new Set(hiddenDeletedSlotIds);

    function shouldHideRow(slot: JobSlot): boolean {
      const record = slot as unknown as Record<string, unknown>;

      const sk = getString(record["sk"]).trim();
      const sourceSk = getString(record["source_sk"]).trim();
      const id = getString(record["id"]).trim();
      const slotId = getString(record["slot_id"]).trim();

      const entityType = getString(record["entity_type"]).trim().toUpperCase();

      if (record["is_deleted"] === true) return true;

      if (
        hiddenSet.has(id) ||
        hiddenSet.has(sk) ||
        hiddenSet.has(sourceSk) ||
        hiddenSet.has(slotId)
      ) {
        return true;
      }

      if (entityType === "DISPATCH_ATTEMPT") return true;
      if (sk.startsWith("ATTEMPT#")) return true;
      if (sourceSk.startsWith("ATTEMPT#")) return true;
      if (id.startsWith("ATTEMPT#")) return true;

      return false;
    }

    const merged = [...state.slots];

    const existingKeys = new Set<string>();

    for (const slot of state.slots) {
      const record = slot as unknown as Record<string, unknown>;

      [
        getString(record["slot_id"]),
        getString(record["sk"]),
        getString(record["source_sk"]),
        getString(record["id"]),
      ]
        .map((value) => value.trim())
        .filter(Boolean)
        .forEach((value) => existingKeys.add(value));
    }

    for (const slot of injectedSlots) {
      const record = slot as unknown as Record<string, unknown>;

      const injectedKeys = [
        getString(record["slot_id"]),
        getString(record["sk"]),
        getString(record["source_sk"]),
        getString(record["id"]),
      ]
        .map((value) => value.trim())
        .filter(Boolean);

      const injectedAlreadyExists = injectedKeys.some((key) =>
        existingKeys.has(key),
      );

      if (!injectedAlreadyExists) {
        merged.push(slot);
      }

      const alreadyExists = merged.some((existing) => {
        const existingRecord = existing as unknown as Record<string, unknown>;

        return (
          getString(existingRecord["slot_id"]) ===
          getString(record["slot_id"]) &&
          getString(existingRecord["start"]) === getString(record["start"]) &&
          getString(existingRecord["end"]) === getString(record["end"]) &&
          getString(existingRecord["category"]) ===
          getString(record["category"])
        );
      });

      if (!alreadyExists) {
        merged.push(slot);
      }
    }

    return merged.filter((slot) => !shouldHideRow(slot));
  }, [state.slots, injectedSlots, hiddenDeletedSlotIds]);

  const baseAssignedSlots = useMemo(
    () => mergedSlots.filter((slot) => isAssignedLikeSlot(slot)),
    [mergedSlots],
  );

  const baseUnassignedSlots = useMemo(
    () => mergedSlots.filter((slot) => isUnassignedSlot(slot)),
    [mergedSlots],
  );

  const visibleWorkers = useMemo(() => {
    const keyword = (boardWorkerSearch || "").trim().toLowerCase();
    const selectedType = normalizeWorkerType(selectedWorkerType);

    const selectedWorkerIdSet = selectedWorkerIds?.includes("all")
      ? null
      : new Set(selectedWorkerIds ?? []);

    return state.workers.filter((worker) => {
      const workerId = getWorkerDisplayLabel(worker).toLowerCase();
      const workerName = getWorkerPersonName(worker).toLowerCase();
      const workerType = normalizeWorkerType(getWorkerType(worker));

      if (
        keyword &&
        !workerId.includes(keyword) &&
        !workerName.includes(keyword)
      ) {
        return false;
      }

      if (selectedType !== "all" && workerType && workerType !== selectedType) {
        return false;
      }

      if (selectedWorkerIdSet && !selectedWorkerIdSet.has(worker.id)) {
        return false;
      }

      return true;
    });
  }, [boardWorkerSearch, selectedWorkerType, selectedWorkerIds, state.workers]);

  const assignedSlots = useMemo(() => {
    const selectedOutletIdSet = selectedOutletIds?.includes("all")
      ? null
      : new Set(selectedOutletIds ?? []);

    return baseAssignedSlots
      .filter((slot) => {
        const outletId = getString(
          (slot as Record<string, unknown>)["outlet_id"],
        );

        if (selectedOutletIdSet && !selectedOutletIdSet.has(outletId)) {
          return false;
        }

        if (
          selectedOutlet !== "all" &&
          getOutletLabel(slot) !== selectedOutlet
        ) {
          return false;
        }

        if (selectedZone !== "all") {
          const outletZone = getOutletZoneBySlot(slot, state.outlets);
          if (outletZone !== selectedZone) return false;
        }

        return true;
      })
      .map((slot) => slot);
  }, [
    baseAssignedSlots,
    selectedOutlet,
    selectedOutletIds,
    selectedZone,
    state.outlets,
  ]);

  const progressiveWorkers = useMemo(() => {
    const workerMap = new Map<string, SchedulerState["workers"][number]>();

    const hasOutletMultiSelect =
      Array.isArray(selectedOutletIds) &&
      !selectedOutletIds.includes("all") &&
      selectedOutletIds.length > 0;

    const hasWorkerMultiSelect =
      Array.isArray(selectedWorkerIds) &&
      !selectedWorkerIds.includes("all") &&
      selectedWorkerIds.length > 0;

    const visibleWorkerByKey = new Map(
      visibleWorkers.map((worker) => [getWorkerKey(worker.id), worker]),
    );

    if (hasOutletMultiSelect) {
      const assignedWorkerKeys = new Set(
        assignedSlots
          .map((slot) => getWorkerKey(getResolvedAssignedWorkerId(slot)))
          .filter(Boolean),
      );

      for (const workerKey of assignedWorkerKeys) {
        const worker = visibleWorkerByKey.get(workerKey);
        if (worker) {
          workerMap.set(workerKey, worker);
        }
      }
    } else {
      for (const worker of visibleWorkers) {
        const workerKey = getWorkerKey(worker.id);
        workerMap.set(workerKey, worker);
      }
    }

    if (
      !boardWorkerSearch?.trim() &&
      !hasWorkerMultiSelect &&
      !hasOutletMultiSelect
    ) {
      for (const slot of assignedSlots) {
        const workerId = getResolvedAssignedWorkerId(slot).trim();
        const workerKey = getWorkerKey(workerId);

        if (!workerId || workerMap.has(workerKey)) continue;

        const record = slot as unknown as Record<string, unknown>;
        const workerName =
          getString(record["assigned_worker_name"]) ||
          getString(record["worker_name"]) ||
          workerId;

        workerMap.set(workerKey, {
          id: workerId,
          name: workerName,
          worker_name: workerName,
          display_label:
            getString(record["assigned_worker_label"]) ||
            getString(record["worker_label"]) ||
            workerId,
          type: normalizeWorkerType(getString(record["worker_type"])),
        } as unknown as SchedulerState["workers"][number]);
      }
    }

    return Array.from(workerMap.values()).sort((a, b) => {
      const aIsMisc = getWorkerKey(a.id) === "MISC_CREW";
      const bIsMisc = getWorkerKey(b.id) === "MISC_CREW";

      if (aIsMisc && !bIsMisc) return -1;
      if (!aIsMisc && bIsMisc) return 1;

      const aLabel = getWorkerDisplayLabel(a).toUpperCase();
      const bLabel = getWorkerDisplayLabel(b).toUpperCase();

      return aLabel.localeCompare(bLabel);
    });
  }, [
    visibleWorkers,
    assignedSlots,
    boardWorkerSearch,
    selectedWorkerIds,
    selectedOutletIds,
  ]);

  const hasMoreWorkers = false;

  const viewportWorkers = progressiveWorkers;

  const assignedSlotsIndex = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const slot of assignedSlots) {
      const workerId = getWorkerKey(getResolvedAssignedWorkerId(slot));
      const slotDate = getSlotBoardDate(slot);
      const dayKey = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);

      if (!workerId || dayKey === "") continue;

      const key = `${workerId}__${dayKey}`;
      const current = map.get(key) ?? [];

      current.push(slot);
      map.set(key, current);
    }

    for (const [key, slots] of map.entries()) {
      map.set(key, sortAssignedSlots(slots));
    }

    return map;
  }, [assignedSlots, weekStartIso]);

  const unassignedSlots = useMemo(() => {
    const selectedOutletIdSet = selectedOutletIds?.includes("all")
      ? null
      : new Set(selectedOutletIds ?? []);

    return baseUnassignedSlots.filter((slot) => {
      const outletId = getString(
        (slot as Record<string, unknown>)["outlet_id"],
      );

      if (selectedOutletIdSet && !selectedOutletIdSet.has(outletId)) {
        return false;
      }

      if (selectedOutlet !== "all" && getOutletLabel(slot) !== selectedOutlet) {
        return false;
      }

      if (selectedZone !== "all") {
        const outletZone = getOutletZoneBySlot(slot, state.outlets);
        if (outletZone !== selectedZone) return false;
      }

      return true;
    });
  }, [
    baseUnassignedSlots,
    selectedOutlet,
    selectedOutletIds,
    selectedZone,
    state.outlets,
  ]);

  const slotById = useMemo(() => {
    const map = new Map<string, JobSlot>();

    function addLookup(slot: JobSlot) {
      const record = slot as unknown as Record<string, unknown>;

      const id = getString(record["id"]).trim();
      const sk = getString(record["sk"]).trim();
      const sourceSk = getString(record["source_sk"]).trim();

      if (id) map.set(id, slot);
      if (sk) map.set(sk, slot);
      if (sourceSk) map.set(sourceSk, slot);
    }

    for (const slot of assignedSlots) addLookup(slot);
    for (const slot of unassignedSlots) addLookup(slot);

    return map;
  }, [assignedSlots, unassignedSlots]);

  const dayLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const day of days) {
      map.set(day.key, day.label);
    }
    return map;
  }, [days]);

  const MAX_OPEN_SHIFTS_PER_DAY = 20;

  const limitedUnassignedSlots = useMemo(() => {
    const byDay = new Map<string, JobSlot[]>();

    for (const day of days) {
      byDay.set(day.key, []);
    }

    for (const slot of unassignedSlots) {
      const slotDate = getSlotBoardDate(slot);
      const dayKey = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      const list = byDay.get(dayKey);

      if (dayKey === "" || !list) continue;
      if (list.length >= MAX_OPEN_SHIFTS_PER_DAY) continue;

      list.push(slot);
    }

    return days.flatMap((day) => byDay.get(day.key) ?? []);
  }, [unassignedSlots, days, weekStartIso]);

  const unassignedSlotsByDay = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const slot of limitedUnassignedSlots) {
      const slotDate = getSlotBoardDate(slot);
      const key = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      if (key === "") continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(slot);
    }

    return map;
  }, [limitedUnassignedSlots, weekStartIso]);

  const openShiftDayKeys = useMemo(() => {
    const keys = new Set<string>();

    for (const [dayKey, slots] of unassignedSlotsByDay.entries()) {
      if (slots.length > 0) {
        keys.add(dayKey);
      }
    }

    return keys;
  }, [unassignedSlotsByDay]);

  const assignedHoursByWorkerDayMap = useMemo(() => {
    const map = new Map<string, number>();

    for (const slot of assignedSlots) {
      const workerId = getWorkerKey(getResolvedAssignedWorkerId(slot));
      const slotDate = getSlotBoardDate(slot);
      const dayKey = getBoardDayKeyFromSlotDate(weekStartIso, slotDate);
      if (dayKey === "" || !workerId) continue;

      const key = `${workerId}__${dayKey}`;
      const current = map.get(key) ?? 0;
      map.set(key, current + getSlotDurationHours(slot));
    }

    return map;
  }, [assignedSlots, weekStartIso]);

  const workerDayEligibleCache = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const worker of viewportWorkers) {
      for (const day of days) {
        const key = getWorkerDayKey(worker.id, day.key);

        if (!openShiftDayKeys.has(day.key)) {
          map.set(key, []);
          continue;
        }

        const assignedHoursForDay =
          assignedHoursByWorkerDayMap.get(
            `${getWorkerKey(worker.id)}__${day.key}`,
          ) ?? 0;

        if (assignedHoursForDay >= MAX_HOURS_PER_DAY) {
          map.set(key, []);
          continue;
        }

        const slotsForDay = unassignedSlotsByDay.get(day.key) ?? [];

        if (!slotsForDay.length) {
          map.set(key, []);
          continue;
        }

        map.set(
          key,
          getEligibleOpenSlotsForWorkerDay({
            worker,
            dayKey: day.key,
            unassignedSlots: slotsForDay,
            assignedSlots,
            outlets: state.outlets,
            maxHoursPerDay: MAX_HOURS_PER_DAY,
          }),
        );
      }
    }

    return map;
  }, [
    viewportWorkers,
    days,
    openShiftDayKeys,
    unassignedSlotsByDay,
    assignedHoursByWorkerDayMap,
    assignedSlots,
    state.outlets,
  ]);

  const showOpenShifts = selectedStatus === "all" || selectedStatus === "open";
  const showAssignedBoard = true;

  const aggregatedOpenShiftGroups = useMemo<OpenShiftGroup[]>(() => {
    if (!showOpenShifts || !limitedUnassignedSlots.length) return [];

    return buildAggregatedOpenShiftGroups({
      visibleAssignedSlots: assignedSlots,
      visibleUnassignedSlots: limitedUnassignedSlots,
      days,
      dayLabelMap,
      weekStartIso,
    });
  }, [
    showOpenShifts,
    assignedSlots,
    limitedUnassignedSlots,
    days,
    dayLabelMap,
    weekStartIso,
  ]);

  const workerHoursMap = useMemo(() => {
    const map = new Map<string, number>();

    for (const worker of viewportWorkers) {
      map.set(getWorkerKey(worker.id), 0);
    }

    const viewportWorkerSet = new Set(
      viewportWorkers.map((worker) => getWorkerKey(worker.id)),
    );

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      const workerKey = getWorkerKey(workerId);

      if (!workerKey || !viewportWorkerSet.has(workerKey)) continue;

      const current = map.get(workerKey) ?? 0;
      map.set(workerKey, current + getSlotDurationHours(slot));
    }

    return map;
  }, [assignedSlots, viewportWorkers]);

  const assignedSlotsByWorker = useMemo(() => {
    const map = new Map<string, JobSlot[]>();
    const viewportWorkerSet = new Set(
      viewportWorkers.map((worker) => getWorkerKey(worker.id)),
    );

    for (const slot of assignedSlots) {
      const workerId = getResolvedAssignedWorkerId(slot);
      const workerKey = getWorkerKey(workerId);

      if (!workerKey || !viewportWorkerSet.has(workerKey)) continue;

      const current = map.get(workerKey) ?? [];
      current.push(slot);
      map.set(workerKey, current);
    }

    for (const [workerId, slots] of map.entries()) {
      const sortedSlots = [...slots].sort((a, b) => {
        const aDate = getString(
          (a as unknown as Record<string, unknown>)["date"],
        );
        const bDate = getString(
          (b as unknown as Record<string, unknown>)["date"],
        );

        if (aDate !== bDate) return aDate.localeCompare(bDate);

        const aStart = getString(
          (a as unknown as Record<string, unknown>)["start"],
        );
        const bStart = getString(
          (b as unknown as Record<string, unknown>)["start"],
        );

        return aStart.localeCompare(bStart);
      });

      map.set(workerId, sortedSlots);
    }

    return map;
  }, [assignedSlots, viewportWorkers]);

  const workerSnapshotRows = useMemo(() => {
    const map = new Map<string, QuickLoadWorkerWeekRow>();

    for (const worker of viewportWorkers) {
      const workerKey = getWorkerKey(worker.id);
      const workerAssignedSlots = assignedSlotsByWorker.get(workerKey) ?? [];
      const workerType = normalizeWorkerType(getWorkerType(worker));

      const daysForSnapshot = days.map((day) => {
        const dayDate = getBoardDateIso(weekStartIso, day.key);

        return {
          date: dayDate,
          shifts: workerAssignedSlots
            .filter((slot) => getSlotBoardDate(slot) === dayDate)
            .map((slot) => getSlotSnapshotShift(slot)),
        };
      });

      map.set(workerKey, {
        worker: {
          id: worker.id,
          name: getWorkerPersonName(worker) || getWorkerDisplayLabel(worker),
          label: getWorkerDisplayLabel(worker),
          workerType,
          active: true,
        },
        days: daysForSnapshot,
        totalShifts: workerAssignedSlots.length,
        totalHours: workerAssignedSlots.reduce(
          (sum, slot) => sum + getSlotDurationHours(slot),
          0,
        ),
      });
    }

    return map;
  }, [viewportWorkers, assignedSlotsByWorker, days, weekStartIso]);

  const pickerSlot = useMemo(() => {
    if (!pickerSlotId) return null;
    return slotById.get(pickerSlotId) ?? null;
  }, [pickerSlotId, slotById]);

  const openShiftAssignSlot = useMemo(() => {
    if (!openShiftAssignSlotId) return null;
    return slotById.get(openShiftAssignSlotId) ?? null;
  }, [openShiftAssignSlotId, slotById]);

  const pickerCurrentWorker = useMemo(() => {
    if (!pickerSlot) return null;

    const assignedWorkerId = getResolvedAssignedWorkerId(pickerSlot);
    if (!assignedWorkerId) return null;

    return (
      state.workers.find((worker) => worker.id === assignedWorkerId) ?? null
    );
  }, [pickerSlot, state.workers]);

  const pickerDispatch = useMemo(() => {
    if (!pickerSlot) return null;

    const slotDispatchView = getSlotDispatchViewFromBoard(pickerSlot);

    return {
      slot_id: pickerSlot.id,
      display_state: slotDispatchView.display_state,
      blocked_reason: slotDispatchView.blocked_reason ?? undefined,
      allowed_actions: slotDispatchView.allowed_actions,
      attempt_count: slotDispatchView.attempt_count,
      latest_attempt_no: slotDispatchView.latest_attempt_no,
    };
  }, [pickerSlot]);

  const cellAssignWorker = useMemo(() => {
    if (!cellAssignTarget) return null;
    return (
      visibleWorkers.find(
        (worker) => worker.id === cellAssignTarget.workerId,
      ) ?? null
    );
  }, [cellAssignTarget, visibleWorkers]);

  const cellAssignEligibleSlots = useMemo(() => {
    if (!cellAssignTarget || !cellAssignWorker) return [];

    const key = getWorkerDayKey(cellAssignWorker.id, cellAssignTarget.dayKey);
    return workerDayEligibleCache.get(key) ?? [];
  }, [cellAssignTarget, cellAssignWorker, workerDayEligibleCache]);

  const cellAssignEligibleItems = useMemo(() => {
    if (!cellAssignTarget) return [];

    return buildAggregatedOpenShiftCardsForDay({
      assignedSlots,
      eligibleOpenSlots: cellAssignEligibleSlots,
      dayKey: cellAssignTarget.dayKey,
      dayLabel:
        dayLabelMap.get(cellAssignTarget.dayKey) || cellAssignTarget.dayKey,
      weekStartIso,
    });
  }, [
    cellAssignTarget,
    assignedSlots,
    cellAssignEligibleSlots,
    dayLabelMap,
    weekStartIso,
  ]);

  const effectivePolicy = useMemo(
    () => ({
      ...policy,
      max_daily_hours: 12,
      enforce_trained_outlet: false,
    }),
    [policy],
  );

  const openShiftsPanelContent = (
    <SchedulerOpenShiftsContent
      showOpenShifts={showOpenShifts}
      groups={aggregatedOpenShiftGroups}
      canUnassignDrop={false}
      showUnassignDropHint={false}
      onAssignClick={(slotId) => {
        setOpenShiftAssignSlotId(slotId);
      }}
      showInstructionBanner
      emptyMessage={t("scheduler.boardUI.empty.noShifts")}
    />
  );

  function shouldRequireOverrideConfirmation(
    validation: ManualVsAutoValidationResult,
  ): boolean {
    return (
      validation.overrideLevel === "medium_risk_override" ||
      validation.overrideLevel === "high_risk_override"
    );
  }

  function handleConfirmOverride() {
    if (!confirmState.payload) return;

    logSchedulerGovernanceEvent({
      ...confirmState.payload.governanceEvent,
      status: "confirmed",
    });

    confirmState.payload.onConfirmAction();
    setConfirmState({ open: false });
  }

  function handleCancelOverride() {
    if (confirmState.payload) {
      logSchedulerGovernanceEvent({
        ...confirmState.payload.governanceEvent,
        status: "cancelled",
        cancelled: true,
      });
    }

    setConfirmState({ open: false });
  }

  function handleGovernedManualAssign(args: {
    slotId: string;
    workerId: string | null;
    validation: ManualVsAutoValidationResult;
    source: "replace_drawer";
  }): boolean {
    const { slotId, workerId, validation, source } = args;

    const governanceEvent: SchedulerGovernanceEvent = {
      kind: "scheduler_manual_override_review_v1",
      source,
      slotId,
      selectedWorkerId: workerId,
      overrideLevel: validation.overrideLevel,
      summary: validation.summary,
      bestMatchWorkerId: validation.bestMatchWorkerId ?? null,
      isValidated: validation.isValidated,
      status: "review_open",
      timestamp: new Date().toISOString(),
    };

    logSchedulerGovernanceEvent(governanceEvent);

    if (shouldRequireOverrideConfirmation(validation)) {
      setConfirmState({
        open: true,
        payload: {
          type: "replace_assign",
          slotId,
          workerId,
          validation,
          governanceEvent,
          onConfirmAction: () => {
            onManualAssign(slotId, workerId);
          },
        },
      });

      return false;
    }

    onManualAssign(slotId, workerId);
    return true;
  }

  function handleGovernedOpenShiftAssign(args: {
    slotId: string;
    workerId: string;
    source: "assign_open_shift_drawer" | "drag_open_shift";
  }): boolean {
    const { slotId, workerId, source } = args;

    const slot = slotById.get(slotId) ?? null;
    if (!slot) return false;

    const validation = validateManualVsAutoAssignment({
      slot,
      slots: state.slots,
      workers: state.workers,
      outlets: state.outlets,
      policy: effectivePolicy,
      selectedWorkerId: workerId,
    });

    const governanceEvent: SchedulerGovernanceEvent = {
      kind: "scheduler_manual_override_review_v1",
      source,
      slotId,
      selectedWorkerId: workerId,
      overrideLevel: validation.overrideLevel,
      summary: validation.summary,
      bestMatchWorkerId: validation.bestMatchWorkerId ?? null,
      isValidated: validation.isValidated,
      status: "review_open",
      timestamp: new Date().toISOString(),
    };

    logSchedulerGovernanceEvent(governanceEvent);

    if (shouldRequireOverrideConfirmation(validation)) {
      setConfirmState({
        open: true,
        payload: {
          type:
            source === "drag_open_shift"
              ? "drag_open_shift"
              : "open_shift_assign",
          slotId,
          workerId,
          validation,
          governanceEvent,
          onConfirmAction: () => {
            onManualAssign(slotId, workerId);
          },
        },
      });

      return false;
    }

    onManualAssign(slotId, workerId);
    return true;
  }

  function openQuickCreate(
    worker: SchedulerState["workers"][number],
    dayKey: string,
  ) {
    setQuickCreateTarget({
      workerId: worker.id,
      workerName: `${getWorkerDisplayLabel(worker)} — ${getWorkerPersonName(worker)}`,
      dateKey: dayKey,
    });

    setQuickCreateDraft(createEmptyQuickCreateDraft());
    setQuickAddOutletQuery("");
    setQuickAddError("");
    setQuickAddFieldErrors({});
    setQuickCreateOpen(true);
  }

  function handleQuickCreateWorkerChange(worker: SchedulerQuickAddWorkerOption) {
    setQuickCreateTarget((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        workerId: worker.id,
        workerName: worker.name || worker.label || worker.id,
      };
    });
  }

  function validateQuickCreateDraft(draft: QuickAddDraft): {
    valid: boolean;
    fieldErrors: QuickAddFieldErrors;
    summaryError: string;
  } {
    const fieldErrors: QuickAddFieldErrors = {};

    if (!draft.startTime) {
      fieldErrors.start = t("scheduler.quickAdd.validationStartRequired");
    }

    if (!draft.endTime) {
      fieldErrors.end = t("scheduler.quickAdd.validationEndRequired");
    }

    if (draft.startTime && draft.endTime && draft.startTime >= draft.endTime) {
      fieldErrors.end = t("scheduler.quickAdd.validationEndAfterStart");
    }

    if (draft.mode === "shift" && !draft.locationId.trim()) {
      fieldErrors.outlet = t(
        "scheduler.quickAdd.validationOutletRequiredForShift",
      );
    }

    const valid = Object.keys(fieldErrors).length === 0;

    return {
      valid,
      fieldErrors,
      summaryError: valid
        ? ""
        : t("scheduler.quickAdd.validationRequiredSummary"),
    };
  }

  async function handleQuickCreateSave() {
    if (!quickCreateTarget) return;

    setQuickAddError("");

    const validation = validateQuickCreateDraft(quickCreateDraft);
    setQuickAddFieldErrors(validation.fieldErrors);

    if (!validation.valid) {
      setQuickAddError(validation.summaryError);
      return;
    }

    const mode = quickCreateDraft.mode;
    const category = quickCreateDraft.category ?? "SHIFT";
    const locationId = quickCreateDraft.locationId.trim();
    const startTime = quickCreateDraft.startTime.trim();
    const endTime = quickCreateDraft.endTime.trim();
    const remarks = quickCreateDraft.remarks.trim();

    const worker =
      state.workers.find((item) => item.id === quickCreateTarget.workerId) ??
      null;

    const workerName = worker
      ? getWorkerPersonName(worker)
      : quickCreateTarget.workerName;

    const slotDate = getBoardDateIso(weekStartIso, quickCreateTarget.dateKey);
    const isSchool = category === "SCHOOL";
    const isOff = category === "OFF";
    const isDisciplineIssue = category === "DISCIPLINE_ISSUE";
    const isStandby = category === "STANDBY";

    const effectiveLocationId = isSchool
      ? "SCHOOL"
      : isOff
        ? "OFF"
        : isDisciplineIssue
          ? "DISCIPLINE_ISSUE"
          : isStandby
            ? "IHM_STANDBY"
            : locationId;

    const outlet =
      state.outlets.find((item) => {
        const record = item as unknown as Record<string, unknown>;
        const id = getString(record["id"]).trim();
        const name = getString(record["name"]).trim();

        return id === effectiveLocationId || name === effectiveLocationId;
      }) ?? null;

    const outletRecord = outlet as unknown as Record<string, unknown> | null;

    try {
      setQuickCreateSaving(true);

      if (onQuickAddRuntime) {
        const runtimeResult = await onQuickAddRuntime({
          workerId: quickCreateTarget.workerId,
          workerName,
          date: slotDate,
          category,
          outletId: outletRecord
            ? getString(outletRecord["id"])
            : effectiveLocationId,
          outletName: outletRecord
            ? getString(outletRecord["name"])
            : effectiveLocationId,
          start: startTime,
          end: endTime,
          remarks: remarks || undefined,
        });

        if (!runtimeResult.ok) {
          setQuickAddError(
            runtimeResult.reason ||
            t("scheduler.quickAdd.validationSaveFailed"),
          );
          return;
        }
      } else {
        const result = await quickAddSchedulerApi({
          tenant_id:
            getString(
              (state as unknown as Record<string, unknown>)["tenant_id"],
            ) || "infinix",
          date: slotDate,
          worker_id: quickCreateTarget.workerId,
          worker_name: workerName,
          worker_label: `${quickCreateTarget.workerId} — ${workerName}`,
          worker_phone: "",
          mode,
          category,
          outlet_id: outletRecord
            ? getString(outletRecord["id"])
            : effectiveLocationId,
          outlet_name: outletRecord
            ? getString(outletRecord["name"])
            : effectiveLocationId,
          start: startTime,
          end: endTime,
          remarks: remarks || undefined,
        });

        if (!result.ok || !result.item) {
          setQuickAddError(
            typeof result.reason === "string" && result.reason.trim()
              ? result.reason
              : t("scheduler.quickAdd.validationSaveFailed"),
          );
          return;
        }

        const normalizedBoardStatus =
          result.item.status === "discipline_issue"
            ? "ASSIGNED"
            : result.item.status.toUpperCase();

        const resultRecord = result.item as unknown as Record<string, unknown>;

        const rowIdentity =
          getString(resultRecord["sk"]).trim() ||
          getString(resultRecord["source_sk"]).trim() ||
          result.item.id;

        const newSlot = {
          id: rowIdentity,
          sk: result.item.sk,
          source_sk: result.item.source_sk,
          slot_id: result.item.slot_id,
          date: result.item.date,
          dow: result.item.dow as DayOfWeek,
          start: startTime,
          end: endTime,
          shift: result.item.shift || category,
          category: result.item.category || category,
          status: category === "SCHOOL" ? "SCHOOL" : normalizedBoardStatus,
          outlet_id: result.item.outlet_id || effectiveLocationId,
          outlet_name: result.item.outlet_name || effectiveLocationId,
          assigned_worker_id: result.item.worker_id,
          assigned_worker_name: result.item.worker_name,
          assigned_worker_label: result.item.worker_label,
          remarks: result.item.remarks ?? "",
          source: result.item.source ?? "QUICK_ADD",
        } as unknown as JobSlot;

        onInjectQuickCreatedSlot(newSlot);
      }

      setQuickCreateOpen(false);
      setQuickCreateTarget(null);
      setQuickCreateDraft(createEmptyQuickCreateDraft());
      setQuickAddOutletQuery("");
      setQuickAddError("");
      setQuickAddFieldErrors({});
    } catch (error) {
      console.error("[scheduler][quick-add] request error", error);
      setQuickAddError(t("scheduler.quickAdd.validationSaveFailed"));
    } finally {
      setQuickCreateSaving(false);
    }
  }

  const quickCreateDateIso = quickCreateTarget
    ? getBoardDateIso(weekStartIso, quickCreateTarget.dateKey)
    : "";

  const quickAddEndTimeOptions = useMemo(() => {
    return getEndTimeOptionsAfter(quickCreateDraft.startTime);
  }, [quickCreateDraft.startTime]);

  const quickCreateOutletOptions = useMemo(() => {
    const specialOptions = [
      { id: "OFF", name: t("scheduler.quickAddSpecialOff") },
      {
        id: "DISCIPLINE_ISSUE",
        name: t("scheduler.quickAddSpecialDisciplineIssue"),
      },
    ];

    const outletOptions = state.outlets.map((item) => {
      const record = item as unknown as Record<string, unknown>;
      return {
        id: getString(record["id"]).trim(),
        name: getString(record["name"]).trim(),
      };
    });

    return [...specialOptions, ...outletOptions].filter(
      (item, index, array) =>
        !!item.id &&
        array.findIndex((candidate) => candidate.id === item.id) === index,
    );
  }, [state.outlets, t]);

  const filteredOutletOptions = useMemo(() => {
    const keyword = quickAddOutletQuery.trim().toLowerCase();
    if (!keyword) return quickCreateOutletOptions;

    return quickCreateOutletOptions.filter((item) => {
      const text = `${item.id} ${item.name}`.toLowerCase();
      return text.includes(keyword);
    });
  }, [quickCreateOutletOptions, quickAddOutletQuery]);

  const workerOptions = useMemo<SchedulerQuickAddWorkerOption[]>(
    () =>
      state.workers.map((worker) => ({
        id: worker.id,
        name: getWorkerPersonName(worker),
        label: getWorkerDisplayLabel(worker),
        workerType: normalizeWorkerType(getWorkerType(worker)),
      })),
    [state.workers],
  );

  function normalizePreviewDispatchItems(
    value: unknown,
  ): FrontendDispatchItem[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((item): item is FrontendDispatchItem => {
      if (!item || typeof item !== "object") {
        return false;
      }

      const record = item as Record<string, unknown>;

      return (
        typeof record["slot_id"] === "string" &&
        typeof record["worker_id"] === "string" &&
        typeof record["raw_dispatch_status"] === "string" &&
        Array.isArray(record["allowed_actions"])
      );
    });
  }

  async function handleOpenWorkerNotifyModal(input: {
    worker: SchedulerState["workers"][number];
    workerAssignedSlots: JobSlot[];
    isResend?: boolean;
  }) {
    const { worker, workerAssignedSlots, isResend = false } = input;

    const weeklyVisibleSlots = workerAssignedSlots.filter(Boolean);

    const notifySummary = buildWorkerWeekNotifySummary(weeklyVisibleSlots);

    const eligibleSendableSlots = notifySummary.sendableSlots;

    if (!weeklyVisibleSlots.length) return;

    const firstSlot = eligibleSendableSlots[0] ?? weeklyVisibleSlots[0];
    const firstRecord = firstSlot as unknown as Record<string, unknown>;
    const workerRecord = worker as unknown as Record<string, unknown>;

    let previewItems: FrontendDispatchItem[] = [];
    let skippedItems: FrontendDispatchItem[] = [];

    if (onPreviewNotifySlot) {
      try {
        const previewResult = await onPreviewNotifySlot(firstSlot.id);

        previewItems = normalizePreviewDispatchItems(
          previewResult.preview_items ?? previewResult.items,
        );

        skippedItems = normalizePreviewDispatchItems(
          previewResult.skipped_items,
        );
      } catch (error) {
        console.error("[single_notify][preview_failed]", error);
      }
    }

    const extractNameFromLabel = (label?: string) => {
      if (!label) return "";
      const parts = label.split("—");
      return parts.length > 1 ? parts[1].trim() : label;
    };

    const nextConfirmWorkerNotify = {
      workerId: worker.id,

      // ✅ FIX 1: workerName ONLY from worker (source of truth)
      workerName:
        getString(workerRecord["name"]) ||
        getString(workerRecord["worker_name"]) ||
        extractNameFromLabel(getString(firstRecord["assigned_worker_label"])) ||
        getWorkerDisplayLabel(worker),

      // ✅ FIX 2: phone ONLY from worker
      phone:
        getString(workerRecord["phone"]) ||
        getString(workerRecord["worker_phone"]) ||
        getString(workerRecord["phone_number"]) ||
        "",

      // ✅ FIX 3: workerType 显式带下去（给 modal 用）
      workerType:
        getString(workerRecord["type"]) ||
        getString(workerRecord["employment_type"]) ||
        "",

      slots: workerAssignedSlots,
      sendableSlots: eligibleSendableSlots,
      weeklyVisibleSlots,
      previewItems,
      skippedItems,
      isResend: isResend || notifySummary.isResend,
    };

    setConfirmWorkerNotify(nextConfirmWorkerNotify);
  }

  async function handleNotifySlot(
    slotId: string,
    options?: { phoneOverride?: string },
  ): Promise<{ ok: boolean; reason?: string }> {
    const slot = slotById.get(slotId) ?? null;

    if (!slot) {
      return {
        ok: false,
        reason: "Slot not found",
      };
    }

    const dispatchView = getSlotDispatchViewFromBoard(slot);
    if (!dispatchView.allowed_actions.includes("notify")) {
      return {
        ok: false,
        reason: dispatchView.blocked_reason || "Notify unavailable",
      };
    }

    return await onNotifySlot(slotId, options);
  }

  async function handleRespondWorkerSlotsGuarded(
    slotIds: string[],
    action: "accepted" | "rejected",
  ): Promise<{ ok: boolean; reason?: string }> {
    const normalizedSlotIds = Array.from(
      new Set(slotIds.map((id) => id.trim()).filter(Boolean)),
    );

    if (!normalizedSlotIds.length) {
      return { ok: false, reason: "No slot ids provided" };
    }

    for (const slotId of normalizedSlotIds) {
      const slot = slotById.get(slotId);
      if (!slot) {
        return { ok: false, reason: "Slot not found" };
      }

      const dispatchView = getSlotDispatchViewFromBoard(slot);
      const canProceed =
        action === "accepted"
          ? dispatchView.allowed_actions.includes("accept")
          : dispatchView.allowed_actions.includes("reject");

      if (!canProceed) {
        return {
          ok: false,
          reason: dispatchView.blocked_reason || "Action unavailable",
        };
      }
    }

    setRespondingSlotIds((current) => {
      const next = new Set(current);
      for (const slotId of normalizedSlotIds) {
        next.add(slotId);
      }
      return Array.from(next);
    });

    try {
      return await onRespondWorkerSlots(normalizedSlotIds, action);
    } finally {
      setRespondingSlotIds((current) =>
        current.filter((id) => !normalizedSlotIds.includes(id)),
      );
    }
  }

  const [selectedMoveSlot, setSelectedMoveSlot] = useState<JobSlot | null>(
    null,
  );

  function handleStartMoveFromSlot(slot: JobSlot) {
    const moveSlotId = getRuntimeMoveSlotId(slot);

    if (!moveSlotId) {
      return;
    }

    setSelectedMoveSlot(slot);

    setPickerSlotId(null);
    setOpenShiftAssignSlotId(null);
    setCellAssignTarget(null);
  }

  function handleCancelMove() {
    setSelectedMoveSlot(null);
  }

  async function handleMoveHere(targetWorkerId: string, targetDate: string) {
    if (!selectedMoveSlot) return;

    try {
      await Promise.resolve(
        onBoardMoveOrSwap(selectedMoveSlot, targetWorkerId, targetDate),
      );
    } finally {
      setSelectedMoveSlot(null);
    }
  }

  const assignedBoardContent = (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden h-full rounded-[22px] border border-slate-200/70 dark:border-slate-800/80 bg-white/92 dark:bg-slate-950/90 shadow-[0_12px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm">
      {selectedMoveSlot ? (
        <div className="shrink-0 border-b border-blue-200 bg-blue-50 px-4 py-2 text-xs text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 truncate">
              Moving shift:{" "}
              <span className="font-semibold">
                {getOutletLabel(selectedMoveSlot)}
              </span>{" "}
              •{" "}
              {getString(
                (selectedMoveSlot as unknown as Record<string, unknown>)[
                "start"
                ],
              )}
              -
              {getString(
                (selectedMoveSlot as unknown as Record<string, unknown>)["end"],
              )}
            </div>

            <button
              type="button"
              onClick={handleCancelMove}
              className="shrink-0 rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-slate-950 dark:text-blue-300 dark:hover:bg-blue-950/40"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {autoAssignUndoVisible && autoAssignFeedbackMessage ? (
        <div
          className={[
            "shrink-0 border-b px-4 py-2 text-xs",
            autoAssignFeedbackTone === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : autoAssignFeedbackTone === "warning"
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700",
          ].join(" ")}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 truncate">{autoAssignFeedbackMessage}</div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void onUndoLastAutoAssign?.();
                }}
                disabled={autoAssignUndoLoading}
                className="rounded-full border px-2.5 py-1 text-[11px] font-semibold"
              >
                {autoAssignUndoLoading
                  ? t("scheduler.autoAssign.undoLoading")
                  : t("scheduler.autoAssign.undo")}
              </button>

              <button
                type="button"
                onClick={() => {
                  onDismissAutoAssignFeedback?.();
                }}
                className="rounded-full border px-2 py-1 text-[11px]"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {viewportWorkers.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {t("scheduler.boardUI.empty.noWorkers")}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t("scheduler.filters.searchWorker")}
          </div>
        </div>
      ) : (
        <>
          <div
            ref={boardScrollRef}
            className="flex-1 min-h-0 overflow-auto scroll-smooth h-full"
          >
            <div
              className="min-w-[1180px] grid bg-slate-50/30 dark:bg-slate-900/10"
              style={{
                gridTemplateColumns: `240px repeat(${days.length}, minmax(140px, 1fr))`,
              }}
            >
              <div className="sticky left-0 top-0 z-[90] bg-white dark:bg-slate-950 border-b border-r border-slate-200 dark:border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 shadow-sm">
                {t("scheduler.boardUI.worker")}
              </div>

              {days.map((day) => {
                const isActiveDay = effectiveHighlightedDayKey === day.key;
                const isExternalFocusedDay = highlightedDayKey === day.key;
                const weekStartRaw = getString(
                  (state.week as unknown as Record<string, unknown>)[
                  "week_start"
                  ],
                );
                const isTodayColumn = isTodayBoardDay(day, weekStartRaw);

                return (
                  <div
                    key={day.key}
                    ref={registerDayHeaderRef(day.key)}
                    data-day-key={day.key}
                    onMouseEnter={() => setHoverDayKey(day.key)}
                    onMouseLeave={() =>
                      setHoverDayKey((current) =>
                        current === day.key ? null : current,
                      )
                    }
                    onClick={() => {
                      setActiveDayKey((current) =>
                        current === day.key ? null : day.key,
                      );
                    }}
                    className={[
                      "sticky top-0 z-[80] border-b border-r border-slate-200 dark:border-slate-800 px-2 py-1.5 text-center backdrop-blur-md shadow-sm transition-all duration-200 cursor-pointer select-none",
                      "bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900/70",
                      isTodayColumn
                        ? "bg-blue-50/80 dark:bg-blue-950/20 ring-1 ring-inset ring-blue-200 dark:ring-blue-900/40 shadow-[inset_0_-2px_0_rgba(59,130,246,0.25)]"
                        : "",
                      isExternalFocusedDay
                        ? "bg-amber-100 dark:bg-amber-950/30 ring-1 ring-amber-300/70 dark:ring-amber-700/40"
                        : isActiveDay
                          ? "bg-amber-50 dark:bg-amber-950/15 ring-1 ring-amber-200 dark:ring-amber-800/30"
                          : "",
                    ].join(" ")}
                  >
                    <div
                      className={[
                        "text-sm font-semibold transition-colors",
                        isExternalFocusedDay
                          ? "text-amber-800 dark:text-amber-200"
                          : isTodayColumn
                            ? "text-blue-700 dark:text-blue-300"
                            : isActiveDay
                              ? "text-amber-700 dark:text-amber-300"
                              : "text-slate-800 dark:text-slate-100",
                      ].join(" ")}
                    >
                      {day.label}
                    </div>

                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {day.dateLabel || "—"}
                    </div>
                  </div>
                );
              })}

              {viewportWorkers.map((worker) => (
                <WorkerRow key={worker.id}>
                  <div className="sticky left-0 z-[70] flex min-h-full flex-col bg-white dark:bg-slate-950 border-b border-r border-slate-200 dark:border-slate-800 px-3 py-2 shadow-sm">
                    {(() => {
                      const workerAssignedSlots =
                        assignedSlotsByWorker.get(getWorkerKey(worker.id)) ??
                        [];

                      const workerNotifySummary =
                        buildWorkerWeekNotifySummary(workerAssignedSlots);

                      const workerNotifySummaryState =
                        getWorkerNotifySummaryState(workerAssignedSlots);

                      const workerNotifyIsResend =
                        workerNotifySummaryState === "sendable" &&
                        workerNotifySummary.isResend;

                      const workerNotifyCopy = getWorkerNotifySummaryCopy(
                        t,
                        workerNotifySummaryState,
                        {
                          isResend: workerNotifyIsResend,
                        },
                      );

                      const workerNotifyGuard = {
                        disabled: workerAssignedSlots.length === 0,
                        reason:
                          workerAssignedSlots.length === 0
                            ? workerNotifyCopy.helperText
                            : "",
                      };

                      return (
                        <>
                          <div className="min-w-0">
                            <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                              <div className="min-w-0 truncate text-[12px] font-bold tracking-[-0.01em] text-slate-900 dark:text-slate-100 leading-4">
                                {getWorkerPersonName(worker) ||
                                  getWorkerDisplayLabel(worker)}
                              </div>

                              <div className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {formatHoursLabel(
                                  workerHoursMap.get(getWorkerKey(worker.id)) ??
                                  0,
                                )}{" "}
                                {t("scheduler.boardUI.assigned").toLowerCase()}
                              </div>
                            </div>

                            <div className="mt-1 truncate text-[10px] text-slate-500 dark:text-slate-400 leading-4">
                              {getWorkerDisplayLabel(worker)}
                            </div>
                          </div>

                          <div className="mt-auto flex items-center gap-2 pt-2">
                            <button
                              type="button"
                              onClick={() => {
                                void handleOpenWorkerNotifyModal({
                                  worker,
                                  workerAssignedSlots,
                                  isResend: workerNotifyIsResend,
                                });
                              }}
                              disabled={workerNotifyGuard.disabled}
                              className={[
                                "inline-flex h-7 w-7 items-center justify-center rounded-md transition-all duration-150",
                                workerNotifyGuard.disabled
                                  ? workerNotifySummaryState === "accepted"
                                    ? "text-emerald-600 bg-emerald-50"
                                    : workerNotifySummaryState === "pending"
                                      ? "text-amber-600 bg-amber-50"
                                      : "text-slate-400 bg-slate-100"
                                  : "text-emerald-600 hover:bg-emerald-50 hover:-translate-y-0.5",
                              ].join(" ")}
                              title={
                                workerNotifyGuard.disabled
                                  ? workerNotifyGuard.reason
                                  : workerNotifyCopy.buttonLabel
                              }
                              aria-label={
                                workerNotifyGuard.disabled
                                  ? workerNotifyGuard.reason
                                  : workerNotifyCopy.buttonLabel
                              }
                            >
                              <Send className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                void handleCaptureWorkerSchedule(
                                  getWorkerKey(worker.id),
                                );
                              }}
                              disabled={isWorkerCapturing(
                                getWorkerKey(worker.id),
                              )}
                              className={[
                                "inline-flex h-7 w-7 items-center justify-center rounded-md transition-all duration-150",
                                isWorkerCapturing(getWorkerKey(worker.id))
                                  ? "text-slate-400 bg-slate-100"
                                  : "text-purple-600 hover:bg-purple-50 hover:-translate-y-0.5",
                              ].join(" ")}
                              title="Capture weekly schedule"
                              aria-label="Capture weekly schedule"
                            >
                              {isWorkerCaptured(getWorkerKey(worker.id)) ? (
                                <Check className="h-4 w-4" />
                              ) : (
                                <Camera className="h-4 w-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => onCopyPreviousWeek(worker)}
                              disabled={
                                copyingWorkerId === worker.id || bulkCopying
                              }
                              className={[
                                "inline-flex h-7 w-7 items-center justify-center rounded-md transition-all duration-150",
                                copyingWorkerId === worker.id || bulkCopying
                                  ? "text-slate-400 bg-slate-100"
                                  : "text-blue-600 hover:bg-blue-50 hover:-translate-y-0.5",
                              ].join(" ")}
                              title={
                                copyingWorkerId === worker.id
                                  ? t("scheduler.copyPrevWeekLoading")
                                  : t("scheduler.copyPrevWeek")
                              }
                              aria-label={
                                copyingWorkerId === worker.id
                                  ? t("scheduler.copyPrevWeekLoading")
                                  : t("scheduler.copyPrevWeek")
                              }
                            >
                              <span className="text-[13px]">
                                {copyingWorkerId === worker.id ? "⏳" : "📋"}
                              </span>
                            </button>

                            {workerNotifyGuard.reason ? (
                              <span
                                className={[
                                  "min-w-0 truncate text-[10px] font-medium",
                                  workerNotifySummaryState === "accepted"
                                    ? "text-emerald-700 dark:text-emerald-300"
                                    : workerNotifySummaryState === "pending"
                                      ? "text-amber-700 dark:text-amber-300"
                                      : "text-slate-500 dark:text-slate-400",
                                ].join(" ")}
                              >
                                {workerNotifyGuard.reason}
                              </span>
                            ) : null}
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {days.map((day) => {
                    const workerKey = getWorkerKey(worker.id);

                    const cellDayKey = /^\d+$/.test(day.key)
                      ? day.key
                      : getBoardDayKeyFromSlotDate(weekStartIso, day.key);

                    const cellDate = getBoardDateIso(weekStartIso, cellDayKey);

                    const cellSlots = cellDayKey
                      ? (assignedSlotsIndex.get(
                        `${workerKey}__${cellDayKey}`,
                      ) ?? [])
                      : [];
                    const totalHoursForDay = cellSlots.reduce(
                      (sum, slot) => sum + getSlotDurationHours(slot),
                      0,
                    );

                    const canDrop = false;
                    const isActiveDropCell = false;

                    const showInlineAdd = true;
                    const disableInlineAdd = false;

                    return (
                      <WeeklyBoardCell
                        onClickEmpty={() => {
                          if (selectedMoveSlot) {
                            handleMoveHere(worker.id, cellDate);
                            return;
                          }

                          openQuickCreate(worker, day.key);
                        }}
                        key={`${getWorkerKey(worker.id)}-${day.key}`}
                        workerId={worker.id}
                        dayKey={day.key}
                        canDrop={canDrop}
                        isDropHintVisible={isActiveDropCell}
                        isHighlightedDay={
                          effectiveHighlightedDayKey === day.key
                        }
                        showInlineAdd={showInlineAdd}
                        isDragActive={false}
                        disableInlineAdd={disableInlineAdd}
                        onInlineAdd={() => openQuickCreate(worker, day.key)}
                      >
                        <div className="mb-[2px] flex items-center justify-between gap-2">
                          <div
                            className={[
                              "inline-flex items-center rounded-full px-2 py-[2px] text-[10px] font-semibold",
                              totalHoursForDay <= 0
                                ? "bg-slate-100 text-slate-500 shadow-[0_0_0_1px_rgba(148,163,184,0.18)]"
                                : totalHoursForDay >= 10
                                  ? "bg-rose-100 text-rose-700 shadow-[0_0_0_1px_rgba(244,63,94,0.18)]"
                                  : totalHoursForDay >= 8
                                    ? "bg-amber-100 text-amber-700 shadow-[0_0_0_1px_rgba(245,158,11,0.18)]"
                                    : "bg-emerald-50 text-emerald-700 shadow-[0_0_0_1px_rgba(16,185,129,0.16)]",
                            ].join(" ")}
                            title={`${formatHoursLabel(totalHoursForDay)}`}
                          >
                            {formatHoursLabel(totalHoursForDay)}
                          </div>

                          <button
                            type="button"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();

                              if (selectedMoveSlot) {
                                handleMoveHere(worker.id, cellDate);
                                return;
                              }

                              openQuickCreate(worker, day.key);
                            }}
                            disabled={disableInlineAdd}
                            className={[
                              "group inline-flex h-6 items-center justify-center rounded-[6px] px-2 text-[10px] font-semibold shadow-sm transition-all duration-150",
                              selectedMoveSlot
                                ? "border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100"
                                : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                            ].join(" ")}
                            title={
                              selectedMoveSlot
                                ? t("scheduler.boardUI.moveHere")
                                : t("scheduler.boardUI.addShift")
                            }
                            aria-label={
                              selectedMoveSlot
                                ? t("scheduler.boardUI.moveHere")
                                : t("scheduler.boardUI.addShift")
                            }
                          >
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center leading-none">
                              {selectedMoveSlot ? "➘" : "+"}
                            </span>

                            <span className="ml-0 max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-150 group-hover:max-w-[90px] group-hover:opacity-100">
                              {selectedMoveSlot
                                ? t("scheduler.boardUI.moveHere")
                                : t("scheduler.boardUI.addShift")}
                            </span>
                          </button>
                        </div>
                        {cellSlots.length ? (
                          <div className="flex flex-col gap-1.5">
                            {cellSlots.map((slot, index) => {
                              const dispatchView =
                                getSlotDispatchViewFromBoard(slot);
                              return (
                                <WeeklyBoardAssignmentCard
                                  showRemarks={showRemarks}
                                  key={getRenderRowKey(slot, index)}
                                  dispatchView={dispatchView}
                                  attemptCount={dispatchView.attempt_count}
                                  latestAttemptNo={
                                    dispatchView.latest_attempt_no
                                  }
                                  slot={slot}
                                  onMove={() => handleStartMoveFromSlot(slot)}
                                  onEdit={() => setPickerSlotId(slot.id)}
                                  onDelete={() => {
                                    void onDeleteSlot(slot);
                                  }}
                                  onInlineAdd={() =>
                                    openQuickCreate(worker, day.key)
                                  }
                                  onNotify={() => {
                                    void handleNotifySlot(slot.id);
                                  }}
                                  deleting={isSlotDeleting(
                                    slot,
                                    deletingSlotIds,
                                  )}
                                  notifying={
                                    notifyingSlotIds.includes(slot.id) ||
                                    respondingSlotIds.includes(slot.id)
                                  }
                                />
                              );
                            })}
                          </div>
                        ) : null}
                      </WeeklyBoardCell>
                    );
                  })}
                </WorkerRow>
              ))}
            </div>
          </div>

          <div className="shrink-0 flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t("scheduler.boardUI.showingWorkersTotal")
                .replace("{{shown}}", String(viewportWorkers.length))
                .replace("{{total}}", String(state.workers.length))}
            </div>

            {hasMoreWorkers ? (
              <div className="text-xs text-slate-400 dark:text-slate-500">
                {t("scheduler.boardUI.assigned")}
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );

  const boardBody = (
    <>
      {!openShiftsPortalTargetId && (
        <div className="mb-3 flex flex-1 min-h-0 flex-col border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/30 p-3">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
            {t("scheduler.boardUI.openShifts")}
          </div>
          {openShiftsPanelContent}
        </div>
      )}

      {showAssignedBoard ? assignedBoardContent : null}

      <SchedulerDrawer
        open={!!pickerSlot}
        title={t("scheduler.shiftAction.title")}
        closeLabel={t("scheduler.shiftAction.close")}
        actions={
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label={t("scheduler.shiftAction.expand")}
            title={t("scheduler.shiftAction.expand")}
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        }
        subtitle={
          pickerSlot
            ? (() => {
              const view = getSlotDispatchViewFromBoard(pickerSlot);
              const base = getDispatchDrawerSubtitle(view.display_state);

              if (view.attempt_count && view.latest_attempt_no) {
                return `${base} • ${t("scheduler.shiftAction.attemptOf", {
                  current: view.latest_attempt_no,
                  total: view.attempt_count,
                })}`;
              }

              return base;
            })()
            : t("scheduler.shiftAction.subtitle")
        }
        onClose={() => {
          if (pickerSlot && respondingSlotIds.includes(pickerSlot.id)) {
            return;
          }
          setPickerSlotId(null);
        }}
      >
        {pickerSlot ? (
          <WorkerPicker
            t={t}
            showBulkTip={false}
            currentWorker={pickerCurrentWorker}
            mode="replace"
            slot={pickerSlot}
            workers={state.workers}
            outlets={state.outlets}
            policy={effectivePolicy}
            slots={state.slots}
            dispatch={pickerDispatch}
            notifyLoading={
              notifyingSlotIds.includes(pickerSlot.id) ||
              respondingSlotIds.includes(pickerSlot.id)
            }
            onNotifyCurrentAssignment={() => handleNotifySlot(pickerSlot.id)}
            onRespondWorkerSlots={handleRespondWorkerSlotsGuarded}
            onAssign={(workerId, validation) => {
              const applied = handleGovernedManualAssign({
                slotId: pickerSlot.id,
                workerId: workerId ?? null,
                validation,
                source: "replace_drawer",
              });

              if (applied) {
                setPickerSlotId(null);
              }
            }}
            onUnassign={() => {
              onManualAssign(pickerSlot.id, null);
              setPickerSlotId(null);
            }}
          />
        ) : null}
      </SchedulerDrawer>

      {/* <SchedulerDrawer
        open={!!cellAssignTarget && !!cellAssignWorker}
        title={t("scheduler.boardUI.drawerTitle")}
        subtitle={
          cellAssignWorker && cellAssignTarget
            ? `${getWorkerLabel(cellAssignWorker)} • ${dayLabelMap.get(cellAssignTarget.dayKey) ||
            cellAssignTarget.dayKey
            }`
            : t("scheduler.boardUI.drawerSubtitle")
        }
        onClose={() => setCellAssignTarget(null)}
      >
        {cellAssignTarget && cellAssignWorker ? (
          <SchedulerAssignOpenShiftContent
            worker={cellAssignWorker}
            dayKey={cellAssignTarget.dayKey}
            dayLabel={
              dayLabelMap.get(cellAssignTarget.dayKey) ||
              cellAssignTarget.dayKey
            }
            items={cellAssignEligibleItems}
            onAssign={(slotId) => {
              const applied = handleGovernedOpenShiftAssign({
                slotId,
                workerId: cellAssignTarget.workerId,
                source: "assign_open_shift_drawer",
              });

              if (applied) {
                setCellAssignTarget(null);
              }
            }}
          />
        ) : null}
      </SchedulerDrawer> */}
      <SchedulerDrawer
        open={!!openShiftAssignSlot}
        title={t("scheduler.boardUI.drawerTitle")}
        subtitle={t("scheduler.boardUI.drawerSubtitle")}
        closeLabel={t("scheduler.shiftAction.close")}
        onClose={() => setOpenShiftAssignSlotId(null)}
      >
        {openShiftAssignSlot ? (
          <WorkerPicker
            t={t}
            showBulkTip={false}
            currentWorker={null}
            mode="assign"
            slot={openShiftAssignSlot}
            workers={state.workers}
            outlets={state.outlets}
            policy={effectivePolicy}
            slots={state.slots}
            dispatch={null}
            notifyLoading={false}
            onAssign={(workerId, validation) => {
              const applied = handleGovernedOpenShiftAssign({
                slotId: openShiftAssignSlot.id,
                workerId,
                source: "assign_open_shift_drawer",
              });

              if (applied) {
                setOpenShiftAssignSlotId(null);
              }
            }}
            onUnassign={() => {
              setOpenShiftAssignSlotId(null);
            }}
          />
        ) : null}
      </SchedulerDrawer>

      <ConfirmModal
        open={confirmState.open}
        title={t("scheduler.conflicts")}
        description={
          confirmState.payload ? (
            <div>
              <div className="mb-2 inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {t("scheduler.conflicts")}
              </div>

              {confirmState.payload.validation.bestMatchWorkerId ? (
                <div className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                  {t("scheduler.boardUI.worker")}:{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {confirmState.payload.validation.bestMatchWorkerId}
                  </span>
                </div>
              ) : null}

              <div className="mb-2 text-sm text-slate-700 dark:text-slate-200">
                {confirmState.payload.validation.summary}
              </div>

              {confirmState.payload.validation.reasons?.length ? (
                <ul className="ml-4 list-disc text-xs text-slate-600 dark:text-slate-300">
                  {confirmState.payload.validation.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null
        }
        confirmText={t("common.confirm")}
        cancelText={t("common.cancel")}
        variant="danger"
        onConfirm={handleConfirmOverride}
        onCancel={handleCancelOverride}
      />

      {openShiftsPortalTargetId
        ? (() => {
          const el =
            typeof document !== "undefined"
              ? document.getElementById(openShiftsPortalTargetId)
              : null;

          return el ? createPortal(openShiftsPanelContent, el) : null;
        })()
        : null}

      <SchedulerQuickAddModal
        key={`${quickCreateTarget?.workerId || "no-worker"}-${quickCreateDateIso || "no-date"
          }`}
        open={quickCreateOpen}
        onClose={() => {
          setQuickCreateOpen(false);
          setQuickCreateTarget(null);
          setQuickCreateDraft(createEmptyQuickCreateDraft());
          setQuickAddOutletQuery("");
          setQuickAddError("");
          setQuickAddFieldErrors({});
        }}
        onSave={handleQuickCreateSave}
        saving={quickCreateSaving}
        draft={quickCreateDraft}
        setDraft={setQuickCreateDraft}
        outletQuery={quickAddOutletQuery}
        setOutletQuery={(value) => {
          setQuickAddOutletQuery(value);
          setQuickAddError("");
          setQuickAddFieldErrors((current) => ({
            ...current,
            outlet: undefined,
          }));
        }}
        filteredOutletOptions={filteredOutletOptions}
        allOutletOptions={quickCreateOutletOptions}
        startOptions={QUICK_ADD_TIME_OPTIONS}
        endOptions={quickAddEndTimeOptions}
        applyDuration={(durationHours) => {
          if (!quickCreateDraft.startTime) {
            setQuickAddError(t("scheduler.quickAdd.validationStartRequired"));
            return;
          }

          const suggestedEndTime = addHoursToTimeOption(
            quickCreateDraft.startTime,
            durationHours,
          );

          if (!suggestedEndTime) {
            setQuickAddError(t("scheduler.quickAdd.validationEndRequired"));
            return;
          }

          setQuickAddError("");
          setQuickAddFieldErrors((current) => ({
            ...current,
            end: undefined,
          }));

          setQuickCreateDraft((current) => ({
            ...current,
            endTime: suggestedEndTime,
          }));
        }}
        error={quickAddError}
        fieldErrors={quickAddFieldErrors}
        payRateOptions={payRateOptions}
        remarkOptions={remarkOptions}
        workerOptions={workerOptions}
        selectedWorkerId={quickCreateTarget?.workerId || ""}
        selectedWorkerName={quickCreateTarget?.workerName || ""}
        onWorkerChange={handleQuickCreateWorkerChange}

        workerLabel={quickCreateTarget?.workerName || ""}
        workerId={quickCreateTarget?.workerId || ""}
        dateLabel={quickCreateDateIso || ""}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-10000px] top-0 opacity-100"
      >
        {viewportWorkers.map((worker) => {
          const workerKey = getWorkerKey(worker.id);
          const snapshotRow = workerSnapshotRows.get(workerKey);

          if (!snapshotRow) return null;

          return (
            <div
              key={`plan-snapshot-${workerKey}`}
              ref={registerSnapshotRef(workerKey)}
            >
              <WorkerWeekSnapshot row={snapshotRow} startDate={weekStartIso} />
            </div>
          );
        })}
      </div>

      <SchedulerSingleNotifyConfirmModal
        open={!!confirmWorkerNotify}
        submitting={confirmWorkerNotifySubmitting}
        onClose={() => {
          if (confirmWorkerNotifySubmitting) return;
          setConfirmWorkerNotify(null);
        }}
        onConfirm={async (
          phoneOverride?: string,
          selectedSlots?: JobSlot[],
        ) => {
          if (confirmWorkerNotifySubmitting) return;
          if (!confirmWorkerNotify?.sendableSlots.length) return;

          setConfirmWorkerNotifySubmitting(true);

          try {
            const normalizedPhoneOverride =
              typeof phoneOverride === "string" ? phoneOverride.trim() : "";

            const nextPhone =
              normalizedPhoneOverride || confirmWorkerNotify.phone || "";

            setConfirmWorkerNotify((current) =>
              current
                ? {
                  ...current,
                  phone: nextPhone,
                  phoneOverride: normalizedPhoneOverride || undefined,
                  selectedSlots,
                }
                : current,
            );

            const runtimeNotifySlots = selectedSlots?.length
              ? selectedSlots
              : confirmWorkerNotify.sendableSlots;

            const slotIds = runtimeNotifySlots
              .map((slot) => slot.id)
              .filter(Boolean);

            if (!slotIds.length) return;

            const notifyResult = await onNotifyWorkerSlots(slotIds, {
              phoneOverride: normalizedPhoneOverride || undefined,
              mode: "worker_weekly",
              workerId: confirmWorkerNotify.workerId,
            });

            if (!notifyResult.ok) return;

            setConfirmWorkerNotify(null);
          } finally {
            setConfirmWorkerNotifySubmitting(false);
          }
        }}
        workerId={confirmWorkerNotify?.workerId || ""}
        workerName={confirmWorkerNotify?.workerName || ""}
        workerType={confirmWorkerNotify?.workerType || ""}
        phone={
          confirmWorkerNotify?.phoneOverride || confirmWorkerNotify?.phone || ""
        }
        slots={confirmWorkerNotify?.slots || []}
        sendableSlots={confirmWorkerNotify?.sendableSlots || []}
        previewItems={confirmWorkerNotify?.previewItems || []}
        skippedItems={confirmWorkerNotify?.skippedItems || []}
        isResend={confirmWorkerNotify?.isResend === true}
      />
    </>
  );

  return boardBody;
}
