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

   2026-03-11
   - ✅ ADD: independent pagination for Workers table
   - ✅ ADD: independent pagination for Outlets table
   - ✅ ADD: independent pagination for Contract Requirements table
   - ✅ ADD: page summary text (showing x-y of total)
   - ✅ FIX: normalize demo fallback rows instead of unsafe direct type cast
   - ✅ KEEP: existing table columns and demo fallback behavior unchanged

   2026-03-11
   - ✅ ADD: Availability table support for admin master data detail panel
   - ✅ ADD: detailView prop to support all / workers / outlets / requirements / availability modes
   - ✅ ADD: independent pagination for Availability table
   - ✅ KEEP: existing multi-section master detail view unchanged when detailView is "all"

   2026-03-11
   - ✅ FIX: single-section detail mode now expands table viewport height to fill the right panel
   - ✅ KEEP: multi-section overview mode continues using compact 180px section tables
   ====================================================================== */

import React, { useEffect, useMemo, useState } from "react";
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

type SchedulerMasterAvailability = {
  worker_id: string;
  date: string;
  available: boolean;
  preferred_shift: string;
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
  availability?: SchedulerMasterAvailability[];
  shiftRequirements?: SchedulerMasterShiftRequirement[];
  detailView?: "all" | "workers" | "outlets" | "requirements" | "availability";
};

type WorkerRow = {
  id: string;
  name: string;
  type: string;
  home_zone: string;
  max_weekly_hours: string;
};

type OutletRow = {
  id: string;
  name: string;
  zone: string;
  halal_site: boolean;
};

type RequirementRow = {
  outlet_id: string;
  dow: string;
  shift: string;
  start: string;
  end: string;
  required_headcount: number | string;
};

type AvailabilityRow = {
  worker_id: string;
  date: string;
  available: string;
  preferred_shift: string;
};

const PAGE_SIZE = 10;

function getWorkerRows(input?: SchedulerMasterWorker[]): WorkerRow[] {
  if (Array.isArray(input)) {
    return input.map((w) => ({
      id: w.worker_id,
      name: w.name,
      type: w.worker_type,
      home_zone:
        Array.isArray(w.preferred_locations) && w.preferred_locations.length > 0
          ? w.preferred_locations.join(", ")
          : "—",
      max_weekly_hours: "—",
    }));
  }

  return workers.map((w) => ({
    id: String(w.id ?? "—"),
    name: String(w.name ?? "—"),
    type: String(w.type ?? "—"),
    home_zone: String(w.home_zone ?? "—"),
    max_weekly_hours:
      typeof w.max_weekly_hours === "number"
        ? String(w.max_weekly_hours)
        : String(w.max_weekly_hours ?? "—"),
  }));
}

function getOutletRows(input?: SchedulerMasterRestaurant[]): OutletRow[] {
  if (Array.isArray(input)) {
    return input.map((r) => ({
      id: r.restaurant_id,
      name: r.name,
      zone: r.location,
      halal_site: false,
    }));
  }

  return outlets.map((o) => ({
    id: String(o.id ?? "—"),
    name: String(o.name ?? "—"),
    zone: String(o.zone ?? "—"),
    halal_site: Boolean(o.halal_site),
  }));
}

function getRequirementRows(input?: SchedulerMasterShiftRequirement[]): RequirementRow[] {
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

  return contract_requirements.map((r) => ({
    outlet_id: String(r.outlet_id ?? "—"),
    dow: String(r.dow ?? "—"),
    shift: String(r.shift ?? "—"),
    start: String(r.start ?? "—"),
    end: String(r.end ?? "—"),
    required_headcount:
      typeof r.required_headcount === "number"
        ? r.required_headcount
        : String(r.required_headcount ?? "—"),
  }));
}

function getAvailabilityRows(input?: SchedulerMasterAvailability[]): AvailabilityRow[] {
  if (Array.isArray(input)) {
    return input.map((a) => ({
      worker_id: a.worker_id,
      date: a.date,
      available: a.available ? "Yes" : "No",
      preferred_shift: a.preferred_shift || "—",
    }));
  }

  return [];
}

function clampPage(page: number, totalItems: number): number {
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  return Math.min(Math.max(1, page), totalPages);
}

function paginateRows<T>(rows: T[], page: number): T[] {
  const start = (page - 1) * PAGE_SIZE;
  return rows.slice(start, start + PAGE_SIZE);
}

function getTableViewportClass(expanded: boolean): string {
  return expanded ? "h-[calc(100vh-350px)] overflow-auto" : "h-[180px] overflow-auto";
}

function PaginationBar(props: {
  page: number;
  totalItems: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { page, totalItems, onPrev, onNext } = props;

  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const start = totalItems === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = totalItems === 0 ? 0 : Math.min(page * PAGE_SIZE, totalItems);

  return (
    <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
      <div className="text-xs text-slate-500">
        Showing {start}-{end} of {totalItems}
      </div>

      <div className="flex items-center gap-2">
        <div className="text-xs text-slate-500">
          Page {page} of {totalPages}
        </div>

        <button
          type="button"
          className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs disabled:opacity-50"
          onClick={onPrev}
          disabled={page <= 1}
        >
          Prev
        </button>

        <button
          type="button"
          className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs disabled:opacity-50"
          onClick={onNext}
          disabled={page >= totalPages}
        >
          Next
        </button>
      </div>
    </div>
  );
}

function WorkersSection(props: {
  rows: WorkerRow[];
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  expanded?: boolean;
}) {
  const { rows, page, setPage, expanded = false } = props;
  const pagedRows = useMemo(() => paginateRows(rows, page), [rows, page]);

  return (
    <div className="rounded-2xl border p-4">
      <div className="text-sm font-semibold mb-3">Workers</div>
      <div className={getTableViewportClass(expanded)}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white dark:bg-slate-950">
            <tr className="text-left border-b">
              <th className="py-2 pr-3">ID</th>
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Type</th>
              <th className="py-2 pr-3">Zone</th>
              <th className="py-2 pr-3">Max Hours</th>
            </tr>
          </thead>
          <tbody>
            {pagedRows.length > 0 ? (
              pagedRows.map((w) => (
                <tr key={w.id} className="border-b">
                  <td className="py-2 pr-3">{w.id}</td>
                  <td className="py-2 pr-3">{w.name}</td>
                  <td className="py-2 pr-3">{w.type}</td>
                  <td className="py-2 pr-3">{w.home_zone}</td>
                  <td className="py-2 pr-3">{w.max_weekly_hours}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="py-3 pr-3 text-slate-500" colSpan={5}>
                  No worker records available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        totalItems={rows.length}
        onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
        onNext={() =>
          setPage((prev) =>
            Math.min(Math.max(1, Math.ceil(rows.length / PAGE_SIZE)), prev + 1)
          )
        }
      />
    </div>
  );
}

function OutletsSection(props: {
  rows: OutletRow[];
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  expanded?: boolean;
}) {
  const { rows, page, setPage, expanded = false } = props;
  const pagedRows = useMemo(() => paginateRows(rows, page), [rows, page]);

  return (
    <div className="rounded-2xl border p-4">
      <div className="text-sm font-semibold mb-3">Outlets</div>
      <div className={getTableViewportClass(expanded)}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white dark:bg-slate-950">
            <tr className="text-left border-b">
              <th className="py-2 pr-3">ID</th>
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Zone</th>
              <th className="py-2 pr-3">Halal</th>
            </tr>
          </thead>
          <tbody>
            {pagedRows.length > 0 ? (
              pagedRows.map((o) => (
                <tr key={o.id} className="border-b">
                  <td className="py-2 pr-3">{o.id}</td>
                  <td className="py-2 pr-3">{o.name}</td>
                  <td className="py-2 pr-3">{o.zone}</td>
                  <td className="py-2 pr-3">{o.halal_site ? "Yes" : "No"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="py-3 pr-3 text-slate-500" colSpan={4}>
                  No outlet records available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        totalItems={rows.length}
        onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
        onNext={() =>
          setPage((prev) =>
            Math.min(Math.max(1, Math.ceil(rows.length / PAGE_SIZE)), prev + 1)
          )
        }
      />
    </div>
  );
}

function RequirementsSection(props: {
  rows: RequirementRow[];
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  expanded?: boolean;
}) {
  const { rows, page, setPage, expanded = false } = props;
  const pagedRows = useMemo(() => paginateRows(rows, page), [rows, page]);

  return (
    <div className="rounded-2xl border p-4">
      <div className="text-sm font-semibold mb-3">Contract Requirements</div>
      <div className={getTableViewportClass(expanded)}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white dark:bg-slate-950">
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
            {pagedRows.length > 0 ? (
              pagedRows.map((r, i) => (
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
              ))
            ) : (
              <tr>
                <td className="py-3 pr-3 text-slate-500" colSpan={6}>
                  No contract requirement records available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        totalItems={rows.length}
        onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
        onNext={() =>
          setPage((prev) =>
            Math.min(
              Math.max(1, Math.ceil(rows.length / PAGE_SIZE)),
              prev + 1
            )
          )
        }
      />
    </div>
  );
}

function AvailabilitySection(props: {
  rows: AvailabilityRow[];
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  expanded?: boolean;
}) {
  const { rows, page, setPage, expanded = false } = props;
  const pagedRows = useMemo(() => paginateRows(rows, page), [rows, page]);

  return (
    <div className="rounded-2xl border p-4">
      <div className="text-sm font-semibold mb-3">Availability</div>
      <div className={getTableViewportClass(expanded)}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white dark:bg-slate-950">
            <tr className="text-left border-b">
              <th className="py-2 pr-3">Worker ID</th>
              <th className="py-2 pr-3">Date</th>
              <th className="py-2 pr-3">Available</th>
              <th className="py-2 pr-3">Preferred Shift</th>
            </tr>
          </thead>
          <tbody>
            {pagedRows.length > 0 ? (
              pagedRows.map((a, i) => (
                <tr
                  key={`${a.worker_id}-${a.date}-${a.preferred_shift}-${i}`}
                  className="border-b"
                >
                  <td className="py-2 pr-3">{a.worker_id}</td>
                  <td className="py-2 pr-3">{a.date}</td>
                  <td className="py-2 pr-3">{a.available}</td>
                  <td className="py-2 pr-3">{a.preferred_shift}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="py-3 pr-3 text-slate-500" colSpan={4}>
                  No availability records available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        totalItems={rows.length}
        onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
        onNext={() =>
          setPage((prev) =>
            Math.min(Math.max(1, Math.ceil(rows.length / PAGE_SIZE)), prev + 1)
          )
        }
      />
    </div>
  );
}

export default function SchedulerAdminSummary({
  restaurants,
  workers: masterWorkers,
  availability,
  shiftRequirements,
  detailView = "all",
}: SchedulerAdminSummaryProps) {
  const workerRows = useMemo(() => getWorkerRows(masterWorkers), [masterWorkers]);
  const outletRows = useMemo(() => getOutletRows(restaurants), [restaurants]);
  const requirementRows = useMemo(
    () => getRequirementRows(shiftRequirements),
    [shiftRequirements]
  );
  const availabilityRows = useMemo(
    () => getAvailabilityRows(availability),
    [availability]
  );

  const [workersPage, setWorkersPage] = useState<number>(1);
  const [outletsPage, setOutletsPage] = useState<number>(1);
  const [requirementsPage, setRequirementsPage] = useState<number>(1);
  const [availabilityPage, setAvailabilityPage] = useState<number>(1);

  useEffect(() => {
    setWorkersPage((prev) => clampPage(prev, workerRows.length));
  }, [workerRows.length]);

  useEffect(() => {
    setOutletsPage((prev) => clampPage(prev, outletRows.length));
  }, [outletRows.length]);

  useEffect(() => {
    setRequirementsPage((prev) => clampPage(prev, requirementRows.length));
  }, [requirementRows.length]);

  useEffect(() => {
    setAvailabilityPage((prev) => clampPage(prev, availabilityRows.length));
  }, [availabilityRows.length]);

  return (
    <div className="space-y-4">
      {(detailView === "all" || detailView === "workers") && (
        <WorkersSection
          rows={workerRows}
          page={workersPage}
          setPage={setWorkersPage}
          expanded={detailView === "workers"}
        />
      )}

      {(detailView === "all" || detailView === "outlets") && (
        <OutletsSection
          rows={outletRows}
          page={outletsPage}
          setPage={setOutletsPage}
          expanded={detailView === "outlets"}
        />
      )}

      {(detailView === "all" || detailView === "requirements") && (
        <RequirementsSection
          rows={requirementRows}
          page={requirementsPage}
          setPage={setRequirementsPage}
          expanded={detailView === "requirements"}
        />
      )}

      {(detailView === "all" || detailView === "availability") && (
        <AvailabilitySection
          rows={availabilityRows}
          page={availabilityPage}
          setPage={setAvailabilityPage}
          expanded={detailView === "availability"}
        />
      )}
    </div>
  );
}