"use client";

/* ======================================================================
   src/components/scheduler/ui/WeeklyBoardCell.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Extracted inline add button + droppable board cell from SchedulerWeeklyBoard.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-18
   - REFINE: premium active drop styling for populated and empty cells
   - REFINE: replace flat drop hint with floating chip treatment
   - REFINE: soften emerald highlight and add subtle motion / glow
   - KEEP: existing droppable behavior and empty-state rendering logic
   - KEEP: no business logic changes
   ====================================================================== */

import React, { useCallback } from "react";
import { useDroppable } from "@dnd-kit/core";
import { useI18n } from "@/i18n/LanguageProvider";

export type DropCellData = {
  type: "board-cell";
  targetWorkerId: string;
  targetDayKey: string;
};

export function InlineAddSlotButton(props: {
  onClick: () => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  const { onClick, compact = false, disabled = false } = props;
  const { t } = useI18n();

  return (
    <button
      type="button"
      disabled={disabled}
      className={[
        "w-full rounded-xl border transition-colors",
        disabled
          ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500"
          : "border-dashed border-slate-300 bg-slate-50/80 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300 dark:hover:bg-slate-900/70",
        compact ? "px-2 py-1.5 text-[11px]" : "min-h-[54px] px-2 py-1.5 text-[11px]",
      ].join(" ")}
      onClick={onClick}
      title={t("scheduler.boardUI.assign")}
      aria-label={t("scheduler.boardUI.assign")}
    >
      <div className="flex h-full w-full items-center justify-center">
        <div className="flex items-center gap-1.5">
          <span className="text-base font-semibold leading-none">+</span>
          {!compact ? (
            <span className="text-[11px] font-semibold tracking-wide">
              {t("scheduler.boardUI.assign")}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}

const WeeklyBoardCell = React.memo(function WeeklyBoardCell(props: {
  workerId: string;
  dayKey: string;
  canDrop: boolean;
  isDropHintVisible: boolean;
  isHighlightedDay: boolean;
  showInlineAdd: boolean;
  isDragActive: boolean;
  disableInlineAdd: boolean;
  onInlineAdd: () => void;
  onClickEmpty?: () => void;
  children: React.ReactNode;
}) {
  const {
    workerId,
    dayKey,
    canDrop,
    isDropHintVisible,
    isHighlightedDay,
    showInlineAdd,
    isDragActive,
    disableInlineAdd,
    onInlineAdd,
    onClickEmpty,
    children,
  } = props;

  const { t } = useI18n();

  const { setNodeRef } = useDroppable({
    id: `cell:${workerId}:${dayKey}`,
    disabled: !canDrop,
    data: {
      type: "board-cell",
      targetWorkerId: workerId,
      targetDayKey: dayKey,
    } satisfies DropCellData,
  });

  const attachNodeRef = useCallback(
    (node: HTMLDivElement | null) => {
      setNodeRef(node);
    },
    [setNodeRef]
  );

  const hasChildren = !!children;
  const isActiveDrop = isDropHintVisible && canDrop;

  return (
    <div
      ref={attachNodeRef}
      className={[
        "relative min-h-[58px] border-b border-r border-slate-200 bg-white/90 p-1.5 transition-all duration-150 dark:border-slate-800 dark:bg-slate-950/90",
        isHighlightedDay ? "bg-amber-50/40 dark:bg-amber-950/10" : "",
        isActiveDrop
          ? [
              "bg-emerald-50/15 ring-1 ring-inset ring-emerald-300/90",
              "shadow-[inset_0_0_0_1px_rgba(52,211,153,0.08),0_0_0_1px_rgba(52,211,153,0.06)]",
              "scale-[1.01]",
              "dark:bg-emerald-950/10 dark:ring-emerald-700/45",
            ].join(" ")
          : "",
        isDragActive && !canDrop
          ? "bg-slate-50/70 opacity-55 dark:bg-slate-900/30"
          : "",
      ].join(" ")}
    >
      {hasChildren ? (
        <div className="relative flex flex-col gap-1.5 transition-all duration-150">
          {isActiveDrop ? (
            <>
              <div className="pointer-events-none absolute inset-x-1 top-1 z-10 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent dark:via-emerald-500/50" />
              <div className="pointer-events-none absolute right-2 top-2 z-20">
                <div className="inline-flex items-center gap-1 rounded-full border border-emerald-300/70 bg-white/96 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 shadow-[0_4px_14px_rgba(16,185,129,0.14)] backdrop-blur-sm dark:border-emerald-700/50 dark:bg-slate-950/96 dark:text-emerald-300">
                  <span className="text-[10px] leading-none">↘</span>
                  <span>{t("scheduler.boardUI.dropHere")}</span>
                </div>
              </div>
            </>
          ) : null}

          {children}

          {showInlineAdd ? (
            <InlineAddSlotButton
              onClick={onInlineAdd}
              compact
              disabled={disableInlineAdd}
            />
          ) : null}
        </div>
      ) : showInlineAdd ? (
        <div className="flex h-full">
          <InlineAddSlotButton
            onClick={onInlineAdd}
            disabled={disableInlineAdd}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={onClickEmpty}
          className="h-full w-full cursor-pointer text-left"
        >
          <div
            className={[
              "relative flex h-full items-center justify-center rounded-xl border px-3 py-2 text-center transition-all duration-150",
              isActiveDrop
                ? [
                    "border-emerald-300 bg-gradient-to-br from-emerald-50/90 to-white",
                    "shadow-[inset_0_0_0_1px_rgba(16,185,129,0.10),0_6px_18px_rgba(16,185,129,0.08)]",
                    "dark:border-emerald-700/60 dark:from-emerald-950/20 dark:to-slate-950",
                  ].join(" ")
                : isDragActive && !canDrop
                ? "border-dashed border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/30"
                : isHighlightedDay
                ? "border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/10"
                : "border-dashed border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/10",
            ].join(" ")}
          >
            {isActiveDrop ? (
              <>
                <div className="pointer-events-none absolute inset-x-3 top-2 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent dark:via-emerald-500/50" />
                <div>
                  <div className="inline-flex items-center gap-1 rounded-full border border-emerald-300/70 bg-white/96 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 shadow-[0_4px_14px_rgba(16,185,129,0.14)] backdrop-blur-sm dark:border-emerald-700/50 dark:bg-slate-950/96 dark:text-emerald-300">
                    <span className="text-[10px] leading-none">↘</span>
                    <span>{t("scheduler.boardUI.dropHere")}</span>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                    {t("scheduler.boardUI.dragHint")}
                  </div>
                </div>
              </>
            ) : isDragActive && !canDrop ? (
              <div>
                <div className="text-[11px] text-slate-400">
                  {t("scheduler.boardUI.noShift")}
                </div>
              </div>
            ) : (
              <div>
                <div
                  className={[
                    "text-[11px]",
                    isHighlightedDay
                      ? "text-amber-600 dark:text-amber-300"
                      : "text-slate-400",
                  ].join(" ")}
                >
                  {isHighlightedDay
                    ? t("scheduler.boardUI.status.needAttention")
                    : t("scheduler.boardUI.noShift")}
                </div>
              </div>
            )}
          </div>
        </button>
      )}
    </div>
  );
});

export default WeeklyBoardCell;