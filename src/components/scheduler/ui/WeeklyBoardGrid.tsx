"use client";

import React from "react";
import WeeklyBoardCell from "./WeeklyBoardCell";
import WeeklyBoardAssignmentCard from "./WeeklyBoardAssignmentCard";
import type { JobSlot } from "../types";
import type { FrontendSlotDispatchView } from "../workspace/dispatch/dispatchTypes";

type WeeklyBoardGridProps = {
  workers: Array<{ id: string; name: string }>;
  days: Array<{ key: string }>;
  getSlots: (workerId: string, dayKey: string) => JobSlot[];
  getDispatchView: (slot: JobSlot) => FrontendSlotDispatchView;
  onEdit: (slotId: string) => void;
  onDelete: (slotId: string) => void;
  onNotify: (slotId: string) => void;
  highlightedDay?: string | null;
  dndState?: {
    over?: string;
    active?: boolean;
  };
  onInlineAdd: (workerId: string, dayKey: string) => void;
};

export default function WeeklyBoardGrid(props: WeeklyBoardGridProps) {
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
      <div>
        {workers.map((worker) => (
          <div
            key={worker.id}
            className="flex h-[64px] items-center border-b border-slate-200 px-2 text-xs font-semibold dark:border-slate-800"
          >
            {worker.name}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {workers.flatMap((worker) =>
          days.map((day) => {
            const slots = getSlots(worker.id, day.key);

            return (
              <WeeklyBoardCell
                key={`${worker.id}-${day.key}`}
                workerId={worker.id}
                dayKey={day.key}
                isHighlightedDay={highlightedDay === day.key}
                canDrop
                isDropHintVisible={
                  dndState?.over === `${worker.id}-${day.key}`
                }
                isDragActive={Boolean(dndState?.active)}
                showInlineAdd
                disableInlineAdd={false}
                onInlineAdd={() => onInlineAdd(worker.id, day.key)}
              >
                {slots.map((slot) => (
                  <WeeklyBoardAssignmentCard
                    key={slot.id}
                    slot={slot}
                    dispatchView={getDispatchView(slot)}
                    onEdit={() => onEdit(slot.id)}
                    onDelete={() => onDelete(slot.id)}
                    onNotify={() => onNotify(slot.id)}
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