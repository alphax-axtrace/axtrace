"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerConfigPanel.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler configuration panel for workspace / admin scheduling flow.

   Renders:
   - schedule config header
   - tenant / date range context
   - scheduling rule toggles
   - weight sliders
   - scheduler filters
   - scheduler action buttons

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-11
   - ADD: top-of-panel CHANGELOG block
   - ADD: tenantId prop support
   - ADD: tenantLocked prop support
   - ADD: read-only Tenant display block for tenant-bound scheduler context
   - KEEP: existing rules / weights / action buttons unchanged
   - KEEP: additive-only change, no existing behavior removed

   2026-03-11
   - ADD: filter controls for Worker Type, Zone, Outlet, and Status
   - ADD: filter option props from parent workspace state
   - ADD: filter value + setter props for workspace-owned filter state
   - KEEP: existing config panel layout and AxTrace theme
   - KEEP: rules / weights / actions behavior unchanged

   2026-03-11
   - UPDATE: reorganize Schedule Config using clearer section-card layout
   - ADD: Date Range display block under Context section
   - UPDATE: improve visual grouping for Context, Rules, Weights, Filters, and Actions
   - KEEP: existing props and behavior unchanged
   - KEEP: Date Range is display-only in this step (no picker logic added)

   2026-03-11
   - UPDATE: move Filters section directly below Context for scheduler-first workflow
   - ADD: workspace Date Range picker support via parent-controlled start/end props
   - REPLACE: display-only Date Range card with SchedulerDateRangePicker in workspace config
   - KEEP: rules / weights / actions unchanged

   2026-03-14
   - FIX: made workspace-only props optional for backward compatibility
   - FIX: added safe defaults for date range and filter props
   - FIX: older callers can now render config panel without passing workspace filters
   - KEEP: full workspace mode behavior unchanged when advanced props are provided
   ====================================================================== */

import React from "react";
import type { SchedulerPolicy } from "../types";
import SchedulerDateRangePicker from "./SchedulerDateRangePicker";

type FilterStatus = "all" | "assigned" | "open";

type Props = {
  weekLabel: string;
  cutoffLabel: string;

  policy: SchedulerPolicy;
  setPolicy: (p: SchedulerPolicy) => void;

  onLoadDemo: () => void;
  onGenerateSlots: () => void;
  onAutoAssign: () => void;
  onRerun: () => void;

  tenantId?: string;
  tenantLocked?: boolean;

  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;

  workerTypeOptions?: string[];
  zoneOptions?: string[];
  outletOptions?: string[];

  selectedWorkerType?: string;
  setSelectedWorkerType?: (value: string) => void;

  selectedZone?: string;
  setSelectedZone?: (value: string) => void;

  selectedOutlet?: string;
  setSelectedOutlet?: (value: string) => void;

  selectedStatus?: FilterStatus;
  setSelectedStatus?: (value: FilterStatus) => void;
};

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="py-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-slate-700 dark:text-slate-200">{label}</span>
        <span className="text-xs text-slate-500">{Math.round(value * 100)}%</span>
      </div>
      <input
        className="mt-1.5 w-full"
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

function formatTenantLabel(tenantId?: string): string {
  const raw = (tenantId || "").trim();
  if (!raw) return "Not bound";

  return raw
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function SectionCard(props: {
  title: string;
  children: React.ReactNode;
}) {
  const { title, children } = props;

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden">
      <div className="border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</div>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function InfoCard(props: {
  label: string;
  value: string;
  helper?: string;
  badge?: React.ReactNode;
}) {
  const { label, value, helper, badge } = props;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/30 px-3 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </div>
          <div className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100 break-words">
            {value}
          </div>
          {helper ? <div className="mt-1.5 text-xs text-slate-500">{helper}</div> : null}
        </div>

        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>
    </div>
  );
}

function FilterSelect(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  const { label, value, onChange, options } = props;

  return (
    <div>
      <label className="block text-[11px] font-medium text-slate-500 mb-1.5">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
      >
        {options.map((option) => (
          <option key={`${label}-${option.value}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function SchedulerConfigPanel(props: Props) {
  const {
    weekLabel,
    cutoffLabel,
    policy,
    setPolicy,
    onLoadDemo,
    onGenerateSlots,
    onAutoAssign,
    onRerun,
    tenantId,
    tenantLocked = false,
    startDate = "",
    endDate = "",
    onDateRangeChange,
    workerTypeOptions = [],
    zoneOptions = [],
    outletOptions = [],
    selectedWorkerType = "all",
    setSelectedWorkerType,
    selectedZone = "all",
    setSelectedZone,
    selectedOutlet = "all",
    setSelectedOutlet,
    selectedStatus = "all",
    setSelectedStatus,
  } = props;

  const tenantLabel = formatTenantLabel(tenantId);
  const hasTenant = (tenantId || "").trim().length > 0;

  const statusOptions: Array<{ value: FilterStatus; label: string }> = [
    { value: "all", label: "All" },
    { value: "assigned", label: "Assigned" },
    { value: "open", label: "Open" },
  ];

  const showDateRange = typeof onDateRangeChange === "function";
  const showFilters =
    !!setSelectedWorkerType ||
    !!setSelectedZone ||
    !!setSelectedOutlet ||
    !!setSelectedStatus ||
    workerTypeOptions.length > 0 ||
    zoneOptions.length > 0 ||
    outletOptions.length > 0;

  return (
    <div className="space-y-4">
      <div className="px-1">
        <div className="text-sm font-semibold">Schedule Config</div>
        <div className="mt-1 text-xs text-slate-500">
          Week: {weekLabel} • Cutoff: {cutoffLabel}
        </div>
      </div>

      <SectionCard title="Context">
        <div className="space-y-3">
          {hasTenant ? (
            <InfoCard
              label="Tenant"
              value={tenantLabel}
              helper={tenantLocked ? "Tenant is locked from workspace context." : "Tenant context is active."}
              badge={
                tenantLocked ? (
                  <span className="rounded-full border border-slate-300 dark:border-slate-700 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Locked
                  </span>
                ) : undefined
              }
            />
          ) : null}

          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Date Range
            </div>

            {showDateRange ? (
              <>
                <SchedulerDateRangePicker
                  startDate={startDate}
                  endDate={endDate}
                  onChange={onDateRangeChange}
                  variant="default"
                  presetMode="weekly"
                />

                <div className="mt-2 text-xs text-slate-500">
                  Weekly selection (Mon–Sun). Updates the current scheduler week context.
                </div>
              </>
            ) : (
              <InfoCard
                label="Range"
                value={startDate && endDate ? `${startDate} → ${endDate}` : weekLabel}
                helper="Display-only mode for compact or legacy callers."
              />
            )}
          </div>
        </div>
      </SectionCard>

      {showFilters ? (
        <SectionCard title="Filters">
          <div className="grid grid-cols-1 gap-3">
            {(workerTypeOptions.length > 0 || setSelectedWorkerType) && (
              <FilterSelect
                label="Worker Type"
                value={selectedWorkerType}
                onChange={(value) => setSelectedWorkerType?.(value)}
                options={[
                  { value: "all", label: "All" },
                  ...workerTypeOptions.map((value) => ({ value, label: value })),
                ]}
              />
            )}

            {(zoneOptions.length > 0 || setSelectedZone) && (
              <FilterSelect
                label="Zone"
                value={selectedZone}
                onChange={(value) => setSelectedZone?.(value)}
                options={[
                  { value: "all", label: "All" },
                  ...zoneOptions.map((value) => ({ value, label: value })),
                ]}
              />
            )}

            {(outletOptions.length > 0 || setSelectedOutlet) && (
              <FilterSelect
                label="Outlet"
                value={selectedOutlet}
                onChange={(value) => setSelectedOutlet?.(value)}
                options={[
                  { value: "all", label: "All" },
                  ...outletOptions.map((value) => ({ value, label: value })),
                ]}
              />
            )}

            {setSelectedStatus && (
              <FilterSelect
                label="Status"
                value={selectedStatus}
                onChange={(value) => setSelectedStatus(value as FilterStatus)}
                options={statusOptions}
              />
            )}
          </div>
        </SectionCard>
      ) : null}

      <SectionCard title="Rules">
        <div className="space-y-1">
          <Toggle
            label="Enforce Trained Outlet"
            checked={policy.enforce_trained_outlet}
            onChange={(v) => setPolicy({ ...policy, enforce_trained_outlet: v })}
          />
          <Toggle
            label="Enforce Banned Outlet"
            checked={policy.enforce_banned_outlet}
            onChange={(v) => setPolicy({ ...policy, enforce_banned_outlet: v })}
          />
          <Toggle
            label="Enforce Halal Rule"
            checked={policy.enforce_halal_rule}
            onChange={(v) => setPolicy({ ...policy, enforce_halal_rule: v })}
          />
          <Toggle
            label="Enforce Student Cap"
            checked={policy.enforce_student_cap}
            onChange={(v) => setPolicy({ ...policy, enforce_student_cap: v })}
          />
        </div>
      </SectionCard>

      <SectionCard title="Weights">
        <div className="space-y-1">
          <Slider
            label="Fairness"
            value={policy.fairness_weight}
            onChange={(v) => setPolicy({ ...policy, fairness_weight: v })}
          />
          <Slider
            label="Distance"
            value={policy.distance_weight}
            onChange={(v) => setPolicy({ ...policy, distance_weight: v })}
          />
          <Slider
            label="Discipline"
            value={policy.discipline_weight}
            onChange={(v) => setPolicy({ ...policy, discipline_weight: v })}
          />
        </div>
      </SectionCard>

      <SectionCard title="Actions">
        <div className="flex flex-col gap-2">
          <button className="rounded-lg border px-3 py-2 text-sm" onClick={onLoadDemo}>
            Load Demo Data
          </button>
          <button
            className="rounded-lg bg-slate-900 text-white px-3 py-2 text-sm"
            onClick={onGenerateSlots}
          >
            Generate Slots
          </button>
          <button
            className="rounded-lg bg-emerald-600 text-white px-3 py-2 text-sm"
            onClick={onAutoAssign}
          >
            Auto Assign
          </button>
          <button className="rounded-lg border px-3 py-2 text-sm" onClick={onRerun}>
            Re-run Scheduler
          </button>
        </div>
      </SectionCard>
    </div>
  );
}