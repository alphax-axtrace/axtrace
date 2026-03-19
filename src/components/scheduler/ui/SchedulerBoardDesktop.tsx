"use client";

/* ======================================================================
   src/components/agents/scheduler/ui/ScheduleBoardDesktop.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Desktop weekly schedule board for scheduler workspace.

   This component provides:
   - outlet / shift x weekday desktop board layout
   - clickable slot pills for manual assignment override
   - inline WorkerPicker modal overlay for assignment / unassignment

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-10
   - ✅ FIX: pass required policy + slots props into WorkerPicker
   - ✅ FIX: align ScheduleBoardDesktop with current WorkerPicker prop contract
   - ✅ KEEP: existing desktop board layout and manual assignment flow
   ====================================================================== */

import React, { useMemo, useState } from "react";
import type { JobSlot, Outlet, SchedulerPolicy, Worker } from "../types";
import { dowLabel } from "../engine/utils";
import WorkerPicker from "./WorkerPicker";

type Props = {
  weekLabel: string;
  outlets: Outlet[];
  slots: JobSlot[];
  workers: Worker[];
  policy: SchedulerPolicy;
  onManualAssign: (slotId: string, workerId: string | null) => void;
};

const DOWS: Array<0 | 1 | 2 | 3 | 4 | 5 | 6> = [0, 1, 2, 3, 4, 5, 6];

function pillClass(slot: JobSlot) {
  if (slot.status === "UNASSIGNED") return "bg-red-600 text-white";
  if (slot.flags?.some((f) => f.level === "warn")) return "bg-amber-500 text-white";
  return "bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-100";
}

export default function ScheduleBoardDesktop(props: Props) {
  const { outlets, slots, workers, policy, onManualAssign } = props;

  const [picker, setPicker] = useState<{ slotId: string } | null>(null);

  const byKey = useMemo(() => {
    const map = new Map<string, JobSlot[]>();

    for (const s of slots) {
      const k = `${s.outlet_id}|${s.shift}|${s.dow}`;
      const arr = map.get(k) ?? [];
      arr.push(s);
      map.set(k, arr);
    }

    for (const [k, arr] of map) {
      arr.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
      map.set(k, arr);
    }

    return map;
  }, [slots]);

  const outletOrder = outlets.map((o) => o.id);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 relative">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <div className="text-base font-semibold">Weekly Schedule</div>
          <div className="text-xs text-slate-500">
            Click any slot to override assignment.
          </div>
        </div>
      </div>

      <div className="overflow-auto">
        <table className="min-w-[900px] w-full border-collapse">
          <thead>
            <tr>
              <th className="sticky left-0 bg-white dark:bg-slate-950 z-10 text-left text-xs text-slate-500 p-2">
                Outlet / Shift
              </th>

              {DOWS.map((d) => (
                <th key={d} className="text-center text-xs text-slate-500 p-2">
                  {dowLabel(d)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {outletOrder.flatMap((outletId) => {
              const outletName = outlets.find((o) => o.id === outletId)?.name ?? outletId;
              const shifts: Array<"MORNING" | "DINNER"> = ["MORNING", "DINNER"];

              return shifts.map((shift) => (
                <tr
                  key={`${outletId}-${shift}`}
                  className="border-t border-slate-200 dark:border-slate-800"
                >
                  <td className="sticky left-0 bg-white dark:bg-slate-950 z-10 p-2">
                    <div className="text-sm font-medium">{outletName}</div>
                    <div className="text-xs text-slate-500">{shift}</div>
                  </td>

                  {DOWS.map((dow) => {
                    const list = byKey.get(`${outletId}|${shift}|${dow}`) ?? [];

                    return (
                      <td key={`${outletId}-${shift}-${dow}`} className="p-2 align-top">
                        <div className="flex flex-col gap-2">
                          {list.slice(0, 6).map((slot) => (
                            <button
                              key={slot.id}
                              className={`rounded-md px-2 py-2 text-xs text-left ${pillClass(slot)}`}
                              onClick={() => setPicker({ slotId: slot.id })}
                              title={slot.flags?.map((f) => f.reason).join(" • ") || ""}
                            >
                              <div className="font-semibold">
                                {slot.assigned_worker_label ?? "UNASSIGNED"}
                              </div>
                              <div className="opacity-90">
                                {slot.start}-{slot.end}
                              </div>
                            </button>
                          ))}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>

      {picker ? (
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center p-3">
          <div className="w-full max-w-[760px]">
            <WorkerPicker
              showBulkTip={true}
              slot={slots.find((s) => s.id === picker.slotId)!}
              workers={workers}
              outlets={outlets}
              policy={policy}
              slots={slots}
              onClose={() => setPicker(null)}
              onAssign={(workerId) => {
                onManualAssign(picker.slotId, workerId);
                setPicker(null);
              }}
              onUnassign={() => {
                onManualAssign(picker.slotId, null);
                setPicker(null);
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}