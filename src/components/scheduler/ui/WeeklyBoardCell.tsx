"use client";

/* ======================================================================
   src/components/scheduler/ui/WeeklyBoardCell.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Extracted inline add button + droppable board cell from SchedulerWeeklyBoard.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - EXTRACT: move InlineAddSlotButton and DroppableBoardCell out of SchedulerWeeklyBoard
   - KEEP: cell visuals, dropzone behavior, empty-state rendering unchanged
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

  const hasChildren = React.Children.toArray(children).some(Boolean);

  return (
    <div
      ref={attachNodeRef}
      className={[
        "relative min-h-[58px] border-b border-r border-slate-200 bg-white/90 p-1.5 transition-colors dark:border-slate-800 dark:bg-slate-950/90",
        isHighlightedDay ? "bg-amber-50/40 dark:bg-amber-950/10" : "",
        isDragActive && !canDrop
          ? "bg-slate-50/70 opacity-55 dark:bg-slate-900/30"
          : "",
      ].join(" ")}
    >
      {hasChildren ? (
        <div className="flex flex-col gap-1.5">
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
          <InlineAddSlotButton onClick={onInlineAdd} disabled={disableInlineAdd} />
        </div>
      ) : (
        <button
          type="button"
          onClick={onClickEmpty}
          className="h-full w-full cursor-pointer text-left"
        >
          <div
            className={[
              "flex h-full items-center justify-center rounded-xl border px-3 py-2 text-center transition-colors",
              isDragActive && !canDrop
                ? "border-dashed border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/30"
                : isHighlightedDay
                  ? "border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/10"
                  : "border-dashed border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/10",
            ].join(" ")}
          >
            {isDropHintVisible && canDrop ? (
              <div>
                <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  {t("scheduler.boardUI.dropHere")}
                </div>
                <div className="mt-1 text-[10px] text-slate-500">
                  {t("scheduler.boardUI.dragHint")}
                </div>
              </div>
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