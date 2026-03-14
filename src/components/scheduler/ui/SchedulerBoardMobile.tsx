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

import SchedulerConfigPanel from "./SchedulerConfigPanel";
import SchedulerInspectorPanel from "./SchedulerInspectorPanel";
import { dowLabel } from "../engine/utils";

type Tab = "board" | "gaps" | "insights" | "config";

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

export default function SchedulerBoardMobile(props: {
  state: SchedulerState;
  policy: SchedulerPolicy;
  setPolicy: (p: SchedulerPolicy) => void;

  onLoadDemo: () => void;
  onGenerateSlots: () => void;
  onAutoAssign: () => void;
  onManualAssign: (slotId: string, workerId: string | null) => void;
}) {
  const { state, policy, setPolicy } = props;

  const [tab, setTab] = useState<Tab>("board");

  /* =========================================================
     RAW CHOICES
  ========================================================= */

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

  /* =========================================================
     FILTERED VIEW
  ========================================================= */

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

  const gaps = state.insights?.gaps ?? [];

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-slate-200 dark:border-slate-800">
        <div className="text-base font-semibold">Scheduler Agent</div>

        <div className="text-xs text-slate-500">
          Week: {state.week.label} • Mode: operation
        </div>
      </div>

      <div className="flex-1 overflow-auto p-3">
        {tab === "board" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <select
                className="flex-1 rounded-lg border px-2 py-2 text-sm bg-transparent"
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
                className="w-[160px] rounded-lg border px-2 py-2 text-sm bg-transparent"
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

            <div className="flex gap-2 overflow-auto">
              {availableDays.length ? (
                availableDays.map((d) => (
                  <button
                    key={String(d)}
                    className={`px-3 py-1 rounded-full text-sm border ${
                      dow === d ? "bg-slate-900 text-white" : ""
                    }`}
                    onClick={() => setDowInput(d)}
                  >
                    {formatDowLabel(d)}
                  </button>
                ))
              ) : (
                <div className="text-sm text-slate-500">No days available.</div>
              )}
            </div>

            <div className="text-sm font-semibold">
              {selectedOutletName} • {formatDowLabel(dow)} • {String(shift || "—")}
            </div>

            <div className="space-y-2">
              {slots.length ? (
                slots.map((s) => (
                  <button
                    key={s.id}
                    className={`w-full rounded-lg px-3 py-3 text-left text-sm border ${
                      s.status === "UNASSIGNED"
                        ? "bg-red-600 text-white border-red-700"
                        : "bg-white dark:bg-slate-950"
                    }`}
                    onClick={() => {
                      props.onManualAssign(s.id, null);
                    }}
                  >
                    <div className="font-semibold">
                      {s.assigned_worker_label ?? "UNASSIGNED"}
                    </div>

                    <div className="text-xs opacity-80">
                      {[s.start, s.end].filter(Boolean).join("-") || String(s.shift)}
                    </div>
                  </button>
                ))
              ) : (
                <div className="text-sm text-slate-500">
                  No slots found for the selected outlet / day / shift.
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "gaps" && (
          <div className="space-y-2">
            <div className="text-base font-semibold">Gaps</div>

            {gaps.length ? (
              gaps.map((g, i) => (
                <div
                  key={`${String(g.outlet_id)}-${g.dow}-${i}`}
                  className="rounded-lg border p-3"
                >
                  <div className="text-sm font-semibold">
                    {formatDowLabel(g.dow)} {String(g.shift)} — {g.outlet_name}
                  </div>

                  <div className="text-xs text-slate-500">
                    Missing: {g.missing}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-500">
                No gaps yet. Run Auto Assign.
              </div>
            )}
          </div>
        )}

        {tab === "insights" && (
          <SchedulerInspectorPanel
            insights={state.insights}
            onRelaxRule={() =>
              setPolicy({
                ...policy,
                enforce_trained_outlet: false,
              })
            }
            onRebalance={() =>
              setPolicy({
                ...policy,
                fairness_weight: Math.min(0.9, policy.fairness_weight + 0.1),
              })
            }
            onRerun={props.onAutoAssign}
          />
        )}

        {tab === "config" && (
          <SchedulerConfigPanel
            weekLabel={state.week.label}
            cutoffLabel="Wed 23:59"
            policy={policy}
            setPolicy={setPolicy}
            onLoadDemo={props.onLoadDemo}
            onGenerateSlots={props.onGenerateSlots}
            onAutoAssign={props.onAutoAssign}
            onRerun={props.onAutoAssign}
          />
        )}
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 p-2 grid grid-cols-4 gap-2">
        <button
          className={`rounded-lg py-2 text-sm ${
            tab === "board" ? "bg-slate-900 text-white" : "border"
          }`}
          onClick={() => setTab("board")}
        >
          Board
        </button>

        <button
          className={`rounded-lg py-2 text-sm ${
            tab === "gaps" ? "bg-slate-900 text-white" : "border"
          }`}
          onClick={() => setTab("gaps")}
        >
          Gaps
        </button>

        <button
          className={`rounded-lg py-2 text-sm ${
            tab === "insights" ? "bg-slate-900 text-white" : "border"
          }`}
          onClick={() => setTab("insights")}
        >
          Insights
        </button>

        <button
          className={`rounded-lg py-2 text-sm ${
            tab === "config" ? "bg-slate-900 text-white" : "border"
          }`}
          onClick={() => setTab("config")}
        >
          Config
        </button>
      </div>
    </div>
  );
}