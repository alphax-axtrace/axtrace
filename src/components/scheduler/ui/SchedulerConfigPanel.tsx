"use client";

import React from "react";
import type { SchedulerPolicy } from "../types";

type Props = {
  weekLabel: string;
  cutoffLabel: string;

  policy: SchedulerPolicy;
  setPolicy: (p: SchedulerPolicy) => void;

  onLoadDemo: () => void;
  onGenerateSlots: () => void;
  onAutoAssign: () => void;
  onRerun: () => void;
};

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 py-1">
      <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="py-2">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
        <span className="text-xs text-slate-500">{Math.round(value * 100)}%</span>
      </div>
      <input
        className="w-full"
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export default function SchedulerConfigPanel(props: Props) {
  const { weekLabel, cutoffLabel, policy, setPolicy, onLoadDemo, onGenerateSlots, onAutoAssign, onRerun } = props;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3">
      <div className="mb-2">
        <div className="text-base font-semibold">Schedule Config</div>
        <div className="text-xs text-slate-500">Week: {weekLabel} • Cutoff: {cutoffLabel}</div>
      </div>

      <div className="mt-3">
        <div className="text-xs font-semibold text-slate-500 uppercase">Rules</div>
        <Toggle label="Enforce Trained Outlet" checked={policy.enforce_trained_outlet} onChange={(v) => setPolicy({ ...policy, enforce_trained_outlet: v })} />
        <Toggle label="Enforce Banned Outlet" checked={policy.enforce_banned_outlet} onChange={(v) => setPolicy({ ...policy, enforce_banned_outlet: v })} />
        <Toggle label="Enforce Halal Rule" checked={policy.enforce_halal_rule} onChange={(v) => setPolicy({ ...policy, enforce_halal_rule: v })} />
        <Toggle label="Enforce Student Cap" checked={policy.enforce_student_cap} onChange={(v) => setPolicy({ ...policy, enforce_student_cap: v })} />
      </div>

      <div className="mt-3">
        <div className="text-xs font-semibold text-slate-500 uppercase">Weights</div>
        <Slider label="Fairness" value={policy.fairness_weight} onChange={(v) => setPolicy({ ...policy, fairness_weight: v })} />
        <Slider label="Distance" value={policy.distance_weight} onChange={(v) => setPolicy({ ...policy, distance_weight: v })} />
        <Slider label="Discipline" value={policy.discipline_weight} onChange={(v) => setPolicy({ ...policy, discipline_weight: v })} />
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <button className="rounded-lg border px-3 py-2 text-sm" onClick={onLoadDemo}>Load Demo Data</button>
        <button className="rounded-lg bg-slate-900 text-white px-3 py-2 text-sm" onClick={onGenerateSlots}>Generate Slots</button>
        <button className="rounded-lg bg-emerald-600 text-white px-3 py-2 text-sm" onClick={onAutoAssign}>Auto Assign</button>
        <button className="rounded-lg border px-3 py-2 text-sm" onClick={onRerun}>Re-run Scheduler</button>
      </div>
    </div>
  );
}