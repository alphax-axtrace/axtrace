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

   2026-03-17
   - UPDATE: refresh Config Panel visual hierarchy for product-grade mobile/desktop UX
   - UPDATE: improve section cards, info cards, toggles, sliders, selects, and actions
   - KEEP: props, state ownership, and scheduling behavior unchanged

   2026-03-27 (scheduler i18n final)
   - ADD: useI18n wiring for SchedulerConfigPanel
   - REPLACE: visible hardcoded config-panel UI text with dictionary lookups
   - KEEP: existing props, layout, state ownership, and callbacks unchanged
   - KEEP: no scheduler logic changes
   ====================================================================== */

import React, { useCallback } from "react";
import type { SchedulerPolicy } from "../types";
import { useI18n } from "@/i18n/LanguageProvider";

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
  description?: string;
  children: React.ReactNode;
}) {
  const { title, description, children } = props;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
          {title}
        </div>
        {description ? (
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </div>
        ) : null}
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
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/30">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
            {label}
          </div>

          <div className="mt-2 text-sm font-semibold text-slate-900 break-words dark:text-slate-100">
            {value}
          </div>

          {helper ? (
            <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {helper}
            </div>
          ) : null}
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
      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </label>

      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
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

function Toggle(props: {
  label: string;
  checked: boolean;
  helper?: string;
  onChange: (v: boolean) => void;
}) {
  const { label, checked, helper, onChange } = props;

  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900/40">
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
          {label}
        </div>
        {helper ? (
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {helper}
          </div>
        ) : null}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={[
          "relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition",
          checked ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-700",
        ].join(" ")}
      >
        <span
          className={[
            "inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition",
            checked ? "translate-x-5" : "translate-x-0.5",
          ].join(" ")}
        />
      </button>
    </label>
  );
}

function Slider(props: {
  label: string;
  value: number;
  helper?: string;
  onChange: (v: number) => void;
}) {
  const { label, value, helper, onChange } = props;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {label}
          </div>
          {helper ? (
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {helper}
            </div>
          ) : null}
        </div>

        <div className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {Math.round(value * 100)}%
        </div>
      </div>

      <input
        className="mt-3 w-full accent-blue-600"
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

  const { t } = useI18n();

  const tx = useCallback(
    (key: string, fallback: string): string => {
      const value = t(key);
      return value && value !== key ? value : fallback;
    },
    [t]
  );

  const tenantLabel = formatTenantLabel(tenantId);
  const hasTenant = (tenantId || "").trim().length > 0;

  const statusOptions: Array<{ value: FilterStatus; label: string }> = [
    { value: "all", label: tx("scheduler.workspace.all", "All") },
    { value: "assigned", label: tx("scheduler.boardUI.assigned", "Assigned") },
    { value: "open", label: tx("scheduler.boardUI.openShifts", "Open Shifts") },
  ];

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
        <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {tx("scheduler.workspace.config", "Schedule Config")}
        </div>
        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {tx("scheduler.workspace.week", "Week")}: {weekLabel} •{" "}
          {tx("scheduler.workspace.cutoff", "Cutoff")}: {cutoffLabel}
        </div>
      </div>

      <SectionCard
        title={tx("scheduler.workspace.tenant", "Tenant")}
      >
        <div className="space-y-3">
          {hasTenant ? (
            <InfoCard
              label={""}
              value={tenantLabel}
              helper={
                tenantLocked
                  ? tx("scheduler.workspace.locked", "Locked")
                  : tx("common.ready", "Ready")
              }
            />
          ) : null}
        </div>
      </SectionCard>

      {showFilters ? (
        <SectionCard
          title={tx("scheduler.workspace.filters", "Filters")}
          description={tx(
            "scheduler.workspace.filterDescription",
            "Narrow the board and open shifts view."
          )}
        >
          <div className="grid grid-cols-1 gap-3">
            {(workerTypeOptions.length > 0 || setSelectedWorkerType) && (
              <FilterSelect
                label={tx("scheduler.workspace.workerType", "Worker Type")}
                value={selectedWorkerType}
                onChange={(value) => setSelectedWorkerType?.(value)}
                options={[
                  { value: "all", label: tx("scheduler.workspace.all", "All") },
                  ...workerTypeOptions.map((value) => ({ value, label: value })),
                ]}
              />
            )}

            {(zoneOptions.length > 0 || setSelectedZone) && (
              <FilterSelect
                label={tx("scheduler.workspace.zone", "Zone")}
                value={selectedZone}
                onChange={(value) => setSelectedZone?.(value)}
                options={[
                  { value: "all", label: tx("scheduler.workspace.all", "All") },
                  ...zoneOptions.map((value) => ({ value, label: value })),
                ]}
              />
            )}

            {(outletOptions.length > 0 || setSelectedOutlet) && (
              <FilterSelect
                label={tx("scheduler.workspace.outlet", "Outlet")}
                value={selectedOutlet}
                onChange={(value) => setSelectedOutlet?.(value)}
                options={[
                  { value: "all", label: tx("scheduler.workspace.all", "All") },
                  ...outletOptions.map((value) => ({ value, label: value })),
                ]}
              />
            )}

            {setSelectedStatus ? (
              <FilterSelect
                label={tx("scheduler.workspace.status", "Status")}
                value={selectedStatus}
                onChange={(value) => setSelectedStatus(value as FilterStatus)}
                options={statusOptions}
              />
            ) : null}
          </div>
        </SectionCard>
      ) : null}

      <SectionCard
        title={tx("scheduler.workspace.rules", "Rules")}
        description={tx(
          "scheduler.workspace.rulesDescription",
          "Scheduling constraints applied during assignment."
        )}
      >
        <div className="space-y-3">
          <Toggle
            label={tx(
              "scheduler.workspace.enforceTrainedOutlet",
              "Enforce Trained Outlet"
            )}
            helper={tx(
              "scheduler.workspace.enforceTrainedOutletHelper",
              "Block workers who are not trained for the selected outlet."
            )}
            checked={policy.enforce_trained_outlet}
            onChange={(v) => setPolicy({ ...policy, enforce_trained_outlet: v })}
          />

          <Toggle
            label={tx(
              "scheduler.workspace.enforceBannedOutlet",
              "Enforce Banned Outlet"
            )}
            helper={tx(
              "scheduler.workspace.enforceBannedOutletHelper",
              "Prevent assignments to worker-banned outlets."
            )}
            checked={policy.enforce_banned_outlet}
            onChange={(v) => setPolicy({ ...policy, enforce_banned_outlet: v })}
          />

          <Toggle
            label={tx("scheduler.workspace.enforceHalalRule", "Enforce Halal Rule")}
            helper={tx(
              "scheduler.workspace.enforceHalalRuleHelper",
              "Respect halal-sensitive outlet rules."
            )}
            checked={policy.enforce_halal_rule}
            onChange={(v) => setPolicy({ ...policy, enforce_halal_rule: v })}
          />

          <Toggle
            label={tx(
              "scheduler.workspace.enforceStudentCap",
              "Enforce Student Cap"
            )}
            helper={tx(
              "scheduler.workspace.enforceStudentCapHelper",
              "Apply student-cap policy during assignment."
            )}
            checked={policy.enforce_student_cap}
            onChange={(v) => setPolicy({ ...policy, enforce_student_cap: v })}
          />
        </div>
      </SectionCard>

      <SectionCard
        title={tx("scheduler.workspace.weights", "Weights")}
        description={tx(
          "scheduler.workspace.weightsDescription",
          "Tune scoring priorities for assignment decisions."
        )}
      >
        <div className="space-y-3">
          <Slider
            label={tx("scheduler.fairness", "Fairness")}
            helper={tx(
              "scheduler.workspace.fairnessHelper",
              "Balance workload distribution across workers."
            )}
            value={policy.fairness_weight}
            onChange={(v) => setPolicy({ ...policy, fairness_weight: v })}
          />

          <Slider
            label={tx("scheduler.workspace.distance", "Distance")}
            helper={tx(
              "scheduler.workspace.distanceHelper",
              "Prioritize travel suitability across outlets or zones."
            )}
            value={policy.distance_weight}
            onChange={(v) => setPolicy({ ...policy, distance_weight: v })}
          />

          <Slider
            label={tx("scheduler.workspace.discipline", "Discipline")}
            helper={tx(
              "scheduler.workspace.disciplineHelper",
              "Increase preference for stronger discipline score."
            )}
            value={policy.discipline_weight}
            onChange={(v) => setPolicy({ ...policy, discipline_weight: v })}
          />
        </div>
      </SectionCard>

      <SectionCard
        title={tx("scheduler.workspace.actions", "Actions")}
        description={tx(
          "scheduler.workspace.actionsDescription",
          "Run scheduler actions or refresh current results."
        )}
      >
        <div className="flex flex-col gap-2">
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900/40"
            onClick={onLoadDemo}
          >
            {tx("scheduler.workspace.loadDemo", "Load Demo Data")}
          </button>

          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            onClick={onGenerateSlots}
          >
            {tx("scheduler.workspace.generateSlots", "Generate Slots")}
          </button>

          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700"
            onClick={onAutoAssign}
          >
            {tx("scheduler.autoAssign", "Auto Assign")}
          </button>

          <button
            type="button"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900/40"
            onClick={onRerun}
          >
            {tx("scheduler.rerun", "Re-run")}
          </button>
        </div>
      </SectionCard>
    </div>
  );
}