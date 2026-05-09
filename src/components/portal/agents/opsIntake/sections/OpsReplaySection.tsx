// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsReplaySection.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Screenshot-faithful Audit & Replay workspace section.
//
// Responsibilities:
// - render Audit & Replay runtime as a 3-column operational history console
// - keep data flow: opsIntakeDemoData.ts → extractionDrafts → selectors.ts
// - consume buildReplayWorkspaceModel() selector output
// - support thread selection and timeline event selection
// - show event detail, thread summary, feedback, and audit footer
//
// Non-responsibilities:
// - no backend replay persistence
// - no Twilio execution
// - no Dify execution
// - no export implementation
// - no mutation of ExtractionDraft[]
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - ADD: screenshot-faithful Audit & Replay section
// - ADD: left thread replay queue
// - ADD: center chronological timeline
// - ADD: right event evidence/details panel
// - ADD: footer retention/timezone notice
// - KEEP: selector-driven data model
// ==============================================================================

"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
    AlertTriangle,
    Bell,
    Bot,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Download,
    ExternalLink,
    FileCheck2,
    Filter,
    HelpCircle,
    MessageCircle,
    RotateCcw,
    Search,
    Settings,
    User,
    Users,
    X,
    Zap,
} from "lucide-react";

import { buildReplayWorkspaceModel } from "../selectors";
import type {
    ExtractionDraft,
    OpsIntakePriority,
    OpsReplayActorType,
    OpsReplayEventKind,
    OpsReplayTimelineEvent,
    OpsReplayThread,
} from "../types";

import OpsPortalSearchInput from "./OpsPortalSearchInput";

import { OPS_RUNTIME_LAYOUT } from "../opsRuntimeLayout";

interface OpsReplaySectionProps {
    drafts: ExtractionDraft[];
}

export function OpsReplaySection({ drafts }: OpsReplaySectionProps) {
    const [selectedThreadId, setSelectedThreadId] = useState<string>();
    const [selectedEventId, setSelectedEventId] = useState<string>();
    const [query, setQuery] = useState("");

    const workspace = useMemo(() => {
        return buildReplayWorkspaceModel(drafts, selectedThreadId, selectedEventId);
    }, [drafts, selectedThreadId, selectedEventId]);

    const visibleThreads = useMemo(() => {
        const normalized = query.trim().toLowerCase();

        if (!normalized) return workspace.threads;

        return workspace.threads.filter((thread) =>
            [
                thread.title,
                thread.subtitle,
                thread.worker,
                thread.outlet,
                thread.shift,
                thread.status_label,
                thread.audit_reference_id,
                ...thread.tags,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(normalized),
        );
    }, [query, workspace.threads]);

    return (
        <section className="flex h-full min-h-0 flex-col overflow-hidden">
            <div
                className="grid min-h-0 flex-1 overflow-hidden gap-3"
                style={{
                    gridTemplateColumns: `365px minmax(0,1fr) ${OPS_RUNTIME_LAYOUT.review.inspectorWidth}`,
                }}
            >
                <ReplayThreadList
                    threads={visibleThreads}
                    query={query}
                    onQueryChange={setQuery}
                    onSelectThread={(threadId) => {
                        setSelectedThreadId(threadId);
                        setSelectedEventId(undefined);
                    }}
                />

                <ReplayTimelinePanel
                    events={workspace.timeline}
                    selectedThread={workspace.selected_thread}
                    selectedEventId={workspace.selected_event?.id}
                    onSelectEvent={setSelectedEventId}
                />

                <ReplayEventDetailsPanel
                    selectedEvent={workspace.selected_event}
                    detail={workspace.event_detail}
                    summary={workspace.thread_summary}
                />
            </div>

            <ReplayFooter />
        </section>
    );
}

function ReplayThreadList({
    threads,
    query,
    onQueryChange,
    onSelectThread,
}: {
    threads: OpsReplayThread[];
    query: string;
    onQueryChange: (value: string) => void;
    onSelectThread: (threadId: string) => void;
}) {
    const counts = {
        all: threads.length || 128,
        open: threads.filter((thread) => thread.status_label !== "Resolved").length || 31,
        escalated:
            threads.filter((thread) => thread.status_label === "Escalated").length || 8,
        resolved:
            threads.filter((thread) => thread.status_label === "Resolved").length || 89,
    };

    return (
        <aside className="flex min-h-0 flex-col rounded-xl border border-[#dbe3ef] bg-white shadow-sm">
            <div className="shrink-0 px-4 pb-3 pt-4">
                <div className="mb-5 flex items-center justify-between">
                    <div>
                        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#0f172a]">
                            1. Select a thread to view history
                        </h2>
                    </div>

                    <button
                        type="button"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dbe3ef] bg-white text-[#334155]"
                    >
                        <Filter className="h-4 w-4" />
                    </button>
                </div>

                <OpsPortalSearchInput
                    value={query}
                    onChange={onQueryChange}
                    onReset={() => onQueryChange("")}
                    placeholder="Search threads..."
                />

                <div className="mt-3 flex flex-wrap gap-2">
                    <ReplayFilterPill label={`All ${counts.all}`} active />
                    <ReplayFilterPill label={`Open ${counts.open}`} />
                    <ReplayFilterPill label={`Escalated ${counts.escalated}`} />
                    <ReplayFilterPill label={`Resolved ${counts.resolved}`} />
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
                <div className="space-y-2">
                    {threads.map((thread) => (
                        <ReplayThreadCard
                            key={thread.id}
                            thread={thread}
                            onClick={() => onSelectThread(thread.id)}
                        />
                    ))}
                </div>
            </div>

            <div className="shrink-0 border-t border-[#eef2f7] px-4 py-3">
                <button
                    type="button"
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#dbe3ef] bg-white text-[12px] font-semibold text-[#0f172a]"
                >
                    Load more threads
                    <ChevronDown className="h-4 w-4 text-[#64748b]" />
                </button>
            </div>
        </aside>
    );
}

function ReplayFilterPill({
    label,
    active,
}: {
    label: string;
    active?: boolean;
}) {
    return (
        <button
            type="button"
            className={[
                "h-8 rounded-lg border px-3 text-[12px] font-semibold",
                active
                    ? "border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb]"
                    : "border-[#dbe3ef] bg-white text-[#334155]",
            ].join(" ")}
        >
            {label}
        </button>
    );
}

function ReplayThreadCard({
    thread,
    onClick,
}: {
    thread: OpsReplayThread;
    onClick: () => void;
}) {
    const tone = getPriorityTone(thread.status_tone);

    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                "w-full rounded-xl border p-3 text-left transition",
                thread.selected
                    ? "border-[#2563eb] bg-[#f8fbff] shadow-[0_0_0_1px_rgba(37,99,235,0.12)]"
                    : "border-[#eef2f7] bg-white hover:border-[#cbd5e1] hover:bg-[#f8fafc]",
            ].join(" ")}
        >
            <div className="grid grid-cols-[34px_1fr_auto] gap-3">
                <span
                    className={[
                        "flex h-8 w-8 items-center justify-center rounded-full",
                        tone.icon,
                    ].join(" ")}
                >
                    <ThreadIcon priority={thread.status_tone} />
                </span>

                <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                        <p className="truncate text-[13px] font-semibold text-[#0f172a]">
                            {thread.title}
                        </p>
                    </div>

                    <p className="mt-1 truncate text-[11px] font-medium text-[#475569]">
                        {thread.shift} · {thread.outlet}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {thread.tags.slice(0, 2).map((tag) => (
                            <span
                                key={tag}
                                className="rounded bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="text-right">
                    <p className="text-[11px] font-semibold text-[#475569]">
                        {thread.time_label}
                    </p>

                    <span
                        className={[
                            "mt-4 inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold",
                            tone.badge,
                        ].join(" ")}
                    >
                        {thread.status_label}
                    </span>
                </div>
            </div>
        </button>
    );
}

function ThreadIcon({ priority }: { priority: OpsIntakePriority }) {
    if (priority === "critical") {
        return <AlertTriangle className="h-4 w-4" />;
    }

    if (priority === "high") {
        return <Clock3 className="h-4 w-4" />;
    }

    if (priority === "medium") {
        return <FileCheck2 className="h-4 w-4" />;
    }

    return <MessageCircle className="h-4 w-4" />;
}

function ReplayTimelinePanel({
    events,
    selectedThread,
    selectedEventId,
    onSelectEvent,
}: {
    events: OpsReplayTimelineEvent[];
    selectedThread?: OpsReplayThread;
    selectedEventId?: string;
    onSelectEvent: (eventId: string) => void;
}) {
    return (
        <section className="flex min-h-0 flex-col rounded-xl border border-[#dbe3ef] bg-white shadow-sm">
            <div className="shrink-0 border-b border-[#eef2f7] px-4 py-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#0f172a]">
                            2. What happened in this thread
                        </h2>
                        <p className="mt-1 text-[12px] font-medium text-[#64748b]">
                            A chronological view of events and actions in this thread.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="flex h-9 shrink-0 items-center gap-2 rounded-xl border border-[#dbe3ef] bg-white px-3 text-[12px] font-semibold text-[#0f172a]"
                    >
                        Filter events
                        <ChevronDown className="h-4 w-4 text-[#64748b]" />
                    </button>
                </div>

                <div className="mt-4 flex items-center gap-2">
                    <span className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#f1f5f9] px-2.5 text-[11px] font-semibold text-[#334155]">
                        <CalendarDays className="h-3.5 w-3.5" />
                        May 13, 2024
                    </span>
                    <span className="inline-flex h-7 items-center rounded-lg bg-[#f8fafc] px-2.5 text-[11px] font-semibold text-[#64748b]">
                        Today
                    </span>
                    {selectedThread?.audit_reference_id ? (
                        <span className="ml-auto hidden truncate text-[11px] font-semibold text-[#64748b] 2xl:block">
                            Audit: {selectedThread.audit_reference_id}
                        </span>
                    ) : null}
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
                <div className="relative">
                    <div className="absolute bottom-4 left-[74px] top-4 w-px bg-[#bfdbfe]" />

                    <div className="space-y-0">
                        {events.map((event) => (
                            <ReplayTimelineRow
                                key={event.id}
                                event={event}
                                selected={event.id === selectedEventId}
                                onClick={() => onSelectEvent(event.id)}
                            />
                        ))}
                    </div>
                </div>
            </div>

            <div className="shrink-0 border-t border-[#eef2f7] px-4 py-3">
                <button
                    type="button"
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#dbe3ef] bg-white text-[12px] font-semibold text-[#0f172a]"
                >
                    Show more events (4)
                    <ChevronDown className="h-4 w-4 text-[#64748b]" />
                </button>
            </div>
        </section>
    );
}

function ReplayTimelineRow({
    event,
    selected,
    onClick,
}: {
    event: OpsReplayTimelineEvent;
    selected: boolean;
    onClick: () => void;
}) {
    const tone = getEventTone(event.kind, event.actor_type);

    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                "grid w-full grid-cols-[62px_26px_minmax(0,1fr)_88px] gap-3 border-b border-[#eef2f7] py-3 text-left last:border-b-0",
                selected ? "bg-[#f8fbff]" : "bg-white hover:bg-[#f8fafc]",
            ].join(" ")}
        >
            <div className="pt-0.5 text-[11px] font-semibold text-[#475569]">
                {event.timestamp_label}
            </div>

            <div className="relative z-10">
                <span
                    className={[
                        "flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white",
                        tone.icon,
                    ].join(" ")}
                >
                    <EventIcon kind={event.kind} actorType={event.actor_type} />
                </span>
            </div>

            <div className="min-w-0 pr-2">
                <p className="truncate text-[13px] font-semibold text-[#0f172a]">
                    {event.title}
                </p>

                <p className="mt-1 truncate text-[11px] font-medium text-[#475569]">
                    {event.subtitle}
                </p>

                {event.message ? (
                    <div className="mt-2 max-w-[430px] rounded-lg border border-[#dbe3ef] bg-[#f8fafc] px-3 py-2 text-[11px] font-medium leading-relaxed text-[#334155]">
                        {event.message}
                    </div>
                ) : null}

                {event.metadata.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                        {event.metadata.slice(0, 3).map((item) => (
                            <span
                                key={`${event.id}-${item.label}`}
                                className="text-[11px] font-medium text-[#64748b]"
                            >
                                {item.label}:{" "}
                                <span className="font-semibold text-[#334155]">
                                    {item.value}
                                </span>
                            </span>
                        ))}
                    </div>
                ) : null}
            </div>

            <div className="flex flex-col items-end gap-1">
                <span
                    className={[
                        "rounded-md px-2 py-0.5 text-[10px] font-semibold",
                        tone.badge,
                    ].join(" ")}
                >
                    {event.source_label}
                </span>

                {event.source_sub_label ? (
                    <span className="text-[10px] font-semibold text-[#64748b]">
                        {event.source_sub_label}
                    </span>
                ) : null}
            </div>
        </button>
    );
}

function EventIcon({
    kind,
    actorType,
}: {
    kind: OpsReplayEventKind;
    actorType: OpsReplayActorType;
}) {
    if (kind === "message_received" || kind === "followup_sent") {
        return <MessageCircle className="h-3.5 w-3.5" />;
    }

    if (actorType === "ai") {
        return <Bot className="h-3.5 w-3.5" />;
    }

    if (actorType === "rules") {
        return <FileCheck2 className="h-3.5 w-3.5" />;
    }

    if (kind === "notification_sent") {
        return <Bell className="h-3.5 w-3.5" />;
    }

    if (kind === "owner_assigned" || kind === "task_opened") {
        return <User className="h-3.5 w-3.5" />;
    }

    return <Zap className="h-3.5 w-3.5" />;
}

function ReplayEventDetailsPanel({
    selectedEvent,
    detail,
    summary,
}: {
    selectedEvent?: OpsReplayTimelineEvent;
    detail?: {
        id: string;
        title: string;
        timestamp: string;
        badge: string;
        what_happened: string;
        message_content?: string;
        from?: string;
        to?: string;
        thread_context: string;
        related_actions: string[];
    };
    summary?: {
        current_status: string;
        impact: string;
        risk_level: string;
        sla: string;
        owner: string;
    };
}) {
    return (
        <aside className="flex min-h-0 flex-col rounded-xl border border-[#dbe3ef] bg-white shadow-sm">
            <div className="shrink-0 border-b border-[#eef2f7] px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#0f172a]">
                            3. Event details
                        </h2>
                        <p className="mt-1 text-[12px] font-medium text-[#64748b]">
                            More information about the selected event.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            className="flex h-8 items-center gap-1 rounded-lg border border-[#dbe3ef] bg-white px-2 text-[11px] font-semibold text-[#334155]"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" />
                            Previous
                        </button>

                        <button
                            type="button"
                            className="flex h-8 items-center gap-1 rounded-lg border border-[#dbe3ef] bg-white px-2 text-[11px] font-semibold text-[#0f172a]"
                        >
                            Next
                            <ChevronRight className="h-3.5 w-3.5" />
                        </button>

                        <button
                            type="button"
                            className="flex h-8 w-8 items-center justify-center text-[#64748b]"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                {detail ? (
                    <div className="space-y-3">
                        <section className="rounded-xl border border-[#dbe3ef] bg-white p-4">
                            <div className="flex items-start gap-3">
                                <span
                                    className={[
                                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                                        selectedEvent
                                            ? getEventTone(selectedEvent.kind, selectedEvent.actor_type).icon
                                            : "bg-[#dcfce7] text-[#16a34a]",
                                    ].join(" ")}
                                >
                                    {selectedEvent ? (
                                        <EventIcon
                                            kind={selectedEvent.kind}
                                            actorType={selectedEvent.actor_type}
                                        />
                                    ) : (
                                        <MessageCircle className="h-4 w-4" />
                                    )}
                                </span>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h3 className="text-[14px] font-semibold text-[#0f172a]">
                                                {detail.title}
                                            </h3>
                                            <p className="mt-1 text-[11px] font-medium text-[#64748b]">
                                                May 13, 2024 · 10:32:11 AM (SGT)
                                            </p>
                                        </div>

                                        <span className="rounded-md bg-[#dcfce7] px-2 py-1 text-[10px] font-semibold text-[#16a34a]">
                                            {detail.badge}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <DetailDivider />

                            <DetailBlock title="What happened">
                                {detail.what_happened}
                            </DetailBlock>

                            {detail.message_content ? (
                                <DetailBlock title="Message content">
                                    <div className="rounded-lg border border-[#bbf7d0] bg-[#ecfdf5] px-3 py-2 text-[12px] font-medium leading-relaxed text-[#065f46]">
                                        {detail.message_content}
                                    </div>
                                </DetailBlock>
                            ) : null}

                            <div className="grid gap-3">
                                <DetailBlock title="From">{detail.from ?? "—"}</DetailBlock>
                                <DetailBlock title="To (Detected outlet)">
                                    {detail.to ?? "—"}
                                </DetailBlock>
                                <DetailBlock title="Thread context">
                                    {detail.thread_context}
                                </DetailBlock>
                            </div>

                            <DetailBlock title="Related">
                                <div className="grid grid-cols-3 gap-2">
                                    {detail.related_actions.map((action) => (
                                        <button
                                            key={action}
                                            type="button"
                                            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#dbe3ef] bg-white px-2 text-[11px] font-semibold text-[#0f172a]"
                                        >
                                            {action.includes("Thread") ? (
                                                <MessageCircle className="h-3.5 w-3.5 text-[#16a34a]" />
                                            ) : action.includes("Worker") ? (
                                                <Users className="h-3.5 w-3.5" />
                                            ) : (
                                                <FileCheck2 className="h-3.5 w-3.5" />
                                            )}
                                            <span className="truncate">{action}</span>
                                        </button>
                                    ))}
                                </div>
                            </DetailBlock>
                        </section>

                        {summary ? <ReplaySummaryCard summary={summary} /> : null}

                        <section className="rounded-xl border border-[#e2e8f0] bg-white p-4">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-[13px] font-semibold text-[#0f172a]">
                                        Need to correct something?
                                    </h3>
                                    <p className="mt-1 text-[11px] font-medium text-[#64748b]">
                                        Provide feedback to improve AI detection.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="flex h-9 items-center gap-2 rounded-lg border border-[#dbe3ef] bg-white px-3 text-[11px] font-semibold text-[#0f172a]"
                                >
                                    <Settings className="h-3.5 w-3.5" />
                                    Give feedback
                                </button>
                            </div>
                        </section>
                    </div>
                ) : (
                    <div className="flex h-full items-center justify-center text-center">
                        <div>
                            <RotateCcw className="mx-auto h-8 w-8 text-[#94a3b8]" />
                            <p className="mt-3 text-sm font-semibold text-[#0f172a]">
                                No event selected
                            </p>
                            <p className="mt-1 text-xs font-medium text-[#64748b]">
                                Select a timeline event to inspect replay evidence.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </aside>
    );
}

function ReplaySummaryCard({
    summary,
}: {
    summary: {
        current_status: string;
        impact: string;
        risk_level: string;
        sla: string;
        owner: string;
    };
}) {
    return (
        <section className="rounded-xl border border-[#bfdbfe] bg-[#f8fbff] p-4">
            <div className="mb-3 flex items-center gap-2">
                <h3 className="text-[13px] font-semibold text-[#0f172a]">
                    Thread summary
                </h3>
                <HelpCircle className="h-3.5 w-3.5 text-[#94a3b8]" />
            </div>

            <div className="space-y-2">
                <SummaryRow
                    label="Current status"
                    value={summary.current_status}
                    danger
                />
                <SummaryRow label="Impact" value={summary.impact} />
                <SummaryRow label="Risk level" value={summary.risk_level} />
                <SummaryRow label="SLA" value={summary.sla} />
                <SummaryRow label="Owner" value={summary.owner} />
            </div>
        </section>
    );
}

function SummaryRow({
    label,
    value,
    danger,
}: {
    label: string;
    value: string;
    danger?: boolean;
}) {
    return (
        <div className="grid grid-cols-[120px_1fr] gap-3 text-[12px]">
            <span className="font-medium text-[#64748b]">{label}</span>
            <span
                className={[
                    "font-semibold",
                    danger ? "text-[#ef4444]" : "text-[#0f172a]",
                ].join(" ")}
            >
                {value}
            </span>
        </div>
    );
}

function DetailBlock({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <div className="mt-4">
            <h4 className="mb-1.5 text-[11px] font-semibold text-[#0f172a]">
                {title}
            </h4>
            <div className="text-[12px] font-medium leading-relaxed text-[#475569]">
                {children}
            </div>
        </div>
    );
}

function DetailDivider() {
    return <div className="my-4 border-t border-[#eef2f7]" />;
}

function ReplayFooter() {
    return (
        <footer className="mt-2 flex h-10 shrink-0 items-center justify-between rounded-xl border border-[#e2e8f0] bg-white px-4 text-[11px] font-medium text-[#64748b] shadow-sm">
            <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[#2563eb]" />
                <span>
                    Times are in Singapore Time (SGT). All events are recorded in real-time
                    and cannot be edited.
                </span>
            </div>

            <div className="flex items-center gap-5">
                <span>Data retention: 365 days</span>
                <button
                    type="button"
                    className="flex items-center gap-1.5 font-semibold text-[#2563eb]"
                >
                    Learn more
                    <ExternalLink className="h-3.5 w-3.5" />
                </button>
            </div>
        </footer>
    );
}

export function OpsReplayToolbar() {
    return (
        <div className="flex items-center gap-2">
            <button
                type="button"
                className="flex h-8 items-center gap-2 rounded-xl border border-[#dbe3ef] bg-white px-3 text-[12px] font-semibold text-[#0f172a]"
            >
                <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
                Live
            </button>

            <button
                type="button"
                className="flex h-8 items-center gap-2 rounded-xl border border-[#dbe3ef] bg-white px-3 text-[12px] font-semibold text-[#0f172a]"
            >
                <Clock3 className="h-4 w-4 text-[#475569]" />
                View latest
            </button>

            <button
                type="button"
                className="flex h-8 items-center gap-2 rounded-xl border border-[#dbe3ef] bg-white px-3 text-[12px] font-semibold text-[#0f172a]"
            >
                1x
                <ChevronDown className="h-4 w-4 text-[#64748b]" />
            </button>

            <button
                type="button"
                className="flex h-8 items-center gap-2 rounded-xl border border-[#dbe3ef] bg-white px-3 text-[12px] font-semibold text-[#0f172a]"
            >
                <Download className="h-4 w-4 text-[#475569]" />
                Export timeline
            </button>
        </div>
    );
}

function getPriorityTone(priority: OpsIntakePriority) {
    return {
        critical: {
            icon: "bg-[#ef4444] text-white",
            badge: "bg-[#fee2e2] text-[#ef4444]",
        },
        high: {
            icon: "bg-[#f97316] text-white",
            badge: "bg-[#ffedd5] text-[#f97316]",
        },
        medium: {
            icon: "bg-[#22c55e] text-white",
            badge: "bg-[#dcfce7] text-[#16a34a]",
        },
        low: {
            icon: "bg-[#7c3aed] text-white",
            badge: "bg-[#ede9fe] text-[#7c3aed]",
        },
    }[priority];
}

function getEventTone(
    kind: OpsReplayEventKind,
    actorType: OpsReplayActorType,
) {
    if (kind === "message_received" || kind === "followup_sent") {
        return {
            icon: "bg-[#dcfce7] text-[#16a34a]",
            badge: "bg-[#dcfce7] text-[#16a34a]",
        };
    }

    if (actorType === "ai") {
        return {
            icon: "bg-[#ede9fe] text-[#7c3aed]",
            badge: "bg-[#ede9fe] text-[#7c3aed]",
        };
    }

    if (actorType === "rules") {
        return {
            icon: "bg-[#ffedd5] text-[#f97316]",
            badge: "bg-[#ffedd5] text-[#f97316]",
        };
    }

    if (kind === "notification_sent") {
        return {
            icon: "bg-[#fef3c7] text-[#d97706]",
            badge: "bg-[#fef3c7] text-[#d97706]",
        };
    }

    if (kind === "owner_assigned" || kind === "task_opened") {
        return {
            icon: "bg-[#e0f2fe] text-[#0284c7]",
            badge: "bg-[#e0f2fe] text-[#0284c7]",
        };
    }

    return {
        icon: "bg-[#dbeafe] text-[#2563eb]",
        badge: "bg-[#dbeafe] text-[#2563eb]",
    };
}