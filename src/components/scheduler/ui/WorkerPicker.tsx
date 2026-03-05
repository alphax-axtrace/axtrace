/* ======================================================================
   src/components/agents/scheduler/ui/WorkerPicker.tsx
   --------------------------------------------------------------
   CHANGELOG (2026-03-05 +08:00)

   - ✅ Removed ALL `any`
   - ✅ Strict DayOfWeek typing for FT off-days check
   - ✅ Safe outlet lookup (no non-null assertion)
   - ✅ Deterministic eligible/blocked lists
   ====================================================================== */

"use client";

import React, { useMemo, useState } from "react";
import type { JobSlot, Outlet, Worker, DayOfWeek } from "../types";
import { overlaps } from "../engine/utils";

function eligibleReason(
  slot: JobSlot,
  outlet: Outlet,
  w: Worker
): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];

  // availability
  const a = w.availability.filter((x) => x.dow === slot.dow);
  const canWork = a.some((x) => overlaps(x.start, x.end, slot.start, slot.end));
  if (!canWork) reasons.push("Unavailable");

  // FT off day
  if (w.type === "FULL_TIME") {
    const offDays: DayOfWeek[] = w.ft_off_days ?? [];
    if (offDays.includes(slot.dow)) reasons.push("FT off day");
  }

  // banned outlet
  if (w.banned_outlets.includes(slot.outlet_id)) reasons.push("Banned outlet");

  // trained outlet
  if (!w.trained_outlets.includes(slot.outlet_id)) reasons.push("Not trained");

  // halal rule (demo)
  if (outlet.halal_site && w.halal_only !== true) {
    reasons.push("Halal-sensitive outlet");
  }

  return { ok: reasons.length === 0, reasons };
}

export default function WorkerPicker(props: {
  slot: JobSlot;
  workers: Worker[];
  outlets: Outlet[];
  onClose: () => void;
  onAssign: (workerId: string) => void;
  onUnassign: () => void;
}) {
  const { slot, workers, outlets, onClose, onAssign, onUnassign } = props;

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
      const check = eligibleReason(slot, outlet, w);
      return { w, ...check };
    });
  }, [q, workers, slot, outlet]);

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
          Please ensure outlet exists in demo dataset.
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