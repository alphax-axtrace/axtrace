"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerWeeklyBoard.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-18
   - REFACTOR: split heavy weekly board grid into SchedulerWeeklyBoardGrid
   - IMPROVE: parent now paints shell / toolbar before mounting heavy board
   - IMPROVE: week switch now shows lightweight skeleton before grid mount
   - KEEP: existing board contract, quick add, copy, delete, notify, and drag flows
   - FIX: remove accidental old inline board-engine conflict block from incoming merge
   - FIX: restore clean boardUiReady and dndReady effects

   2026-04-30
    - ADD: onRefreshResults callback support after successful delete-slot action
    - FIX: trigger /results refresh after backend delete success
    - KEEP: hiddenDeletedSlotIds as temporary UX masking only
    - KEEP: quickCreatedSlots cleanup behavior unchanged
    - RESULT: delete slot updates UI immediately and stays consistent after refresh

    2026-05-08
    - ADD: onPreviewNotifySlot optional pass-through prop
    - ADD: FrontendDispatchPreview type support for preview relay
    - KEEP: SchedulerWeeklyBoard as shell/relay layer only
    - KEEP: existing notify, copy, delete, DnD, search, and board loading flows unchanged
    - RESULT: backend preview handler can flow from Workspace to SchedulerWeeklyBoardGrid without adding business logic here

    2026-05-24
    - ALIGN: ensure board dispatch mapping consumes runtime_state from overlay
    - KEEP: normalizeItemDisplayState as single source of display state truth
    - KEEP: allowed_actions and blocked_reason contract unchanged
    - RESULT: board-level display_state aligned with runtime overlay and dispatchClient
  
    2026-05-27
      - ADD: showFilters prop to SchedulerWeeklyBoard for Plan filter control
      - CHANGE: wrap Plan filter bar with animated container (ease-in-out, max-height transition)
      - FIX: separate filter animation container from copy/progress UI to prevent layout thrashing
      - UPDATE: increase max-height to stabilize animation and avoid clipping
      - KEEP: all scheduling logic, drag/drop, copy, undo, and notify flows unchanged
      - RESULT: Plan filter behavior now aligned with Runtime (QuickLoad) animation experience

    2026-06-02
      - Added local Plan Board filter state (planSelectedWorkerIds, planSelectedOutletIds, planShowAvailability).
      - Reused Runtime QuickLoadToolbar worker/outlet multi-select dropdowns in Plan Board.
      - Connected Plan toolbar selections to SchedulerWeeklyBoardGrid.
      - Removed dependency on legacy search-based worker filtering for multi-select support.
      - Added auto-dismiss behavior for board feedback messages (success = 5s, warning = 8s, error remains visible).
      - Added manual dismiss (×) action for copy, undo, delete, and board status notifications.
      - Improved feedback banner lifecycle management to prevent stale success/warning messages from remaining on screen indefinitely.
      - Preserved existing copy previous week, undo, delete slot, and refresh workflows without changing business logic.
    ====================================================================== */

import React, {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  DayOfWeek,
  JobSlot,
  SchedulerPolicy,
  SchedulerState,
} from "../types";
import { useI18n } from "@/i18n/LanguageProvider";
import { QuickLoadToolbar } from "../quickload/QuickLoadToolbar";
import {
  copyPreviousWeekSchedulerApi,
  deleteSlotSchedulerApi,
} from "../workspace/api/schedulerWorkspaceApi";

import {
  deleteShiftRuntimeAction,
} from "@/components/scheduler/shared/runtimeActions";
import {
  addDaysUtc,
  formatShortDateUtc,
  getString,
  getWorkerDisplayLabel,
  getWorkerPersonName,
  getWorkerType,
  parseIsoDateAsUtc,
  type WeeklyBoardDay,
} from "../workspace/utils/weeklyBoardHelpers";
import SchedulerWeeklyBoardGrid from "./SchedulerWeeklyBoardGrid";

import type { FrontendDispatchPreview } from "../workspace/dispatch/dispatchTypes";
import type { SchedulerBoardRow } from "@/components/scheduler/shared/boardProjection";

type FilterStatus = "all" | "assigned" | "open";
type DispatchOverlayByKey = Record<string, Partial<JobSlot>>;

function normalizeCopiedApiItemToBoardSlot(item: {
  id: string;
  slot_id: string;
  date: string;
  dow: number;
  start: string;
  end: string;
  shift: string;
  status: string;
  outlet_id: string;
  outlet_name: string;
  worker_id: string;
  worker_name: string;
  worker_label: string;
  remarks?: string;
  source?: string;
}): JobSlot {
  const normalizedBoardStatus =
    item.status === "discipline_issue" ? "ASSIGNED" : item.status.toUpperCase();

  return {
    id:
      getString((item as unknown as Record<string, unknown>)["source_sk"]) ||
      getString((item as unknown as Record<string, unknown>)["sk"]) ||
      item.id,
    slot_id: item.slot_id,
    date: item.date,
    dow: item.dow as DayOfWeek,
    start: item.start,
    end: item.end,
    shift: item.shift,
    status: normalizedBoardStatus,
    assigned_worker_id: item.worker_id,
    assigned_worker_name: item.worker_name,
    assigned_worker_label: item.worker_label,
    outlet_id: item.outlet_id,
    outlet_name: item.outlet_name,
    remarks: item.remarks ?? "",
    source: item.source ?? "COPY_WEEK",
  } as unknown as JobSlot;
}

function getTenantId(state: SchedulerState): string {
  return (
    getString((state as unknown as Record<string, unknown>)["tenant_id"]) ||
    "infinix"
  );
}

function buildBoardDispatchOverlayKeys(slot: JobSlot): string[] {
  const record = slot as unknown as Record<string, unknown>;
  const keys = new Set<string>();

  const date = (getString(record["date"]) || "").trim();
  const sourceSk = (getString(record["source_sk"]) || "").trim();
  const sk = (getString(record["sk"]) || "").trim();
  const id = (getString(record["id"]) || slot.id || "").trim();

  const slotId =
    (
      getString(record["slot_id"]) ||
      getString(record["slotId"]) ||
      getString(record["assignment_slot_id"]) ||
      getString(record["job_slot_id"]) ||
      ""
    ).trim();

  const workerId =
    (
      getString(record["worker_id"]) ||
      getString(record["assigned_worker_id"]) ||
      ""
    ).trim();

  const outletId =
    (
      getString(record["outlet_id"]) ||
      getString(record["restaurant_id"]) ||
      ""
    ).trim();

  const start =
    (
      getString(record["start"]) ||
      getString(record["start_time"]) ||
      ""
    ).trim();

  const end =
    (
      getString(record["end"]) ||
      getString(record["end_time"]) ||
      ""
    ).trim();

  if (sourceSk) keys.add(`source_sk:${sourceSk}`);
  if (sk) keys.add(`sk:${sk}`);
  if (id) keys.add(`id:${id}`);
  if (slotId) keys.add(`slot_id:${slotId}`);

  if (date && sourceSk) keys.add(`date_source_sk:${date}|${sourceSk}`);
  if (date && sk) keys.add(`date_sk:${date}|${sk}`);
  if (date && slotId) keys.add(`date_slot_id:${date}|${slotId}`);
  if (date && slotId && workerId) {
    keys.add(`date_slot_worker:${date}|${slotId}|${workerId}`);
  }

  if (workerId && date && outletId && start && end) {
    keys.add(`assignment:${workerId}|${date}|${outletId}|${start}|${end}`);
  }

  return Array.from(keys);
}

function applyDispatchOverlayToBoardSlot(
  slot: JobSlot,
  dispatchOverlayByKey: DispatchOverlayByKey
): JobSlot {
  for (const key of buildBoardDispatchOverlayKeys(slot)) {
    const overlay = dispatchOverlayByKey[key];

    if (overlay) {
      return {
        ...slot,
        ...overlay,
      } as JobSlot;
    }
  }

  return slot;
}

export default function SchedulerWeeklyBoard(props: {
  state: SchedulerState;
  dispatchOverlayByKey?: DispatchOverlayByKey;
  policy: SchedulerPolicy;
  onManualAssign: (slotId: string, workerId: string | null) => void;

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

  onBoardMoveOrSwap: (
    sourceSlot: JobSlot,
    targetWorkerId: string,
    targetDate: string
  ) => void | Promise<void>;
  onNotifySlot: (
    slotId: string,
    options?: { phoneOverride?: string }
  ) => Promise<{ ok: boolean; reason?: string }>;

  onPreviewNotifySlot?: (
    slotId: string,
    options?: { phoneOverride?: string }
  ) => Promise<FrontendDispatchPreview>;
  onNotifyWorkerSlots: (
    slotIds: string[],
    options?: { phoneOverride?: string }
  ) => Promise<{ ok: boolean; reason?: string }>;
  onRespondWorkerSlots: (
    slotIds: string[],
    action: "accepted" | "rejected"
  ) => Promise<{ ok: boolean; reason?: string }>;
  notifyingSlotIds: string[];
  openShiftsPortalTargetId?: string;
  boardWorkerSearch?: string;
  setBoardWorkerSearch?: (value: string) => void;
  selectedWorkerType: string;
  selectedZone: string;
  selectedOutlet: string;
  selectedStatus: FilterStatus;
  highlightedDayKey?: string | null;
  focusedSlotId?: string | null;
  onOpenShiftFocus?: (slotId: string, dayKey: string) => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
  onRefreshResults?: () => Promise<void>;
  onRuntimeRowsPatched?: (input: {
    workerId: string;
    date: string;
    rows: SchedulerBoardRow[];
  }) => void;
  showFilters?: boolean;
  autoAssignFeedbackMessage?: string;
  autoAssignFeedbackTone?: "success" | "warning" | "error";
  autoAssignUndoVisible?: boolean;
  autoAssignUndoLoading?: boolean;
  onUndoLastAutoAssign?: () => Promise<void>;
  onDismissAutoAssignFeedback?: () => void;
}) {
  const {
    state,
    dispatchOverlayByKey = {},
    policy,
    onManualAssign,
    onQuickAddRuntime,
    onBoardMoveOrSwap,
    onNotifySlot,
    onPreviewNotifySlot,
    onNotifyWorkerSlots,
    onRespondWorkerSlots,
    notifyingSlotIds,
    openShiftsPortalTargetId,
    boardWorkerSearch,
    setBoardWorkerSearch,
    selectedWorkerType,
    selectedZone,
    selectedOutlet,
    selectedStatus,
    highlightedDayKey = null,
    focusedSlotId = null,
    onOpenShiftFocus,
    startDate,
    endDate,
    onDateRangeChange,
    onRefreshResults,
    onRuntimeRowsPatched,
    showFilters = false,
    autoAssignFeedbackMessage = "",
    autoAssignFeedbackTone = "success",
    autoAssignUndoVisible = false,
    autoAssignUndoLoading = false,
    onUndoLastAutoAssign,
    onDismissAutoAssignFeedback,
  } = props;

  const displayState = useMemo<SchedulerState>(() => {
    return {
      ...state,
      slots: state.slots.map((slot) =>
        applyDispatchOverlayToBoardSlot(slot, dispatchOverlayByKey)
      ),
    };
  }, [state, dispatchOverlayByKey]);

  const { t } = useI18n();

  const deferredBoardWorkerSearch = useDeferredValue(boardWorkerSearch || "");

  const [quickCreatedSlots, setQuickCreatedSlots] = useState<JobSlot[]>([]);
  const [hiddenDeletedSlotIds, setHiddenDeletedSlotIds] = useState<string[]>([]);
  const [deletingSlotIds, setDeletingSlotIds] = useState<string[]>([]);

  useEffect(() => {
    if (!quickCreatedSlots.length || !state.slots.length) return;

    const liveKeys = new Set<string>();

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
        .forEach((value) => liveKeys.add(value));
    }

    setQuickCreatedSlots((current) =>
      current.filter((slot) => {
        const record = slot as unknown as Record<string, unknown>;

        const injectedKeys = [
          getString(record["slot_id"]),
          getString(record["sk"]),
          getString(record["source_sk"]),
          getString(record["id"]),
        ]
          .map((value) => value.trim())
          .filter(Boolean);

        return !injectedKeys.some((key) => liveKeys.has(key));
      })
    );
  }, [state.slots, quickCreatedSlots.length]);

  const [copyingWorkerId, setCopyingWorkerId] = useState<string | null>(null);
  const [workerCopyProgress, setWorkerCopyProgress] = useState<{
    workerId: string;
    workerLabel: string;
    current: number;
    total: number;
  } | null>(null);

  const [bulkCopying, setBulkCopying] = useState(false);
  const [bulkCopyProgress, setBulkCopyProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const [undoCopyLoading, setUndoCopyLoading] = useState(false);
  const [showRemarks, setShowRemarks] = useState(false);

  const [planSelectedWorkerIds, setPlanSelectedWorkerIds] = useState<string[]>([
    "all",
  ]);

  const [planSelectedOutletIds, setPlanSelectedOutletIds] = useState<string[]>([
    "all",
  ]);

  const [planShowAvailability, setPlanShowAvailability] = useState(false);

  const [undoProgress, setUndoProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const [lastCopiedSlotIds, setLastCopiedSlotIds] = useState<string[]>([]);
  const [copyWeekMessage, setCopyWeekMessage] = useState("");
  const [copyWeekMessageKind, setCopyWeekMessageKind] = useState<
    "copy" | "delete" | "undo" | "other"
  >("other");
  const [copyWeekMessageTone, setCopyWeekMessageTone] = useState<
    "success" | "warning" | "error"
  >("success");

  const [boardUiReady, setBoardUiReady] = useState(false);

  const boardScrollRef = useRef<HTMLDivElement | null>(null);

  const days = useMemo<WeeklyBoardDay[]>(() => {
    const fullWeek: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
    const weekStartRaw = getString(
      (state.week as unknown as Record<string, unknown>)["week_start"]
    );
    const weekStartDate = parseIsoDateAsUtc(weekStartRaw);

    return fullWeek.map((d) => {
      const headerLabel = [
        t("scheduler.days.mon"),
        t("scheduler.days.tue"),
        t("scheduler.days.wed"),
        t("scheduler.days.thu"),
        t("scheduler.days.fri"),
        t("scheduler.days.sat"),
        t("scheduler.days.sun"),
      ][Number(d)];

      const dateLabel =
        weekStartDate !== null
          ? formatShortDateUtc(addDaysUtc(weekStartDate, Number(d)))
          : "";

      return {
        key: String(d),
        label: headerLabel,
        raw: d,
        sortValue: Number(d),
        dateLabel,
      };
    });
  }, [state.week, t]);

  const weekStartIso = useMemo(() => {
    return getString(
      (state.week as unknown as Record<string, unknown>)["week_start"]
    );
  }, [state.week]);

  const lightVisibleWorkers = useMemo(() => {
    const keyword = deferredBoardWorkerSearch.trim().toLowerCase();

    return state.workers.filter((worker) => {
      const workerId = getWorkerDisplayLabel(worker).toLowerCase();
      const workerName = getWorkerPersonName(worker).toLowerCase();
      const workerType = getWorkerType(worker).toLowerCase();

      if (
        keyword &&
        !workerId.includes(keyword) &&
        !workerName.includes(keyword)
      ) {
        return false;
      }

      if (
        selectedWorkerType !== "all" &&
        workerType !== selectedWorkerType.toLowerCase()
      ) {
        return false;
      }

      return true;
    });
  }, [deferredBoardWorkerSearch, selectedWorkerType, state.workers]);

  useEffect(() => {
    setBoardUiReady(false);

    let secondFrame: number | null = null;

    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        setBoardUiReady(true);
      });
    });

    return () => {
      window.cancelAnimationFrame(firstFrame);

      if (secondFrame !== null) {
        window.cancelAnimationFrame(secondFrame);
      }
    };
  }, [
    weekStartIso,
    deferredBoardWorkerSearch,
    selectedWorkerType,
    selectedZone,
    selectedOutlet,
    selectedStatus,
  ]);

  function getBoardDateIso(weekStartIsoValue: string, dayKey: string): string {
    const base = parseIsoDateAsUtc(weekStartIsoValue);
    if (!base) return "";

    const next = addDaysUtc(base, Number(dayKey));
    const y = next.getUTCFullYear();
    const m = String(next.getUTCMonth() + 1).padStart(2, "0");
    const d = String(next.getUTCDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
  }

  function toLocalIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function showCopyFeedback(
    message: string,
    tone: "success" | "warning" | "error" = "success",
    kind: "copy" | "delete" | "undo" | "other" = "other"
  ) {
    setCopyWeekMessage(message);
    setCopyWeekMessageTone(tone);
    setCopyWeekMessageKind(kind);
  }

  useEffect(() => {
    if (!copyWeekMessage) return;
    if (copyWeekMessageTone === "error") return;

    const timer = window.setTimeout(() => {
      setCopyWeekMessage("");
      setCopyWeekMessageKind("other");
    }, copyWeekMessageTone === "warning" ? 8000 : 5000);

    return () => window.clearTimeout(timer);
  }, [copyWeekMessage, copyWeekMessageTone]);

  function mergeInjectedSlots(slots: JobSlot[]) {
    if (!slots.length) return;

    const restoredIds = new Set<string>();

    for (const slot of slots) {
      const record = slot as unknown as Record<string, unknown>;
      const id = getString(record["id"]);

      if (id) restoredIds.add(id);
    }

    setHiddenDeletedSlotIds((current) =>
      current.filter((id) => !restoredIds.has(id))
    );

    setQuickCreatedSlots((current) => [...current, ...slots]);
  }

  async function runCopyPreviousWeek(workerId: string) {
    const result = await copyPreviousWeekSchedulerApi({
      tenant_id: getTenantId(state),
      worker_id: workerId,
      target_week_start: weekStartIso,
    });

    if (!result.ok) {
      return {
        ok: false as const,
        copied: 0,
        skipped: 0,
        slots: [] as JobSlot[],
        reason:
          typeof result.reason === "string" && result.reason.trim()
            ? result.reason
            : t("scheduler.copyPrevWeekFailed"),
      };
    }

    const copiedItems = Array.isArray(result.items) ? result.items : [];
    const slots = copiedItems.map(normalizeCopiedApiItemToBoardSlot);

    return {
      ok: true as const,
      copied: result.copied ?? 0,
      skipped: result.skipped ?? 0,
      slots,
      reason: "",
    };
  }

  async function handleCopyPreviousWeek(
    worker: SchedulerState["workers"][number]
  ) {
    try {
      setCopyingWorkerId(worker.id);
      setWorkerCopyProgress({
        workerId: worker.id,
        workerLabel: getWorkerDisplayLabel(worker),
        current: 0,
        total: 1,
      });
      setLastCopiedSlotIds([]);
      showCopyFeedback("", "success", "copy");

      const result = await runCopyPreviousWeek(worker.id);

      setWorkerCopyProgress({
        workerId: worker.id,
        workerLabel: getWorkerDisplayLabel(worker),
        current: 1,
        total: 1,
      });

      if (!result.ok) {
        showCopyFeedback(result.reason, "error", "copy");
        return;
      }

      mergeInjectedSlots(result.slots);
      setLastCopiedSlotIds(result.slots.map((slot) => slot.id));

      if (result.copied > 0) {
        showCopyFeedback(
          `${getWorkerDisplayLabel(worker)} • ${result.copied} ${t(
            "scheduler.copyWorkerSuccess"
          )}${result.skipped > 0
            ? ` • ${result.skipped} ${t(
              "scheduler.copyWorkerSkippedCount"
            )}`
            : ""
          }`,
          "success",
          "copy"
        );
        return;
      }

      if (result.skipped > 0) {
        showCopyFeedback(
          `${getWorkerDisplayLabel(worker)} • ${t(
            "scheduler.copyWorkerSkipped"
          )} (${result.skipped})`,
          "warning",
          "copy"
        );
        return;
      }

      showCopyFeedback(
        `${getWorkerDisplayLabel(worker)} • ${t(
          "scheduler.copyWorkerNothing"
        )}`,
        "warning",
        "copy"
      );
    } catch (error) {
      console.error("[scheduler][copy-previous-week] request error", error);
      showCopyFeedback(t("scheduler.copyPrevWeekFailed"), "error", "copy");
    } finally {
      setCopyingWorkerId(null);
      setWorkerCopyProgress(null);
    }
  }

  async function handleCopyAllWorkers() {
    if (bulkCopying) return;

    const workersToCopy = lightVisibleWorkers;
    if (!workersToCopy.length) {
      showCopyFeedback(t("scheduler.copyAllNoWorkers"), "warning", "copy");
      return;
    }

    try {
      setBulkCopying(true);
      setBulkCopyProgress({ current: 0, total: workersToCopy.length });
      setLastCopiedSlotIds([]);
      showCopyFeedback("", "success", "copy");

      let copied = 0;
      let skipped = 0;
      let failed = 0;
      const collectedSlots: JobSlot[] = [];

      for (let index = 0; index < workersToCopy.length; index += 1) {
        const worker = workersToCopy[index];

        setBulkCopyProgress({
          current: index + 1,
          total: workersToCopy.length,
        });

        try {
          const result = await runCopyPreviousWeek(worker.id);

          if (!result.ok) {
            failed += 1;
            continue;
          }

          copied += result.copied;
          skipped += result.skipped;
          collectedSlots.push(...result.slots);
        } catch (error) {
          console.error("[scheduler][bulk-copy] worker failed", {
            workerId: worker.id,
            error,
          });
          failed += 1;
        }
      }

      mergeInjectedSlots(collectedSlots);
      setLastCopiedSlotIds(collectedSlots.map((slot) => slot.id));

      if (copied > 0) {
        showCopyFeedback(
          `${t("scheduler.copyAllSuccess")} • ${copied} • ${skipped}${failed > 0 ? ` • ${failed}` : ""
          }`,
          failed > 0 ? "warning" : "success",
          "copy"
        );
        return;
      }

      if (skipped > 0) {
        showCopyFeedback(
          `${t("scheduler.copyAllSkipped")} • ${skipped}`,
          "warning",
          "copy"
        );
        return;
      }

      if (failed > 0) {
        showCopyFeedback(
          `${t("scheduler.copyAllPartial")} • ${failed}`,
          "error",
          "copy"
        );
        return;
      }

      showCopyFeedback(t("scheduler.copyAllNothing"), "warning", "copy");
    } catch (error) {
      console.error("[scheduler][bulk-copy] request error", error);
      showCopyFeedback(t("scheduler.copyAllFailed"), "error", "copy");
    } finally {
      setBulkCopying(false);
      setBulkCopyProgress(null);
    }
  }

  async function handleUndoLastCopy() {
    if (undoCopyLoading) return;
    if (!lastCopiedSlotIds.length) return;

    try {
      setUndoCopyLoading(true);
      setUndoProgress({
        current: 0,
        total: lastCopiedSlotIds.length,
      });

      const tenantId = getTenantId(state);
      const nextHiddenIds = new Set<string>();

      for (let index = 0; index < lastCopiedSlotIds.length; index += 1) {
        const slotId = lastCopiedSlotIds[index];

        setUndoProgress({
          current: index + 1,
          total: lastCopiedSlotIds.length,
        });

        try {
          const result = await deleteSlotSchedulerApi({
            tenant_id: tenantId,
            slot_id: slotId,
            actor: "user",
            delete_reason: "undo_copy_previous_week",
            start_date: weekStartIso,
            end_date: getBoardDateIso(weekStartIso, "6"),
          });

          if (result.ok) {
            nextHiddenIds.add(slotId);
          }
        } catch (error) {
          console.error("[scheduler][undo-copy] slot rollback failed", {
            slotId,
            error,
          });
        }
      }

      if (nextHiddenIds.size > 0) {
        setHiddenDeletedSlotIds((current) => {
          const merged = new Set(current);
          for (const id of nextHiddenIds) {
            merged.add(id);
          }
          return Array.from(merged);
        });

        setQuickCreatedSlots((current) =>
          current.filter((slot) => {
            const record = slot as unknown as Record<string, unknown>;
            const id = getString(record["id"]);

            return !nextHiddenIds.has(id);
          })
        );
      }

      const failedIds = lastCopiedSlotIds.filter(
        (slotId) => !nextHiddenIds.has(slotId)
      );

      if (nextHiddenIds.size > 0 && failedIds.length === 0) {
        showCopyFeedback(t("scheduler.undoSuccess"), "success", "undo");
      } else if (nextHiddenIds.size > 0 && failedIds.length > 0) {
        showCopyFeedback(
          `${t("scheduler.undoPartial")} • ${nextHiddenIds.size} • ${failedIds.length}`,
          "warning",
          "undo"
        );
      } else {
        showCopyFeedback(t("scheduler.undoFailed"), "error", "undo");
      }

      setLastCopiedSlotIds(failedIds);
    } catch (error) {
      console.error("[scheduler][undo-copy] request error", error);
      showCopyFeedback(t("scheduler.undoFailed"), "error", "undo");
    } finally {
      setUndoCopyLoading(false);
      setUndoProgress(null);
    }
  }

  async function handleDeleteSlot(slot: JobSlot) {
    const record = slot as unknown as Record<string, unknown>;

    const slotId =
      getString(record["source_sk"]) ||
      getString(record["sk"]) ||
      getString(record["slot_id"]) ||
      getString(record["id"]) ||
      slot.id;

    const workerId =
      getString(record["worker_id"]) ||
      getString(record["assigned_worker_id"]) ||
      "";

    const slotDate =
      getString(record["date"]) ||
      getString(record["schedule_date"]) ||
      weekStartIso;

    const confirmed =
      typeof window === "undefined"
        ? true
        : window.confirm(t("scheduler.deleteSlotConfirm"));

    if (!confirmed) {
      return;
    }

    try {
      setDeletingSlotIds((current) =>
        current.includes(slotId) ? current : [...current, slotId]
      );

      const result = await deleteShiftRuntimeAction({
        tenantId: getTenantId(state),
        shiftId: slotId,
        workerId,
        date: slotDate,
        actor: "plan_board_delete",
        deleteReason: "manual_delete",
        patch: {
          onRuntimeRowsPatched,
        },
      });

      if (!result.ok) {
        showCopyFeedback(t("scheduler.deleteSlotFailed"), "error", "delete");
        return;
      }

      setHiddenDeletedSlotIds((current) => {
        const next = new Set(current);
        next.add(slotId);
        return Array.from(next);
      });

      setQuickCreatedSlots((current) =>
        current.filter((slot) => {
          const record = slot as unknown as Record<string, unknown>;
          const id = getString(record["id"]);

          return id !== slotId;
        })
      );

      showCopyFeedback(t("scheduler.deleteSlotSuccess"), "success", "delete");
      setLastCopiedSlotIds([]);

      // TODO:
      // Remove after Plan Board fully relies on runtimeActions
      // and worker/date patch refresh.
      await onRefreshResults?.();
    } catch (error) {
      console.error("[scheduler][delete-slot] request error", error);
      showCopyFeedback(t("scheduler.deleteSlotFailed"), "error", "delete");
    } finally {
      setDeletingSlotIds((current) => current.filter((id) => id !== slotId));
    }
  }

  const boardLoadingContent = (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden h-full rounded-[22px] border border-slate-200/70 dark:border-slate-800/80 bg-white/92 dark:bg-slate-950/90 shadow-[0_12px_40px_rgba(15,23,42,0.08)] backdrop-blur-sm">
      <div
        className="grid min-w-[1180px]"
        style={{
          gridTemplateColumns: `240px repeat(${days.length}, minmax(140px, 1fr))`,
        }}
      >
        <div className="sticky left-0 top-0 z-[90] border-b border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {t("scheduler.boardUI.worker")}
        </div>

        {days.map((day) => (
          <div
            key={day.key}
            className="sticky top-0 z-[80] border-b border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-3 text-center"
          >
            <div className="text-sm font-semibold text-slate-400">
              {day.label}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-300 dark:text-slate-600">
              {day.dateLabel || "—"}
            </div>
          </div>
        ))}

        {Array.from({ length: 5 }).map((_, index) => (
          <React.Fragment key={`skeleton-row-${index}`}>
            <div className="sticky left-0 z-[70] border-b border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3">
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-2 h-2.5 w-32 rounded bg-slate-100 dark:bg-slate-900" />
              <div className="mt-3 h-5 w-20 rounded-full bg-slate-100 dark:bg-slate-900" />
            </div>

            {days.map((day) => (
              <div
                key={`skeleton-cell-${index}-${day.key}`}
                className="min-h-[180px] border-b border-r border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/60 p-3"
              >
                <div className="space-y-2">
                  <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-900" />
                  <div className="h-10 rounded-2xl bg-slate-50 dark:bg-slate-900/60" />
                </div>
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>
    </div>
  );

  const planToolbarFilters = useMemo(() => {
    const weekDate = new Date(`${weekStartIso}T12:00:00`);

    return {
      year: weekDate.getFullYear(),
      month: weekDate.getMonth() + 1,
      weekStartDate: weekStartIso,
      periodMode: "week" as const,
      groupBy: "worker" as const,
      workerIds: planSelectedWorkerIds,
      outletIds: planSelectedOutletIds,
      showAvailability: planShowAvailability,
    };
  }, [
    weekStartIso,
    planSelectedWorkerIds,
    planSelectedOutletIds,
    planShowAvailability,
  ]);

  const planToolbarWorkers = useMemo(() => {
    return state.workers
      .map((worker) => {
        const workerName = getWorkerPersonName(worker);
        const workerLabel = getWorkerDisplayLabel(worker);

        return {
          id: worker.id,
          name:
            workerName && workerName !== worker.id
              ? workerName
              : workerLabel,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [state.workers]);

  const planToolbarOutlets = useMemo(() => {
    const outletMap = new Map<string, string>();

    for (const slot of state.slots) {
      const record = slot as unknown as Record<string, unknown>;
      const outletId = getString(record["outlet_id"]);
      const outletName = getString(record["outlet_name"]);

      if (outletId && outletName) {
        outletMap.set(outletId, outletName);
      }
    }

    return Array.from(outletMap.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [state.slots]);

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <div
        className={`shrink-0 transition-all duration-300 ease-in-out ${showFilters
          ? "mb-2 max-h-[420px] overflow-visible opacity-100"
          : "mb-0 max-h-0 overflow-hidden opacity-0"
          }`}
      >
        <div className="relative z-[40] px-2 py-0">
          <QuickLoadToolbar
            variant="plan"
            filters={planToolbarFilters}
            workers={planToolbarWorkers}
            outlets={planToolbarOutlets}
            onChange={(nextFilters) => {
              setPlanSelectedWorkerIds(
                nextFilters.workerIds?.length
                  ? nextFilters.workerIds
                  : ["all"]
              );

              setPlanSelectedOutletIds(
                nextFilters.outletIds?.length
                  ? nextFilters.outletIds
                  : ["all"]
              );

              setPlanShowAvailability(
                nextFilters.showAvailability ?? false
              );
            }}
            startDate={startDate}
            endDate={endDate}
            onDateRangeChange={onDateRangeChange}
            showRemarks={showRemarks}
            onToggleShowRemarks={() => setShowRemarks((current) => !current)}
            onCopyPreviousWeekAll={handleCopyAllWorkers}
            copyPreviousWeekAllLoading={bulkCopying}
            copyPreviousWeekAllDisabled={bulkCopying || copyingWorkerId !== null}
          />
        </div>
      </div>

      {(copyWeekMessage || bulkCopyProgress || workerCopyProgress || undoProgress) ? (
        <div className="shrink-0 mb-3 px-4 py-3 flex flex-col gap-3 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 bg-white/85 dark:bg-slate-950/80 backdrop-blur-2xl shadow-[0_12px_40px_rgba(15,23,42,0.12)] supports-[backdrop-filter]:bg-white/70 dark:supports-[backdrop-filter]:bg-slate-950/70">
          {copyWeekMessage ? (
            <div
              className={[
                "rounded-2xl border px-3 py-2.5 text-xs font-medium shadow-sm",
                copyWeekMessageTone === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                  : copyWeekMessageTone === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                    : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300",
              ].join(" ")}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{copyWeekMessage}</span>

                <div className="flex items-center gap-2">
                  {lastCopiedSlotIds.length > 0 &&
                    copyWeekMessage !== "" &&
                    copyWeekMessageKind === "copy" ? (
                    <button
                      type="button"
                      onClick={handleUndoLastCopy}
                      disabled={
                        undoCopyLoading || bulkCopying || copyingWorkerId !== null
                      }
                      className={[
                        "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all duration-150",
                        undoCopyLoading || bulkCopying || copyingWorkerId !== null
                          ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900",
                      ].join(" ")}
                    >
                      {undoCopyLoading
                        ? t("scheduler.undoCopyLoading")
                        : t("scheduler.undoCopy")}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      setCopyWeekMessage("");
                      setCopyWeekMessageKind("other");
                    }}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    aria-label="Dismiss message"
                    title="Dismiss"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          ) : null}


          {bulkCopyProgress ? (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>⚡ {t("scheduler.copyProgressLabel")}</span>
                <span>
                  {bulkCopyProgress.current} / {bulkCopyProgress.total}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="relative h-full overflow-hidden rounded-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${(bulkCopyProgress.current / bulkCopyProgress.total) * 100}%`,
                  }}
                >
                  <div className="absolute inset-y-0 -left-2/3 w-2/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.2s_linear_infinite]" />
                </div>
              </div>
            </div>
          ) : null}

          {workerCopyProgress ? (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  📋 {t("scheduler.copyPrevWeekLoading")}
                  {workerCopyProgress.workerLabel
                    ? ` • ${workerCopyProgress.workerLabel}`
                    : ""}
                </span>
                <span>
                  {workerCopyProgress.current} / {workerCopyProgress.total}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="relative h-full overflow-hidden rounded-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${(workerCopyProgress.current / workerCopyProgress.total) * 100}%`,
                  }}
                >
                  <div className="absolute inset-y-0 -left-2/3 w-2/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.2s_linear_infinite]" />
                </div>
              </div>
            </div>
          ) : null}

          {undoProgress ? (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>↩️ {t("scheduler.undoProgressLabel")}</span>
                <span>
                  {undoProgress.current} / {undoProgress.total}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="relative h-full overflow-hidden rounded-full bg-amber-500 transition-all duration-300"
                  style={{
                    width: `${(undoProgress.current / undoProgress.total) * 100}%`,
                  }}
                >
                  <div className="absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent animate-[shimmer_1.2s_linear_infinite]" />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null
      }

      {
        !boardUiReady ? (
          <>
            {!openShiftsPortalTargetId ? (
              <div className="mb-3 flex flex-1 min-h-0 flex-col border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/30 p-3">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                  {t("scheduler.boardUI.openShifts")}
                </div>
                <div className="space-y-2">
                  <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-900" />
                  <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-900" />
                  <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-900" />
                </div>
              </div>
            ) : null}

            {selectedStatus === "all" || selectedStatus === "assigned"
              ? boardLoadingContent
              : null}
          </>
        ) : (
          <SchedulerWeeklyBoardGrid
            showRemarks={showRemarks}
            selectedWorkerIds={planSelectedWorkerIds}
            selectedOutletIds={planSelectedOutletIds}
            state={displayState}
            policy={policy}
            onManualAssign={onManualAssign}
            onQuickAddRuntime={onQuickAddRuntime}
            onBoardMoveOrSwap={onBoardMoveOrSwap}
            onNotifySlot={onNotifySlot}
            onPreviewNotifySlot={onPreviewNotifySlot}
            onNotifyWorkerSlots={onNotifyWorkerSlots}
            onRespondWorkerSlots={onRespondWorkerSlots}
            notifyingSlotIds={notifyingSlotIds}
            openShiftsPortalTargetId={openShiftsPortalTargetId}
            boardWorkerSearch={boardWorkerSearch}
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
            injectedSlots={quickCreatedSlots}
            hiddenDeletedSlotIds={hiddenDeletedSlotIds}
            deletingSlotIds={deletingSlotIds}
            onDeleteSlot={handleDeleteSlot}
            onCopyPreviousWeek={handleCopyPreviousWeek}
            copyingWorkerId={copyingWorkerId}
            bulkCopying={bulkCopying}
            boardScrollRef={boardScrollRef}
            days={days}
            weekStartIso={weekStartIso}
            autoAssignFeedbackMessage={autoAssignFeedbackMessage}
            autoAssignFeedbackTone={autoAssignFeedbackTone}
            autoAssignUndoVisible={autoAssignUndoVisible}
            autoAssignUndoLoading={autoAssignUndoLoading}
            onUndoLastAutoAssign={onUndoLastAutoAssign}
            onDismissAutoAssignFeedback={onDismissAutoAssignFeedback}
            onInjectQuickCreatedSlot={(slot) => {
              const record = slot as unknown as Record<string, unknown>;

              const idsToRestore = [
                getString(record["id"]),
                getString(record["slot_id"]),
                getString(record["sk"]),
                getString(record["source_sk"]),
              ].filter(Boolean);

              setHiddenDeletedSlotIds((current) =>
                current.filter((id) => !idsToRestore.includes(id))
              );

              setQuickCreatedSlots((current) => [...current, slot]);
            }}
          />
        )
      }
    </div >
  );
}