"use client";

/* ======================================================================
   WeeklyBoardGrid.tsx
   PURPOSE: Main grid renderer (rows × days)
   ====================================================================== */

import React from "react";
import WeeklyBoardCell from "./WeeklyBoardCell";
import WeeklyBoardAssignmentCard from "./WeeklyBoardAssignmentCard";

export default function WeeklyBoardGrid(props: any) {
  const {
    workers,
    days,
    getSlots,
    getDispatchView,
    onEdit,
    onDelete,
    onNotify,
    highlightedDay,
    dndState,
    onInlineAdd,
  } = props;

  return (
    <div className="grid grid-cols-[180px_1fr]">
      {/* Worker column */}
      <div>
        {workers.map((w: any) => (
          <div
            key={w.id}
            className="h-[64px] border-b border-slate-200 px-2 flex items-center text-xs font-semibold dark:border-slate-800"
          >
            {w.name}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7">
        {workers.map((worker: any) =>
          days.map((day: any) => {
            const slots = getSlots(worker.id, day.key);

            return (
              <WeeklyBoardCell
                key={`${worker.id}-${day.key}`}
                workerId={worker.id}
                dayKey={day.key}
                isHighlightedDay={highlightedDay === day.key}
                canDrop
                isDropHintVisible={dndState?.over === `${worker.id}-${day.key}`}
                isDragActive={dndState?.active}
                showInlineAdd
                disableInlineAdd={false}
                onInlineAdd={() => onInlineAdd(worker.id, day.key)}
              >
                {slots.map((slot: any) => (
                  <WeeklyBoardAssignmentCard
                    key={slot.id}
                    slot={slot}
                    dispatchView={getDispatchView(slot)}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onNotify={onNotify}
                  />
                ))}
              </WeeklyBoardCell>
            );
          })
        )}
      </div>
    </div>
  );
}