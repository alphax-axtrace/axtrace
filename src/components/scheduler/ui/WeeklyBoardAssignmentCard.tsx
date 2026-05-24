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
   ====================================================================== */

import React from "react";
import {
  Send,
  Hourglass,
  CircleCheck,
  CircleX,
  AlertCircle,
} from "lucide-react";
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
  } = props;

  const { t } = useI18n();

  const workerId = getResolvedAssignedWorkerId(slot);
  const dayKey = String(slot.dow);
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

  const duration = getSlotDurationHours(slot);
  const progressWidth = `${Math.min(100, (duration / 12) * 100)}%`;

const accentClass = isSchool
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

const progressClass = isSchool
  ? "bg-blue-300 dark:bg-blue-400"
  : isStandby
    ? "bg-purple-400 dark:bg-purple-400"
    : isOff
    ? "bg-slate-300 dark:bg-slate-700"
    : isDiscipline
      ? "bg-red-400 dark:bg-red-400"
      : isSendable
        ? "bg-blue-400 dark:bg-blue-500"
        : isPending
          ? "bg-yellow-400 dark:bg-yellow-500"
          : isAccepted
            ? "bg-emerald-400 dark:bg-emerald-500"
            : isManualReview
              ? "bg-orange-400 dark:bg-orange-500"
              : isRejected
                ? "bg-red-400 dark:bg-red-500"
                : isNonSendableState
                  ? "bg-orange-400 dark:bg-orange-500"
                  : "bg-slate-300 dark:bg-slate-600";

  const outletParts = outletLabel.includes(" - ")
    ? outletLabel.split(" - ")
    : [outletLabel];

  const primaryOutlet = outletParts.slice(0, 2).join(" · ");
  const secondaryOutlet =
    outletParts.length > 2 ? outletParts.slice(2).join(" · ") : "";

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
        "group relative w-full overflow-hidden rounded-2xl border transition-all duration-200",
        isOff
          ? "border-slate-200 bg-slate-50/95 dark:border-slate-700 dark:bg-slate-900/60"
          : isDiscipline
            ? "border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20"
            : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-950/90",
        isSendable
          ? "border-blue-200 bg-blue-50 dark:border-blue-900/40 dark:bg-blue-950/20"
          : "",
        isPending
          ? "border-yellow-200 bg-white dark:border-yellow-800/70 dark:bg-slate-950/90"
          : "",
        isAccepted
          ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/20"
          : isManualReview
            ? "border-orange-300 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/20"
            : "",
        isRejected
          ? "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/20"
          : "",
        isNonSendableState
          ? "border-orange-300 bg-orange-50 dark:border-orange-800 dark:bg-orange-950/20"
          : "",
        "backdrop-blur-sm px-3 py-2",
        (slot as unknown as Record<string, unknown>)["source"] === "COPY_WEEK"
          ? "animate-[fadeIn_0.25s_ease-out]"
          : "",
        deleting ? "pointer-events-none scale-[0.98] opacity-40 blur-[1px]" : "",
        isPending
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
          {!isOff && !isSchool && !isDiscipline ? (
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {isSendable ? (
                  <span className="inline-flex rounded-full border border-blue-200 bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300">
                    Ready
                  </span>
                ) : null}

                {isPending ? (
                  <span className="inline-flex rounded-full border border-yellow-200 bg-yellow-50 px-2 py-0.5 text-[10px] font-semibold text-yellow-700 dark:border-yellow-800/70 dark:bg-yellow-950/20 dark:text-yellow-300">
                    Pending
                  </span>
                ) : null}

                {isAccepted ? (
                  <span className="inline-flex rounded-full border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                    Confirmed
                  </span>
                ) : null}

                {isManualReview ? (
                  <span className="inline-flex rounded-full border border-orange-300 bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-300">
                    Needs Review
                  </span>
                ) : null}

                {isRejected ? (
                  <span className="inline-flex rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300">
                    Rejected
                  </span>
                ) : null}

                {isAlreadyNotified ? (
                  <span className="inline-flex rounded-full border border-orange-300 bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-300">
                    Already notified
                  </span>
                ) : null}

                {isBlocked ? (
                  <span className="inline-flex rounded-full border border-orange-300 bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-300">
                    Blocked
                  </span>
                ) : null}
              </div>

              {showWhatsappControls ? (
                <div
                  className="shrink-0"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                >
                  {isSendable ? (
                    <button
                      type="button"
                      disabled={notifying}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onNotify(slot.id);
                      }}
                      title={notifying ? "Sending WhatsApp..." : "Send WhatsApp"}
                      aria-label={
                        notifying ? "Sending WhatsApp..." : "Send WhatsApp"
                      }
                      className={[
                        "inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150",
                        notifying
                          ? "cursor-not-allowed bg-emerald-300 text-white shadow-none"
                          : "bg-emerald-500 text-white shadow-[0_4px_12px_rgba(16,185,129,0.18)] hover:-translate-y-0.5 hover:bg-emerald-600 active:translate-y-0",
                      ].join(" ")}
                    >
                      {notifying ? (
                        <Hourglass className="h-4 w-4" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                    </button>
                  ) : isPending ? (
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                      <Hourglass className="h-4 w-4" />
                    </div>
                  ) : isAccepted ? (
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <CircleCheck className="h-4 w-4" />
                    </div>
                  ) : isRejected ? (
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-100 text-red-700">
                      <CircleX className="h-4 w-4" />
                    </div>
                  ) : isNonSendableState ? (
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-100 text-red-700">
                      <AlertCircle className="h-4 w-4" />
                    </div>
                  ) : (
                    <div className="h-9 w-9" />
                  )}
                </div>
              ) : null}
            </div>
          ) : null}

<>
              <div className="space-y-1">
                <div className="whitespace-nowrap text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                  {formatTimeOptionLabel(displayStart)} →{" "}
                  {formatTimeOptionLabel(displayEnd)}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] font-bold tracking-[0.08em] text-slate-400 dark:text-slate-500">
                    {formatDurationHours(slot)?.replace("hrs", "h")}
                  </div>

                  <div
                    className={[
                      "cursor-grab select-none rounded-xl border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-400 hover:border-slate-300 hover:text-slate-600 active:cursor-grabbing dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-500 dark:hover:text-slate-300",
                      isDragging ? "shadow-sm" : "",
                    ].join(" ")}
                    {...attributes}
                    {...listeners}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                  >
                    <button
  type="button"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    onInlineAdd?.();
  }}
  className="inline-flex h-5 w-5 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
  title="Add shift"
  aria-label="Add shift"
>
  +
</button>
                  </div>
                </div>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800">
                <div
                  className={["h-full rounded-full", progressClass].join(" ")}
                  style={{ width: progressWidth }}
                />
              </div>

              <div className="mt-2.5">
                <div className="flex flex-col items-start gap-1">
                  <div
                    className={[
                      "w-full truncate text-[12px] font-semibold",
                      isDiscipline
                        ? "text-red-700 dark:text-red-300"
                        : "text-slate-700 dark:text-slate-200",
                    ].join(" ")}
                  >
                    {isSchool
  ? "SCHOOL"
  : isOff
    ? "OFF"
    : isStandby
      ? "IHM - STANDBY"
      : primaryOutlet}
                  </div>
                </div>

                {secondaryOutlet ? (
                  <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {secondaryOutlet}
                  </div>
                ) : null}

                {(slot as unknown as Record<string, unknown>)["source"] ===
                  "COPY_WEEK" ? (
                  <span className="mt-1 inline-flex max-w-full rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
                    {t("scheduler.copiedBadge")}
                  </span>
                ) : null}
              </div>
            </>


          {remarks ? (
            <div className="mt-2 flex items-start gap-1.5 rounded-md border border-amber-200/70 bg-amber-50/70 px-2 py-1 text-[10px] leading-4 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-200">
              <span className="mt-[1px]">⚠</span>
              <span className="line-clamp-2">{remarks}</span>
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
              "group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100",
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