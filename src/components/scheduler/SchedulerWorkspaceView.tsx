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

   2026-03-08
   - ✅ WOW: Desktop rails are now collapsible to give Weekly Schedule more space
       • Left Config rail: collapsible (320px → 56px)
       • Right Insights rail: collapsible (360px → 40px)
       • Focus mode: hides both rails for full-width schedule
       • Rails animate smoothly (transition-all)
       • Mobile tab UX unchanged
   - ✅ No `any`, strict typing preserved

   2026-03-09
   - ✅ WOW + Ease-of-use: Worker assignment no longer requires scrolling
       • Desktop: WorkerPicker opens in a right-side Drawer (overlay) anchored to workflow
       • Board stays visible; assign fast without scrolling up/down
       • Drawer keeps context: selected slot + outlet + time (safe, best-effort)
       • Adds "Next Unassigned" action to speed bulk assignment
       • Mobile: keeps existing inline WorkerPicker (tab flow unchanged)
   - ✅ No `any`, strict typing preserved
   ====================================================================== */

import React, { useMemo, useState } from "react";
import {
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ArrowDownCircle,
} from "lucide-react";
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

function getNum(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function countUnassignedSlots(state: SchedulerState): number {
  let n = 0;
  for (const s of state.slots) {
    const st = String((s as unknown as Record<string, unknown>)["status"] ?? "").toUpperCase();
    if (!st || st === "UNASSIGNED" || st === "OPEN" || st === "EMPTY") n++;
  }
  return n;
}

function isSlotUnassigned(s: JobSlot): boolean {
  const st = String((s as unknown as Record<string, unknown>)["status"] ?? "").toUpperCase();
  return !st || st === "UNASSIGNED" || st === "OPEN" || st === "EMPTY";
}

function pickSlotLabel(slot: JobSlot): string {
  // best-effort: support different slot shapes without any
  const r = slot as unknown as Record<string, unknown>;
  const dow = getString(r["dow"]) ?? getString(r["day"]) ?? getString(r["weekday"]) ?? "";
  const shift = getString(r["shift"]) ?? "";
  const outlet = getString(r["outlet_name"]) ?? getString(r["outlet"]) ?? "";
  const start = getString(r["start"]) ?? getString(r["start_time"]) ?? "";
  const end = getString(r["end"]) ?? getString(r["end_time"]) ?? "";
  const time = start && end ? `${start}–${end}` : start ? start : "";
  const head = [dow, shift].filter(Boolean).join(" ");
  const tail = [outlet, time].filter(Boolean).join(" • ");
  return [head, tail].filter(Boolean).join(" • ") || "Assign Worker";
}

function firstUnassignedSlotId(state: SchedulerState): string | null {
  for (const s of state.slots) {
    if (isSlotUnassigned(s)) return s.id;
  }
  return null;
}

function nextUnassignedSlotId(state: SchedulerState, afterId: string): string | null {
  const slots = state.slots;
  const idx = slots.findIndex((s) => s.id === afterId);
  if (idx === -1) return firstUnassignedSlotId(state);

  for (let i = idx + 1; i < slots.length; i++) {
    if (isSlotUnassigned(slots[i])) return slots[i].id;
  }
  // wrap-around
  for (let i = 0; i <= idx; i++) {
    if (isSlotUnassigned(slots[i])) return slots[i].id;
  }
  return null;
}

/**
 * Run demo auto-assign and extract ONLY the fields we know are compatible
 * with SchedulerState from ./types (slots + workers), plus summary text.
 */
function runAutoAssignSafe(prev: SchedulerState): { nextSlots: JobSlot[] | null; summary: string } {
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

/* =========================================================
   Drawer (Desktop WOW picker, no-scroll assignment)
========================================================= */

function Drawer(props: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { open, title, subtitle, onClose, actions, children } = props;

  return (
    <div
      className={[
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none",
      ].join(" ")}
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        className={[
          "absolute inset-0 transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0",
          "bg-black/20",
        ].join(" ")}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={[
          "absolute right-0 top-0 h-full w-[440px] max-w-[92vw]",
          "transition-transform duration-200 ease-out",
          open ? "translate-x-0" : "translate-x-full",
          "bg-white dark:bg-slate-950",
          "border-l border-slate-200 dark:border-slate-800",
          "shadow-2xl",
          "flex flex-col",
        ].join(" ")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{title}</div>
            {subtitle ? <div className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</div> : null}
          </div>

          <div className="flex items-center gap-2">
            {actions}
            <button
              type="button"
              className="rounded-lg px-2 py-1 text-sm border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40"
              onClick={onClose}
              aria-label="Close"
              title="Close"
            >
              ×
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-auto p-4">{children}</div>
      </div>
    </div>
  );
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

  // Selected slot (for manual assignment)
  const [pickerSlotId, setPickerSlotId] = useState<string | null>(null);

  // ✅ WOW: desktop rail controls
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(false);
  const [rightCollapsed, setRightCollapsed] = useState<boolean>(false);
  const [focusMode, setFocusMode] = useState<boolean>(false);

  const slot = useMemo(() => {
    if (!pickerSlotId) return null;
    return state.slots.find((s) => s.id === pickerSlotId) ?? null;
  }, [pickerSlotId, state.slots]);

  const gaps = state.insights?.gaps ?? [];

  /* =========================================================
     Manual Assign (STRICT TYPE SAFE)
  ========================================================= */

  function onManualAssign(slotId: string, workerId: string | null) {
    setState((prev) => {
      const nextSlots: JobSlot[] = prev.slots.map((s) => {
        if (s.id !== slotId) return s;

        const assignedWorker =
          workerId !== null ? prev.workers.find((w) => w.id === workerId) ?? null : null;

        return {
          ...s,
          status: workerId ? ("ASSIGNED" as const) : ("UNASSIGNED" as const),
          assigned_worker_id: workerId ?? undefined,
          assigned_worker_label: assignedWorker
            ? `${assignedWorker.id} — ${assignedWorker.name}`
            : undefined,

          // // Helpful aliases used in some widgets
          // worker_id: workerId ?? undefined,
          // worker_name: assignedWorker ? assignedWorker.name : undefined,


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

  /* =========================================================
     Header values (safe, no state.meta)
  ========================================================= */

  const weekLabel = state.week?.label ?? outputJson.state.week.label;
  const unassigned = countUnassignedSlots(state);
  const confidence = getNum(outputJson.meta.confidencePct);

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

  function iconBtn(active: boolean): string {
    return [
      "rounded-lg p-2 border text-xs",
      "transition-colors",
      active
        ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
        : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900/40",
    ].join(" ");
  }

  const showDesktopRails = !focusMode;
  const leftW = leftCollapsed ? "56px" : "320px";
  const rightW = rightCollapsed ? "40px" : "360px";

  /* =========================================================
     WOW: Drawer assignment (Desktop)
  ========================================================= */

  const drawerOpen = !!slot && !focusMode; // focus mode: keep UI ultra clean
  const drawerTitle = slot ? "Assign Worker" : "Assign Worker";
  const drawerSubtitle = slot ? pickSlotLabel(slot) : undefined;

  function openNextUnassigned() {
    if (!pickerSlotId) {
      const first = firstUnassignedSlotId(state);
      if (first) setPickerSlotId(first);
      return;
    }
    const next = nextUnassignedSlotId(state, pickerSlotId);
    if (next) setPickerSlotId(next);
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

        {/* Desktop actions + WOW rail controls */}
        <div className="hidden lg:flex gap-2 items-center">
          {/* Focus mode */}
          <button
            type="button"
            className={iconBtn(focusMode)}
            onClick={() => {
              setFocusMode((v) => !v);
              // keep UX clean: close drawer when entering focus mode
              if (!focusMode) setPickerSlotId(null);
            }}
            title={focusMode ? "Exit focus mode" : "Focus mode"}
            aria-label={focusMode ? "Exit focus mode" : "Focus mode"}
          >
            {focusMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>

          {/* Left collapse */}
          {!focusMode && (
            <button
              type="button"
              className={iconBtn(leftCollapsed)}
              onClick={() => setLeftCollapsed((v) => !v)}
              title={leftCollapsed ? "Expand config panel" : "Collapse config panel"}
              aria-label={leftCollapsed ? "Expand config panel" : "Collapse config panel"}
            >
              {leftCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          )}

          {/* Right collapse */}
          {!focusMode && (
            <button
              type="button"
              className={iconBtn(rightCollapsed)}
              onClick={() => setRightCollapsed((v) => !v)}
              title={rightCollapsed ? "Expand insights panel" : "Collapse insights panel"}
              aria-label={rightCollapsed ? "Expand insights panel" : "Collapse insights panel"}
            >
              {rightCollapsed ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}
            </button>
          )}

          <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1" />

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
                onLoadDemo={() => { }}
                onGenerateSlots={() => { }}
                onAutoAssign={onAutoAssign}
                onManualAssign={(slotId) => setPickerSlotId(slotId)}
              />

              {/* Mobile keeps inline picker (simple + expected on mobile) */}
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
                onLoadDemo={() => { }}
                onGenerateSlots={() => { }}
                onAutoAssign={onAutoAssign}
                onRerun={onAutoAssign}
              />
            </div>
          )}
        </div>

        {/* ===================================================
            DESKTOP (lg+): Collapsible 3-pane workspace UI
        =================================================== */}
        <div className="hidden lg:flex h-full min-h-0 p-4 gap-4">
          {/* LEFT: Config rail */}
          {showDesktopRails ? (
            <section
              className="min-h-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden transition-all duration-200 ease-out"
              style={{ width: leftW }}
              aria-label="Schedule Config Panel"
            >
              {/* Collapsed = tiny rail label */}
              {leftCollapsed ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-[10px] tracking-widest text-slate-500 rotate-90 select-none">
                    CONFIG
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-0 overflow-auto">
                  <div className="p-3">
                    <div className="text-sm font-semibold mb-2">Schedule Config</div>
                    <SchedulerConfigPanel
                      weekLabel={weekLabel}
                      cutoffLabel="Wed 23:59"
                      policy={policy}
                      setPolicy={setPolicy}
                      onLoadDemo={() => { }}
                      onGenerateSlots={() => { }}
                      onAutoAssign={onAutoAssign}
                      onRerun={onAutoAssign}
                    />
                  </div>
                </div>
              )}
            </section>
          ) : null}

          {/* CENTER: Board */}
          <section className="flex-1 min-w-0 min-h-0 overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40">
            <div className="p-3">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="text-sm font-semibold">Weekly Schedule</div>
                <div className="text-xs text-slate-500 truncate">{weekLabel}</div>
              </div>

              <ScheduleBoardMobile
                state={state}
                policy={policy}
                setPolicy={setPolicy}
                onLoadDemo={() => { }}
                onGenerateSlots={() => { }}
                onAutoAssign={onAutoAssign}
                onManualAssign={(slotId) => setPickerSlotId(slotId)}
              />

              {/* ✅ Removed inline WorkerPicker on desktop to avoid scroll-jump UX */}
            </div>
          </section>

          {/* RIGHT: Insights rail */}
          {showDesktopRails ? (
            <section
              className="min-h-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 overflow-hidden transition-all duration-200 ease-out"
              style={{ width: rightW }}
              aria-label="Weekly Insights Panel"
            >
              {rightCollapsed ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-[10px] tracking-widest text-slate-500 -rotate-90 select-none">
                    INSIGHTS
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-0 overflow-auto">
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
                </div>
              )}
            </section>
          ) : null}
        </div>
      </div>

      {/* =====================================================
          WOW: Desktop Drawer Picker (no scrolling)
      ===================================================== */}
      <div className="hidden lg:block">
        <Drawer
          open={drawerOpen}
          title={drawerTitle}
          subtitle={drawerSubtitle}
          onClose={() => setPickerSlotId(null)}
          actions={
            <button
              type="button"
              className="rounded-lg px-2 py-1 text-xs border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40 flex items-center gap-1"
              onClick={openNextUnassigned}
              title="Jump to next unassigned slot"
              aria-label="Next unassigned slot"
            >
              <ArrowDownCircle size={14} />
              Next
            </button>
          }
        >
          {slot ? (
            <div className="space-y-3">
              {/* Context strip */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/40 px-3 py-2">
                <div className="text-xs text-slate-500">Selected slot</div>
                <div className="text-sm font-semibold mt-0.5">{pickSlotLabel(slot)}</div>
                <div className="text-xs text-slate-500 mt-1">
                  Tip: Assign a worker, then click <span className="font-semibold">Next</span> to
                  continue bulk assignment.
                </div>
              </div>

              {/* Picker */}
              <WorkerPicker
                slot={slot}
                workers={state.workers}
                outlets={state.outlets}
                onClose={() => setPickerSlotId(null)}
                onAssign={(workerId) => {
                  onManualAssign(slot.id, workerId);

                  // Keep drawer open for speed: move to next unassigned automatically
                  const next = nextUnassignedSlotId(state, slot.id);
                  if (next) setPickerSlotId(next);
                  else setPickerSlotId(null);
                }}
                onUnassign={() => {
                  onManualAssign(slot.id, null);
                }}
              />
            </div>
          ) : null}
        </Drawer>
      </div>
    </div>
  );
}