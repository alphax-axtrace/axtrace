/* ======================================================================
   src/components/agents/scheduler/ui/ScheduleBoardMobile.tsx
   --------------------------------------------------------------
   CHANGELOG (2026-03-05 +08:00)

   - Removed ALL `any`
   - Strict OutletId / DayOfWeek typing
   - Safe select value parsing
   - Mobile scheduler board UI
   ====================================================================== */

"use client";

import React, { useMemo, useState } from "react";
import type {
  SchedulerPolicy,
  SchedulerState,
  OutletId,
  DayOfWeek,
} from "../types";

import SchedulerConfigPanel from "./SchedulerConfigPanel";
import SchedulerInspectorPanel from "./SchedulerInspectorPanel";
import { dowLabel } from "../engine/utils";

type Tab = "board" | "gaps" | "insights" | "config";
type Shift = "MORNING" | "NIGHT";

const DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];

function parseOutletId(v: string, fallback: OutletId): OutletId {
  if (v === "OUTLET_A" || v === "OUTLET_B" || v === "OUTLET_C") return v;
  return fallback;
}

function parseShift(v: string): Shift {
  return v === "MORNING" ? "MORNING" : "NIGHT";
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

  const [outletId, setOutletId] = useState<OutletId>(
    state.outlets[0]?.id ?? "OUTLET_A"
  );

  const [shift, setShift] = useState<Shift>("NIGHT");

  const [dow, setDow] = useState<DayOfWeek>(0);

  const slots = useMemo(() => {
    return state.slots
      .filter(
        (s) =>
          s.outlet_id === outletId &&
          s.shift === shift &&
          s.dow === dow
      )
      .slice(0, 10);
  }, [state.slots, outletId, shift, dow]);

  const gaps = state.insights?.gaps ?? [];

  return (
    <div className="h-full flex flex-col">

      {/* HEADER */}

      <div className="p-3 border-b border-slate-200 dark:border-slate-800">
        <div className="text-base font-semibold">
          Scheduler Agent
        </div>

        <div className="text-xs text-slate-500">
          Week: {state.week.label} • Mode: operation
        </div>
      </div>

      {/* MAIN */}

      <div className="flex-1 overflow-auto p-3">

        {/* BOARD TAB */}

        {tab === "board" && (
          <div className="space-y-3">

            <div className="flex gap-2">

              <select
                className="flex-1 rounded-lg border px-2 py-2 text-sm bg-transparent"
                value={outletId}
                onChange={(e) =>
                  setOutletId(parseOutletId(e.target.value, outletId))
                }
              >
                {state.outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>

              <select
                className="w-[120px] rounded-lg border px-2 py-2 text-sm bg-transparent"
                value={shift}
                onChange={(e) => setShift(parseShift(e.target.value))}
              >
                <option value="MORNING">MORNING</option>
                <option value="NIGHT">NIGHT</option>
              </select>

            </div>

            {/* DAY SELECTOR */}

            <div className="flex gap-2 overflow-auto">

              {DAYS.map((d) => (
                <button
                  key={d}
                  className={`px-3 py-1 rounded-full text-sm border ${
                    dow === d
                      ? "bg-slate-900 text-white"
                      : ""
                  }`}
                  onClick={() => setDow(d)}
                >
                  {dowLabel(d)}
                </button>
              ))}

            </div>

            <div className="text-sm font-semibold">
              {dowLabel(dow)} {shift}
            </div>

            {/* SLOT LIST */}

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
                      if (s.status === "UNASSIGNED")
                        props.onManualAssign(s.id, "FT004");
                      else props.onManualAssign(s.id, null);
                    }}
                  >
                    <div className="font-semibold">
                      {s.assigned_worker_label ?? "UNASSIGNED"}
                    </div>

                    <div className="text-xs opacity-80">
                      {s.start}-{s.end}
                    </div>
                  </button>
                ))
              ) : (
                <div className="text-sm text-slate-500">
                  No slots. Generate Slots first.
                </div>
              )}

            </div>

          </div>
        )}

        {/* GAPS TAB */}

        {tab === "gaps" && (
          <div className="space-y-2">

            <div className="text-base font-semibold">
              Gaps
            </div>

            {gaps.length ? (
              gaps.map((g, i) => (
                <div
                  key={`${g.outlet_id}-${g.dow}-${i}`}
                  className="rounded-lg border p-3"
                >
                  <div className="text-sm font-semibold">
                    {dowLabel(g.dow)} {g.shift} — {g.outlet_name}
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

        {/* INSIGHTS TAB */}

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

        {/* CONFIG TAB */}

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

      {/* MOBILE NAV */}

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