"use client";

/* ======================================================================
   src/components/scheduler/ui/WeeklyBoardAssignmentCard.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Extracted draggable assignment card from SchedulerWeeklyBoard.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - EXTRACT: move DraggableAssignmentCard out of SchedulerWeeklyBoard
   - KEEP: UI, dnd behavior, dispatch-state rendering unchanged
   - FIX: restore formatTimeOptionLabel import from quickAddTime

   2026-04-13
   - HARDEN: align card badge/state rendering with Phase 2 final dispatch model
   - REMOVE: legacy display_state branches (rejected/skipped/ignored/already_dispatched)
   - CHANGE: derive blocked/already-notified UI from blocked_reason instead of legacy UI-only states
   - KEEP: drag, edit, delete, and visual structure unchanged
  2026-04-13 (PHASE 2 — ATTEMPT CONTRACT SUPPORT)
  - ADD: new props:
    → attemptCount?: number
    → latestAttemptNo?: number
  - CHANGE: component now accepts attempt metadata from parent
  - KEEP: existing UI rendering unchanged (no attempt badge yet)
  - KEEP: display_state remains primary UI driver
  - KEEP: no logic duplication from dispatch layer
  - ALIGN: card is pure UI consumer of dispatchView

  2026-04-17
  - FIX: Slot time display missing for copied schedules (Copy Prev Week)
  - FIX: Time display now falls back to shift when start/end are missing
  - ADD: parseShiftToTimeRange helper
  - CHANGE: Time rendering now uses computed displayStart / displayEnd
  - KEEP: Existing UI layout and styling unchanged

  2026-05-08
  - ADD: dedicated manual_review runtime UI state
  - ADD: orange runtime card projection for supervisor follow-up
  - ADD: Needs Review runtime badge
  - FIX: separate manual_review semantics from generic blocked/non-sendable states
  - KEEP: existing sendable/pending/accepted/rejected rendering unchanged
  - KEEP: drag/drop/runtime behavior unchanged
  - ALIGN: card UI with backend runtime_state projection truth

  2026-05-24
    - FIX: remove incorrect Blocked badge rendering for non-blocked dispatch states
    - CHANGE: decouple Blocked badge from blocked_reason presence
    - CHANGE: prevent sendable (Ready) and pending states from being marked as blocked
    - REMOVE: dependency on blocked_reason as primary UI trigger for Blocked badge
    - ALIGN: UI badge rendering strictly with dispatch display_state contract
    - RESULT: Ready, Pending, Confirmed, and Review states display correctly without false Blocked indicators

    2026-05-26
    - REMOVE: Shift button

    2026-06-02
    - Refined card hover behavior by introducing scoped card hover group (group/card).
    - Prevented delete actions from being triggered by neighboring card hover expansion areas.
    - Preserved remark-card auto-expand functionality without affecting delete button visibility logic.
    - Improved hover interaction consistency for dense multi-card scheduler layouts.
   ====================================================================== */

import React from "react";
import { useDraggable } from "@dnd-kit/core";

import { useI18n } from "@/i18n/LanguageProvider";

import type { JobSlot } from "../types";
import type { FrontendSlotDispatchView } from "../workspace/dispatch/dispatchTypes";
import {
  formatDurationHours,
  getOutletLabel,
  getShiftLabel,
  getSlotDurationHours,
  getSlotRemarks,
  getSlotStatus,
  getString,
  getWorkerId,
} from "../workspace/utils/weeklyBoardHelpers";
import { formatTimeOptionLabel } from "../workspace/utils/quickAddTime";


export type DragCardData = {
  type: "slot-card";
  slotId: string;
  sourceWorkerId: string;
  dayKey: string;
};

function getResolvedAssignedWorkerId(slot: JobSlot): string {
  const record = slot as unknown as Record<string, unknown>;

  return (
    getString(record["assigned_worker_id"]).trim() ||
    getString(record["worker_id"]).trim() ||
    getWorkerId(slot) ||
    `UNKNOWN_${slot.id}`
  );
}

function parseShiftToTimeRange(shift?: string): {
  start?: string;
  end?: string;
} {
  if (!shift) return {};

  const parts = shift.split("-");
  if (parts.length !== 2) return {};

  return {
    start: parts[0]?.trim(),
    end: parts[1]?.trim(),
  };
}

export default function WeeklyBoardAssignmentCard(props: {
  slot: JobSlot;
  dispatchView: FrontendSlotDispatchView;
  onEdit: (slotId: string) => void;
  onDelete: (slotId: string) => void;
  onNotify: (slotId: string) => void;
  onInlineAdd?: () => void;
  deleting?: boolean;
  notifying?: boolean;
  showRemarks?: boolean;
  attemptCount?: number;
  latestAttemptNo?: number;
}) {
  const {
    slot,
    dispatchView,
    onEdit,
    onDelete,
    onNotify,
    onInlineAdd,
    deleting = false,
    notifying = false,
    showRemarks = false,
  } = props;

  const { t } = useI18n();

  const workerId = getResolvedAssignedWorkerId(slot);
  const dayKey = String(slot.dow);

  const isMiscCrew =
    workerId.trim().toUpperCase() === "MISC_CREW";
  const remarks = getSlotRemarks(slot);
  const outletLabel = getOutletLabel(slot);
  const shiftLabel = getShiftLabel(slot).toUpperCase();

  const isOff =
    getSlotStatus(slot) === "OFF" ||
    outletLabel.toUpperCase() === "OFF" ||
    shiftLabel === "OFF";

  const slotRecord = slot as unknown as Record<string, unknown>;
  const outletId = getString(slotRecord["outlet_id"]).toUpperCase();
  const category = getString(slotRecord["category"]).toUpperCase();

  const isSchool =
    category === "SCHOOL" ||
    outletId === "SCHOOL" ||
    shiftLabel === "SCHOOL";

  const isStandby =
    category === "STANDBY" ||
    outletId === "IHM_STANDBY";

  const isDiscipline =
    getSlotStatus(slot) === "DISCIPLINE_ISSUE" ||
    outletId === "DISCIPLINE_ISSUE" ||
    shiftLabel === "DISCIPLINE_ISSUE";

  const displayState = dispatchView.display_state;
  const blockedReason = getString(dispatchView.blocked_reason);

  const isSendable = displayState === "sendable";
  const isPending = displayState === "pending";
  const isAccepted = displayState === "accepted";

  /* ADDITIVE: runtime supervisor follow-up state */
  const isManualReview =
    displayState === "manual_review";


  const isRejected = getSlotStatus(slot) === "REJECTED";

  const isAlreadyNotified =
    blockedReason === "already_notified" ||
    blockedReason === "already_dispatched";

  const isBlocked = false;
  // Boolean(blockedReason) &&
  // !isAlreadyNotified &&
  // !isRejected &&
  // !isManualReview;

  const isNonSendableState =
    !isSendable &&
    !isPending &&
    !isAccepted &&
    !isManualReview;
  const showWhatsappControls = false;

  const statusDotClassName = isMiscCrew
    ? "bg-cyan-500"
    : isOff
      ? "bg-slate-400"
      : isSchool
        ? "bg-blue-400"
        : isStandby
          ? "bg-purple-500"
          : isDiscipline
            ? "bg-red-500"
            : isSendable
              ? "bg-blue-500"
              : isPending
                ? "bg-yellow-400"
                : isAccepted
                  ? "bg-emerald-500"
                  : isManualReview
                    ? "bg-orange-500"
                    : isRejected
                      ? "bg-red-500"
                      : isNonSendableState
                        ? "bg-orange-500"
                        : "bg-slate-400";

  const statusDotLabel = isOff
    ? "OFF"
    : isSendable
      ? "Ready"
      : isPending
        ? "Pending"
        : isAccepted
          ? "Confirmed"
          : isManualReview
            ? "Needs Review"
            : isRejected
              ? "Rejected"
              : isSchool
                ? "School"
                : isStandby
                  ? "Standby"
                  : isDiscipline
                    ? "Discipline Issue"
                    : "Not Sendable";

  const compactOutletLabel = isSchool
    ? "SCHOOL"
    : isOff
      ? "OFF"
      : isStandby
        ? "IHM - STANDBY"
        : outletLabel;

  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `slot:${slot.id}`,
      data: {
        type: "slot-card",
        slotId: slot.id,
        sourceWorkerId: workerId,
        dayKey,
      } satisfies DragCardData,
    });

  const parsedTimeRange = parseShiftToTimeRange(
    getString((slot as unknown as Record<string, unknown>)["shift"])
  );

  const displayStart =
    getString(slotRecord["start"]) ||
    getString(slotRecord["start_time"]) ||
    getString(slotRecord["shift_start"]) ||
    parsedTimeRange.start ||
    "";

  const displayEnd =
    getString(slotRecord["end"]) ||
    getString(slotRecord["end_time"]) ||
    getString(slotRecord["shift_end"]) ||
    parsedTimeRange.end ||
    "";

  const accentClass = isMiscCrew
    ? "bg-cyan-500 dark:bg-cyan-400"
    : isSchool
      ? "bg-blue-400 dark:bg-blue-500"
      : isStandby
        ? "bg-purple-500 dark:bg-purple-500"
        : isOff
          ? "bg-slate-300 dark:bg-slate-700"
          : isDiscipline
            ? "bg-red-500 dark:bg-red-500"
            : isSendable
              ? "bg-blue-500 dark:bg-blue-500"
              : isPending
                ? "bg-yellow-400 dark:bg-yellow-500"
                : isAccepted
                  ? "bg-emerald-500 dark:bg-emerald-500"
                  : isManualReview
                    ? "bg-orange-500 dark:bg-orange-500"
                    : isRejected
                      ? "bg-red-500 dark:bg-red-500"
                      : isNonSendableState
                        ? "bg-orange-500 dark:bg-orange-500"
                        : "bg-slate-300 dark:bg-slate-600";

  return (
    <div
      ref={setNodeRef}
      style={
        transform
          ? {
            transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
          }
          : undefined
      }
      className={[
        [
          "group/card relative w-full overflow-hidden rounded-xl border transition-all duration-200",
          remarks
            ? (
              showRemarks
                ? "h-[80px]"
                : "h-[56px] hover:h-[80px]"
            )
            : "h-[56px]",
        ].join(" "),
        isMiscCrew
          ? "border-cyan-300 bg-cyan-50 dark:border-cyan-800 dark:bg-cyan-950/20"
          : isOff
            ? "border-slate-400 bg-slate-200 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
            : isDiscipline
              ? "border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20"
              : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-950/90",
        !isOff && isSendable
          ? "border-blue-200 bg-blue-50 dark:border-blue-900/40 dark:bg-blue-950/20"
          : "",
        !isOff && isPending
          ? "border-yellow-200 bg-white dark:border-yellow-800/70 dark:bg-slate-950/90"
          : "",
        !isOff && isAccepted
          ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/20"
          : !isOff && isManualReview
            ? "border-orange-300 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/20"
            : "",
        isRejected
          ? "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/20"
          : "",
        isNonSendableState
          ? "border-orange-300 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/20"
          : "",
        "backdrop-blur-sm px-2.5 py-1.5",
        (slot as unknown as Record<string, unknown>)["source"] === "COPY_WEEK"
          ? "animate-[fadeIn_0.25s_ease-out]"
          : "",
        deleting ? "pointer-events-none scale-[0.98] opacity-40 blur-[1px]" : "",
        isMiscCrew
          ? "ring-2 ring-cyan-300 shadow-[0_0_0_1px_rgba(6,182,212,0.15),0_10px_24px_rgba(6,182,212,0.12)]"
          : isPending
            ? "ring-1 ring-yellow-200/70 shadow-[0_6px_18px_rgba(234,179,8,0.08)]"
            : "",
        isAccepted
          ? "ring-2 ring-emerald-300 shadow-[0_0_0_1px_rgba(16,185,129,0.20),0_10px_28px_rgba(16,185,129,0.18)]"
          : isManualReview
            ? "ring-1 ring-orange-200/80 shadow-[0_6px_18px_rgba(249,115,22,0.10)]"
            : "",
        isRejected
          ? "ring-2 ring-red-300 shadow-[0_0_0_1px_rgba(239,68,68,0.18),0_10px_24px_rgba(239,68,68,0.10)]"
          : "",
        isNonSendableState
          ? "ring-1 ring-orange-200/80 shadow-[0_6px_18px_rgba(249,115,22,0.10)]"
          : "",
        isDragging
          ? "opacity-40"
          : "shadow-[0_4px_14px_rgba(15,23,42,0.08)] hover:-translate-y-[1px] hover:shadow-[0_10px_24px_rgba(15,23,42,0.12)]",
      ].join(" ")}
      title={t("scheduler.boardUI.assign")}
    >
      <div
        className={["absolute bottom-0 left-0 top-0 w-1", accentClass].join(
          " "
        )}
      />

      {!isOff ? (
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-slate-200/80 to-transparent opacity-70 dark:via-slate-700/60" />
      ) : null}

      <div className="flex items-start gap-2">
        <div
          className="min-w-0 flex-1 cursor-pointer"
          onClick={() => onEdit(slot.id)}
          title={t("scheduler.boardUI.assign")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onEdit(slot.id);
            }
          }}
        >
          <div className="space-y-[2px]">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <div className="min-w-0 truncate text-[11px] font-semibold leading-4 text-slate-900 dark:text-slate-100">
                {displayStart && displayEnd
                  ? `${formatTimeOptionLabel(displayStart)}-${formatTimeOptionLabel(
                    displayEnd
                  )} • ${formatDurationHours(slot)?.replace("hrs", "h")}`
                  : isOff
                    ? "OFF"
                    : "—"}
              </div>

              <span
                className={[
                  "h-2.5 w-2.5 shrink-0 rounded-full",
                  statusDotClassName,
                ].join(" ")}
                title={statusDotLabel}
                aria-label={statusDotLabel}
              />
            </div>

            <div className="flex h-4 items-center justify-between gap-2">
              <div
                className={[
                  "min-w-0 truncate text-[11px] font-semibold leading-4",
                  isDiscipline
                    ? "text-red-700 dark:text-red-300"
                    : "text-slate-700 dark:text-slate-200",
                ].join(" ")}
                title={compactOutletLabel}
              >
                {compactOutletLabel}
              </div>

              {remarks ? (
                <span
                  className={[
                    "shrink-0 text-[12px] leading-none text-amber-600",
                    showRemarks ? "hidden" : "",
                  ].join(" ")}
                >
                  ⚠
                </span>
              ) : null}
            </div>

            {(slot as unknown as Record<string, unknown>)["source"] ===
              "COPY_WEEK" ? (
              <span className="inline-flex max-w-full rounded-full border border-blue-200 bg-blue-50 px-1.5 py-[1px] text-[8px] font-semibold uppercase tracking-wide text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
                {t("scheduler.copiedBadge")}
              </span>
            ) : null}
          </div>

          {remarks ? (
            <div
              className={[
                "mt-1 items-start gap-1.5 rounded-md border border-amber-200/70 bg-amber-50/70 px-2 py-1 text-[10px] leading-4 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-200",
                showRemarks
                  ? "flex"
                  : "hidden group-hover:flex",
              ].join(" ")}
            >
              <span className="mt-[1px] shrink-0">⚠</span>
              <span className="line-clamp-1">{remarks}</span>
            </div>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onDelete(slot.id);
        }}
        disabled={deleting}
        className={[
          "absolute bottom-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full transition-all duration-200",
          deleting
            ? "cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
            : [
              "translate-y-1 scale-90 opacity-0",
              "group-hover/card:translate-y-0 group-hover/card:scale-100 group-hover/card:opacity-100",
              "bg-white/95 text-red-500 shadow-sm backdrop-blur hover:bg-red-50 hover:text-red-600 hover:shadow-md dark:bg-slate-950/90 dark:text-red-400 dark:hover:bg-red-950/30",
            ].join(" "),
        ].join(" ")}
        title={deleting ? "Deleting..." : "Delete"}
      >
        {deleting ? (
          <span className="animate-spin text-[12px]">⏳</span>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="M19 6l-1 14H6L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
          </svg>
        )}
      </button>
    </div>
  );
}