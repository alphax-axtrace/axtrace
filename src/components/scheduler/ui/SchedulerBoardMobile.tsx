/* ======================================================================
   src/components/scheduler/ui/SchedulerBoardMobile.tsx
   --------------------------------------------------------------
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - Removed ALL `any`
   - Strict OutletId / DayOfWeek typing
   - Safe select value parsing
   - Mobile scheduler board UI

   2026-03-10
   - UPDATE: remove demo-locked outlet / shift / day assumptions
   - ADD: derive outlet / shift / day filters dynamically from current SchedulerState
   - UPDATE: board now supports real AxTrace scheduler slots and real shift labels
   - KEEP: existing mobile board layout and manual assignment interaction

   2026-03-14
   - FIX: aligned with strict numeric DayOfWeek domain type (0..6)
   - FIX: removed legacy string weekday parsing helpers
   - FIX: simplified day sorting and label rendering for numeric weekdays
   - FIX: removed setState-inside-effect pattern that triggered cascading render warning
   - KEEP: outlet / shift filters and mobile board interaction unchanged

   2026-03-17
   - REMOVE: internal mobile tab navigation (now owned by SchedulerWorkspaceView)
   - REMOVE: duplicate bottom Board / Gaps / Insights / Config tabs
   - REMOVE: internal Gaps / Insights / Config rendering from board-only component
   - UPDATE: keep SchedulerBoardMobile focused on board content only
   - UPDATE: improve mobile spacing, selectors, day pills, and slot cards
   ====================================================================== */

"use client";

import React, { useMemo, useState } from "react";
import type {
  SchedulerPolicy,
  SchedulerState,
  OutletId,
  DayOfWeek,
  ShiftValue,
} from "../types";
import { dowLabel } from "../engine/utils";

function formatDowLabel(value: DayOfWeek): string {
  return dowLabel(value);
}

function daySortValue(value: DayOfWeek): number {
  return value;
}

function uniqueDaysForSelection(days: DayOfWeek[]): DayOfWeek[] {
  const seen = new Set<number>();
  const result: DayOfWeek[] = [];

  for (const day of days) {
    if (seen.has(day)) continue;
    seen.add(day);
    result.push(day);
  }

  return result.sort((a, b) => daySortValue(a) - daySortValue(b));
}

function buildSlotTimeLabel(start?: string, end?: string, shift?: string): string {
  const time = [start, end].filter(Boolean).join("-");
  if (time) return time;
  return String(shift || "Shift");
}

export default function SchedulerBoardMobile(props: {
  state: SchedulerState;
  policy: SchedulerPolicy;
  setPolicy: (p: SchedulerPolicy) => void;
  onLoadDemo: () => void;
  onGenerateSlots: () => void;
  onAutoAssign: () => void;
  onManualAssign: (slotId: string, workerId: string | null) => void;
}) {
  const { state } = props;

  const availableOutletIds = useMemo<OutletId[]>(() => {
    const fromSlots = state.slots.map((s) => s.outlet_id);
    const fallback = state.outlets.map((o) => o.id);
    const raw = fromSlots.length ? fromSlots : fallback;

    return Array.from(new Set(raw.map((x) => String(x)))).map(
      (x) => x as OutletId
    );
  }, [state.slots, state.outlets]);

  const [outletIdInput, setOutletIdInput] = useState<OutletId>(
    availableOutletIds[0] ?? state.outlets[0]?.id ?? ""
  );

  const outletId = useMemo<OutletId>(() => {
    if (!availableOutletIds.length) return "" as OutletId;
    return availableOutletIds.includes(outletIdInput)
      ? outletIdInput
      : availableOutletIds[0];
  }, [availableOutletIds, outletIdInput]);

  const availableShifts = useMemo<ShiftValue[]>(() => {
    const raw = state.slots
      .filter((s) => s.outlet_id === outletId)
      .map((s) => s.shift);

    const fallback = state.slots.map((s) => s.shift);
    const source = raw.length ? raw : fallback;

    return Array.from(new Set(source.map((x) => String(x)))).map(
      (x) => x as ShiftValue
    );
  }, [state.slots, outletId]);

  const [shiftInput, setShiftInput] = useState<ShiftValue>(
    availableShifts[0] ?? ""
  );

  const shift = useMemo<ShiftValue>(() => {
    if (!availableShifts.length) return "" as ShiftValue;
    return availableShifts.includes(shiftInput) ? shiftInput : availableShifts[0];
  }, [availableShifts, shiftInput]);

  const availableDays = useMemo<DayOfWeek[]>(() => {
    const raw = state.slots
      .filter((s) => s.outlet_id === outletId && s.shift === shift)
      .map((s) => s.dow);

    const fallback = state.slots
      .filter((s) => s.outlet_id === outletId)
      .map((s) => s.dow);

    const source = raw.length ? raw : fallback;

    return uniqueDaysForSelection(source);
  }, [state.slots, outletId, shift]);

  const [dowInput, setDowInput] = useState<DayOfWeek>(availableDays[0] ?? 0);

  const dow = useMemo<DayOfWeek>(() => {
    if (!availableDays.length) return 0;
    return availableDays.includes(dowInput) ? dowInput : availableDays[0];
  }, [availableDays, dowInput]);

  const slots = useMemo(() => {
    return state.slots
      .filter(
        (s) => s.outlet_id === outletId && s.shift === shift && s.dow === dow
      )
      .slice(0, 20);
  }, [state.slots, outletId, shift, dow]);

  const selectedOutletName = useMemo(() => {
    return state.outlets.find((o) => o.id === outletId)?.name ?? String(outletId);
  }, [state.outlets, outletId]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="p-4 space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <select
            className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
            value={String(outletId)}
            onChange={(e) => setOutletIdInput(e.target.value as OutletId)}
          >
            {state.outlets.map((o) => (
              <option key={String(o.id)} value={String(o.id)}>
                {o.name}
              </option>
            ))}
          </select>

          <select
            className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
            value={String(shift)}
            onChange={(e) => setShiftInput(e.target.value as ShiftValue)}
          >
            {availableShifts.map((item) => (
              <option key={String(item)} value={String(item)}>
                {String(item)}
              </option>
            ))}
          </select>
        </div>

        <div className="-mx-1 overflow-x-auto">
          <div className="inline-flex min-w-full gap-2 px-1">
            {availableDays.length ? (
              availableDays.map((d) => {
                const active = dow === d;

                return (
                  <button
                    key={String(d)}
                    type="button"
                    className={[
                      "shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition",
                      active
                        ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900/40",
                    ].join(" ")}
                    onClick={() => setDowInput(d)}
                  >
                    {formatDowLabel(d)}
                  </button>
                );
              })
            ) : (
              <div className="px-1 text-sm text-slate-500 dark:text-slate-400">
                No days available.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {selectedOutletName} • {formatDowLabel(dow)} • {String(shift || "—")}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {slots.length} slot{slots.length === 1 ? "" : "s"} in current view
          </div>
        </div>

        <div className="space-y-3">
          {slots.length ? (
            slots.map((s) => {
              const unassigned = s.status === "UNASSIGNED";

              return (
                <button
                  key={s.id}
                  type="button"
                  className={[
                    "w-full rounded-2xl border px-3 py-3 text-left transition active:scale-[0.995]",
                    unassigned
                      ? "border-amber-200 bg-amber-50 hover:bg-amber-100/70 dark:border-amber-900/40 dark:bg-amber-950/30 dark:hover:bg-amber-950/40"
                      : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900/40",
                  ].join(" ")}
                  onClick={() => {
                    props.onManualAssign(s.id, null);
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div
                        className={[
                          "text-sm font-semibold leading-5",
                          unassigned
                            ? "text-amber-900 dark:text-amber-100"
                            : "text-slate-900 dark:text-slate-100",
                        ].join(" ")}
                      >
                        {s.assigned_worker_label ?? "Open Shift"}
                      </div>

                      <div
                        className={[
                          "mt-1 text-xs",
                          unassigned
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-slate-500 dark:text-slate-400",
                        ].join(" ")}
                      >
                        {selectedOutletName} • {formatDowLabel(s.dow)} • {String(s.shift || "—")}
                      </div>

                      <div
                        className={[
                          "mt-1 text-xs",
                          unassigned
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-slate-500 dark:text-slate-400",
                        ].join(" ")}
                      >
                        {buildSlotTimeLabel(s.start, s.end, s.shift)}
                      </div>
                    </div>

                    <div className="shrink-0">
                      <span
                        className={[
                          "inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold",
                          unassigned
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200",
                        ].join(" ")}
                      >
                        {unassigned ? "OPEN" : "ASSIGNED"}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/30 dark:text-slate-400">
              No slots found for the selected outlet / day / shift.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}