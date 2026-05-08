"use client";

/* ======================================================================
   src/components/scheduler/ui/WeeklyBoardAssignmentCardPreview.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-18
   - INIT: non-draggable visual clone for DragOverlay
   - KEEP: same slot info and shape as WeeklyBoardAssignmentCard
   - REMOVE: no useDraggable, no edit/delete/notify actions

   2026-05-08
    - ADD: manual_review runtime preview state
    - ADD: Needs Review preview badge
    - FIX: separate manual_review semantics from blocked/non-sendable preview states
    - KEEP: drag overlay behavior unchanged
    - KEEP: existing sendable/pending/accepted/rejected preview rendering unchanged
    - ALIGN: preview runtime semantics with WeeklyBoardAssignmentCard
   ====================================================================== */

import React from "react";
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
import { useI18n } from "@/i18n/LanguageProvider";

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

export default function WeeklyBoardAssignmentCardPreview(props: {
  slot: JobSlot;
  dispatchView: FrontendSlotDispatchView;
}) {
  const { slot, dispatchView } = props;
  const { t } = useI18n();

  getResolvedAssignedWorkerId(slot);

  const remarks = getSlotRemarks(slot);
  const outletLabel = getOutletLabel(slot);
  const shiftLabel = getShiftLabel(slot).toUpperCase();

  const isOff =
    getSlotStatus(slot) === "OFF" ||
    outletLabel.toUpperCase() === "OFF" ||
    shiftLabel === "OFF";

  const slotRecord = slot as unknown as Record<string, unknown>;
  const outletId = getString(slotRecord["outlet_id"]).toUpperCase();

  const isDiscipline =
    getSlotStatus(slot) === "DISCIPLINE_ISSUE" ||
    outletId === "DISCIPLINE_ISSUE" ||
    shiftLabel === "DISCIPLINE_ISSUE";

  const displayState = dispatchView.display_state;
  const blockedReason = getString(dispatchView.blocked_reason);

  const isSendable = displayState === "sendable";
  const isPending = displayState === "pending";
  const isAccepted = displayState === "accepted";

  /* ADDITIVE: runtime supervisor follow-up preview state */
  const isManualReview =
    displayState === "manual_review";

  const isRejected = getSlotStatus(slot) === "REJECTED";

  const isAlreadyNotified =
    blockedReason === "already_notified" ||
    blockedReason === "already_dispatched";

  const isBlocked =
    Boolean(blockedReason) &&
    !isAlreadyNotified &&
    !isRejected &&
    !isManualReview;
  const isNonSendableState = !isSendable && !isPending && !isAccepted;

  const parsedTimeRange = parseShiftToTimeRange(
    getString((slot as unknown as Record<string, unknown>)["shift"])
  );

  const displayStart =
    getString((slot as unknown as Record<string, unknown>)["start"]) ||
    parsedTimeRange.start ||
    "";

  const displayEnd =
    getString((slot as unknown as Record<string, unknown>)["end"]) ||
    parsedTimeRange.end ||
    "";

  const duration = getSlotDurationHours(slot);
  const progressWidth = `${Math.min(100, (duration / 12) * 100)}%`;

  const accentClass = isOff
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

  const progressClass = isOff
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
      className={[
        "relative w-full overflow-hidden rounded-2xl border backdrop-blur-sm px-3 py-2 shadow-[0_12px_28px_rgba(15,23,42,0.22)]",
        isOff
          ? "border-slate-200 bg-slate-50/95 dark:border-slate-700 dark:bg-slate-900/60"
          : isDiscipline
            ? "border-red-200 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/20"
            : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-950/95",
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
      ].join(" ")}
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
        <div className="min-w-0 flex-1">
          {!isOff && !isDiscipline ? (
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

                {isRejected ? (
                  <span className="inline-flex rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300">
                    Rejected
                  </span>
                ) : null}

                {isManualReview ? (
                  <span className="inline-flex rounded-full border border-orange-300 bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-300">
                    Needs Review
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
            </div>
          ) : null}

          {isOff ? (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <span className="rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {t("scheduler.boardUI.off")}
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  {formatDurationHours(slot)?.replace("hrs", "h")}
                </span>
              </div>
            </div>
          ) : (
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

                  <div className="select-none rounded-xl border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-400 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-500">
                    ⋮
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
                    {primaryOutlet}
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
          )}

          {remarks ? (
            <div className="mt-2 flex items-start gap-1.5 rounded-md border border-amber-200/70 bg-amber-50/70 px-2 py-1 text-[10px] leading-4 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-200">
              <span className="mt-[1px]">⚠</span>
              <span className="line-clamp-2">{remarks}</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}