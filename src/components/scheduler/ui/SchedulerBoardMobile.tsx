/* ======================================================================
   src/components/agents/scheduler/ui/ScheduleBoardMobile.tsx
   --------------------------------------------------------------
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - ✅ Removed ALL `any`
   - ✅ Strict OutletId / DayOfWeek typing
   - ✅ Safe select value parsing
   - ✅ Mobile scheduler board UI

   2026-03-10
   - ✅ UPDATE: remove demo-locked outlet / shift / day assumptions
   - ✅ ADD: derive outlet / shift / day filters dynamically from current SchedulerState
   - ✅ UPDATE: board now supports real AxTrace scheduler slots and real shift labels
   - ✅ KEEP: existing mobile board layout and manual assignment interaction
   ====================================================================== */

"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  if (typeof value === "number") {
    return dowLabel(value);
  }

  const s = String(value).trim();
  if (!s) return "—";

  const normalized = s.toLowerCase();
  const mapping: Record<string, string> = {
    mon: "Mon",
    monday: "Mon",
    tue: "Tue",
    tues: "Tue",
    tuesday: "Tue",
    wed: "Wed",
    wednesday: "Wed",
    thu: "Thu",
    thur: "Thu",
    thurs: "Thu",
    thursday: "Thu",
    fri: "Fri",
    friday: "Fri",
    sat: "Sat",
    saturday: "Sat",
    sun: "Sun",
    sunday: "Sun",
  };

  return mapping[normalized] || s;
}

function daySortValue(value: DayOfWeek): number {
  if (typeof value === "number") return value;

  const s = String(value).trim().toLowerCase();
  const mapping: Record<string, number> = {
    "0": 0,
    "1": 1,
    "2": 2,
    "3": 3,
    "4": 4,
    "5": 5,
    "6": 6,
    mon: 0,
    monday: 0,
    tue: 1,
    tues: 1,
    tuesday: 1,
    wed: 2,
    wednesday: 2,
    thu: 3,
    thur: 3,
    thurs: 3,
    thursday: 3,
    fri: 4,
    friday: 4,
    sat: 5,
    saturday: 5,
    sun: 6,
    sunday: 6,
  };

  return mapping[s] ?? 999;
}

function uniqueDaysForSelection(days: DayOfWeek[]): DayOfWeek[] {
  const seen = new Set<string>();
  const result: DayOfWeek[] = [];

  for (const day of days) {
    const key = String(day);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(day);
  }

  return result.sort((a, b) => daySortValue(a) - daySortValue(b));
}

export default function ScheduleBoardMobile(props: {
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

  const availableOutletIds = useMemo<OutletId[]>(() => {
    const fromSlots = state.slots.map((s) => s.outlet_id);
    const fallback = state.outlets.map((o) => o.id);
    const raw = fromSlots.length ? fromSlots : fallback;

    return Array.from(new Set(raw.map((x) => String(x)))).map((x) => x as OutletId);
  }, [state.slots, state.outlets]);

  const [outletId, setOutletId] = useState<OutletId>(
    availableOutletIds[0] ?? state.outlets[0]?.id ?? ""
  );

  useEffect(() => {
    if (!availableOutletIds.length) return;
    if (!availableOutletIds.includes(outletId)) {
      setOutletId(availableOutletIds[0]);
    }
  }, [availableOutletIds, outletId]);

  const availableShifts = useMemo<ShiftValue[]>(() => {
    const raw = state.slots
      .filter((s) => s.outlet_id === outletId)
      .map((s) => s.shift);

    const fallback = state.slots.map((s) => s.shift);
    const source = raw.length ? raw : fallback;

    return Array.from(new Set(source.map((x) => String(x)))).map((x) => x as ShiftValue);
  }, [state.slots, outletId]);

  const [shift, setShift] = useState<ShiftValue>(availableShifts[0] ?? "");

  useEffect(() => {
    if (!availableShifts.length) return;
    if (!availableShifts.includes(shift)) {
      setShift(availableShifts[0]);
    }
  }, [availableShifts, shift]);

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

  const [dow, setDow] = useState<DayOfWeek>(availableDays[0] ?? 0);

  useEffect(() => {
    if (!availableDays.length) return;

    const exists = availableDays.some((d) => String(d) === String(dow));
    if (!exists) {
      setDow(availableDays[0]);
    }
  }, [availableDays, dow]);

  const slots = useMemo(() => {
    return state.slots
      .filter(
        (s) =>
          s.outlet_id === outletId &&
          s.shift === shift &&
          String(s.dow) === String(dow)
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
                value={outletId}
                onChange={(e) => setOutletId(e.target.value)}
              >
                {state.outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>

              <select
                className="w-[160px] rounded-lg border px-2 py-2 text-sm bg-transparent"
                value={shift}
                onChange={(e) => setShift(e.target.value)}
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
                      String(dow) === String(d)
                        ? "bg-slate-900 text-white"
                        : ""
                    }`}
                    onClick={() => setDow(d)}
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
                      if (s.status === "UNASSIGNED") {
                        props.onManualAssign(s.id, null);
                      } else {
                        props.onManualAssign(s.id, null);
                      }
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
                  key={`${g.outlet_id}-${String(g.dow)}-${i}`}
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
                fairness_weight: Math.min(
                  0.9,
                  policy.fairness_weight + 0.1
                ),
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
            tab === "board"
              ? "bg-slate-900 text-white"
              : "border"
          }`}
          onClick={() => setTab("board")}
        >
          Board
        </button>

        <button
          className={`rounded-lg py-2 text-sm ${
            tab === "gaps"
              ? "bg-slate-900 text-white"
              : "border"
          }`}
          onClick={() => setTab("gaps")}
        >
          Gaps
        </button>

        <button
          className={`rounded-lg py-2 text-sm ${
            tab === "insights"
              ? "bg-slate-900 text-white"
              : "border"
          }`}
          onClick={() => setTab("insights")}
        >
          Insights
        </button>

        <button
          className={`rounded-lg py-2 text-sm ${
            tab === "config"
              ? "bg-slate-900 text-white"
              : "border"
          }`}
          onClick={() => setTab("config")}
        >
          Config
        </button>
      </div>
    </div>
  );
}