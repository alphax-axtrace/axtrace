"use client";

/* ======================================================================
   src/components/portal/agents/scheduler_v2/SchedulerV2CalendarView.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler v2 calendar UI shell for MVP 1.

   Uses backend-ready slot_id as the shift identity contract.
   Mock shifts are generated from the current week startDate so week
   navigation updates both the calendar header and the visible shift data.

   No backend integration.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-06
   - FIX: replaced Shift.id with Shift.slot_id
   - FIX: selected state now uses selectedSlotId
   - FIX: shift lookup, click, and React keys now use slot_id
   - FIX: open shifts now use slot_id
   - ADD: week-aware mock shift generation from startDate
   - ADD: slot_id regenerates with shifted week date
   - KEEP: existing layout, UI behavior, and component structure
    - ADD: getWeekRange helper
    - ADD: handleThisWeek handler
    - ADD: Header onThisWeek prop
    - FIX: This Week button now updates startDate and endDate
    - KEEP: mock shifts generated from startDate
    - NO backend integration
    - ADD: selectedOutlet state
    - ADD: visibleShifts derived from outlet filter
    - ADD: Header selectedOutlet / onOutletChange props
    - FIX: workerRows now builds from visibleShifts instead of all shifts
    - KEEP: search filter still applies after outlet filter
    - NO backend integration
   ====================================================================== */

import { Fragment, useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";

import SchedulerDateRangePicker from "@/components/scheduler/ui/SchedulerDateRangePicker";
import SchedulerSearchBar from "@/components/scheduler/ui/SchedulerSearchBar";

import type {
    SchedulerV2CalendarDay,
    SchedulerV2DayKey,
    SchedulerV2OpenShift,
    SchedulerV2Shift,
    SchedulerV2ShiftStatus,
    SchedulerV2ShiftTemplate,
    SchedulerV2Worker,
    SchedulerV2WorkerRow,
    SchedulerV2WorkerStatus,
} from "./types";

const DAY_KEYS: SchedulerV2DayKey[] = [
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
    "Sun",
];

const WORKERS: SchedulerV2Worker[] = [
    {
        id: "w-kasen",
        name: "Kasen",
        role: "Supervisor",
        workerType: "Full-time",
        status: "available",
        avatar: "K",
    },
    {
        id: "w-heng",
        name: "Heng",
        role: "Supervisor",
        workerType: "Full-time",
        status: "no_response_risk",
        avatar: "H",
    },
    {
        id: "w-ali",
        name: "Ali",
        role: "Crew",
        workerType: "Part-time",
        status: "available",
        avatar: "A",
    },
    {
        id: "w-wei",
        name: "Wei",
        role: "Crew",
        workerType: "Part-time",
        status: "on_leave",
        avatar: "W",
    },
    {
        id: "w-rina",
        name: "Rina",
        role: "Crew",
        workerType: "Part-time",
        status: "available",
        avatar: "R",
    },
    {
        id: "w-zhiwei",
        name: "Zhi Wei",
        role: "Supervisor",
        workerType: "Full-time",
        status: "available",
        avatar: "Z",
    },
];

const SHIFT_TEMPLATES: SchedulerV2ShiftTemplate[] = [
    {
        workerId: "w-kasen",
        workerName: "Kasen",
        dayOffset: 0,
        startTime: "10:00",
        endTime: "18:00",
        outlet: "Sukiya",
        role: "Supervisor",
        status: "accepted",
        attempts: 1,
        ordinal: 1,
    },
    {
        workerId: "w-kasen",
        workerName: "Kasen",
        dayOffset: 2,
        startTime: "10:00",
        endTime: "18:00",
        outlet: "Sukiya",
        role: "Supervisor",
        status: "pending",
        attempts: 1,
        ordinal: 1,
    },
    {
        workerId: "w-heng",
        workerName: "Heng",
        dayOffset: 1,
        startTime: "12:00",
        endTime: "20:00",
        outlet: "Saboten",
        role: "Supervisor",
        status: "accepted",
        attempts: 1,
        ordinal: 1,
    },
    {
        workerId: "w-heng",
        workerName: "Heng",
        dayOffset: 2,
        startTime: "12:00",
        endTime: "20:00",
        outlet: "Saboten",
        role: "Supervisor",
        status: "no_response",
        attempts: 2,
        lastSent: "Today, 6:30 PM",
        ordinal: 1,
    },
    {
        workerId: "w-ali",
        workerName: "Ali",
        dayOffset: 3,
        startTime: "18:00",
        endTime: "22:00",
        outlet: "Sukiya",
        role: "Crew",
        status: "conflict",
        attempts: 1,
        ordinal: 1,
    },
    {
        workerId: "w-ali",
        workerName: "Ali",
        dayOffset: 4,
        startTime: "18:00",
        endTime: "22:00",
        outlet: "Sukiya",
        role: "Crew",
        status: "pending",
        attempts: 1,
        ordinal: 1,
    },
    {
        workerId: "w-wei",
        workerName: "Wei",
        dayOffset: 0,
        startTime: "09:00",
        endTime: "17:00",
        outlet: "Saboten",
        role: "Crew",
        status: "on_leave",
        attempts: 0,
        ordinal: 1,
    },
    {
        workerId: "w-rina",
        workerName: "Rina",
        dayOffset: 1,
        startTime: "10:00",
        endTime: "18:00",
        outlet: "Sukiya",
        role: "Crew",
        status: "accepted",
        attempts: 1,
        ordinal: 1,
    },
    {
        workerId: "w-rina",
        workerName: "Rina",
        dayOffset: 5,
        startTime: "10:00",
        endTime: "18:00",
        outlet: "Saboten",
        role: "Crew",
        status: "accepted",
        attempts: 1,
        ordinal: 1,
    },
    {
        workerId: "w-zhiwei",
        workerName: "Zhi Wei",
        dayOffset: 2,
        startTime: "14:00",
        endTime: "22:00",
        outlet: "Sukiya",
        role: "Crew",
        status: "pending",
        attempts: 1,
        ordinal: 1,
    },
];

export default function SchedulerV2CalendarView() {
    const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
    const [workerSearch, setWorkerSearch] = useState("");
    const [selectedOutlet, setSelectedOutlet] = useState("all");
    const [startDate, setStartDate] = useState("2026-05-04");
    const [endDate, setEndDate] = useState("2026-05-10");

    const weekDays = useMemo<SchedulerV2CalendarDay[]>(() => {
        return DAY_KEYS.map((key, index) => {
            const date = dayjs(startDate).add(index, "day");

            return {
                key,
                date: date.format("YYYY-MM-DD"),
                dateLabel: date.format("MMM D"),
            };
        });
    }, [startDate]);

    const shifts = useMemo<SchedulerV2Shift[]>(() => {
        return SHIFT_TEMPLATES.map((template) =>
            buildShiftFromTemplate(template, startDate)
        );
    }, [startDate]);

    const openShifts = useMemo<SchedulerV2OpenShift[]>(() => {
        return buildOpenShifts(startDate);
    }, [startDate]);

    const visibleShifts = useMemo<SchedulerV2Shift[]>(() => {
        if (selectedOutlet === "all") {
            return shifts;
        }

        return shifts.filter((shift) => shift.outlet === selectedOutlet);
    }, [selectedOutlet, shifts]);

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
        const currentWeek = getWeekRange(dayjs());

        setStartDate(currentWeek.startDate);
        setEndDate(currentWeek.endDate);
    };

    const workerRows = useMemo<SchedulerV2WorkerRow[]>(() => {
        return WORKERS.map((worker) => ({
            ...worker,
            shiftsByDay: DAY_KEYS.reduce<Record<SchedulerV2DayKey, SchedulerV2Shift[]>>(
                (acc, dayKey) => {
                    acc[dayKey] = visibleShifts.filter(
                        (shift) => shift.workerId === worker.id && shift.day === dayKey
                    );

                    return acc;
                },
                { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] }
            ),
        }));
    }, [visibleShifts]);

    const filteredWorkerRows = useMemo(() => {
        const q = workerSearch.trim().toLowerCase();

        if (!q) {
            return workerRows;
        }

        return workerRows.filter((worker) => {
            const workerMatch =
                worker.name.toLowerCase().includes(q) ||
                worker.role.toLowerCase().includes(q) ||
                worker.workerType.toLowerCase().includes(q);

            const shiftMatch = DAY_KEYS.some((dayKey) =>
                worker.shiftsByDay[dayKey].some(
                    (shift) =>
                        shift.outlet.toLowerCase().includes(q) ||
                        shift.role.toLowerCase().includes(q) ||
                        shift.status.toLowerCase().includes(q)
                )
            );

            return workerMatch || shiftMatch;
        });
    }, [workerRows, workerSearch]);

    const selectedShift =
        visibleShifts.find((shift) => shift.slot_id === selectedSlotId) ?? null;

    const summary = {
        open: openShifts.length,
        pending: shifts.filter((shift) => shift.status === "pending").length,
        accepted: shifts.filter((shift) => shift.status === "accepted").length,
        noResponse: shifts.filter((shift) => shift.status === "no_response").length,
        conflict: shifts.filter((shift) => shift.status === "conflict").length,
    };

    return (
        <div className="flex h-full min-h-[calc(100vh-48px)] bg-slate-50">
            <div className="flex w-full flex-col gap-3 p-3 lg:p-4">
                <Header
                    workerSearch={workerSearch}
                    onWorkerSearchChange={setWorkerSearch}
                    selectedOutlet={selectedOutlet}
                    onOutletChange={setSelectedOutlet}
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
    selectedOutlet,
    onOutletChange,
    startDate,
    endDate,
    onDateRangeChange,
    onPrevWeek,
    onNextWeek,
    onThisWeek,
}: {
    workerSearch: string;
    onWorkerSearchChange: (value: string) => void;
    selectedOutlet: string;
    onOutletChange: (value: string) => void;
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
                    value={selectedOutlet}
                    onChange={(event) => onOutletChange(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                    <option value="all">All Outlets</option>
                    <option value="Sukiya">Sukiya</option>
                    <option value="Saboten">Saboten</option>
                </select>

                <select className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700">
                    <option>All Roles</option>
                    <option>Supervisor</option>
                    <option>Crew</option>
                </select>

                <SchedulerSearchBar
                    value={workerSearch}
                    onChange={onWorkerSearchChange}
                    onReset={() => onWorkerSearchChange("")}
                    placeholder="Search worker, role, outlet, status..."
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
                    <span className="font-semibold">⚠ 2 no response before 10pm</span>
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
                {workerRows.map((worker) => (
                    <div
                        key={worker.id}
                        className="rounded-2xl border border-slate-100 bg-slate-50 p-3 hover:bg-blue-50"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-emerald-100 text-sm font-bold text-slate-700">
                                {worker.avatar}
                            </div>
                            <div>
                                <div className="text-sm font-semibold text-slate-950">
                                    {worker.name}
                                </div>
                                <div className="text-xs text-slate-500">
                                    {worker.workerType} · {worker.role}
                                </div>
                            </div>
                        </div>

                        <div className="mt-2 text-xs font-medium">
                            {formatWorkerStatus(worker.status)}
                        </div>
                    </div>
                ))}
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

                    {workerRows.map((worker) => (
                        <Fragment key={worker.id}>
                            <div className="border-b border-r border-slate-200 bg-white p-3 text-sm font-semibold text-slate-800">
                                {worker.name}
                            </div>

                            {days.map((day) => {
                                const shiftsForCell = worker.shiftsByDay[day.key].filter(
                                    (shift) => shift.date === day.date
                                );

                                return (
                                    <div
                                        key={`${worker.id}-${day.date}`}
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
                    ))}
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
            className={`w-full rounded-xl border p-2 text-left text-xs shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${getShiftStatusClass(
                shift.status
            )} ${selectedClass}`}
        >
            <div className="font-bold">
                {shift.startTime} – {shift.endTime}
            </div>
            <div className="mt-1">{shift.outlet}</div>
            <div>{shift.role}</div>
            <div className="mt-2 text-right">
                <span className="rounded-full bg-white/70 px-2 py-0.5 font-semibold">
                    {formatShiftStatus(shift.status)}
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
                    {openShifts.map((shift) => (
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
                                    {shift.outlet} · {shift.role}
                                </div>
                            </div>

                            <button
                                type="button"
                                className="shrink-0 rounded-lg bg-white px-2 py-1 text-xs font-semibold text-blue-700 shadow-sm hover:bg-blue-50"
                            >
                                Assign
                            </button>
                        </div>
                    ))}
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
                    {formatShiftStatus(shift.status)}
                </span>
            </div>

            <div className="mt-5 space-y-4 text-sm">
                <DetailItem label="Slot ID" value={shift.slot_id} />
                <DetailItem label="Worker" value={shift.workerName} />
                <DetailItem label="Date" value={`${shift.day}, ${shift.dateLabel}`} />
                <DetailItem label="Time" value={`${shift.startTime} – ${shift.endTime}`} />
                <DetailItem label="Outlet" value={shift.outlet} />
                <DetailItem label="Role" value={shift.role} />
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

function DetailItem({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <div className="text-xs text-slate-500">{label}</div>
            <div className="mt-1 break-all font-semibold text-slate-950">{value}</div>
        </div>
    );
}

function buildShiftFromTemplate(
    template: SchedulerV2ShiftTemplate,
    startDate: string
): SchedulerV2Shift {
    const shiftDate = dayjs(startDate).add(template.dayOffset, "day");
    const day = DAY_KEYS[template.dayOffset] ?? "Mon";

    return {
        slot_id: buildSlotId({
            outlet: template.outlet,
            date: shiftDate.format("YYYY-MM-DD"),
            startTime: template.startTime,
            endTime: template.endTime,
            ordinal: template.ordinal,
        }),
        workerId: template.workerId,
        workerName: template.workerName,
        day,
        date: shiftDate.format("YYYY-MM-DD"),
        dateLabel: shiftDate.format("MMM D, YYYY"),
        startTime: template.startTime,
        endTime: template.endTime,
        outlet: template.outlet,
        role: template.role,
        status: template.status,
        attempts: template.attempts,
        lastSent: template.lastSent,
    };
}

function buildOpenShifts(startDate: string): SchedulerV2OpenShift[] {
    return [
        buildOpenShift(startDate, 2, "10:00", "18:00", "Sukiya", "Supervisor", 1),
        buildOpenShift(startDate, 4, "18:00", "22:00", "Saboten", "Crew", 1),
        buildOpenShift(startDate, 6, "14:00", "22:00", "Sukiya", "Crew", 1),
    ];
}

function buildOpenShift(
    startDate: string,
    dayOffset: number,
    startTime: string,
    endTime: string,
    outlet: string,
    role: string,
    ordinal: number
): SchedulerV2OpenShift {
    const date = dayjs(startDate).add(dayOffset, "day");

    return {
        slot_id: buildSlotId({
            outlet,
            date: date.format("YYYY-MM-DD"),
            startTime,
            endTime,
            ordinal,
            prefix: "OPEN_SLOT",
        }),
        date: date.format("ddd, MMM D"),
        time: `${startTime} – ${endTime}`,
        outlet,
        role,
    };
}

function buildSlotId({
    outlet,
    date,
    startTime,
    endTime,
    ordinal,
    prefix = "SLOT",
}: {
    outlet: string;
    date: string;
    startTime: string;
    endTime: string;
    ordinal: number;
    prefix?: "SLOT" | "OPEN_SLOT";
}) {
    const outletKey = outlet.trim().toUpperCase().replace(/\s+/g, "_");
    const startKey = startTime.replace(":", "");
    const endKey = endTime.replace(":", "");
    const ordinalKey = String(ordinal).padStart(3, "0");

    return `${prefix}__${outletKey}__${date}__${startKey}_${endKey}__${ordinalKey}`;
}

function getWeekRange(date: dayjs.Dayjs): {
    startDate: string;
    endDate: string;
} {
    const monday = date.day(1);
    const sunday = monday.add(6, "day");

    return {
        startDate: monday.format("YYYY-MM-DD"),
        endDate: sunday.format("YYYY-MM-DD"),
    };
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

function getShiftStatusClass(status: SchedulerV2ShiftStatus) {
    switch (status) {
        case "accepted":
            return "border-emerald-200 bg-emerald-50 text-emerald-900";
        case "pending":
            return "border-yellow-200 bg-yellow-50 text-yellow-900";
        case "no_response":
            return "border-rose-300 bg-rose-50 text-rose-900";
        case "conflict":
            return "border-red-300 bg-red-50 text-red-900";
        case "on_leave":
            return "border-violet-200 bg-violet-50 text-violet-900";
        case "open":
            return "border-blue-200 bg-blue-50 text-blue-900";
        default:
            return "border-slate-200 bg-slate-50 text-slate-700";
    }
}

function formatShiftStatus(status: SchedulerV2ShiftStatus) {
    switch (status) {
        case "accepted":
            return "Accepted";
        case "pending":
            return "Pending";
        case "no_response":
            return "No Response";
        case "conflict":
            return "Conflict";
        case "on_leave":
            return "On Leave";
        case "open":
            return "Open";
        default:
            return status;
    }
}