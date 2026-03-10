"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerAdminSummary.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Right-side detail panel for Scheduler Admin page.

   This component intentionally renders only the detailed master data
   tables for the admin workspace.

   It now supports real master data passed from parent while keeping
   demo-data fallback for MVP-safe additive migration.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ REMOVE: duplicated "Master Data Summary" top card
   - ✅ KEEP: Workers table
   - ✅ KEEP: Outlets table
   - ✅ KEEP: Contract Requirements table
   - ✅ PREP: component now acts as right-side detail content for split layout
   - ✅ ADD: support parent-provided real master data props
   - ✅ KEEP: demo-data fallback to preserve current page behavior before parent wiring
   - ✅ KEEP: existing UI style and table layout
   ====================================================================== */

import { workers, outlets, contract_requirements } from "../demo/schedulerDemoData";

type SchedulerMasterRestaurant = {
  restaurant_id: string;
  name: string;
  location: string;
  priority: string;
  active: boolean;
};

type SchedulerMasterWorker = {
  worker_id: string;
  name: string;
  worker_type: string;
  skills: string[];
  preferred_locations: string[];
  phone: string;
  active: boolean;
};

type SchedulerMasterShiftRequirement = {
  restaurant_id: string;
  date: string;
  shift: string;
  required_workers: number;
  required_skill: string;
};

type SchedulerAdminSummaryProps = {
  restaurants?: SchedulerMasterRestaurant[];
  workers?: SchedulerMasterWorker[];
  shiftRequirements?: SchedulerMasterShiftRequirement[];
};

function getWorkerRows(input?: SchedulerMasterWorker[]) {
  if (Array.isArray(input)) {
    return input.map((w) => ({
      id: w.worker_id,
      name: w.name,
      type: w.worker_type,
      home_zone: Array.isArray(w.preferred_locations) && w.preferred_locations.length > 0
        ? w.preferred_locations.join(", ")
        : "—",
      max_weekly_hours: "—",
    }));
  }

  return workers;
}

function getOutletRows(input?: SchedulerMasterRestaurant[]) {
  if (Array.isArray(input)) {
    return input.map((r) => ({
      id: r.restaurant_id,
      name: r.name,
      zone: r.location,
      halal_site: false,
    }));
  }

  return outlets;
}

function getRequirementRows(input?: SchedulerMasterShiftRequirement[]) {
  if (Array.isArray(input)) {
    return input.map((r) => ({
      outlet_id: r.restaurant_id,
      dow: r.date,
      shift: r.shift,
      start: r.shift.split("-")[0]?.trim() || "—",
      end: r.shift.split("-")[1]?.trim() || "—",
      required_headcount: r.required_workers,
    }));
  }

  return contract_requirements;
}

export default function SchedulerAdminSummary({
  restaurants,
  workers: masterWorkers,
  shiftRequirements,
}: SchedulerAdminSummaryProps) {
  const workerRows = getWorkerRows(masterWorkers);
  const outletRows = getOutletRows(restaurants);
  const requirementRows = getRequirementRows(shiftRequirements);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border p-4">
        <div className="text-sm font-semibold mb-3">Workers</div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Zone</th>
                <th className="py-2 pr-3">Max Hours</th>
              </tr>
            </thead>
            <tbody>
              {workerRows.map((w) => (
                <tr key={w.id} className="border-b">
                  <td className="py-2 pr-3">{w.id}</td>
                  <td className="py-2 pr-3">{w.name}</td>
                  <td className="py-2 pr-3">{w.type}</td>
                  <td className="py-2 pr-3">{w.home_zone}</td>
                  <td className="py-2 pr-3">{w.max_weekly_hours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border p-4">
        <div className="text-sm font-semibold mb-3">Outlets</div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Zone</th>
                <th className="py-2 pr-3">Halal</th>
              </tr>
            </thead>
            <tbody>
              {outletRows.map((o) => (
                <tr key={o.id} className="border-b">
                  <td className="py-2 pr-3">{o.id}</td>
                  <td className="py-2 pr-3">{o.name}</td>
                  <td className="py-2 pr-3">{o.zone}</td>
                  <td className="py-2 pr-3">{o.halal_site ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border p-4">
        <div className="text-sm font-semibold mb-3">Contract Requirements</div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2 pr-3">Outlet</th>
                <th className="py-2 pr-3">DOW</th>
                <th className="py-2 pr-3">Shift</th>
                <th className="py-2 pr-3">Start</th>
                <th className="py-2 pr-3">End</th>
                <th className="py-2 pr-3">Headcount</th>
              </tr>
            </thead>
            <tbody>
              {requirementRows.map((r, i) => (
                <tr
                  key={`${r.outlet_id}-${r.dow}-${r.shift}-${i}`}
                  className="border-b"
                >
                  <td className="py-2 pr-3">{r.outlet_id}</td>
                  <td className="py-2 pr-3">{r.dow}</td>
                  <td className="py-2 pr-3">{r.shift}</td>
                  <td className="py-2 pr-3">{r.start}</td>
                  <td className="py-2 pr-3">{r.end}</td>
                  <td className="py-2 pr-3">{r.required_headcount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}