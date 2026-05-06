"use client";

/* ======================================================================
   src/components/portal/agents/scheduler_v2/SchedulerV2CalendarView.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler v2 calendar orchestration view.

   Restores original UI feature parity while keeping:
   - selector separation
   - demoData separation
   - slot_id contract
   - week-aware mock state
   - location / position filters
   - loading / error / empty states

   This file remains UI-only and does NOT start backend integration.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-06
   - RESTORE: Day button
   - RESTORE: Copy last week button
   - RESTORE: Filter button
   - RESTORE: + Add Worker button
   - RESTORE: Shift detail action buttons
   - RESTORE: Open shifts View all button
   - RESTORE: Summary warning CTA
   - KEEP: selector/demoData split
   - KEEP: slot_id state contract
   - KEEP: location/position filters
   - KEEP: loading/error/empty states
   - NO: backend integration
   ====================================================================== */

import { Fragment, useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";

import SchedulerDateRangePicker from "@/components/scheduler/ui/SchedulerDateRangePicker";
import SchedulerSearchBar from "@/components/scheduler/ui/SchedulerSearchBar";

import {
  buildSchedulerV2OpenShifts,
  buildSchedulerV2Shifts,
  buildSchedulerV2WeekDays,
  buildSchedulerV2WorkerRows,
  formatSchedulerV2EmploymentType,
  formatSchedulerV2ShiftStatus,
  getSchedulerV2ActiveLocations,
  getSchedulerV2AssignablePositions,
  getSchedulerV2FilteredWorkerRows,
  getSchedulerV2PositionLabel,
  getSchedulerV2SchedulableWorkers,
  getSchedulerV2ShiftStatusClass,
  getSchedulerV2Summary,
  getSchedulerV2VisibleOpenShifts,
  getSchedulerV2VisibleShifts,
  getSchedulerV2WeekRange,
} from "./selectors";

import type {
  SchedulerV2CalendarDay,
  SchedulerV2LocationMaster,
  SchedulerV2OpenShift,
  SchedulerV2PositionMaster,
  SchedulerV2Shift,
  SchedulerV2WorkerRow,
  SchedulerV2WorkerStatus,
} from "./types";

export default function SchedulerV2CalendarView() {
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [viewState, setViewState] = useState<"ready" | "loading" | "error">(
    "ready"
  );
  const [workerSearch, setWorkerSearch] = useState("");
  const [selectedLocationId, setSelectedLocationId] = useState("all");
  const [selectedPositionId, setSelectedPositionId] = useState("all");
  const [startDate, setStartDate] = useState("2026-05-04");
  const [endDate, setEndDate] = useState("2026-05-10");

  const activeLocations = useMemo(() => getSchedulerV2ActiveLocations(), []);

  const assignablePositions = useMemo(
    () => getSchedulerV2AssignablePositions(),
    []
  );

  const schedulableWorkers = useMemo(
    () => getSchedulerV2SchedulableWorkers(),
    []
  );

  const weekDays = useMemo<SchedulerV2CalendarDay[]>(() => {
    return buildSchedulerV2WeekDays(startDate);
  }, [startDate]);

  const shifts = useMemo<SchedulerV2Shift[]>(() => {
    return buildSchedulerV2Shifts(startDate);
  }, [startDate]);

  const visibleShifts = useMemo<SchedulerV2Shift[]>(() => {
    return getSchedulerV2VisibleShifts({
      shifts,
      selectedLocationId,
      selectedPositionId,
    });
  }, [selectedLocationId, selectedPositionId, shifts]);

  const openShifts = useMemo<SchedulerV2OpenShift[]>(() => {
    return getSchedulerV2VisibleOpenShifts({
      openShifts: buildSchedulerV2OpenShifts(startDate),
      visibleShifts,
      selectedLocationId,
      selectedPositionId,
    });
  }, [selectedLocationId, selectedPositionId, startDate, visibleShifts]);

  useEffect(() => {
    if (selectedSlotId) {
      const stillExists = visibleShifts.some(
        (shift) => shift.slot_id === selectedSlotId
      );

      if (stillExists) {
        return;
      }
    }

    setSelectedSlotId(visibleShifts[0]?.slot_id ?? null);
  }, [selectedSlotId, visibleShifts]);

  const handlePrevWeek = () => {
    const nextStartDate = dayjs(startDate).subtract(7, "day");
    const nextEndDate = dayjs(endDate).subtract(7, "day");

    setStartDate(nextStartDate.format("YYYY-MM-DD"));
    setEndDate(nextEndDate.format("YYYY-MM-DD"));
  };

  const handleNextWeek = () => {
    const nextStartDate = dayjs(startDate).add(7, "day");
    const nextEndDate = dayjs(endDate).add(7, "day");

    setStartDate(nextStartDate.format("YYYY-MM-DD"));
    setEndDate(nextEndDate.format("YYYY-MM-DD"));
  };

  const handleThisWeek = () => {
    const currentWeek = getSchedulerV2WeekRange(dayjs());

    setStartDate(currentWeek.startDate);
    setEndDate(currentWeek.endDate);
  };

  const workerRows = useMemo<SchedulerV2WorkerRow[]>(() => {
    return buildSchedulerV2WorkerRows({
      workers: schedulableWorkers,
      visibleShifts,
    });
  }, [schedulableWorkers, visibleShifts]);

  const filteredWorkerRows = useMemo<SchedulerV2WorkerRow[]>(() => {
    return getSchedulerV2FilteredWorkerRows({
      activeLocations,
      workerRows,
      workerSearch,
      selectedLocationId,
      selectedPositionId,
    });
  }, [
    activeLocations,
    workerRows,
    workerSearch,
    selectedLocationId,
    selectedPositionId,
  ]);

  const selectedShift =
    visibleShifts.find((shift) => shift.slot_id === selectedSlotId) ?? null;

  const summary = getSchedulerV2Summary({
    openShifts,
    visibleShifts,
  });

  if (viewState === "loading") {
    return <SchedulerLoadingState />;
  }

  if (viewState === "error") {
    return <SchedulerErrorState onRetry={() => setViewState("ready")} />;
  }

  return (
    <div className="flex h-full min-h-[calc(100vh-48px)] bg-slate-50">
      <div className="flex w-full flex-col gap-3 p-3 lg:p-4">
        <Header
          workerSearch={workerSearch}
          onWorkerSearchChange={setWorkerSearch}
          locations={activeLocations}
          positions={assignablePositions}
          selectedLocationId={selectedLocationId}
          onLocationChange={setSelectedLocationId}
          selectedPositionId={selectedPositionId}
          onPositionChange={setSelectedPositionId}
          startDate={startDate}
          endDate={endDate}
          onDateRangeChange={(nextStart: string, nextEnd: string) => {
            setStartDate(nextStart);
            setEndDate(nextEnd);
          }}
          onPrevWeek={handlePrevWeek}
          onNextWeek={handleNextWeek}
          onThisWeek={handleThisWeek}
        />

        <CompactSummary summary={summary} />

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 xl:grid-cols-[250px_minmax(0,1fr)_300px]">
          <WorkerPanel workerRows={filteredWorkerRows} />

          <main className="flex min-h-0 min-w-0 flex-col gap-3">
            <CalendarBoard
              days={weekDays}
              workerRows={filteredWorkerRows}
              selectedShiftId={selectedSlotId}
              onSelectShift={setSelectedSlotId}
            />

            <OpenShiftQueue openShifts={openShifts} />
          </main>

          <ShiftActionPanel shift={selectedShift} />
        </div>
      </div>
    </div>
  );
}

function Header({
  workerSearch,
  onWorkerSearchChange,
  locations,
  positions,
  selectedLocationId,
  onLocationChange,
  selectedPositionId,
  onPositionChange,
  startDate,
  endDate,
  onDateRangeChange,
  onPrevWeek,
  onNextWeek,
  onThisWeek,
}: {
  workerSearch: string;
  onWorkerSearchChange: (value: string) => void;
  locations: SchedulerV2LocationMaster[];
  positions: SchedulerV2PositionMaster[];
  selectedLocationId: string;
  onLocationChange: (value: string) => void;
  selectedPositionId: string;
  onPositionChange: (value: string) => void;
  startDate: string;
  endDate: string;
  onDateRangeChange: (startDate: string, endDate: string) => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onThisWeek: () => void;
}) {
  return (
    <header className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm lg:flex-row lg:items-center lg:justify-between">
      <div>
        <div className="text-sm font-semibold text-slate-950">Scheduler v2</div>
        <div className="text-xs text-slate-500">Workforce Scheduler</div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevWeek}
            className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-sm hover:bg-slate-50"
          >
            ←
          </button>

          <SchedulerDateRangePicker
            startDate={startDate || ""}
            endDate={endDate || ""}
            onChange={(nextStart, nextEnd) => {
              onDateRangeChange(nextStart, nextEnd);
            }}
            variant="default"
            presetMode="weekly"
          />

          <button
            type="button"
            onClick={onNextWeek}
            className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-sm hover:bg-slate-50"
          >
            →
          </button>
        </div>

        <button
          type="button"
          onClick={onThisWeek}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          This Week
        </button>

        <select
          value={selectedLocationId}
          onChange={(event) => onLocationChange(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="all">All Locations</option>
          {locations.map((location) => (
            <option key={location.location_id} value={location.location_id}>
              {location.location_label}
            </option>
          ))}
        </select>

        <select
          value={selectedPositionId}
          onChange={(event) => onPositionChange(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="all">All Positions</option>
          {positions.map((position) => (
            <option key={position.position_id} value={position.position_id}>
              {position.position_label}
            </option>
          ))}
        </select>

        <SchedulerSearchBar
          value={workerSearch}
          onChange={onWorkerSearchChange}
          onReset={() => onWorkerSearchChange("")}
          placeholder="Search worker, position, location, permit..."
          wrapperClassName="min-w-[240px] flex-1"
          inputClassName="rounded-xl border-slate-200 bg-white text-slate-900 focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
        />
      </div>
    </header>
  );
}

function CompactSummary({
  summary,
}: {
  summary: {
    open: number;
    pending: number;
    accepted: number;
    noResponse: number;
    conflict: number;
  };
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-1 text-sm font-semibold text-slate-900">
            This week
          </div>
          <SummaryPill label="Open" value={summary.open} tone="blue" />
          <SummaryPill label="Pending" value={summary.pending} tone="yellow" />
          <SummaryPill label="Accepted" value={summary.accepted} tone="green" />
          <SummaryPill label="No Response" value={summary.noResponse} tone="rose" />
          <SummaryPill label="Conflict" value={summary.conflict} tone="red" />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
          <span className="font-semibold">⚠ No response before 10pm</span>
          <button
            type="button"
            className="rounded-lg bg-white px-2 py-1 font-semibold text-slate-800 shadow-sm hover:bg-amber-100"
          >
            Send
          </button>
        </div>
      </div>
    </section>
  );
}

function SummaryPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "blue" | "yellow" | "green" | "rose" | "red";
}) {
  const toneClass = {
    blue: "border-blue-100 bg-blue-50 text-blue-900",
    yellow: "border-yellow-100 bg-yellow-50 text-yellow-900",
    green: "border-emerald-100 bg-emerald-50 text-emerald-900",
    rose: "border-rose-100 bg-rose-50 text-rose-900",
    red: "border-red-100 bg-red-50 text-red-900",
  }[tone];

  return (
    <div
      className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs ${toneClass}`}
    >
      <span className="font-medium opacity-80">{label}</span>
      <span className="text-sm font-bold">{value}</span>
    </div>
  );
}

function WorkerPanel({ workerRows }: { workerRows: SchedulerV2WorkerRow[] }) {
  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-slate-950">Workers</div>
        <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
          {workerRows.length}
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {workerRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
            <div className="text-sm font-semibold text-slate-700">
              No workers found
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Try changing filters or search keywords.
            </div>
          </div>
        ) : (
          workerRows.map((worker) => (
            <div
              key={worker.worker_id}
              className="rounded-2xl border border-slate-100 bg-slate-50 p-3 hover:bg-blue-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-emerald-100 text-sm font-bold text-slate-700">
                  {worker.avatar}
                </div>

                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-950">
                    {worker.worker_person_name}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {formatSchedulerV2EmploymentType(worker.employment_type)} ·{" "}
                    {worker.permit_type || "No permit"}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                {worker.position_ids.map((positionId) => (
                  <span
                    key={`${worker.worker_id}-${positionId}`}
                    className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600"
                  >
                    {getSchedulerV2PositionLabel(positionId)}
                  </span>
                ))}
              </div>

              <div className="mt-2 text-xs text-slate-500">
                Worker Code:{" "}
                <span className="font-semibold text-slate-700">
                  {worker.worker_code}
                </span>
              </div>

              <div className="mt-2 text-xs font-medium">
                {formatWorkerStatus(worker.status)}
              </div>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        className="mt-3 w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
      >
        + Add Worker
      </button>
    </aside>
  );
}

function CalendarBoard({
  days,
  workerRows,
  selectedShiftId,
  onSelectShift,
}: {
  days: SchedulerV2CalendarDay[];
  workerRows: SchedulerV2WorkerRow[];
  selectedShiftId: string | null;
  onSelectShift: (shiftId: string) => void;
}) {
  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-2 border-b border-slate-200 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm"
          >
            Week
          </button>
          <button
            type="button"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600"
          >
            Day
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Copy last week
          </button>
          <button
            type="button"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Filter
          </button>
          <button
            type="button"
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            + Add Shift
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="grid min-w-[980px] grid-cols-[90px_repeat(7,minmax(120px,1fr))]">
          <div className="border-b border-r border-slate-200 bg-slate-50 p-3" />

          {days.map((day) => (
            <div
              key={day.date}
              className="border-b border-r border-slate-200 bg-slate-50 p-3 text-center"
            >
              <div className="text-sm font-semibold text-slate-950">{day.key}</div>
              <div className="text-xs text-slate-500">{day.dateLabel}</div>
            </div>
          ))}

          {workerRows.length === 0 ? (
            <div className="col-span-8 flex min-h-[320px] items-center justify-center bg-white">
              <div className="text-center">
                <div className="text-base font-semibold text-slate-700">
                  No shifts found
                </div>
                <div className="mt-1 text-sm text-slate-500">
                  No shifts match the current filters.
                </div>
              </div>
            </div>
          ) : (
            workerRows.map((worker) => (
              <Fragment key={worker.worker_id}>
                <div className="border-b border-r border-slate-200 bg-white p-3 text-sm font-semibold text-slate-800">
                  <div className="truncate">{worker.worker_person_name}</div>
                  <div className="mt-1 truncate text-xs font-normal text-slate-500">
                    {worker.worker_code}
                  </div>
                </div>

                {days.map((day) => {
                  const shiftsForCell = worker.shiftsByDay[day.key].filter(
                    (shift) => shift.date === day.date
                  );

                  return (
                    <div
                      key={`${worker.worker_id}-${day.date}`}
                      className="min-h-[86px] border-b border-r border-slate-200 bg-white p-2"
                    >
                      {shiftsForCell.length > 0 ? (
                        <div className="space-y-2">
                          {shiftsForCell.map((shift) => (
                            <ShiftCard
                              key={shift.slot_id}
                              shift={shift}
                              isSelected={selectedShiftId === shift.slot_id}
                              onClick={() => onSelectShift(shift.slot_id)}
                            />
                          ))}
                        </div>
                      ) : worker.status === "on_leave" ? (
                        <div className="flex h-full min-h-[66px] items-center justify-center rounded-xl border border-dashed border-violet-200 bg-violet-50/50 text-xs font-semibold text-violet-600">
                          On Leave
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="flex h-full min-h-[66px] w-full items-center justify-center rounded-xl border border-dashed border-blue-200 bg-blue-50/30 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                        >
                          + Add Shift
                        </button>
                      )}
                    </div>
                  );
                })}
              </Fragment>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

function ShiftCard({
  shift,
  isSelected,
  onClick,
}: {
  shift: SchedulerV2Shift;
  isSelected: boolean;
  onClick: () => void;
}) {
  const selectedClass = isSelected ? "ring-2 ring-blue-500 ring-offset-1" : "";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border p-2 text-left text-xs shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${getSchedulerV2ShiftStatusClass(
        shift.status
      )} ${selectedClass}`}
    >
      <div className="font-bold">
        {shift.startTime} – {shift.endTime}
      </div>
      <div className="mt-1 truncate">{shift.location_label}</div>
      <div>{shift.position_label}</div>
      <div className="mt-2 text-right">
        <span className="rounded-full bg-white/70 px-2 py-0.5 font-semibold">
          {formatSchedulerV2ShiftStatus(shift.status)}
        </span>
      </div>
    </button>
  );
}

function OpenShiftQueue({
  openShifts,
}: {
  openShifts: SchedulerV2OpenShift[];
}) {
  return (
    <section className="sticky bottom-0 z-20 rounded-2xl border border-slate-200 bg-white/95 px-3 py-2 shadow-lg backdrop-blur">
      <div className="flex items-center gap-3">
        <div className="shrink-0">
          <div className="text-sm font-semibold text-slate-950">
            Open Shifts ({openShifts.length})
          </div>
          <div className="text-xs text-slate-500">Need coverage</div>
        </div>

        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
          {openShifts.length === 0 ? (
            <div className="flex items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
              No open shifts
            </div>
          ) : (
            openShifts.map((shift) => (
              <div
                key={shift.slot_id}
                className="flex min-w-[220px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-blue-700">
                    {shift.date}
                  </div>
                  <div className="truncate text-sm font-semibold text-slate-950">
                    {shift.time}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {shift.location_label} · {shift.position_label}
                  </div>
                </div>

                <button
                  type="button"
                  className="shrink-0 rounded-lg bg-white px-2 py-1 text-xs font-semibold text-blue-700 shadow-sm hover:bg-blue-50"
                >
                  Assign
                </button>
              </div>
            ))
          )}
        </div>

        <button type="button" className="shrink-0 text-xs font-semibold text-blue-700">
          View all →
        </button>
      </div>
    </section>
  );
}

function ShiftActionPanel({ shift }: { shift: SchedulerV2Shift | null }) {
  if (!shift) {
    return (
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="text-base font-semibold text-slate-950">Shift Detail</div>
        <div className="mt-3 text-sm text-slate-500">
          Select a shift to view details.
        </div>
      </aside>
    );
  }

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="text-base font-semibold text-slate-950">Shift Detail</div>
        <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
          {formatSchedulerV2ShiftStatus(shift.status)}
        </span>
      </div>

      <div className="mt-5 space-y-4 text-sm">
        <DetailItem label="Slot ID" value={shift.slot_id} />
        <DetailItem label="Worker" value={shift.workerName} />
        <DetailItem label="Date" value={`${shift.day}, ${shift.dateLabel}`} />
        <DetailItem label="Time" value={`${shift.startTime} – ${shift.endTime}`} />
        <DetailItem label="Location" value={shift.location_label} />
        <DetailItem label="Position" value={shift.position_label} />
        <DetailItem label="Time Zone" value={shift.time_zone} />
        <DetailItem label="Last sent" value={shift.lastSent ?? "Not sent"} />
        <DetailItem label="Attempts" value={String(shift.attempts)} />
      </div>

      <div className="mt-6 border-t border-slate-200 pt-4">
        <div className="mb-3 font-semibold text-slate-950">Actions</div>
        <div className="space-y-2">
          <button
            type="button"
            className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            Notify via WhatsApp
          </button>
          <button
            type="button"
            className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            Assign Worker
          </button>
          <button
            type="button"
            className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-700"
          >
            Replace Worker
          </button>
          <button
            type="button"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            View History
          </button>
        </div>
      </div>
    </aside>
  );
}

function SchedulerLoadingState() {
  return (
    <div className="flex h-full min-h-[calc(100vh-48px)] bg-slate-50 p-4">
      <div className="flex w-full flex-col gap-3">
        <div className="h-16 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-14 animate-pulse rounded-2xl bg-slate-200" />

        <div className="grid flex-1 grid-cols-1 gap-3 xl:grid-cols-[250px_minmax(0,1fr)_300px]">
          <div className="animate-pulse rounded-2xl bg-slate-200" />
          <div className="animate-pulse rounded-2xl bg-slate-200" />
          <div className="animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

function SchedulerErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex h-full min-h-[calc(100vh-48px)] items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <div className="text-lg font-semibold text-red-700">
          Failed to load scheduler
        </div>

        <div className="mt-2 text-sm text-slate-600">
          Something went wrong while loading Scheduler v2.
        </div>

        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 break-all font-semibold text-slate-950">{value}</div>
    </div>
  );
}

function formatWorkerStatus(status: SchedulerV2WorkerStatus) {
  switch (status) {
    case "available":
      return <span className="text-emerald-600">● Available</span>;
    case "no_response_risk":
      return <span className="text-amber-600">⚠ No response risk</span>;
    case "on_leave":
      return <span className="text-violet-600">● On leave</span>;
    default:
      return <span className="text-slate-500">Unknown</span>;
  }
}