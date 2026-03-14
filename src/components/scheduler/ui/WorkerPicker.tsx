/* ======================================================================
   src/components/agents/scheduler/ui/WorkerPicker.tsx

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
   ====================================================================== */

"use client";

import React, { useMemo, useState } from "react";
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

  // availability
  const availabilityForDay = worker.availability.filter((x) => x.dow === slot.dow);

  const canWork =
    availabilityForDay.length === 0
      ? true
      : availabilityForDay.some((x) =>
        overlaps(x.start, x.end, slot.start, slot.end)
      );

  // current assigned worker should not appear in eligible replacement list
  if (isCurrentAssignedWorker(slot, worker)) {
    reasons.push("Current assigned worker");
  }

  if (!canWork) reasons.push("Unavailable");

  // FT off day
  if (isFullTime(worker.type)) {
    const offDays: DayOfWeek[] = worker.ft_off_days ?? [];
    if (offDays.includes(slot.dow)) reasons.push("FT off day");
  }

  // banned outlet
  if (
    policy.enforce_banned_outlet &&
    worker.banned_outlets.includes(slot.outlet_id)
  ) {
    reasons.push("Banned outlet");
  }

  // trained outlet
  if (
    policy.enforce_trained_outlet &&
    !worker.trained_outlets.includes(slot.outlet_id)
  ) {
    reasons.push("Not trained");
  }

  // halal rule
  if (
    policy.enforce_halal_rule &&
    outlet.halal_site &&
    worker.halal_only !== true
  ) {
    reasons.push("Halal-sensitive outlet");
  }

  // daily hour cap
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

  // weekly hour cap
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

  // overlapping assigned slot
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

export default function WorkerPicker(props: {
  slot: JobSlot;
  workers: Worker[];
  outlets: Outlet[];
  policy: SchedulerPolicy;
  slots: JobSlot[];
  onClose: () => void;
  onAssign: (workerId: string) => void;
  onUnassign: () => void;
}) {
  const { slot, workers, outlets, policy, slots, onClose, onAssign, onUnassign } = props;

  const outlet = useMemo(() => {
    return outlets.find((o) => o.id === slot.outlet_id) ?? null;
  }, [outlets, slot.outlet_id]);

  const [q, setQ] = useState<string>("");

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

      return { w, ...check };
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

  if (!outlet) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-base font-semibold">Assign Worker</div>
            <div className="text-xs text-slate-500">
              Unknown outlet for slot: {slot.outlet_id}
            </div>
          </div>
          <button
            className="text-sm text-slate-500 hover:text-slate-900"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="mt-3 text-sm text-slate-500">
          Please ensure outlet exists in current dataset.
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-base font-semibold">Assign Worker</div>
          <div className="text-xs text-slate-500">
            {slot.outlet_name} • {slot.shift} • {slot.start}-{slot.end}
          </div>
        </div>
        <button
          className="text-sm text-slate-500 hover:text-slate-900"
          onClick={onClose}
        >
          Close
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <input
          className="w-full rounded-lg border px-3 py-2 text-sm bg-transparent"
          placeholder="Search worker by ID or name..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <button
          className="rounded-lg border px-3 py-2 text-sm"
          onClick={onUnassign}
        >
          Unassign
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
          <div className="text-xs font-semibold text-slate-500 uppercase mb-2">
            Eligible
          </div>

          <div className="flex flex-col gap-2 max-h-[360px] overflow-auto">
            {eligible.map(({ w }) => (
              <button
                key={w.id}
                className="rounded-lg bg-slate-100 dark:bg-slate-900 px-3 py-2 text-left"
                onClick={() => onAssign(w.id)}
              >
                <div className="text-sm font-semibold">{w.id}</div>
                <div className="text-xs text-slate-500">{w.name}</div>
              </button>
            ))}

            {!eligible.length && (
              <div className="text-sm text-slate-500">No eligible workers.</div>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
          <div className="text-xs font-semibold text-slate-500 uppercase mb-2">
            Blocked
          </div>

          <div className="flex flex-col gap-2 max-h-[360px] overflow-auto">
            {blocked.map(({ w, reasons }) => (
              <div
                key={w.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2"
              >
                <div className="text-sm font-semibold">{w.id}</div>
                <div className="text-xs text-slate-500">{w.name}</div>
                <div className="mt-1 text-xs text-amber-600">
                  {reasons.join(" • ")}
                </div>
              </div>
            ))}

            {!blocked.length && (
              <div className="text-sm text-slate-500">No blocked workers.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}