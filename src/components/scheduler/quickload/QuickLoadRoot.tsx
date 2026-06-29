"use client";

/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/quickload/QuickLoadRoot.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Main QuickLoad runtime container.
   Renders QuickLoad toolbar filters, worker-week runtime grid, and
   WhatsApp export action for the Scheduler QuickLoad view.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-05-26
    - CHANGE: make QuickLoad filter row fully controlled by showFilters prop from parent
    - REMOVE: local showFilters state to avoid duplicate identifier and state conflict
    - REMOVE: collapsed placeholder div so hidden filters no longer leave empty vertical space
    - CHANGE: conditionally render the full filter row with showFilters && (...)
    - MOVE: Export WhatsApp button into the filter row and align it to the right
    - CHANGE: replace fixed-height filter wrapper with flexible min-height layout for clean expansion
    - KEEP: QuickLoadToolbar filter logic, handlers, and dropdown behavior unchanged
    - KEEP: WhatsApp export logic unchanged
    - RESULT: filter row collapses completely when hidden and expands cleanly when shown

  2026-05-27
    - ADD: pass workerId and workerType from QuickLoadRoot to SchedulerSingleNotifyConfirmModal
    - FIX: QuickLoad single notify modal no longer displays Worker ID as "-"
    - FIX: QuickLoad single notify modal can display real FT/PT type when workerType is available
    - REMOVE: console.log debug payload from QuickLoadRoot
    - FIX: add fallback workerType resolution from QuickLoad row worker entity
    - KEEP: existing QuickLoad modal open flow and slot mapping unchanged
    - FIX: remove forced z-index stacking from QuickLoadRoot filter container
    - KEEP: expanded filter row overflow-visible for dropdown rendering
    - KEEP: responsive max-height and wrapping layout
    - PREVENT: filter header from covering modal or unrelated UI layers

  2026-05-28
   - FIX: filter worker rows by selected outletIds
   - FIX: prevent unrelated workers from appearing after outlet filter
   - KEEP: MISC_CREW visible independently from outlet filtering
   - KEEP: worker multi select as the source of truth for MISC_CREW visibility
   - KEEP: additive-only filtering logic without changing scheduler state flow
   - FIX: pass active move context into runtime worker row sorting
   - FIX: preserve clicked shift row as the recommendation anchor
   - KEEP: QuickLoadRoot as orchestration layer only
   - KEEP: recommendation scoring and row ordering delegated to shared helpers

  2026-05-29
   - ADD: availability worker/date patch support after runtime refresh
   - ADD: flatten weekly availability item entries into date-level overlay rows
   - FIX: newly submitted availability now appears after Refresh without F12 reload
   - KEEP: base week availability load unchanged
   - KEEP: runtime patch behavior unchanged

  2026-05-31
   - CHANGE: use buildWorkerWeekNotifySummary() as the single source of truth for worker-week notify status
   - CHANGE: derive sendableSlots and isResend from shared notify helper instead of QuickLoad-specific logic
   - FIX: OFF shifts no longer affect accepted / ready worker-week status calculation
   - FIX: worker weekly WhatsApp dispatch now sends only eligible sendable slots and aligns with SchedulerWeeklyBoardGrid behavior
   - ADD: immediate Send WhatsApp click feedback using existing sendingWhatsappWorkerId state

   2026-06-01
    - FIX: guard availability patch after runtime refresh
    - FIX: skip availability patch for MISC_CREW / invalid worker/date
    - FIX: prevent availability API 400 from interrupting paste/edit/delete runtime flow
    - KEEP: runtime row patch behaviour unchanged
    - FIX: add explicit patchAvailability option to refreshWorkerDateProjection()
    - FIX: prevent add/edit/delete/paste runtime actions from calling workforce_availability refresh
    - KEEP: runtime row patch behaviour unchanged
    - KEEP: availability patch support available for explicit latest/manual refresh flows
   ====================================================================== */

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  buildQuickLoadState,
  buildWorkerDateRangeRows,
  buildWorkerMonthRows,
  buildWorkerWeekRows,
} from "./quickLoadTransform";
import { QuickLoadToolbar } from "./QuickLoadToolbar";
import { WorkerWeekView } from "./WorkerWeekView";
import { WorkerMonthView } from "./WorkerMonthView";
import { WorkerDateRangeCalendarView } from "./WorkerDateRangeCalendarView";
import { SchedulerBulkEditModal } from "./SchedulerBulkEditModal";
import SchedulerQuickAddModal, {
  type QuickAddDraft,
  type SchedulerQuickAddWorkerOption,
} from "../ui/SchedulerQuickAddModal";
import SchedulerSingleNotifyConfirmModal from "@/components/scheduler/workspace/sections/SchedulerSingleNotifyConfirmModal";
import type { JobSlot } from "../types";
import type {
  FrontendDispatchItem,
  FrontendDispatchPreview,
} from "../workspace/dispatch/dispatchTypes";
import {
  QUICK_ADD_TIME_OPTIONS,
  addHoursToTimeOption,
  getEndTimeOptionsAfter,
} from "../workspace/utils/quickAddTime";
import {
  quickAddSchedulerApi,
  fetchRuntimeRowsForWorkerDate,
  fetchRuntimeRowsForDateRange,
  fetchAvailabilityRowsForWorkerDate,
  updateRuntimeDeleteStatus,
  updateRuntimeAssignment,
} from "../workspace/api/schedulerWorkspaceApi";
import {
  getSchedulerWeekStartDate,
  getWeekEndDate,
  normalizeToSchedulerWeekStart,
} from "./quickLoadDateUtils";
import type {
  QuickLoadBulkEditDraft,
  QuickLoadFilters,
  QuickLoadShift,
  QuickLoadSelectedShift,
  QuickLoadWorkerWeekRow,
} from "./types";
import type { QuickLoadAvailabilityOverlay } from "./availabilityTypes";
import {
  buildAvailabilityOverlay,
  type RawAvailabilityEntry,
} from "./quickLoadAvailabilityTransform";
import {
  projectBoardRows,
  replaceBoardRowsForWorkerDate,
  toBoardRows,
  type SchedulerBoardRow,
  sortRuntimeWorkerRows,
} from "@/components/scheduler/shared/boardProjection";
import { scoreMoveTargets } from "@/components/scheduler/shared/recommendationEngine";
import { buildAvailabilityCommunicationText } from "@/components/scheduler/shared/availabilityCommunication";
import { buildWorkerWeekNotifySummary } from "../workspace/utils/notifyHelper";
import { getQuickLoadPayRateOptions } from "./quickLoadPayRateConfig";
import { getQuickLoadRemarkOptions } from "./quickLoadRemarksConfig";
import { getQuickAddCategoryConfig } from "@/components/scheduler/ui/quickAdd/categoryConfig";

type QuickLoadRootProps = {
  schedulerState: unknown;
  tenantId: string;
  startDate?: string;
  endDate?: string;
  isLoading?: boolean;
  showFilters: boolean;
  onDateRangeChange?: (start: string, end: string) => void;
  onRefreshResults?: () => Promise<void>;
  onUpdateConfirmationStatus?: (input: {
    shift: QuickLoadShift;
    workerId: string;
    date: string;
    confirmation_status: "CONFIRMED" | "NOT_CONFIRMED";
  }) => Promise<{ ok: boolean }>;

  onPreviewNotifySlot?: (
    slotId: string,
    options?: { phoneOverride?: string },
  ) => Promise<FrontendDispatchPreview>;

  onNotifyWorkerSlots?: (
    slotIds: string[],
    options?: {
      phoneOverride?: string;
      mode?: "worker_weekly" | "generic_batch";
      workerId?: string;
    },
  ) => Promise<{ ok: boolean; reason?: string }>;

  onWorkerWeekRowsChange?: (rows: QuickLoadWorkerWeekRow[]) => void;

  autoAssignFeedbackMessage?: string;
  autoAssignFeedbackTone?: "success" | "warning" | "error";
  autoAssignUndoVisible?: boolean;
  autoAssignUndoLoading?: boolean;
  onUndoLastAutoAssign?: () => Promise<void>;
  onDismissAutoAssignFeedback?: () => void;
};

function normalizeWorkerIdForAvailability(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

function normalizeQuickLoadPreviewDispatchItems(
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
      typeof record["is_off"] === "boolean" &&
      Array.isArray(record["allowed_actions"])
    );
  });
}

function normalizeAvailabilityMode(value: unknown): string {
  const rawMode = String(value ?? "")
    .trim()
    .toUpperCase();

  if (rawMode === "NO_PAY_LEAVE") return "LEAVE";
  if (rawMode === "FULL_DAY" || rawMode === "AVAILABLE") return "ALL_DAY";

  return rawMode;
}

function extractAvailabilityEntriesForWorkerDate(
  rows: unknown[],
  date: string,
): RawAvailabilityEntry[] {
  const entries: RawAvailabilityEntry[] = [];

  for (const row of rows) {
    if (!row || typeof row !== "object") continue;

    const record = row as Record<string, unknown>;

    const workerId = String(record.worker_id ?? record.workerId ?? "").trim();

    const workerName = String(
      record.worker_name ?? record.workerName ?? "",
    ).trim();

    const employmentType = String(
      record.employment_type ?? record.employmentType ?? "",
    ).trim();

    const weekStart = String(
      record.week_start ?? record.weekStart ?? "",
    ).trim();

    const rawEntries = Array.isArray(record.entries)
      ? record.entries
      : Array.isArray(record.availability_entries)
        ? record.availability_entries
        : Array.isArray(record.availability_rows)
          ? record.availability_rows
          : [];

    if (rawEntries.length > 0) {
      for (const rawEntry of rawEntries) {
        if (!rawEntry || typeof rawEntry !== "object") continue;

        const entry = rawEntry as Record<string, unknown>;
        const entryDate = String(entry.date ?? "").trim();

        if (entryDate !== date) continue;

        entries.push({
          ...entry,
          worker_id: String(
            entry.worker_id ?? entry.workerId ?? workerId,
          ).trim(),
          workerId: String(
            entry.workerId ?? entry.worker_id ?? workerId,
          ).trim(),
          worker_name: String(
            entry.worker_name ?? entry.workerName ?? workerName,
          ).trim(),
          employment_type: String(
            entry.employment_type ?? entry.employmentType ?? employmentType,
          ).trim(),
          week_start: String(
            entry.week_start ?? entry.weekStart ?? weekStart,
          ).trim(),
          date: entryDate,
          availability_mode: normalizeAvailabilityMode(
            entry.availability_mode ?? entry.mode,
          ),
          start: entry.start ?? entry.start_time,
          end: entry.end ?? entry.end_time,
        } as RawAvailabilityEntry);
      }

      continue;
    }

    const rowDate = String(record.date ?? "").trim();

    if (rowDate === date) {
      entries.push({
        ...record,
        worker_id: workerId,
        workerId,
        worker_name: workerName,
        employment_type: employmentType,
        week_start: weekStart,
        date: rowDate,
        availability_mode: normalizeAvailabilityMode(
          record.availability_mode ?? record.mode,
        ),
        start: record.start ?? record.start_time,
        end: record.end ?? record.end_time,
      } as RawAvailabilityEntry);
    }
  }

  return entries;
}
function normalizePayRateFilterValue(value: unknown): string | null {
  const amount =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : NaN;

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return amount.toFixed(2);
}

function isSchedulerBoardRow(value: unknown): value is SchedulerBoardRow {
  return !!value && typeof value === "object";
}

function unknownRowsToBoardRows(rows: unknown[]): SchedulerBoardRow[] {
  return toBoardRows(rows.filter(isSchedulerBoardRow));
}

function extractRuntimeRangeItems(input: unknown): unknown[] {
  if (!input || typeof input !== "object") {
    return [];
  }

  const record = input as Record<string, unknown>;

  if (Array.isArray(record.items)) {
    return record.items;
  }

  const data = record.data;

  if (data && typeof data === "object") {
    const dataRecord = data as Record<string, unknown>;

    if (Array.isArray(dataRecord.items)) {
      return dataRecord.items;
    }

    const nestedData = dataRecord.data;

    if (nestedData && typeof nestedData === "object") {
      const nestedRecord = nestedData as Record<string, unknown>;

      if (Array.isArray(nestedRecord.items)) {
        return nestedRecord.items;
      }
    }
  }

  return [];
}

const bulkToolbarButtonClass =
  "inline-flex items-center rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800";

export function QuickLoadRoot({
  schedulerState,
  tenantId,
  startDate,
  isLoading,
  showFilters,
  onDateRangeChange,
  onUpdateConfirmationStatus,
  onPreviewNotifySlot,
  onNotifyWorkerSlots,
  onWorkerWeekRowsChange,

  autoAssignFeedbackMessage = "",
  autoAssignFeedbackTone = "success",
  autoAssignUndoVisible = false,
  autoAssignUndoLoading = false,
  onUndoLastAutoAssign,
  onDismissAutoAssignFeedback,
}: QuickLoadRootProps) {
  const { t } = useI18n();
  const payRateOptions = useMemo(() => {
    return getQuickLoadPayRateOptions(tenantId);
  }, [tenantId]);
  const remarkOptions = useMemo(() => {
    return getQuickLoadRemarkOptions(tenantId);
  }, [tenantId]);
  type RuntimeReplacementSlice = {
    workerId: string;
    date: string;
    rows: SchedulerBoardRow[];
  };

  const [runtimeReplacementSlices, setRuntimeReplacementSlices] = useState<
    RuntimeReplacementSlice[]
  >([]);

  const [monthRuntimeRows, setMonthRuntimeRows] = useState<SchedulerBoardRow[]>(
    [],
  );
  const [monthRuntimeRangeKey, setMonthRuntimeRangeKey] = useState("");
  const [monthRuntimeLoading, setMonthRuntimeLoading] = useState(false);

  const [customRuntimeRows, setCustomRuntimeRows] = useState<
    SchedulerBoardRow[]
  >([]);
  const [customRuntimeRangeKey, setCustomRuntimeRangeKey] = useState("");
  const [customRuntimeLoading, setCustomRuntimeLoading] = useState(false);
  type AvailabilityReplacementSlice = {
    workerId: string;
    date: string;
    rows: RawAvailabilityEntry[];
  };

  const [availabilityReplacementSlices, setAvailabilityReplacementSlices] =
    useState<AvailabilityReplacementSlice[]>([]);

  const [filters, setFilters] = useState<QuickLoadFilters>(() => ({
    periodMode: "week",
    groupBy: "worker",
    workerIds: ["all"],
    outletIds: ["all"],
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    weekStartDate: startDate || getSchedulerWeekStartDate(),

    showMisc: false,
    showAvailability: false,
    responseFilter: "all",
    payRateFilter: "all",
    remarksFilter: "",
    customStartDate: startDate || getSchedulerWeekStartDate(),
    customEndDate: getWeekEndDate(startDate || getSchedulerWeekStartDate()),
  }));

  const availabilityOverlays = useMemo(() => {
    const record =
      typeof schedulerState === "object" && schedulerState !== null
        ? (schedulerState as Record<string, unknown>)
        : {};

    const baseAvailability = Array.isArray(record.availability)
      ? record.availability
      : Array.isArray(record.availability_rows)
        ? record.availability_rows
        : Array.isArray(record.availability_entries)
          ? record.availability_entries
          : [];

    const rawAvailability = [
      ...baseAvailability,
      ...availabilityReplacementSlices.flatMap((slice) => slice.rows),
    ];

    return rawAvailability
      .map((entry) => buildAvailabilityOverlay(entry as RawAvailabilityEntry))
      .filter(
        (overlay): overlay is NonNullable<typeof overlay> => overlay !== null,
      );
  }, [schedulerState, availabilityReplacementSlices]);

  const [whatsappCopyState, setWhatsappCopyState] = useState<"idle" | "copied">(
    "idle",
  );
  const [copiedAvailabilityWorkerId, setCopiedAvailabilityWorkerId] = useState<
    string | null
  >(null);
  const [sendingWhatsappWorkerId, setSendingWhatsappWorkerId] = useState<
    string | null
  >(null);
  const [whatsappWorkerModal, setWhatsappWorkerModal] = useState<{
    workerId: string;
    workerName: string;
    workerType?: string;
    slots: JobSlot[];
    sendableSlots: JobSlot[];
    weeklyVisibleSlots: JobSlot[];
    previewItems?: FrontendDispatchItem[];
    skippedItems?: FrontendDispatchItem[];
    isResend?: boolean;
  } | null>(null);

  const [quickCreateOpen, setQuickCreateOpen] = useState(false);

  const [quickCreateTarget, setQuickCreateTarget] = useState<{
    workerId: string;
    workerName: string;
    date: string;
  } | null>(null);

  const [quickCreateDraft, setQuickCreateDraft] = useState<QuickAddDraft>({
    mode: "shift",
    category: "SHIFT",
    locationId: "",
    startTime: "",
    endTime: "",
    remarks: "",
    payRate: "",
  });

  const [quickCreateSaving, setQuickCreateSaving] = useState(false);
  const [quickCreateOutletQuery, setQuickCreateOutletQuery] = useState("");
  const [editingShift, setEditingShift] = useState<QuickLoadShift | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedShifts, setSelectedShifts] = useState<
    QuickLoadSelectedShift[]
  >([]);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);

  const [bulkEditDraft, setBulkEditDraft] = useState<QuickLoadBulkEditDraft>({
    updateCategory: false,
    category: "SHIFT",

    updateWorker: false,
    workerId: "",
    workerName: "",

    updateOutlet: false,
    outletId: "",
    outletName: "",

    updateStartTime: false,
    startTime: "",

    updateEndTime: false,
    endTime: "",

    updateRemarks: false,
    remarks: "",
    clearRemarks: false,

    updatePayRate: false,
    payRate: "",
    clearPayRate: false,

    updateConfirmationStatus: false,
    confirmationStatus: "KEEP",
  });

  const [cutShift, setCutShift] = useState<{
    shift: QuickLoadShift;
    workerId: string;
    workerName: string;
    date: string;
  } | null>(null);

  const [lastPasteTarget, setLastPasteTarget] = useState<{
    workerId: string;
    date: string;
  } | null>(null);

  const openQuickCreate = (input: {
    workerId: string;
    workerName: string;
    date: string;
  }) => {
    setEditingShift(null);
    setQuickCreateOutletQuery("");

    setQuickCreateTarget({
      workerId: input.workerId,
      workerName: input.workerName,
      date: input.date,
    });

    setQuickCreateDraft({
      mode: "shift",
      category: "SHIFT",
      locationId: "",
      startTime: "09:00",
      endTime: "18:00",
      remarks: "",
      payRate: "",
    });

    setQuickCreateOpen(true);
  };

  function normalizeQuickAddCategory(
    value: unknown,
  ): QuickAddDraft["category"] {
    const normalized =
      typeof value === "string" ? value.trim().toUpperCase() : "";

    if (
      normalized === "SHIFT" ||
      normalized === "STANDBY" ||
      normalized === "SCHOOL" ||
      normalized === "OFF" ||
      normalized === "DISCIPLINE_ISSUE"
    ) {
      return normalized;
    }

    return "SHIFT";
  }
  const openQuickEdit = (input: {
    shift: QuickLoadShift;
    workerId: string;
    workerName: string;
    date: string;
  }) => {
    const shift = input.shift;

    setEditingShift(shift);

    setQuickCreateOutletQuery(shift.outletName ?? "");

    setQuickCreateTarget({
      workerId: input.workerId,
      workerName: input.workerName,
      date: input.date,
    });

    setQuickCreateDraft({
      mode: "shift",
      category: normalizeQuickAddCategory(shift.shift),
      locationId: shift.outletId || "",
      startTime: typeof shift.start === "string" ? shift.start : "",
      endTime: typeof shift.end === "string" ? shift.end : "",
      remarks: typeof shift.remarks === "string" ? shift.remarks : "",
      payRate:
        typeof shift.payRate === "number"
          ? String(shift.payRate)
          : typeof shift.payRate === "string"
            ? shift.payRate
            : "",
    });

    setQuickCreateOpen(true);
  };

  const selectedShiftIds = useMemo(() => {
    return selectedShifts.map((item) => item.shift.id);
  }, [selectedShifts]);

  const toggleSelectionMode = useCallback(() => {
    setSelectionMode((current) => {
      const next = !current;

      if (!next) {
        setSelectedShifts([]);
      }

      return next;
    });
  }, []);

  const handleToggleShiftSelection = useCallback(
    (input: QuickLoadSelectedShift) => {
      setSelectedShifts((current) => {
        const exists = current.some((item) => item.shift.id === input.shift.id);

        if (exists) {
          return current.filter((item) => item.shift.id !== input.shift.id);
        }

        return [...current, input];
      });
    },
    [],
  );

  const clearSelection = useCallback(() => {
    setSelectedShifts([]);
    setSelectionMode(false);
  }, []);

  const refreshWorkerDateProjection = useCallback(
    async (input: {
      workerId: string;
      date: string;
      patchAvailability?: boolean;
    }): Promise<{
      ok: boolean;
      rows: SchedulerBoardRow[];
    }> => {
      const result = await fetchRuntimeRowsForWorkerDate({
        tenant_id: tenantId,
        worker_id: input.workerId,
        date: input.date,
      });

      if (!result.ok) {
        return {
          ok: false,
          rows: [],
        };
      }
      const replacementRows = unknownRowsToBoardRows(
        extractRuntimeRangeItems(result),
      );

      // console.log("[quickload][patchWorkerDateProjection]", {
      //   workerId: input.workerId,
      //   date: input.date,
      //   apiOk: result.ok,
      //   rowCount: replacementRows.length,
      //   rows: replacementRows,
      // });

      setRuntimeReplacementSlices((current) => {
        const otherSlices = current.filter(
          (slice) =>
            !(slice.workerId === input.workerId && slice.date === input.date),
        );

        return [
          ...otherSlices,
          {
            workerId: input.workerId,
            date: input.date,
            rows: replacementRows,
          },
        ];
      });

      const shouldPatchAvailability =
        input.patchAvailability === true &&
        !!tenantId &&
        !!input.workerId &&
        !!input.date &&
        input.workerId !== "MISC_CREW";

      if (shouldPatchAvailability) {
        try {
          const availabilityResult = await fetchAvailabilityRowsForWorkerDate({
            tenant_id: tenantId,
            worker_id: input.workerId,
            date: input.date,
          });

          if (availabilityResult.ok) {
            const replacementAvailability =
              extractAvailabilityEntriesForWorkerDate(
                availabilityResult.items ?? [],
                input.date,
              );

            setAvailabilityReplacementSlices((current) => {
              const otherSlices = current.filter(
                (slice) =>
                  !(
                    slice.workerId === input.workerId &&
                    slice.date === input.date
                  ),
              );

              return [
                ...otherSlices,
                {
                  workerId: input.workerId,
                  date: input.date,
                  rows: replacementAvailability,
                },
              ];
            });
          }
        } catch (error) {
          console.warn(
            "[QuickLoadRoot] availability patch skipped after runtime refresh",
            error,
          );
        }
      }

      return {
        ok: true,
        rows: replacementRows,
      };
    },
    [tenantId],
  );
  const refreshSelectedWorkerDates = useCallback(
    async (items: QuickLoadSelectedShift[]): Promise<void> => {
      const keys = Array.from(
        new Map(
          items.map((item) => [
            `${item.workerId}#${item.date}`,
            {
              workerId: item.workerId,
              date: item.date,
            },
          ]),
        ).values(),
      );

      await Promise.all(
        keys.map((item) =>
          refreshWorkerDateProjection({
            workerId: item.workerId,
            date: item.date,
            patchAvailability: false,
          }),
        ),
      );
    },
    [refreshWorkerDateProjection],
  );

  const handleBulkConfirmationStatus = useCallback(
    async (confirmationStatus: "CONFIRMED" | "NOT_CONFIRMED") => {
      if (!onUpdateConfirmationStatus || selectedShifts.length === 0) {
        return;
      }

      const items = selectedShifts;

      await Promise.all(
        items.map((item) =>
          onUpdateConfirmationStatus({
            shift: item.shift,
            workerId: item.workerId,
            date: item.date,
            confirmation_status: confirmationStatus,
          }),
        ),
      );

      await refreshSelectedWorkerDates(items);

      setSelectedShifts([]);
      setSelectionMode(false);
    },
    [onUpdateConfirmationStatus, refreshSelectedWorkerDates, selectedShifts],
  );

  const patchRuntimeWorkerDateRows = useCallback(
    (input: { workerId: string; date: string; rows: SchedulerBoardRow[] }) => {
      setRuntimeReplacementSlices((current) => {
        const otherSlices = current.filter(
          (slice) =>
            !(slice.workerId === input.workerId && slice.date === input.date),
        );

        return [
          ...otherSlices,
          {
            workerId: input.workerId,
            date: input.date,
            rows: input.rows,
          },
        ];
      });
    },
    [],
  );

  const handleQuickDelete = async (input: {
    shiftId: string;
    pk?: string;
    sk?: string;
    source_pk?: string;
    source_sk?: string;
    workerId: string;
    workerName: string;
    date: string;
  }) => {
    if (!tenantId) {
      return;
    }

    const matchedShift = quickLoadState.shifts.find((shift) => {
      const record = shift as unknown as Record<string, unknown>;

      return (
        String(record["id"] ?? "").trim() === input.shiftId ||
        String(record["slot_id"] ?? "").trim() === input.shiftId ||
        String(record["source_sk"] ?? "").trim() === input.shiftId ||
        String(record["sk"] ?? "").trim() === input.shiftId
      );
    });

    const matchedRecord = matchedShift as unknown as
      | Record<string, unknown>
      | undefined;

    const pk =
      input.source_pk ||
      input.pk ||
      String(matchedRecord?.["source_pk"] ?? "").trim() ||
      String(matchedRecord?.["pk"] ?? "").trim();

    const sk =
      input.source_sk ||
      input.sk ||
      String(matchedRecord?.["source_sk"] ?? "").trim() ||
      String(matchedRecord?.["sk"] ?? "").trim();

    if (!pk || !sk) {
      console.error("[QuickLoadRoot] missing pk/sk for runtime delete", {
        ...input,
        resolvedPk: pk,
        resolvedSk: sk,
        matchedShift,
      });
      return;
    }

    try {
      const result = await updateRuntimeDeleteStatus({
        tenant_id: tenantId,
        pk,
        sk,
        is_deleted: true,
        delete_reason: "runtime_quick_delete",
      });

      if (!result.ok) {
        return;
      }
      await refreshWorkerDateProjection({
        workerId: input.workerId,
        date: input.date,
        patchAvailability: false,
      });
    } catch (error) {
      console.error("[QuickLoadRoot] runtime quick delete crashed", error);
    }
  };
  const handleBulkDelete = async () => {
    if (selectedShifts.length === 0) {
      return;
    }

    await Promise.all(
      selectedShifts.map(async (item) => {
        const shift = item.shift;

        await handleQuickDelete({
          shiftId: shift.id,
          pk: shift.pk,
          sk: shift.sk,
          source_pk: shift.source_pk,
          source_sk: shift.source_sk,
          workerId: item.workerId,
          workerName: item.workerName,
          date: item.date,
        });
      }),
    );

    setSelectedShifts([]);
    setSelectionMode(false);
  };
  const resetBulkEditDraft = useCallback(() => {
    setBulkEditDraft({
      updateCategory: false,
      category: "SHIFT",

      updateWorker: false,
      workerId: "",
      workerName: "",

      updateOutlet: false,
      outletId: "",
      outletName: "",

      updateStartTime: false,
      startTime: "",

      updateEndTime: false,
      endTime: "",

      updateRemarks: false,
      remarks: "",
      clearRemarks: false,

      updatePayRate: false,
      payRate: "",
      clearPayRate: false,

      updateConfirmationStatus: false,
      confirmationStatus: "KEEP",
    });
  }, []);

  const handleBulkEditApply = useCallback(async () => {
    if (selectedShifts.length === 0) {
      return;
    }

    const payRateValue = Number(bulkEditDraft.payRate);

    await Promise.all(
      selectedShifts.map(async (item) => {
        const shift = item.shift;

        const pk = shift.pk || shift.source_pk || "";
        const sk = shift.sk || shift.source_sk || "";

        if (!pk || !sk) {
          return;
        }

        const nextWorkerId = bulkEditDraft.updateWorker
          ? bulkEditDraft.workerId
          : item.workerId;

        const nextWorkerName = bulkEditDraft.updateWorker
          ? bulkEditDraft.workerName
          : item.workerName;

        const categoryConfig = bulkEditDraft.updateCategory
          ? getQuickAddCategoryConfig(bulkEditDraft.category)
          : null;

        const shiftRecord = shift as unknown as Record<string, unknown>;

        const currentCategory = String(
          shiftRecord["category"] ?? shift.shift ?? "",
        ).toUpperCase();

        const currentStatus = String(shiftRecord["status"] ?? "").toLowerCase();

        const isOffLikeShift =
          ["OFF", "SCHOOL", "DISCIPLINE_ISSUE"].includes(currentCategory) ||
          ["off", "school", "discipline_issue"].includes(currentStatus);

        const shouldConvertOffToShift =
          isOffLikeShift &&
          bulkEditDraft.updateOutlet &&
          !!bulkEditDraft.outletId;

        const isRealShiftCategory =
          (bulkEditDraft.updateCategory &&
            bulkEditDraft.category === "SHIFT") ||
          shouldConvertOffToShift;

        const nextStart = bulkEditDraft.updateStartTime
          ? bulkEditDraft.startTime
          : shift.start;

        const nextEnd = bulkEditDraft.updateEndTime
          ? bulkEditDraft.endTime
          : shift.end;

        const nextOutletId = bulkEditDraft.updateOutlet
          ? bulkEditDraft.outletId
          : categoryConfig
            ? categoryConfig.locationId || shift.outletId
            : shift.outletId;

        const nextOutletName = bulkEditDraft.updateOutlet
          ? bulkEditDraft.outletName
          : categoryConfig
            ? categoryConfig.locationLabel || shift.outletName
            : shift.outletName;

        await updateRuntimeAssignment({
          tenant_id: tenantId,
          pk,
          sk,

          worker_id: nextWorkerId,
          worker_name: nextWorkerName,
          worker_label: `${nextWorkerId} — ${nextWorkerName}`,

          category:
            bulkEditDraft.updateCategory || shouldConvertOffToShift
              ? "SHIFT"
              : undefined,

          status:
            bulkEditDraft.updateCategory || shouldConvertOffToShift
              ? "assigned"
              : undefined,

          remarks: bulkEditDraft.clearRemarks
            ? ""
            : bulkEditDraft.updateRemarks
              ? bulkEditDraft.remarks
              : undefined,

          start:
            isRealShiftCategory || bulkEditDraft.updateStartTime
              ? nextStart
              : undefined,

          end:
            isRealShiftCategory || bulkEditDraft.updateEndTime
              ? nextEnd
              : undefined,
          shift: (() => {
            if (isRealShiftCategory) {
              return `${nextStart}-${nextEnd}`;
            }

            if (bulkEditDraft.updateStartTime || bulkEditDraft.updateEndTime) {
              return `${nextStart}-${nextEnd}`;
            }

            if (bulkEditDraft.updateCategory) {
              return bulkEditDraft.category;
            }

            return undefined;
          })(),

          outlet_id:
            bulkEditDraft.updateOutlet || bulkEditDraft.updateCategory
              ? nextOutletId
              : undefined,

          outlet_name:
            bulkEditDraft.updateOutlet || bulkEditDraft.updateCategory
              ? nextOutletName
              : undefined,

          pay_rate:
            bulkEditDraft.updatePayRate &&
              !bulkEditDraft.clearPayRate &&
              Number.isFinite(payRateValue)
              ? payRateValue
              : undefined,

          pay_rate_source:
            bulkEditDraft.updatePayRate && !bulkEditDraft.clearPayRate
              ? "MANUAL"
              : undefined,

          clear_pay_rate:
            bulkEditDraft.updatePayRate && bulkEditDraft.clearPayRate,
        });

        if (
          bulkEditDraft.updateConfirmationStatus &&
          bulkEditDraft.confirmationStatus !== "KEEP" &&
          onUpdateConfirmationStatus
        ) {
          await onUpdateConfirmationStatus({
            shift,
            workerId: item.workerId,
            date: item.date,
            confirmation_status: bulkEditDraft.confirmationStatus,
          });
        }
      }),
    );

    const refreshItems = selectedShifts.flatMap((item) => {
      if (!bulkEditDraft.updateWorker || !bulkEditDraft.workerId) {
        return [item];
      }

      return [
        item,
        {
          ...item,
          workerId: bulkEditDraft.workerId,
          workerName: bulkEditDraft.workerName,
        },
      ];
    });

    await refreshSelectedWorkerDates(refreshItems);

    setBulkEditOpen(false);
    resetBulkEditDraft();
    setSelectedShifts([]);
    setSelectionMode(false);
  }, [
    tenantId,
    bulkEditDraft,
    selectedShifts,
    onUpdateConfirmationStatus,
    refreshSelectedWorkerDates,
    resetBulkEditDraft,
  ]);

  const handlePasteShift = async (input: {
    workerId: string;
    workerName: string;
    date: string;
  }) => {
    if (!tenantId || !cutShift) return;

    const shift = cutShift.shift;

    const result = await quickAddSchedulerApi({
      tenant_id: tenantId,
      date: input.date,
      worker_id: input.workerId,
      worker_name: input.workerName,
      worker_label: `${input.workerId} — ${input.workerName}`,
      mode: "shift",
      category: normalizeQuickAddCategory(shift.shift),
      outlet_id: shift.outletId || "",
      outlet_name: shift.outletName || "",
      start: typeof shift.start === "string" ? shift.start : "",
      end: typeof shift.end === "string" ? shift.end : "",
      remarks: typeof shift.remarks === "string" ? shift.remarks : undefined,
    });

    if (!result.ok) return;

    const deletePk = shift.pk || shift.source_pk || "";
    const deleteSk = shift.sk || shift.source_sk || "";

    if (!deletePk || !deleteSk) {
      console.error(
        "[QuickLoadRoot] missing pk/sk for runtime cut paste delete",
        {
          shift,
        },
      );
      return;
    }

    const deleteResult = await updateRuntimeDeleteStatus({
      tenant_id: tenantId,
      pk: deletePk,
      sk: deleteSk,
      is_deleted: true,
      delete_reason: "runtime_cut_paste",
    });

    if (!deleteResult.ok) {
      console.error("[QuickLoadRoot] runtime cut paste delete failed", {
        shift,
        deleteResult,
      });

      await refreshWorkerDateProjection({
        workerId: cutShift.workerId,
        date: cutShift.date,
        patchAvailability: false,
      });

      return;
    }

    await Promise.all([
      refreshWorkerDateProjection({
        workerId: cutShift.workerId,
        date: cutShift.date,
        patchAvailability: false,
      }),
      refreshWorkerDateProjection({
        workerId: input.workerId,
        date: input.date,
        patchAvailability: false,
      }),
    ]);

    setLastPasteTarget({
      workerId: input.workerId,
      date: input.date,
    });

    setCutShift(null);
  };
  const effectiveWeekStartDate = normalizeToSchedulerWeekStart(
    filters.weekStartDate || startDate || getSchedulerWeekStartDate(),
  );
  const effectiveMonthStartDate = [
    filters.year,
    String(filters.month).padStart(2, "0"),
    "01",
  ].join("-");

  const effectiveMonthEndDate = [
    filters.year,
    String(filters.month).padStart(2, "0"),
    String(new Date(filters.year, filters.month, 0).getDate()).padStart(2, "0"),
  ].join("-");

  const activeMonthRangeKey = `${effectiveMonthStartDate}:${effectiveMonthEndDate}`;

  const effectiveCustomStartDate =
    filters.customStartDate || effectiveWeekStartDate;

  const effectiveCustomEndDate =
    filters.customEndDate || filters.customStartDate || effectiveWeekStartDate;

  const activeCustomRangeKey = `${effectiveCustomStartDate}:${effectiveCustomEndDate}`;

  const monthRuntimeReady =
    monthRuntimeRows.length > 0 && monthRuntimeRangeKey === activeMonthRangeKey;

  const customRuntimeReady =
    customRuntimeRows.length > 0 &&
    customRuntimeRangeKey === activeCustomRangeKey;

  const quickLoadState = useMemo(() => {
    if (typeof schedulerState !== "object" || schedulerState === null) {
      return buildQuickLoadState({});
    }

    const record = schedulerState as Record<string, unknown>;

    const baseRows = toBoardRows(
      Array.isArray(record.slots)
        ? record.slots
        : Array.isArray(record.schedule_rows)
          ? record.schedule_rows
          : Array.isArray(record.rows)
            ? record.rows
            : [],
    );

    const projectedRows = runtimeReplacementSlices.reduce(
      (rows, slice) =>
        replaceBoardRowsForWorkerDate({
          currentRows: rows,
          replacementRows: slice.rows,
          workerId: slice.workerId,
          date: slice.date,
        }),
      baseRows,
    );

    // console.log("[quickload][projectedRows]", {
    //   baseRowsCount: baseRows.length,
    //   slices: runtimeReplacementSlices.map((slice) => ({
    //     workerId: slice.workerId,
    //     date: slice.date,
    //     rowCount: slice.rows.length,
    //   })),
    //   projectedRowsCount: projectedRows.length,
    //   offRows: projectedRows.filter((row) => {
    //     const record = row as unknown as Record<string, unknown>;
    //     return String(record["shift"] ?? "").toUpperCase() === "OFF";
    //   }),
    // });

    const normalizedSchedulerState = {
      ...record,
      slots: projectBoardRows({
        baseRows:
          filters.periodMode === "month"
            ? monthRuntimeReady
              ? monthRuntimeRows
              : []
            : filters.periodMode === "custom"
              ? customRuntimeReady
                ? customRuntimeRows
                : []
              : projectedRows,
        injectedRows: [],
        optimisticDeletedRowIds: [],
      }),
    };

    const nextQuickLoadState = buildQuickLoadState(
      normalizedSchedulerState as Parameters<typeof buildQuickLoadState>[0],
    );

    return nextQuickLoadState;
  }, [
    schedulerState,
    runtimeReplacementSlices,
    filters.periodMode,
    monthRuntimeReady,
    monthRuntimeRows,
    customRuntimeReady,
    customRuntimeRows,
  ]);

  const effectiveToolbarStartDate =
    filters.periodMode === "month"
      ? effectiveMonthStartDate
      : effectiveWeekStartDate;

  useEffect(() => {
    if (filters.periodMode !== "month") {
      return;
    }

    const rangeKey = activeMonthRangeKey;

    if (monthRuntimeRangeKey === rangeKey) {
      return;
    }

    let cancelled = false;

    async function loadMonthRuntimeRows(): Promise<void> {
      setMonthRuntimeLoading(true);

      try {
        const result = await fetchRuntimeRowsForDateRange({
          tenant_id: tenantId,
          start_date: effectiveMonthStartDate,
          end_date: effectiveMonthEndDate,
        });

        if (!result.ok) {
          return;
        }

        if (cancelled) {
          return;
        }

        const replacementRows = unknownRowsToBoardRows(result.items ?? []);

        requestAnimationFrame(() => {
          if (cancelled) {
            return;
          }

          setMonthRuntimeRows(replacementRows);
          setMonthRuntimeRangeKey(rangeKey);
        });
      } catch (error) {
        console.error(
          "[QuickLoadRoot] failed to load month runtime rows",
          error,
        );
      } finally {
        if (!cancelled) {
          setMonthRuntimeLoading(false);
        }
      }
    }

    void loadMonthRuntimeRows();

    return () => {
      cancelled = true;
    };
  }, [
    filters.periodMode,
    tenantId,
    effectiveMonthStartDate,
    effectiveMonthEndDate,
    activeMonthRangeKey,
    monthRuntimeRangeKey,
  ]);

  useEffect(() => {
    if (filters.periodMode !== "custom") {
      return;
    }

    const rangeKey = activeCustomRangeKey;

    if (customRuntimeRangeKey === rangeKey) {
      return;
    }

    let cancelled = false;

    async function loadCustomRuntimeRows(): Promise<void> {
      setCustomRuntimeLoading(true);

      try {
        const result = await fetchRuntimeRowsForDateRange({
          tenant_id: tenantId,
          start_date: effectiveCustomStartDate,
          end_date: effectiveCustomEndDate,
        });

        if (!result.ok) {
          return;
        }

        if (cancelled) {
          return;
        }

        const replacementRows = unknownRowsToBoardRows(
          extractRuntimeRangeItems(result),
        );

        requestAnimationFrame(() => {
          if (cancelled) {
            return;
          }

          setCustomRuntimeRows(replacementRows);
          setCustomRuntimeRangeKey(rangeKey);
        });
      } catch (error) {
        console.error(
          "[QuickLoadRoot] failed to load custom runtime rows",
          error,
        );
      } finally {
        if (!cancelled) {
          setCustomRuntimeLoading(false);
        }
      }
    }

    void loadCustomRuntimeRows();

    return () => {
      cancelled = true;
    };
  }, [
    filters.periodMode,
    tenantId,
    effectiveCustomStartDate,
    effectiveCustomEndDate,
    activeCustomRangeKey,
    customRuntimeRangeKey,
  ]);

  const availabilityLookup = useMemo(() => {
    const lookup = new Map<string, QuickLoadAvailabilityOverlay[]>();

    for (const overlay of availabilityOverlays) {
      const key = `${normalizeWorkerIdForAvailability(
        overlay.workerId,
      )}#${overlay.date}`;

      const current = lookup.get(key);

      if (current) {
        current.push(overlay);
        continue;
      }

      lookup.set(key, [overlay]);
    }

    return lookup;
  }, [availabilityOverlays]);

  const workerWeekRows = useMemo(() => {
    const rows =
      filters.periodMode === "custom"
        ? buildWorkerDateRangeRows({
          quickLoadState,
          startDate: filters.customStartDate || effectiveWeekStartDate,
          endDate:
            filters.customEndDate ||
            filters.customStartDate ||
            effectiveWeekStartDate,
          workerIds: filters.workerIds,
          outletIds: filters.outletIds,
        })
        : buildWorkerWeekRows({
          quickLoadState,
          startDate: effectiveWeekStartDate,
          workerIds: filters.workerIds,
          outletIds: filters.outletIds,
        });

    const rowsWithAvailability = rows.map((row) => {
      const workerAvailabilityKeyPrefix = normalizeWorkerIdForAvailability(
        row.worker.id,
      );

      return {
        ...row,
        days: row.days.map((day) => ({
          ...day,
          availability:
            availabilityLookup.get(
              `${workerAvailabilityKeyPrefix}#${day.date}`,
            ) ?? [],
        })),
      };
    });

    const filteredRows = rowsWithAvailability.filter((row) => {
      const isMiscCrew =
        row.worker.id === "MISC_CREW" || row.worker.name === "MISC_CREW";

      const hasAvailabilityResponse = row.days.some(
        (day) => (day.availability ?? []).length > 0,
      );

      const matchesEmployment =
        filters.employmentFilter === undefined ||
        filters.employmentFilter === "all" ||
        row.worker.workerType === filters.employmentFilter;

      if (!isMiscCrew && !matchesEmployment) {
        return false;
      }

      const selectedOutletIds = filters.outletIds.filter(
        (outletId) => outletId !== "all",
      );

      const matchesOutlet =
        selectedOutletIds.length === 0 ||
        row.days.some((day) =>
          day.shifts.some((shift) =>
            selectedOutletIds.includes(shift.outletId),
          ),
        );

      if (!isMiscCrew && !matchesOutlet) {
        return false;
      }

      const selectedPayRate = normalizePayRateFilterValue(
        filters.payRateFilter,
      );

      const matchesPayRate =
        selectedPayRate === null ||
        row.days.some((day) =>
          day.shifts.some(
            (shift) =>
              normalizePayRateFilterValue(shift.payRate) === selectedPayRate,
          ),
        );

      if (!isMiscCrew && !matchesPayRate) {
        return false;
      }

      const selectedRemarks = (filters.remarksFilter ?? "")
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);

      const matchesRemarks =
        selectedRemarks.length === 0 ||
        row.days.some((day) =>
          day.shifts.some((shift) => {
            const remarks = (shift.remarks ?? "").toLowerCase();

            return selectedRemarks.some((selectedRemark) =>
              remarks.includes(selectedRemark),
            );
          }),
        );

      if (!isMiscCrew && !matchesRemarks) {
        return false;
      }

      if (!isMiscCrew) {
        if (filters.responseFilter === "responded") {
          return hasAvailabilityResponse;
        }

        if (filters.responseFilter === "no_response") {
          return !hasAvailabilityResponse;
        }
      }

      return true;
    });

    // console.log("[quickload][workerWeekRows]", {
    //   rowCount: filteredRows.length,
    //   offDays: filteredRows.flatMap((row) =>
    //     row.days.flatMap((day) =>
    //       day.shifts
    //         .filter((shift) => String(shift.shift ?? "").toUpperCase() === "OFF")
    //         .map((shift) => ({
    //           workerId: row.worker.id,
    //           workerName: row.worker.name,
    //           date: day.date,
    //           shiftId: shift.id,
    //           shift: shift.shift,
    //         })),
    //     ),
    //   ),
    // });

    return filteredRows;
  }, [
    quickLoadState,
    effectiveWeekStartDate,
    filters.periodMode,
    filters.customStartDate,
    filters.customEndDate,
    filters.workerIds,
    filters.outletIds,
    filters.responseFilter,
    filters.employmentFilter,
    filters.payRateFilter,
    filters.remarksFilter,
    availabilityLookup,
  ]);

  const workerMonthRows = useMemo(() => {
    const rows = buildWorkerMonthRows({
      quickLoadState,
      year: filters.year,
      month: filters.month,
      workerIds: filters.workerIds,
      outletIds: filters.outletIds,
    });

    const rowsWithAvailability = rows.map((row) => {
      const workerAvailabilityKeyPrefix = normalizeWorkerIdForAvailability(
        row.worker.id,
      );

      return {
        ...row,
        days: row.days.map((day) => ({
          ...day,
          availability:
            availabilityLookup.get(
              `${workerAvailabilityKeyPrefix}#${day.date}`,
            ) ?? [],
        })),
      };
    });

    return rowsWithAvailability.filter((row) => {
      if (row.worker.active === false) {
        return false;
      }

      const isMiscCrew =
        row.worker.id === "MISC_CREW" || row.worker.name === "MISC_CREW";

      const hasAvailabilityResponse = row.days.some(
        (day) => (day.availability ?? []).length > 0,
      );

      const matchesEmployment =
        filters.employmentFilter === undefined ||
        filters.employmentFilter === "all" ||
        row.worker.workerType === filters.employmentFilter;

      if (!isMiscCrew && !matchesEmployment) {
        return false;
      }

      const selectedOutletIds = filters.outletIds.filter(
        (outletId) => outletId !== "all",
      );

      const matchesOutlet =
        selectedOutletIds.length === 0 ||
        row.days.some((day) =>
          day.shifts.some((shift) =>
            selectedOutletIds.includes(shift.outletId),
          ),
        );

      if (!isMiscCrew && !matchesOutlet) {
        return false;
      }

      const selectedPayRate = normalizePayRateFilterValue(
        filters.payRateFilter,
      );

      const matchesPayRate =
        selectedPayRate === null ||
        row.days.some((day) =>
          day.shifts.some(
            (shift) =>
              normalizePayRateFilterValue(shift.payRate) === selectedPayRate,
          ),
        );

      if (!isMiscCrew && !matchesPayRate) {
        return false;
      }

      const selectedRemarks = (filters.remarksFilter ?? "")
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);

      const matchesRemarks =
        selectedRemarks.length === 0 ||
        row.days.some((day) =>
          day.shifts.some((shift) => {
            const remarks = (shift.remarks ?? "").toLowerCase();

            return selectedRemarks.some((selectedRemark) =>
              remarks.includes(selectedRemark),
            );
          }),
        );

      if (!isMiscCrew && !matchesRemarks) {
        return false;
      }

      if (!isMiscCrew) {
        if (filters.responseFilter === "responded") {
          return hasAvailabilityResponse;
        }

        if (filters.responseFilter === "no_response") {
          return !hasAvailabilityResponse;
        }
      }

      return true;
    });
  }, [
    quickLoadState,
    filters.year,
    filters.month,
    filters.workerIds,
    filters.outletIds,
    filters.responseFilter,
    filters.employmentFilter,
    filters.payRateFilter,
    filters.remarksFilter,
    availabilityLookup,
  ]);

  useEffect(() => {
    onWorkerWeekRowsChange?.(workerWeekRows);
  }, [workerWeekRows, onWorkerWeekRowsChange]);

  const moveRecommendations = useMemo(() => {
    if (!cutShift) {
      return {};
    }

    return scoreMoveTargets({
      selectedShift: cutShift.shift,
      rows: workerWeekRows,
      targetDate: cutShift.date,
      t,
    });
  }, [cutShift, workerWeekRows, t]);

  const visibleWorkerWeekRows = useMemo(() => {
    if (!cutShift) {
      return sortRuntimeWorkerRows(workerWeekRows);
    }

    return sortRuntimeWorkerRows(workerWeekRows, moveRecommendations, {
      anchorWorkerId: cutShift.workerId,
      targetDate: cutShift.date,
    });
  }, [cutShift, workerWeekRows, moveRecommendations]);

  const hasWorkers = quickLoadState.workers.length > 0;
  const isMonthMode = filters.periodMode === "month";
  const isCustomMode = filters.periodMode === "custom";

  const visibleSelectableShifts = useMemo<QuickLoadSelectedShift[]>(() => {
    const sourceRows = isMonthMode ? workerMonthRows : visibleWorkerWeekRows;

    return sourceRows.flatMap((row) =>
      row.days.flatMap((day) =>
        day.shifts.map((shift) => ({
          shift,
          workerId: row.worker.id,
          workerName: row.worker.name,
          date: day.date,
        })),
      ),
    );
  }, [isMonthMode, workerMonthRows, visibleWorkerWeekRows]);

  const selectedSummary = useMemo(() => {
    const totalHours = selectedShifts.reduce(
      (sum, item) => sum + item.shift.durationHours,
      0,
    );

    const totalCost = selectedShifts.reduce((sum, item) => {
      if (
        item.shift.isOff ||
        typeof item.shift.payRate !== "number" ||
        !Number.isFinite(item.shift.payRate)
      ) {
        return sum;
      }

      return sum + item.shift.durationHours * item.shift.payRate;
    }, 0);

    return {
      totalHours: Math.round(totalHours * 100) / 100,
      totalCost: Math.round(totalCost * 100) / 100,
    };
  }, [selectedShifts]);

  const selectAllVisible = useCallback(() => {
    setSelectedShifts(visibleSelectableShifts);
    setSelectionMode(true);
  }, [visibleSelectableShifts]);

  const quickCreateWorkerOptions = useMemo<
    SchedulerQuickAddWorkerOption[]
  >(() => {
    return quickLoadState.workers.map((worker) => ({
      id: worker.id,
      name: worker.name,
      label: worker.label,
      workerType: worker.workerType,
    }));
  }, [quickLoadState.workers]);

  const quickCreateOutletOptions = useMemo(() => {
    return quickLoadState.outlets.map((outlet) => ({
      id: outlet.id,
      name: outlet.name,

      service_start_date: outlet.service_start_date,
      service_end_date: outlet.service_end_date,
      serviceStartDate: outlet.serviceStartDate,
      serviceEndDate: outlet.serviceEndDate,
    }));
  }, [quickLoadState.outlets]);

  const quickCreateTargetDate = quickCreateTarget?.date ?? "";

  function isOutletServiceActive(
    outlet: {
      service_start_date?: string;
      service_end_date?: string;
      serviceStartDate?: string;
      serviceEndDate?: string;
    },
    targetDate: string,
  ): boolean {
    const start =
      outlet.service_start_date?.trim() || outlet.serviceStartDate?.trim();

    const end =
      outlet.service_end_date?.trim() || outlet.serviceEndDate?.trim();

    if (!start && !end) {
      return true;
    }

    if (start && targetDate < start) {
      return false;
    }

    if (end && targetDate > end) {
      return false;
    }

    return true;
  }

  const filteredQuickCreateOutletOptions = useMemo(() => {
    const keyword = quickCreateOutletQuery.trim().toLowerCase();

    const serviceFiltered = quickCreateOutletOptions.filter((outlet) =>
      isOutletServiceActive(outlet, quickCreateTargetDate),
    );

    if (!keyword) {
      return serviceFiltered;
    }

    return serviceFiltered.filter((outlet) => {
      return (
        outlet.name.toLowerCase().includes(keyword) ||
        outlet.id.toLowerCase().includes(keyword)
      );
    });
  }, [
    quickCreateOutletOptions,
    quickCreateOutletQuery,
    quickCreateTargetDate,
  ]);

  const resolveQuickCreateOutletName = useCallback(
    (outletId: string): string => {
      const outlet = quickCreateOutletOptions.find(
        (item) => item.id === outletId,
      );

      return outlet?.name || outletId;
    },
    [quickCreateOutletOptions],
  );

  const handleExportWhatsapp = useCallback(async () => {
    try {
      const text = buildAvailabilityCommunicationText({
        rows: visibleWorkerWeekRows,
        locale: "en-SG",
        channel: "whatsapp",

        labels: {
          title: t("scheduler.quickload.availabilityExport.title"),
          period: t("scheduler.quickload.availabilityExport.period"),
          fullDay: t("scheduler.quickload.availabilityExport.fullDay"),
          after: t("scheduler.quickload.availabilityExport.after"),
          before: t("scheduler.quickload.availabilityExport.before"),
          off: t("scheduler.quickload.availabilityExport.off"),
          leave: t("scheduler.quickload.availabilityExport.leave"),
          school: t("scheduler.quickload.availabilityExport.school"),
          needHelp: t("scheduler.quickload.availabilityExport.needHelp"),
        },
      });

      await navigator.clipboard.writeText(text);

      setWhatsappCopyState("copied");

      window.setTimeout(() => {
        setWhatsappCopyState("idle");
      }, 2000);
    } catch (error) {
      console.error(
        "[QuickLoadRoot] failed to export WhatsApp availability",
        error,
      );
    }
  }, [visibleWorkerWeekRows, t]);
  async function handleCopyAvailabilityLink(input: {
    workerId: string;
    workerName: string;
    employmentType?: string;
    preferredLanguage?: string;
  }): Promise<void> {
    const response = await fetch("/api/workforce/availability/request", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode: "copy_link",
        tenant: tenantId,
        worker_id: input.workerId,
        worker_name: input.workerName,
        employment_type: input.employmentType,
        preferred_language: input.preferredLanguage,
        week_start: startDate,
      }),
    });

    const json = await response.json();

    if (!response.ok || !json.url) {
      throw new Error(json.error || "Failed to create availability link");
    }

    await navigator.clipboard.writeText(json.url);
    setCopiedAvailabilityWorkerId(input.workerId);

    window.setTimeout(() => {
      setCopiedAvailabilityWorkerId((current) =>
        current === input.workerId ? null : current,
      );
    }, 2000);
  }

  const handleSendWorkerWhatsapp = useCallback(
    async (input: {
      workerId: string;
      workerName: string;
      workerType?: string;
    }): Promise<void> => {
      setSendingWhatsappWorkerId(input.workerId);

      window.setTimeout(() => {
        setSendingWhatsappWorkerId((current) =>
          current === input.workerId ? null : current,
        );
      }, 3000);

      const row = visibleWorkerWeekRows.find(
        (item) => item.worker.id === input.workerId,
      );

      const schedulerRecord =
        typeof schedulerState === "object" && schedulerState !== null
          ? (schedulerState as Record<string, unknown>)
          : {};

      const runtimeSlots = Array.isArray(schedulerRecord["slots"])
        ? (schedulerRecord["slots"] as JobSlot[])
        : [];

      const rowSlotIds = new Set(
        row?.days.flatMap((day) => day.shifts.map((shift) => shift.id)) ?? [],
      );

      const weeklyVisibleSlots = runtimeSlots.filter((slot: JobSlot) => {
        const record = slot as unknown as Record<string, unknown>;

        const slotId = String(record["id"] ?? "").trim();

        const slotWorkerId = String(
          record["assigned_worker_id"] ?? record["worker_id"] ?? "",
        ).trim();

        return rowSlotIds.has(slotId) || slotWorkerId === input.workerId;
      });

      const notifySummary = buildWorkerWeekNotifySummary(weeklyVisibleSlots);

      const sendableSlots = notifySummary.sendableSlots;

      let previewItems: FrontendDispatchItem[] = [];
      let skippedItems: FrontendDispatchItem[] = [];

      const firstSlot = sendableSlots[0] ?? weeklyVisibleSlots[0];

      if (firstSlot?.id && onPreviewNotifySlot) {
        try {
          const previewResult = await onPreviewNotifySlot(firstSlot.id);

          previewItems = normalizeQuickLoadPreviewDispatchItems(
            previewResult.preview_items ?? previewResult.items,
          );

          skippedItems = normalizeQuickLoadPreviewDispatchItems(
            previewResult.skipped_items,
          );
        } catch {
          previewItems = [];
          skippedItems = [];
        }
      }

      setWhatsappWorkerModal({
        workerId: input.workerId,
        workerName: input.workerName,
        workerType: input.workerType || row?.worker.workerType || "",
        slots: weeklyVisibleSlots,
        sendableSlots,
        weeklyVisibleSlots,
        previewItems,
        skippedItems,
        isResend: notifySummary.isResend,
      });
    },
    [visibleWorkerWeekRows, schedulerState, onPreviewNotifySlot],
  );

  async function handleConfirmSendWorkerWhatsapp(
    selectedSlots?: JobSlot[],
    phoneOverride?: string,
  ): Promise<void> {
    if (!whatsappWorkerModal) return;

    try {
      setSendingWhatsappWorkerId(whatsappWorkerModal.workerId);

      if (!onNotifyWorkerSlots) {
        return;
      }

      const runtimeNotifySlots = selectedSlots?.length
        ? selectedSlots
        : whatsappWorkerModal.sendableSlots;

      const slotIds = runtimeNotifySlots.map((slot) => slot.id).filter(Boolean);

      if (!slotIds.length) {
        return;
      }

      const notifyResult = await onNotifyWorkerSlots(slotIds, {
        phoneOverride: phoneOverride?.trim() || undefined,
        mode: "worker_weekly",
        workerId: whatsappWorkerModal.workerId,
      });

      if (!notifyResult.ok) {
        return;
      }

      setWhatsappWorkerModal(null);
    } finally {
      setSendingWhatsappWorkerId(null);
    }
  }

  const handleLastPasteTargetConsumed = useCallback(() => {
    setLastPasteTarget(null);
  }, []);

  const handleCutShiftToggle = useCallback(
    (input: {
      shift: QuickLoadShift;
      workerId: string;
      workerName: string;
      date: string;
    }) => {
      setCutShift((current) => {
        if (current?.shift.id === input.shift.id) {
          return null;
        }

        return input;
      });
    },
    [],
  );

  const handleSendWorkerWhatsappClick = useCallback(
    (input: { workerId: string; workerName: string; workerType?: string }) => {
      void handleSendWorkerWhatsapp(input);
    },
    [handleSendWorkerWhatsapp],
  );

  return (
    <section className="flex h-full min-h-0 flex-col bg-slate-50 dark:bg-slate-950">
      <div className="relative shrink-0 border-b border-slate-200 bg-white px-3 dark:border-slate-800 dark:bg-slate-950">
        <div
          className={`relative transition-all duration-300 ease-in-out ${showFilters
            ? "max-h-[520px] overflow-visible opacity-100 py-1 sm:max-h-[360px] lg:max-h-[220px]"
            : "max-h-0 overflow-hidden opacity-0"
            }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="relative min-w-[280px] flex-1 overflow-visible">
              <QuickLoadToolbar
                tenantId={tenantId}
                filters={{
                  ...filters,
                  weekStartDate: effectiveToolbarStartDate,
                }}
                workers={quickLoadState.workers}
                outlets={quickLoadState.outlets}
                outletGroups={quickLoadState.outletGroups}
                remarkOptions={remarkOptions}
                onChange={setFilters}
                onDateRangeChange={onDateRangeChange}
              />
            </div>

            <button
              type="button"
              onClick={handleExportWhatsapp}
              disabled={visibleWorkerWeekRows.length === 0}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              {whatsappCopyState === "copied" ? (
                <Check size={13} />
              ) : (
                <Copy size={13} />
              )}
              {whatsappCopyState === "copied"
                ? t("scheduler.quickload.exportWhatsappCopied")
                : t("scheduler.quickload.exportWhatsapp")}
            </button>
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectionMode}
              className={bulkToolbarButtonClass}
            >
              {selectionMode
                ? t("scheduler.quickload.bulkCancelSelect")
                : t("scheduler.quickload.bulkSelect")}
            </button>

            {selectionMode ? (
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {selectedShifts.length}{" "}
                {t("scheduler.quickload.bulkSelectedCount")} ·{" "}
                {selectedSummary.totalHours}h · $
                {selectedSummary.totalCost.toFixed(2)}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {selectionMode && selectedShifts.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setBulkEditOpen(true);
                  }}
                  className={bulkToolbarButtonClass}
                >
                  {t("scheduler.quickload.bulkEdit")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleBulkConfirmationStatus("CONFIRMED");
                  }}
                  className={bulkToolbarButtonClass}
                >
                  {t("scheduler.quickload.bulkConfirm")}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void handleBulkConfirmationStatus("NOT_CONFIRMED");
                  }}
                  className={bulkToolbarButtonClass}
                >
                  {t("scheduler.quickload.bulkNotConfirmed")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleBulkDelete();
                  }}
                  className={bulkToolbarButtonClass}
                >
                  {t("scheduler.quickload.bulkDelete")}
                </button>
              </>
            ) : null}
            {selectionMode ? (
              <button
                type="button"
                onClick={selectAllVisible}
                disabled={visibleSelectableShifts.length === 0}
                className={bulkToolbarButtonClass}
              >
                {t("scheduler.quickload.bulkSelectAllVisible")}
              </button>
            ) : null}

            {selectionMode && selectedShifts.length > 0 ? (
              <button
                type="button"
                onClick={clearSelection}
                className={bulkToolbarButtonClass}
              >
                {t("scheduler.quickload.bulkClearSelection")}
              </button>
            ) : null}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          {isLoading ? (
            <div className="p-4">
              <div className="relative h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div className="absolute inset-y-0 left-0 w-1/3 animate-[slide_1.2s_linear_infinite] rounded-full bg-blue-500" />
              </div>

              <style jsx>{`
              @keyframes slide {
                0% {
                  transform: translateX(-100%);
                }
                100% {
                  transform: translateX(300%);
                }
              }
            `}</style>
            </div>
          ) : !hasWorkers ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
              {t("scheduler.quickload.loading")}
            </div>
          ) : (
            isMonthMode
              ? workerMonthRows.length === 0
              : workerWeekRows.length === 0
          ) ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
              {t("scheduler.quickload.noData")}
            </div>
          ) : (
            <>
              {cutShift ? (
                <div className="border-b border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                  {t("scheduler.quickload.movingShift")}: {cutShift.date} ·{" "}
                  {cutShift.shift.start || "-"}-{cutShift.shift.end || "-"} ·{" "}
                  {cutShift.shift.outletName ||
                    cutShift.shift.outletShortCode ||
                    cutShift.shift.outletId ||
                    cutShift.shift.shift ||
                    "-"}
                  <button
                    type="button"
                    onClick={() => setCutShift(null)}
                    className="ml-3 underline"
                  >
                    {t("common.cancel")}
                  </button>
                </div>
              ) : null}

              {autoAssignFeedbackMessage ? (
                <div
                  className={[
                    "border-b px-3 py-2 text-xs font-semibold",
                    autoAssignFeedbackTone === "error"
                      ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
                      : autoAssignFeedbackTone === "warning"
                        ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300",
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 truncate">
                      {t("scheduler.masterData.scheduleGeneration.successTitle")}:{" "}
                      {autoAssignFeedbackMessage}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {autoAssignUndoVisible ? (
                        <button
                          type="button"
                          onClick={() => {
                            void onUndoLastAutoAssign?.();
                          }}
                          disabled={autoAssignUndoLoading}
                          className="rounded-full border border-current bg-white/80 px-2.5 py-1 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-950/80"
                        >
                          {autoAssignUndoLoading
                            ? t(
                              "scheduler.masterData.scheduleGeneration.undoLoading",
                            )
                            : t("scheduler.masterData.scheduleGeneration.undo")}
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => {
                          onDismissAutoAssignFeedback?.();
                        }}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/70 dark:hover:bg-slate-900/70"
                        aria-label={t("scheduler.actions.dismiss")}
                        title={t("scheduler.actions.dismiss")}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
              {isMonthMode ? (
                <div className="relative h-full min-h-0">
                  {monthRuntimeLoading ? (
                    <div className="pointer-events-none absolute right-4 top-4 z-30 rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs font-semibold text-slate-500 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-950/90 dark:text-slate-300">
                      {t("scheduler.quickload.loadingMonth")}
                    </div>
                  ) : null}

                  <WorkerMonthView
                    tenantId={tenantId}
                    year={filters.year}
                    month={filters.month}
                    rows={workerMonthRows}
                    selectionMode={selectionMode}
                    selectedShiftIds={selectedShiftIds}
                    onToggleShiftSelection={handleToggleShiftSelection}
                  />
                </div>
              ) : isCustomMode ? (
                <div className="relative h-full min-h-0">
                  {customRuntimeLoading ? (
                    <div className="pointer-events-none absolute right-4 top-4 z-30 rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs font-semibold text-slate-500 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-950/90 dark:text-slate-300">
                      {t("scheduler.quickload.loading")}
                    </div>
                  ) : null}

                  <WorkerDateRangeCalendarView
                    tenantId={tenantId}
                    startDate={effectiveCustomStartDate}
                    endDate={effectiveCustomEndDate}
                    rows={visibleWorkerWeekRows}
                    selectionMode={selectionMode}
                    selectedShiftIds={selectedShiftIds}
                    onToggleShiftSelection={handleToggleShiftSelection}
                  />
                </div>
              ) : (
                <WorkerWeekView
                  tenantId={tenantId}
                  startDate={effectiveWeekStartDate}
                  rows={visibleWorkerWeekRows}
                  lastPasteTarget={lastPasteTarget}
                  onLastPasteTargetConsumed={handleLastPasteTargetConsumed}
                  filters={filters}
                  moveRecommendations={moveRecommendations}
                  cutShiftId={cutShift?.shift.id ?? null}
                  cutShiftDate={cutShift?.date ?? null}
                  onCutShift={handleCutShiftToggle}
                  onPasteShift={handlePasteShift}
                  onQuickAdd={openQuickCreate}
                  onQuickDelete={handleQuickDelete}
                  onQuickEdit={openQuickEdit}
                  onUpdateConfirmationStatus={onUpdateConfirmationStatus}
                  onRefreshWorkerDate={refreshWorkerDateProjection}
                  onCopyAvailabilityLink={handleCopyAvailabilityLink}
                  copiedAvailabilityWorkerId={copiedAvailabilityWorkerId}
                  onSendWorkerWhatsapp={handleSendWorkerWhatsappClick}
                  sendingWhatsappWorkerId={sendingWhatsappWorkerId}
                  selectionMode={selectionMode}
                  selectedShiftIds={selectedShiftIds}
                  onToggleShiftSelection={handleToggleShiftSelection}
                />
              )}
            </>
          )}
        </div>
      </div>
      {quickCreateTarget ? (
        <SchedulerQuickAddModal
          payRateOptions={payRateOptions}
          remarkOptions={remarkOptions}
          open={quickCreateOpen}
          onClose={() => {
            setQuickCreateOpen(false);
            setQuickCreateTarget(null);
            setEditingShift(null);
          }}
          mode={editingShift ? "edit" : "create"}
          onSave={async () => {
            if (!tenantId || !quickCreateTarget) {
              return;
            }

            setQuickCreateSaving(true);

            try {
              if (editingShift) {
                const target = quickCreateTarget;
                const shiftToEdit = editingShift;

                if (!target || !shiftToEdit) {
                  return;
                }
                const pk = editingShift.pk || editingShift.source_pk || "";
                const sk = editingShift.sk || editingShift.source_sk || "";

                if (!pk || !sk) {
                  console.error(
                    "[QuickLoadRoot] missing pk/sk for runtime edit",
                    {
                      editingShift,
                    },
                  );
                  return;
                }

                const trimmedPayRate = quickCreateDraft.payRate.trim();

                const shouldClearPayRate = trimmedPayRate === "";

                const payRate = shouldClearPayRate
                  ? undefined
                  : Number(trimmedPayRate);

                const result = await updateRuntimeAssignment({
                  tenant_id: tenantId,
                  pk,
                  sk,
                  worker_id: target.workerId,
                  worker_name: target.workerName,
                  worker_label: `${target.workerId} — ${target.workerName}`,
                  remarks: quickCreateDraft.remarks,
                  start: quickCreateDraft.startTime,
                  end: quickCreateDraft.endTime,
                  shift: `${quickCreateDraft.startTime}-${quickCreateDraft.endTime}`,
                  outlet_id: quickCreateDraft.locationId,
                  outlet_name: resolveQuickCreateOutletName(
                    quickCreateDraft.locationId,
                  ),
                  pay_rate: payRate,
                  pay_rate_source: payRate === undefined ? undefined : "MANUAL",
                  clear_pay_rate: shouldClearPayRate,
                });

                if (!result.ok) {
                  console.error(
                    "[QuickLoadRoot] runtime edit save failed",
                    JSON.stringify(result, null, 2),
                  );
                  return;
                }

                const previousWorkerId =
                  result.previous_worker_id || editingShift.workerId;

                const newWorkerId =
                  result.new_worker_id || quickCreateTarget.workerId;

                const patchDate = quickCreateTarget.date;

                setQuickCreateOpen(false);
                setQuickCreateTarget(null);
                setEditingShift(null);

                if (previousWorkerId && previousWorkerId !== newWorkerId) {
                  await Promise.all([
                    refreshWorkerDateProjection({
                      workerId: previousWorkerId,
                      date: patchDate,
                      patchAvailability: false,
                    }),
                    refreshWorkerDateProjection({
                      workerId: newWorkerId,
                      date: patchDate,
                      patchAvailability: false,
                    }),
                  ]);

                  setLastPasteTarget({
                    workerId: newWorkerId,
                    date: patchDate,
                  });
                } else {
                  const optimisticRows = result.item
                    ? unknownRowsToBoardRows([result.item])
                    : [];

                  if (optimisticRows.length > 0) {
                    patchRuntimeWorkerDateRows({
                      workerId: newWorkerId,
                      date: patchDate,
                      rows: optimisticRows,
                    });
                  }

                  void refreshWorkerDateProjection({
                    workerId: newWorkerId,
                    date: patchDate,
                    patchAvailability: false,
                  });
                }

                return;
              }
              const result = await quickAddSchedulerApi({
                tenant_id: tenantId,
                date: quickCreateTarget.date,
                worker_id: quickCreateTarget.workerId,
                worker_name: quickCreateTarget.workerName,
                worker_label: `${quickCreateTarget.workerId} — ${quickCreateTarget.workerName}`,
                mode: quickCreateDraft.mode,
                category: quickCreateDraft.category,
                outlet_id: quickCreateDraft.locationId,
                outlet_name: resolveQuickCreateOutletName(
                  quickCreateDraft.locationId,
                ),
                start: quickCreateDraft.startTime,
                end: quickCreateDraft.endTime,
                remarks: quickCreateDraft.remarks || undefined,

                pay_rate:
                  quickCreateDraft.payRate.trim() === ""
                    ? undefined
                    : Number(quickCreateDraft.payRate),

                pay_rate_source:
                  quickCreateDraft.payRate.trim() === "" ? undefined : "manual",
              });

              if (!result.ok || !result.item) {
                console.error("[QuickLoadRoot] quick add save failed", result);
                return;
              }

              const patchWorkerId = quickCreateTarget.workerId;
              const patchDate = quickCreateTarget.date;

              setQuickCreateOpen(false);
              setQuickCreateTarget(null);

              await refreshWorkerDateProjection({
                workerId: patchWorkerId,
                date: patchDate,
                patchAvailability: false,
              });
            } catch (error) {
              console.error("[QuickLoadRoot] quick add crashed", error);
            } finally {
              setQuickCreateSaving(false);
            }
          }}
          saving={quickCreateSaving}
          draft={quickCreateDraft}
          setDraft={setQuickCreateDraft}
          outletQuery={quickCreateOutletQuery}
          setOutletQuery={setQuickCreateOutletQuery}
          filteredOutletOptions={filteredQuickCreateOutletOptions}
          allOutletOptions={quickCreateOutletOptions}
          startOptions={QUICK_ADD_TIME_OPTIONS}
          endOptions={
            quickCreateDraft.startTime
              ? getEndTimeOptionsAfter(quickCreateDraft.startTime)
              : QUICK_ADD_TIME_OPTIONS
          }
          applyDuration={(durationHours) => {
            const nextEnd = addHoursToTimeOption(
              quickCreateDraft.startTime,
              durationHours,
            );

            if (!nextEnd) return;

            setQuickCreateDraft((current) => ({
              ...current,
              endTime: nextEnd,
            }));
          }}
          error=""
          fieldErrors={{}}
          workerLabel={quickCreateTarget.workerName}
          workerId={quickCreateTarget.workerId}
          dateLabel={quickCreateTarget.date}
          workerOptions={quickCreateWorkerOptions}
          selectedWorkerId={quickCreateTarget.workerId}
          selectedWorkerName={quickCreateTarget.workerName}
          onWorkerChange={(worker) => {
            setQuickCreateTarget((current) => {
              if (!current) return current;

              return {
                ...current,
                workerId: worker.id,
                workerName: worker.name,
              };
            });
          }}
        />
      ) : null}
      <SchedulerBulkEditModal
        open={bulkEditOpen}
        saving={quickCreateSaving}
        selectedShifts={selectedShifts}
        draft={bulkEditDraft}
        setDraft={setBulkEditDraft}
        workerOptions={quickCreateWorkerOptions}
        outletOptions={quickCreateOutletOptions}
        startOptions={QUICK_ADD_TIME_OPTIONS}
        endOptions={
          bulkEditDraft.updateStartTime && bulkEditDraft.startTime
            ? getEndTimeOptionsAfter(bulkEditDraft.startTime)
            : QUICK_ADD_TIME_OPTIONS
        }
        payRateOptions={payRateOptions}
        remarkOptions={remarkOptions}
        onClose={() => {
          setBulkEditOpen(false);
        }}
        onApply={handleBulkEditApply}
      />

      <SchedulerSingleNotifyConfirmModal
        open={!!whatsappWorkerModal}
        submitting={!!sendingWhatsappWorkerId}
        onClose={() => {
          if (sendingWhatsappWorkerId) return;
          setWhatsappWorkerModal(null);
        }}
        onConfirm={async (
          phoneOverride?: string,
          selectedSlots?: JobSlot[],
        ) => {
          if (!whatsappWorkerModal) return;

          await handleConfirmSendWorkerWhatsapp(selectedSlots, phoneOverride);
        }}
        workerId={whatsappWorkerModal?.workerId || ""}
        workerName={whatsappWorkerModal?.workerName || ""}
        workerType={whatsappWorkerModal?.workerType || ""}
        phone=""
        slots={whatsappWorkerModal?.slots || []}
        sendableSlots={whatsappWorkerModal?.sendableSlots || []}
        previewItems={whatsappWorkerModal?.previewItems || []}
        skippedItems={whatsappWorkerModal?.skippedItems || []}
        isResend={whatsappWorkerModal?.isResend === true}
      />
    </section>
  );
}