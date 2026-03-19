"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerOpenShiftsContent.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Shared Open Shifts content renderer for Scheduler workspace.

   This component provides:
   - shared Open Shifts UI for both desktop and mobile
   - day-grouped open shift rendering
   - collapsible weekday sections
   - search by outlet / shift / time / day
   - aggregated open shift card display
   - click-to-assign action for each open shift group
   - optional drag support for desktop drag-to-assign flow
   - optional unassign dropzone hint for desktop drag-back flow
   - consistent empty-state and filtered-state rendering
   - dark / light theme compatible UI

   DESIGN INTENT
   ----------------------------------------------------------------------
   - keep Open Shifts rendering logic in one place
   - avoid duplicating desktop and mobile card / grouping / search logic
   - let parent control interaction mode:
       • desktop: drag enabled + drop hint enabled
       • mobile: drag disabled + simplified action-first flow
   - preserve existing SchedulerWorkspaceView state ownership
   - preserve existing SchedulerWeeklyBoard drag/drop behavior

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-17
   - ✅ ADD: new shared SchedulerOpenShiftsContent component
   - ✅ ADD: shared Open Shifts day-group rendering for desktop + mobile
   - ✅ ADD: shared collapsible weekday sections
   - ✅ ADD: shared Open Shifts search bar with Reset action
   - ✅ ADD: shared aggregated open shift card renderer
   - ✅ ADD: optional drag enable/disable support via prop
   - ✅ ADD: optional instruction banner via prop
   - ✅ ADD: optional desktop unassign dropzone hint via prop
   - ✅ ADD: customizable empty-state message via prop
   - ✅ KEEP: existing click-to-assign workflow unchanged
   - ✅ KEEP: desktop drag-to-assign / drag-back behavior unchanged
   - ✅ KEEP: mobile uses same content renderer but disables drag
   - ✅ FIX: remove duplicated Open Shifts UI logic between web and mobile
   - ✅ FIX: align Open Shifts grouping / search / card display across platforms
   - ✅ UPDATE: refresh Open Shifts visual hierarchy for product-grade mobile/desktop UX
   - ✅ UPDATE: improve search bar, section headers, banners, empty states, and shift cards
   - ✅ KEEP: grouping, search matching, assign click, and drag/drop behavior unchanged

   2026-03-19
   - ✅ REFACTOR: consume shared OpenShiftPriority type from openShiftPriority module
   - ✅ KEEP: SchedulerOpenShiftsContent remains render-focused for badge / list / search / drag UI
   - ✅ KEEP: priority calculation stays outside this component for reuse across workspace and board
   - ✅ REFACTOR: consume shared OpenShiftPriority type from openShiftPriority module
   - ✅ REFACTOR: reuse shared Open Shift priority badge label/class helpers from openShiftPriority module
   - ✅ UPDATE: cap expanded day section height with internal scroll for better multi-day urgent visibility
   - ✅ FIX: prevent a single large urgent day group from pushing other urgent day groups out of view
   ====================================================================== */

import React, { useEffect, useMemo, useState } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Search, ChevronRight, ChevronDown } from "lucide-react";
import type { JobSlot } from "../types";

import {
    type OpenShiftPriority,
    getTodaySchedulerDayKey,
    getOpenShiftPriorityBadgeClass,
    getOpenShiftPriorityLabel,
} from "./openShiftPriority";

export type AggregatedOpenShiftCard = {
    aggregateKey: string;
    dayKey: string;
    dayLabel: string;
    outletLabel: string;
    shiftLabel: string;
    timeLabel: string;
    requiredCount: number;
    assignedCount: number;
    openCount: number;
    representativeOpenSlot: JobSlot;
    priority: OpenShiftPriority;
};

export type OpenShiftGroup = {
    dayKey: string;
    dayLabel: string;
    items: AggregatedOpenShiftCard[];
};

type OpenShiftDropData = {
    type: "open-shifts-dropzone";
};

function getString(value: unknown): string {
    return typeof value === "string" ? value : "";
}

function parseHourMinutes(value: string): number | null {
    const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;

    const hh = Number(match[1]);
    const mm = Number(match[2]);

    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
    return hh * 60 + mm;
}

function getSlotDurationHours(slot: JobSlot): number {
    const start = getString((slot as unknown as Record<string, unknown>)["start"]);
    const end = getString((slot as unknown as Record<string, unknown>)["end"]);

    const startMin = parseHourMinutes(start);
    const endMin = parseHourMinutes(end);

    if (startMin === null || endMin === null) return 0;
    if (endMin <= startMin) return 0;

    return (endMin - startMin) / 60;
}

function formatDurationHours(slot: JobSlot): string {
    const hours = getSlotDurationHours(slot);
    if (!hours) return "";

    const rounded = Math.round(hours * 10) / 10;
    return Number.isInteger(rounded) ? `${rounded} hrs` : `${rounded.toFixed(1)} hrs`;
}

function formatOpenShiftCountLabel(count: number): string {
    return count === 1 ? "1 open shift" : `${count} open shifts`;
}

function SchedulerSearchBar(props: {
    value: string;
    onChange: (value: string) => void;
    onReset: () => void;
    placeholder: string;
    inputClassName?: string;
    wrapperClassName?: string;
}) {
    const {
        value,
        onChange,
        onReset,
        placeholder,
        inputClassName = "",
        wrapperClassName = "",
    } = props;

    return (
        <div className={["flex flex-wrap items-center gap-2", wrapperClassName].join(" ")}>
            <div className="relative flex-1">
                <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className={[
                        "h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus:ring-blue-400/20",
                        inputClassName,
                    ].join(" ")}
                />
            </div>

            {value.trim() ? (
                <button
                    type="button"
                    onClick={onReset}
                    className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/40"
                >
                    Reset
                </button>
            ) : null}
        </div>
    );
}

function DraggableAggregatedOpenShiftCard(props: {
    item: AggregatedOpenShiftCard;
    onAssignClick: (slotId: string, dayKey: string) => void;
    enableDrag?: boolean;
}) {
    const { item, onAssignClick, enableDrag = true } = props;

    const representativeSlot = item.representativeOpenSlot;
    const dayKey = item.dayKey;

    const draggable = useDraggable({
        id: `unassigned:${representativeSlot.id}`,
        disabled: !enableDrag,
        data: {
            type: "unassigned-slot",
            slotId: representativeSlot.id,
            dayKey,
        },
    });

    const { attributes, listeners, setNodeRef, transform, isDragging } = draggable;

    const style = transform
        ? { transform: `translate3d(${transform.x}px, ${transform.y}px,0)` }
        : undefined;

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={[
                "rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs",
                "dark:border-amber-900/40 dark:bg-amber-950/20",
                enableDrag ? "cursor-grab active:cursor-grabbing" : "",
                isDragging ? "opacity-60 shadow-lg" : "",
            ].join(" ")}
            {...(enableDrag ? attributes : {})}
            {...(enableDrag ? listeners : {})}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="text-sm font-semibold text-amber-900 dark:text-amber-100 line-clamp-2">
                            {item.outletLabel}
                        </div>

                        <span className={getOpenShiftPriorityBadgeClass(item.priority)}>
                            {getOpenShiftPriorityLabel(item.priority)}
                        </span>
                    </div>

                    <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                        {item.dayLabel} • {item.timeLabel}
                        {formatDurationHours(item.representativeOpenSlot)
                            ? ` • ${formatDurationHours(item.representativeOpenSlot)}`
                            : ""}
                    </div>

                    <div className="mt-2 text-[11px] text-amber-800 dark:text-amber-200">
                        {item.assignedCount}/{item.requiredCount} assigned
                    </div>

                    {/* <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                        {item.openCount} open
                    </div> */}
                </div>

                <button
                    type="button"
                    className="shrink-0 rounded-full border border-amber-300 bg-white px-3 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100 active:scale-[0.98] transition dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/60"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onAssignClick(representativeSlot.id, dayKey);
                    }}
                    title="Assign this shift"
                >
                    Assign
                </button>
            </div>
        </div>
    );
}

export default function SchedulerOpenShiftsContent(props: {
    showOpenShifts: boolean;
    groups: OpenShiftGroup[];
    canUnassignDrop: boolean;
    showUnassignDropHint: boolean;
    onAssignClick: (slotId: string, dayKey: string) => void;
    enableDrag?: boolean;
    showInstructionBanner?: boolean;
    emptyMessage?: string;
}) {
    const {
        showOpenShifts,
        groups,
        canUnassignDrop,
        showUnassignDropHint,
        onAssignClick,
        enableDrag = true,
        showInstructionBanner = true,
        emptyMessage = "No open shifts for the current filters.",
    } = props;

    const [collapsedDayKeys, setCollapsedDayKeys] = useState<string[]>([]);
    const [searchText, setSearchText] = useState("");

    const { setNodeRef, isOver } = useDroppable({
        id: "open-shifts-dropzone",
        disabled: !canUnassignDrop,
        data: {
            type: "open-shifts-dropzone",
        } satisfies OpenShiftDropData,
    });

    function toggleDayCollapsed(dayKey: string) {
        setCollapsedDayKeys((current) =>
            current.includes(dayKey)
                ? current.filter((key) => key !== dayKey)
                : [...current, dayKey]
        );
    }

    const filteredGroups = useMemo(() => {
        const keyword = searchText.trim().toLowerCase();
        if (!keyword) return groups;

        return groups
            .map((group) => {
                const filteredItems = group.items.filter((item) => {
                    const haystack = [
                        group.dayLabel,
                        item.outletLabel,
                        item.shiftLabel,
                        item.timeLabel,
                        formatDurationHours(item.representativeOpenSlot),
                        `${item.assignedCount} / ${item.requiredCount}`,
                    ]
                        .join(" ")
                        .toLowerCase();

                    return haystack.includes(keyword);
                });

                return {
                    ...group,
                    items: filteredItems,
                };
            })
            .filter((group) => group.items.length > 0);
    }, [groups, searchText]);

    const sortedGroups = useMemo(() => {
        return [...filteredGroups].sort((a, b) => {
            const aHasUrgent = a.items.some(i => i.priority === "urgent");
            const bHasUrgent = b.items.some(i => i.priority === "urgent");

            if (aHasUrgent && !bHasUrgent) return -1;
            if (!aHasUrgent && bHasUrgent) return 1;

            // fallback: original weekday order
            return Number(a.dayKey) - Number(b.dayKey);
        });
    }, [filteredGroups]);

    useEffect(() => {
        if (!groups.length) return;

        const urgentDayKeys = groups
            .filter((group) =>
                group.items.some((item) => item.priority === "urgent")
            )
            .map((group) => group.dayKey);

        if (urgentDayKeys.length > 0) {
            setCollapsedDayKeys(
                groups
                    .map((group) => group.dayKey)
                    .filter((dayKey) => !urgentDayKeys.includes(dayKey))
            );
            return;
        }

        const todayKey = getTodaySchedulerDayKey();

        setCollapsedDayKeys(
            groups
                .map((group) => group.dayKey)
                .filter((dayKey) => dayKey !== todayKey)
        );
    }, [groups]);

    return (
        <div ref={setNodeRef} className="w-full min-w-0 max-w-full space-y-3 pr-2">
            {showUnassignDropHint ? (
                <div
                    className={[
                        "rounded-2xl border px-4 py-3 text-sm transition-colors",
                        isOver && canUnassignDrop
                            ? "border-red-300 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                            : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/20 dark:text-slate-400",
                    ].join(" ")}
                >
                    {isOver && canUnassignDrop
                        ? "Release to move this assigned shift back into Open Shifts."
                        : "Drag an assigned shift here to unassign it."}
                </div>
            ) : null}

            {!showOpenShifts ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/20 dark:text-slate-400">
                    Open shifts are hidden by the current status filter.
                </div>
            ) : (
                <>
                    {showInstructionBanner ? (
                        <div className="rounded-xl border border-amber-200 bg-amber-50/40 px-3 py-2.5 dark:border-amber-900/40 dark:bg-amber-950/20">
                            <div className="text-xs leading-5 text-amber-700 dark:text-amber-300">
                                Drag an open shift onto a worker cell to assign it, or tap Assign to open worker selection.
                            </div>
                        </div>
                    ) : null}

                    <SchedulerSearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onReset={() => setSearchText("")}
                        placeholder="Search outlet, shift, time..."
                    />

                    {groups.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            {emptyMessage}
                        </div>
                    ) : filteredGroups.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            No open shifts match your search.
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {sortedGroups.map((group) => {
                                const isCollapsed = collapsedDayKeys.includes(group.dayKey);
                                const totalOpenCount = group.items.reduce(
                                    (sum, item) => sum + item.openCount,
                                    0
                                );
                                const hasUrgent = group.items.some(
                                    (item) => item.priority === "urgent"
                                );

                                return (
                                    <section
                                        key={group.dayKey}
                                        className={[
                                            "overflow-hidden rounded-2xl border shadow-sm",
                                            hasUrgent
                                                ? "border-red-300 bg-red-50/40 dark:border-red-900/50 dark:bg-red-950/20"
                                                : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950",
                                        ].join(" ")}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleDayCollapsed(group.dayKey)}
                                            className={[
                                                "flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors",
                                                "hover:bg-slate-50 dark:hover:bg-slate-900/40",
                                            ].join(" ")}
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                                        {group.dayLabel}
                                                    </div>

                                                    {hasUrgent ? (
                                                        <span className="text-[11px] font-semibold text-red-600">
                                                            🚨 Urgent
                                                        </span>
                                                    ) : null}

                                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                        {formatOpenShiftCountLabel(totalOpenCount)}
                                                    </div>
                                                </div>

                                                {hasUrgent ? (
                                                    <div className="mt-0.5 text-[10px] text-red-500 dark:text-red-300">
                                                        Needs immediate attention
                                                    </div>
                                                ) : null}
                                            </div>

                                            <div className="shrink-0 text-slate-400">
                                                {isCollapsed ? (
                                                    <ChevronRight size={16} />
                                                ) : (
                                                    <ChevronDown size={16} />
                                                )}
                                            </div>
                                        </button>

                                        {!isCollapsed ? (
                                            <div className="border-t border-slate-200 p-3 dark:border-slate-800">
                                                <div className="max-h-[320px] overflow-y-auto pr-1">
                                                    <div className="flex flex-col gap-3">
                                                        {group.items.map((item) => (
                                                            <DraggableAggregatedOpenShiftCard
                                                                key={item.aggregateKey}
                                                                item={item}
                                                                onAssignClick={onAssignClick}
                                                                enableDrag={enableDrag}
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        ) : null}
                                    </section>
                                );
                            })}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}