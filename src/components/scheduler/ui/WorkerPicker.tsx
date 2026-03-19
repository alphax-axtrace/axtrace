/* ======================================================================
   src/components/scheduler/ui/WorkerPicker.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - ✅ Removed ALL `any`
   - ✅ Strict DayOfWeek typing for FT off-days check
   - ✅ Safe outlet lookup (no non-null assertion)
   - ✅ Deterministic eligible/blocked lists

   2026-03-10
   - ✅ UPDATE: align WorkerPicker eligibility rules with assignSchedulerV1
   - ✅ UPDATE: support both demo uppercase and real lowercase worker types
   - ✅ UPDATE: availability logic now matches scheduler engine behavior
   - ✅ UPDATE: trained outlet rule only blocks when policy enforces it
   - ✅ ADD: overlapping-slot conflict prevention in manual worker assignment
   - ✅ KEEP: existing picker layout and eligible/blocked list UX

   2026-03-12
   - ✅ FIX: current assigned worker is excluded from Eligible list
   - ✅ UPDATE: current assigned worker now appears in Blocked list with reason
   - ✅ ADD: daily assigned hours calculation for WorkerPicker eligibility
   - ✅ FIX: workers exceeding 8 daily hours are now blocked in WorkerPicker

   2026-03-17
   - ✅ UPDATE: refresh WorkerPicker visual hierarchy for product-grade mobile/desktop UX
   - ✅ UPDATE: improve header, search bar, action row, and eligible/blocked cards
   - ✅ KEEP: eligibility logic, assign/unassign behavior, and props unchanged

   2026-03-17
   - ✅ UPDATE: simplify mobile picker hierarchy for faster decision flow
   - ✅ UPDATE: stack search and unassign on mobile, keep row layout on sm+
   - ✅ UPDATE: make Blocked list collapsible and secondary to Eligible list
   - ✅ UPDATE: move worker name above ID and reduce nested scroll areas
   - ✅ KEEP: existing eligibility, assignment, and outlet resolution logic unchanged

   2026-03-18
   - ✅ ADD: optional showBulkTip prop to control bulk assignment hint visibility
   - ✅ KEEP: default behavior unchanged (no breaking change)

   2026-03-19
   - ✅ ADD: "Why recommended" explanation tags for eligible workers
   - ✅ ADD: rule-based recommendation reasons using existing worker / slot / outlet data
       • Has required skill
       • Trained for outlet
       • Near outlet (same zone)
       • Low assigned hours
       • Strong discipline score
       • Available for this shift (fallback)
   - ✅ KEEP: existing eligibility / blocked reason logic unchanged
   - ✅ KEEP: no API / prop contract changes (MVP-safe additive enhancement)
   ====================================================================== */

"use client";

import React, { useEffect, useMemo, useState } from "react";
import type {
  JobSlot,
  Outlet,
  Worker,
  DayOfWeek,
  SchedulerPolicy,
} from "../types";
import { overlaps, durationHours } from "../engine/utils";

function isFullTime(type: string): boolean {
  const v = type.trim().toLowerCase();
  return v === "full_time";
}

function hasOverlappingAssignedSlot(args: {
  slots: JobSlot[];
  candidateWorkerId: string;
  targetSlot: JobSlot;
}): boolean {
  const { slots, candidateWorkerId, targetSlot } = args;

  return slots.some((existing) => {
    if (existing.id === targetSlot.id) return false;
    if (existing.status !== "ASSIGNED") return false;
    if (existing.assigned_worker_id !== candidateWorkerId) return false;
    if (existing.date !== targetSlot.date) return false;

    return overlaps(existing.start, existing.end, targetSlot.start, targetSlot.end);
  });
}

function getAssignedHoursForWorkerOnDate(args: {
  slots: JobSlot[];
  workerId: string;
  date: string;
  excludeSlotId?: string;
}): number {
  const { slots, workerId, date, excludeSlotId } = args;

  return slots.reduce((sum, existing) => {
    if (existing.status !== "ASSIGNED") return sum;
    if (existing.assigned_worker_id !== workerId) return sum;
    if (existing.date !== date) return sum;
    if (excludeSlotId && existing.id === excludeSlotId) return sum;

    return sum + durationHours(existing.start, existing.end);
  }, 0);
}

function isCurrentAssignedWorker(slot: JobSlot, worker: Worker): boolean {
  return slot.assigned_worker_id === worker.id;
}

function eligibleReason(args: {
  slot: JobSlot;
  outlet: Outlet;
  worker: Worker;
  policy: SchedulerPolicy;
  allSlots: JobSlot[];
}): { ok: boolean; reasons: string[] } {
  const { slot, outlet, worker, policy, allSlots } = args;

  const reasons: string[] = [];

  const availabilityForDay = worker.availability.filter((x) => x.dow === slot.dow);

  const canWork =
    availabilityForDay.length === 0
      ? true
      : availabilityForDay.some((x) =>
        overlaps(x.start, x.end, slot.start, slot.end)
      );

  if (isCurrentAssignedWorker(slot, worker)) {
    reasons.push("Current assigned worker");
  }

  if (!canWork) reasons.push("Unavailable");

  if (isFullTime(worker.type)) {
    const offDays: DayOfWeek[] = worker.ft_off_days ?? [];
    if (offDays.includes(slot.dow)) reasons.push("FT off day");
  }

  if (
    policy.enforce_banned_outlet &&
    worker.banned_outlets.includes(slot.outlet_id)
  ) {
    reasons.push("Banned outlet");
  }

  if (
    policy.enforce_trained_outlet &&
    !worker.trained_outlets.includes(slot.outlet_id)
  ) {
    reasons.push("Not trained");
  }

  if (
    policy.enforce_halal_rule &&
    outlet.halal_site &&
    worker.halal_only !== true
  ) {
    reasons.push("Halal-sensitive outlet");
  }

  {
    const assignedHoursForDay = getAssignedHoursForWorkerOnDate({
      slots: allSlots,
      workerId: worker.id,
      date: slot.date,
      excludeSlotId: slot.id,
    });

    const shiftHours = durationHours(slot.start, slot.end);

    if (assignedHoursForDay + shiftHours > 8) {
      reasons.push("Daily hours limit reached");
    }
  }

  {
    const assignedHoursForWeek = allSlots.reduce((sum, existing) => {
      if (existing.status !== "ASSIGNED") return sum;
      if (existing.assigned_worker_id !== worker.id) return sum;
      if (existing.id === slot.id) return sum;

      return sum + durationHours(existing.start, existing.end);
    }, 0);

    const shiftHours = durationHours(slot.start, slot.end);

    if (assignedHoursForWeek + shiftHours > worker.max_weekly_hours) {
      reasons.push("Max weekly hours exceeded");
    }
  }

  if (
    hasOverlappingAssignedSlot({
      slots: allSlots,
      candidateWorkerId: worker.id,
      targetSlot: slot,
    })
  ) {
    reasons.push("Already assigned to overlapping slot");
  }

  return { ok: reasons.length === 0, reasons };
}

function getAssignedHoursForWorkerThisWeek(args: {
  slots: JobSlot[];
  workerId: string;
  excludeSlotId?: string;
}): number {
  const { slots, workerId, excludeSlotId } = args;

  return slots.reduce((sum, existing) => {
    if (existing.status !== "ASSIGNED") return sum;
    if (existing.assigned_worker_id !== workerId) return sum;
    if (excludeSlotId && existing.id === excludeSlotId) return sum;

    return sum + durationHours(existing.start, existing.end);
  }, 0);
}

function getWhyRecommended(args: {
  worker: Worker;
  slot: JobSlot;
  outlet: Outlet;
  allSlots: JobSlot[];
}): string[] {
  const { worker, slot, outlet, allSlots } = args;
  const reasons: string[] = [];

  // 1) required skill match
  if (Array.isArray(slot.required_skills) && slot.required_skills.length > 0) {
    const hasRequiredSkill = slot.required_skills.some((skill) =>
      worker.skills.includes(skill)
    );

    if (hasRequiredSkill) {
      reasons.push("Has required skill");
    }
  }

  // 2) trained outlet
  if (worker.trained_outlets.includes(slot.outlet_id)) {
    reasons.push("Trained for outlet");
  }

  // 3) same zone / near outlet
  if (worker.home_zone && outlet.zone && worker.home_zone === outlet.zone) {
    reasons.push("Near outlet (same zone)");
  }

  // 4) relatively low weekly assigned hours
  const weeklyAssignedHours = getAssignedHoursForWorkerThisWeek({
    slots: allSlots,
    workerId: worker.id,
    excludeSlotId: slot.id,
  });

  if (weeklyAssignedHours <= worker.max_weekly_hours * 0.4) {
    reasons.push("Low assigned hours");
  }

  // 5) strong discipline score
  if (worker.discipline_score >= 80) {
    reasons.push("Strong discipline score");
  }

  // 6) safe fallback so every eligible worker has explanation
  if (reasons.length === 0) {
    reasons.push("Available for this shift");
  }

  return reasons.slice(0, 3);
}

function buildSlotMeta(slot: JobSlot): string {
  const hours = durationHours(slot.start, slot.end);
  const hoursLabel =
    hours > 0
      ? `${Number.isInteger(hours) ? hours : hours.toFixed(1)}hrs`
      : "";

  return [`${slot.start}-${slot.end}`, hoursLabel]
    .filter(Boolean)
    .join(" • ");
}

export default function WorkerPicker(props: {
  slot: JobSlot;
  workers: Worker[];
  outlets: Outlet[];
  policy: SchedulerPolicy;
  slots: JobSlot[];
  onClose: () => void;
  onAssign: (workerId: string) => void;
  onUnassign: () => void;
  showBulkTip?: boolean;
}) {
  const { slot, workers, outlets, policy, slots, onClose, onAssign, onUnassign, showBulkTip = false, } = props;

  const outlet = useMemo(() => {
    return outlets.find((o) => o.id === slot.outlet_id) ?? null;
  }, [outlets, slot.outlet_id]);

  const [q, setQ] = useState<string>("");
  const [blockedExpanded, setBlockedExpanded] = useState<boolean>(false);
  const [visibleEligibleCount, setVisibleEligibleCount] = useState<number>(20);

  const rows = useMemo(() => {
    if (!outlet) return [];

    const needle = q.trim().toLowerCase();

    const filtered =
      needle.length === 0
        ? workers
        : workers.filter((w) =>
          `${w.id} ${w.name}`.toLowerCase().includes(needle)
        );

    return filtered.map((w) => {
      const check = eligibleReason({
        slot,
        outlet,
        worker: w,
        policy,
        allSlots: slots,
      });

      const recommendedReasons = check.ok
        ? getWhyRecommended({
          worker: w,
          slot,
          outlet,
          allSlots: slots,
        })
        : [];

      return {
        w,
        ...check,
        recommendedReasons,
      };
    });
  }, [q, workers, slot, outlet, policy, slots]);

  const eligible = useMemo(() => {
    return [...rows]
      .filter((r) => r.ok)
      .sort((a, b) => b.w.discipline_score - a.w.discipline_score);
  }, [rows]);

  const blocked = useMemo(() => {
    return rows.filter((r) => !r.ok);
  }, [rows]);

  useEffect(() => {
    setVisibleEligibleCount(20);
  }, [q, slot.id]);

  if (!outlet) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Assign Worker
            </div>
            <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Unknown outlet for slot: {slot.outlet_id}
            </div>
          </div>

          <button
            type="button"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900/40"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Please ensure outlet exists in current dataset.
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="space-y-3">
        <div className="rounded-xl border border-slate-200 bg-white/60 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Selected slot
          </div>

          <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {outlet.name} • {buildSlotMeta(slot)}
          </div>

          {showBulkTip ? (
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tip: Assign a worker, then click{" "}
              <span className="font-semibold">Next</span> to continue bulk
              assignment.
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex-1">
            <input
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:placeholder:text-slate-500"
              placeholder="Search worker by ID or name..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/40"
            onClick={onUnassign}
          >
            Unassign
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <section className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Eligible
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {eligible.length}
              </div>
            </div>

            <div className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
              Ready
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {eligible.slice(0, visibleEligibleCount).map(({ w, recommendedReasons }) => (
              <button
                key={w.id}
                type="button"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:bg-slate-50 active:scale-[0.995] dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900/40"
                onClick={() => onAssign(w.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {w.name}
                    </div>

                    <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {w.id}
                    </div>

                    {recommendedReasons.length > 0 ? (
                      <div className="mt-2">
                        <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          ✨ Why recommended
                        </div>

                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {recommendedReasons.map((reason) => (
                            <span
                              key={`${w.id}-${reason}`}
                              className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                            >
                              {reason}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                    Assign
                  </div>
                </div>
              </button>
            ))}

            {eligible.length > visibleEligibleCount ? (
              <button
                type="button"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900/40"
                onClick={() =>
                  setVisibleEligibleCount((prev) =>
                    Math.min(prev + 20, eligible.length)
                  )
                }
              >
                Show more ({eligible.length - visibleEligibleCount} remaining)
              </button>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setBlockedExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 text-left"
            aria-expanded={blockedExpanded}
          >
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Blocked
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {blocked.length}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                Review
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {blockedExpanded ? "Hide" : "Show"}
              </span>
            </div>
          </button>

          {blockedExpanded ? (
            <div className="mt-3 space-y-2">
              {blocked.map(({ w, reasons }) => (
                <div
                  key={w.id}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {w.name}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    {w.id}
                  </div>
                  <div className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300">
                    {reasons.join(" • ")}
                  </div>
                </div>
              ))}

              {!blocked.length && (
                <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  No blocked workers.
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}