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
   - ✅ UPDATE: render expired Open Shifts with neutral grey header and card styling
   - ✅ FIX: expired day groups now sort below active priority groups in Open Shifts queue

   2026-03-20
    - ✅ UPDATE: align Open Shifts cards with shared scheduler decision-panel visual language
    - ✅ UPDATE: restore priority badge display and reduce full-card warning color usage
    - ✅ UPDATE: unify Assign CTA styling with drawer-based assignment flows
    - ✅ KEEP: existing search, grouping, drag, and click-to-assign behavior unchanged
   ====================================================================== */

import React, { useEffect, useMemo, useState } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { ChevronRight, ChevronDown } from "lucide-react";
import type { JobSlot } from "../types";

import {
    type OpenShiftPriority,
    getTodaySchedulerDayKey,
    getOpenShiftPriorityBadgeClass,
    getOpenShiftPriorityLabel,
} from "./openShiftPriority";

import SchedulerSearchBar from "./SchedulerSearchBar";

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

const DraggableAggregatedOpenShiftCard = React.memo(function DraggableAggregatedOpenShiftCard(props: {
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

    const leftAccentClass =
        item.priority === "urgent"
            ? "bg-red-500 dark:bg-red-400"
            : item.priority === "high"
                ? "bg-amber-500 dark:bg-amber-400"
                : item.priority === "expired"
                    ? "bg-slate-400 dark:bg-slate-500"
                    : "bg-emerald-500 dark:bg-emerald-400";

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={[
                "rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs transition",
                "dark:border-slate-800 dark:bg-slate-950",
                enableDrag ? "cursor-grab active:cursor-grabbing" : "",
                isDragging ? "opacity-60 shadow-lg" : "hover:bg-slate-50 dark:hover:bg-slate-900/40",
            ].join(" ")}
            {...(enableDrag ? attributes : {})}
            {...(enableDrag ? listeners : {})}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className={`mt-0.5 h-10 w-1 shrink-0 rounded-full ${leftAccentClass}`} />

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {item.outletLabel}
                            </div>

                            <span className={getOpenShiftPriorityBadgeClass(item.priority)}>
                                {getOpenShiftPriorityLabel(item.priority)}
                            </span>
                        </div>

                        <div className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
                            {item.dayLabel} • {item.timeLabel}
                            {formatDurationHours(item.representativeOpenSlot)
                                ? ` • ${formatDurationHours(item.representativeOpenSlot)}`
                                : ""}
                        </div>

                        <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                            {item.assignedCount} / {item.requiredCount} assigned
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98] dark:bg-emerald-950/30 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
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
});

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
        function getGroupRank(group: OpenShiftGroup): number {
            if (group.items.some((item) => item.priority === "urgent")) return 0;
            if (group.items.some((item) => item.priority === "high")) return 1;
            if (group.items.some((item) => item.priority === "normal")) return 2;
            if (group.items.some((item) => item.priority === "expired")) return 3;
            return 4;
        }

        return [...filteredGroups].sort((a, b) => {
            const rankCompare = getGroupRank(a) - getGroupRank(b);
            if (rankCompare !== 0) return rankCompare;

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
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/30">
                            <div className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                                Drag an open shift onto a worker cell, or select Assign to review worker options.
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
                                const hasHigh = group.items.some(
                                    (item) => item.priority === "high"
                                );
                                const hasNormal = group.items.some(
                                    (item) => item.priority === "normal"
                                );
                                const hasExpired = group.items.some(
                                    (item) => item.priority === "expired"
                                );

                                return (
                                    <section
                                        key={group.dayKey}
                                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleDayCollapsed(group.dayKey)}
                                            className={[
                                                "flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors",
                                                hasUrgent
                                                    ? "bg-white hover:bg-red-50 dark:bg-slate-950 dark:hover:bg-red-950/20"
                                                    : hasHigh
                                                        ? "bg-white hover:bg-amber-50 dark:bg-slate-950 dark:hover:bg-amber-950/20"
                                                        : hasExpired && !hasNormal
                                                            ? "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/40 dark:hover:bg-slate-900/60"
                                                            : "bg-white hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900/40",
                                            ].join(" ")}
                                        >
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div
                                                    className={[
                                                        "h-8 w-1 shrink-0 rounded-full",
                                                        hasUrgent
                                                            ? "bg-red-500 dark:bg-red-400"
                                                            : hasHigh
                                                                ? "bg-amber-500 dark:bg-amber-400"
                                                                : hasExpired && !hasNormal
                                                                    ? "bg-slate-400 dark:bg-slate-500"
                                                                    : "bg-transparent",
                                                    ].join(" ")}
                                                />

                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                                            {group.dayLabel}
                                                        </div>

                                                        {hasUrgent ? (
                                                            <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">
                                                                Urgent
                                                            </span>
                                                        ) : hasHigh ? (
                                                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                                                High Priority
                                                            </span>
                                                        ) : hasExpired && !hasHigh && !hasNormal ? (
                                                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                                                                Expired
                                                            </span>
                                                        ) : null}

                                                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                            {formatOpenShiftCountLabel(totalOpenCount)}
                                                        </div>
                                                    </div>
                                                </div>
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