"use client";

/* ======================================================================
   src/components/scheduler/SchedulerWorkspaceView.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Workspace renderer for Scheduler Agent (Operational mode).

   - ✅ Mobile: tabbed UX (Board / Gaps / Insights / Config)
   - ✅ Desktop (lg+): true 3-pane workspace UI
       Left:   SchedulerConfigPanel
       Center: Board (temporary: reuses ScheduleBoardMobile until desktop board exists)
       Right:  SchedulerInspectorPanel (Weekly Insights)

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-06
   - ✅ FIX: Render intended Workspace layout (3-pane) on desktop (lg+)
   - ✅ Keep existing mobile tab UX (no regression)
   - ✅ Adds stable right rail (Insights) + left rail (Config) always visible on desktop
   - ✅ No `any`, strict typing preserved
   - ✅ Keeps WorkerPicker flow intact

   2026-03-07
   - ✅ FIX: Auto Assign sim works locally (no POST required)
       • Calls autoAssignDemo() but merges ONLY the supported fields back into
         the real SchedulerState from ./types (prevents TS mismatch).
       • Avoids reading state.meta (not part of SchedulerState type).
       • Header now uses safe derived values: week label + confidence from outputJson.meta
         + unassigned computed from state.slots.
       • Shows a dismissible summary banner after Auto Assign.
   - ✅ No `any`, strict typing preserved
   ====================================================================== */

import React, { useMemo, useState } from "react";
import type { SchedulerPolicy, SchedulerState, JobSlot } from "./types";
import type { SchedulerDemoOutputJson } from "./demo/runSchedulerDemo";

import ScheduleBoardMobile from "./ui/SchedulerBoardMobile";
import SchedulerInspectorPanel from "./ui/SchedulerInspectorPanel";
import SchedulerConfigPanel from "./ui/SchedulerConfigPanel";
import WorkerPicker from "./ui/WorkerPicker";

// ✅ Local demo auto-assign engine (no backend)
// NOTE: This demo module may use a looser SchedulerState type.
// We intentionally treat its output as unknown and merge safely.
import { autoAssignDemo } from "./demo/autoAssignDemo";

type Tab = "board" | "gaps" | "insights" | "config";

/* =========================================================
   Tiny safe helpers (no any)
========================================================= */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function getString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function getArr(v: unknown): unknown[] | null {
  return Array.isArray(v) ? v : null;
}

function countUnassignedSlots(state: SchedulerState): number {
  let n = 0;
  for (const s of state.slots) {
    const st = String((s as unknown as Record<string, unknown>)["status"] ?? "").toUpperCase();
    if (!st || st === "UNASSIGNED" || st === "OPEN" || st === "EMPTY") n++;
  }
  return n;
}

/**
 * Run demo auto-assign and extract ONLY the fields we know are compatible
 * with SchedulerState from ./types (slots + workers), plus summary text.
 */
function runAutoAssignSafe(
  prev: SchedulerState
): { nextSlots: JobSlot[] | null; summary: string } {
  const seed = prev.week?.label ?? "demo-seed";

  // Prevent TS from inferring the demo's looser SchedulerState type.
  const demoParam = prev as unknown as Parameters<typeof autoAssignDemo>[0];
  const demoResUnknown: unknown = autoAssignDemo(demoParam, { seed });

  if (!isRecord(demoResUnknown)) return { nextSlots: null, summary: "" };

  const summary = getString(demoResUnknown["summaryMarkdown"]) ?? "";

  const nextStateUnknown = demoResUnknown["state"];
  if (!isRecord(nextStateUnknown)) return { nextSlots: null, summary };

  const nextSlotsUnknown = nextStateUnknown["slots"];
  const arr = getArr(nextSlotsUnknown);
  if (!arr) return { nextSlots: null, summary };

  // We accept the shape as JobSlot[] because our UI components already expect JobSlot.
  // If any slot is malformed, it will fail gracefully downstream (UI is defensive).
  const nextSlots = arr.filter((x) => isRecord(x)) as unknown as JobSlot[];

  return { nextSlots, summary };
}

export default function SchedulerWorkspaceView(props: {
  outputJson: SchedulerDemoOutputJson;
  onRerun?: () => void;
}) {
  const { outputJson, onRerun } = props;

  const [tab, setTab] = useState<Tab>("board");

  // Working copies (demo mode = local state)
  const [state, setState] = useState<SchedulerState>(outputJson.state);
  const [policy, setPolicy] = useState<SchedulerPolicy>(outputJson.policy);

  // After Auto Assign we show a short summary banner
  const [lastAutoSummary, setLastAutoSummary] = useState<string>("");

  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);

  const slot = useMemo(() => {
    if (!pickerSlotId) return null;
    return state.slots.find((s) => s.id === pickerSlotId) ?? null;
  }, [pickerSlotId, state.slots]);

  /* =========================================================
     Manual Assign (STRICT TYPE SAFE)
  ========================================================= */

  function onManualAssign(slotId: string, workerId: string | null) {
    setState((prev) => {
      const nextSlots: JobSlot[] = prev.slots.map((s) => {
        if (s.id !== slotId) return s;

        const assignedWorker =
          workerId !== null
            ? prev.workers.find((w) => w.id === workerId) ?? null
            : null;

        return {
          ...s,
          status: workerId ? ("ASSIGNED" as const) : ("UNASSIGNED" as const),
          assigned_worker_id: workerId ?? undefined,
          assigned_worker_label: assignedWorker
            ? `${assignedWorker.id} — ${assignedWorker.name}`
            : undefined,

          // Helpful aliases used in some widgets
          worker_id: workerId ?? undefined,
          worker_name: assignedWorker ? assignedWorker.name : undefined,
        };
      });

      return { ...prev, slots: nextSlots };
    });
  }

  function onAutoAssign() {
    // ✅ Local deterministic sim (no POST, no backend)
    const { nextSlots, summary } = runAutoAssignSafe(state);

    if (nextSlots && nextSlots.length) {
      setState((prev) => ({ ...prev, slots: nextSlots }));
    }

    if (summary.trim()) setLastAutoSummary(summary);

    // Optional external hook (future: call Dify tool / analytics)
    onRerun?.();
  }

  const gaps = state.insights?.gaps ?? [];

  /* =========================================================
     Header values (safe, no state.meta)
  ========================================================= */

  const weekLabel = state.week?.label ?? outputJson.state.week.label;
  const unassigned = countUnassignedSlots(state);
  const confidence =
    typeof outputJson.meta.confidencePct === "number" ? outputJson.meta.confidencePct : null;

  /* =========================================================
     Small UI helpers
  ========================================================= */

  function tabBtn(active: boolean): string {
    return [
      "rounded-lg px-3 py-1.5 text-xs",
      active
        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
        : "border border-slate-200 dark:border-slate-800",
    ].join(" ");
  }

  return (
    <div className="h-full flex flex-col">
      {/* =====================================================
          Header
      ===================================================== */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold truncate">Scheduler Agent — Operational</div>

          <div className="text-xs text-slate-500 mt-0.5 truncate">
            Week: {weekLabel}
            {typeof confidence === "number" ? ` • Confidence: ${confidence}%` : ""}
            {` • Unassigned: ${unassigned}`}
          </div>

          {/* ✅ Auto Assign summary banner */}
          {lastAutoSummary.trim() ? (
            <div className="mt-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 px-3 py-2">
              <div className="flex items-start justify-between gap-3">
                <div className="whitespace-pre-wrap leading-relaxed">{lastAutoSummary}</div>
                <button
                  type="button"
                  className="shrink-0 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                  onClick={() => setLastAutoSummary("")}
                  aria-label="Dismiss auto-assign summary"
                  title="Dismiss"
                >
                  ×
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Mobile tabs only (desktop uses panes) */}
        <div className="flex gap-2 lg:hidden">
          <button className={tabBtn(tab === "board")} onClick={() => setTab("board")}>
            Board
          </button>
          <button className={tabBtn(tab === "gaps")} onClick={() => setTab("gaps")}>
            Gaps
          </button>
          <button className={tabBtn(tab === "insights")} onClick={() => setTab("insights")}>
            Insights
          </button>
          <button className={tabBtn(tab === "config")} onClick={() => setTab("config")}>
            Config
          </button>
        </div>

        {/* Desktop actions */}
        <div className="hidden lg:flex gap-2">
          <button
            className="rounded-lg px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800"
            onClick={() => {
              setLastAutoSummary("");
              onRerun?.();
            }}
            title="Re-run scheduler"
          >
            Re-run
          </button>

          <button
            className="rounded-lg px-3 py-1.5 text-xs bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
            onClick={onAutoAssign}
            title="Auto-assign"
          >
            Auto Assign
          </button>
        </div>
      </div>

      {/* =====================================================
          Content (Responsive)
      ===================================================== */}
      <div className="flex-1 min-h-0">
        {/* ===================================================
            MOBILE (<lg): Tabbed flow
        =================================================== */}
        <div className="lg:hidden h-full min-h-0 overflow-auto p-4">
          {/* BOARD */}
          {tab === "board" && (
            <div className="max-w-3xl">
              <ScheduleBoardMobile
                state={state}
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => {}}
                onGenerateSlots={() => {}}
                onAutoAssign={onAutoAssign}
                onManualAssign={(slotId) => setPickerSlotId(slotId)}
              />

              {slot && (
                <div className="mt-4">
                  <WorkerPicker
                    slot={slot}
                    workers={state.workers}
                    outlets={state.outlets}
                    onClose={() => setPickerSlotId(null)}
                    onAssign={(workerId) => {
                      onManualAssign(slot.id, workerId);
                      setPickerSlotId(null);
                    }}
                    onUnassign={() => {
                      onManualAssign(slot.id, null);
                      setPickerSlotId(null);
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* GAPS */}
          {tab === "gaps" && (
            <div className="max-w-3xl space-y-2">
              <div className="text-base font-semibold">Gaps</div>

              {gaps.length ? (
                gaps.map((g, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"
                  >
                    <div className="text-sm font-semibold">
                      {g.outlet_name} • {g.shift} • {g.dow}
                    </div>

                    <div className="text-xs text-slate-500 mt-1">Missing: {g.missing}</div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-500">No gaps.</div>
              )}
            </div>
          )}

          {/* INSIGHTS */}
          {tab === "insights" && (
            <div className="max-w-3xl">
              <SchedulerInspectorPanel
                insights={state.insights}
                onRelaxRule={() => setPolicy({ ...policy, enforce_trained_outlet: false })}
                onRebalance={() =>
                  setPolicy({
                    ...policy,
                    fairness_weight: Math.min(0.9, policy.fairness_weight + 0.1),
                  })
                }
                onRerun={onAutoAssign}
              />
            </div>
          )}

          {/* CONFIG */}
          {tab === "config" && (
            <div className="max-w-3xl">
              <SchedulerConfigPanel
                weekLabel={weekLabel}
                cutoffLabel="Wed 23:59"
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => {}}
                onGenerateSlots={() => {}}
                onAutoAssign={onAutoAssign}
                onRerun={onAutoAssign}
              />
            </div>
          )}
        </div>

        {/* ===================================================
            DESKTOP (lg+): 3-pane workspace UI
        =================================================== */}
        <div className="hidden lg:grid h-full min-h-0 grid-cols-[320px_1fr_360px] gap-4 p-4">
          {/* LEFT: Config */}
          <section className="min-h-0 overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40">
            <div className="p-3">
              <div className="text-sm font-semibold mb-2">Schedule Config</div>
              <SchedulerConfigPanel
                weekLabel={weekLabel}
                cutoffLabel="Wed 23:59"
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => {}}
                onGenerateSlots={() => {}}
                onAutoAssign={onAutoAssign}
                onRerun={onAutoAssign}
              />
            </div>
          </section>

          {/* CENTER: Board (TEMP: reuse mobile board) */}
          <section className="min-h-0 overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40">
            <div className="p-3">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="text-sm font-semibold">Weekly Schedule</div>
                <div className="text-xs text-slate-500 truncate">{weekLabel}</div>
              </div>

              <ScheduleBoardMobile
                state={state}
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => {}}
                onGenerateSlots={() => {}}
                onAutoAssign={onAutoAssign}
                onManualAssign={(slotId) => setPickerSlotId(slotId)}
              />

              {slot && (
                <div className="mt-4">
                  <WorkerPicker
                    slot={slot}
                    workers={state.workers}
                    outlets={state.outlets}
                    onClose={() => setPickerSlotId(null)}
                    onAssign={(workerId) => {
                      onManualAssign(slot.id, workerId);
                      setPickerSlotId(null);
                    }}
                    onUnassign={() => {
                      onManualAssign(slot.id, null);
                      setPickerSlotId(null);
                    }}
                  />
                </div>
              )}
            </div>
          </section>

          {/* RIGHT: Insights */}
          <section className="min-h-0 overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40">
            <div className="p-3">
              <div className="text-sm font-semibold mb-2">Weekly Insights</div>
              <SchedulerInspectorPanel
                insights={state.insights}
                onRelaxRule={() => setPolicy({ ...policy, enforce_trained_outlet: false })}
                onRebalance={() =>
                  setPolicy({
                    ...policy,
                    fairness_weight: Math.min(0.9, policy.fairness_weight + 0.1),
                  })
                }
                onRerun={onAutoAssign}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}