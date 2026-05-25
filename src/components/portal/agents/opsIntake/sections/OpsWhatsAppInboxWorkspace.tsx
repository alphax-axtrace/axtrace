// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsWhatsAppInboxWorkspace.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Screenshot-faithful WhatsApp Inbox workspace.
//
// Responsibilities:
// - render lower WhatsApp Inbox workspace under persistent Ops context
// - preserve parent Operational Pulse / Active Incident / Tabs
// - render 3-column layout:
//   left: Threads
//   middle: WhatsApp Conversation
//   right: AI Detection Summary
// - support selected thread switching
// - update conversation and AI summary based on selected thread
// - use existing SchedulerSearchBar
// - consume demo data from demo/opsIntakeDemoData.ts
// - keep each column height aligned
// - keep Load more, follow-up composer, and Notes aligned near bottom
// - use internal panel scrolling instead of expanding whole page
//
// Non-responsibilities:
// - no backend integration
// - no Twilio execution
// - no Dify execution
// - no persistence
// - no scheduler mutation
// - no real WhatsApp send
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - FIX: remove accidental Home cockpit / workspace code from this section file
// - FIX: restore clean WhatsApp Inbox-only responsibility
// - FIX: align Load more, follow-up composer, and Notes at column bottom
// - FIX: use flex/min-h-0 layout for internal panel scrolling
// - KEEP: demo data imported from demo/opsIntakeDemoData.ts
// - KEEP: existing SchedulerSearchBar
// ==============================================================================

"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Clock3,
  Download,
  Flag,
  MessageCircle,
  MoreHorizontal,
  Paperclip,
  RefreshCcw,
  Save,
  Settings2,
  Smile,
  Sparkles,
  Star,
  Tag,
  Upload,
  UserRound,
} from "lucide-react";

import SchedulerSearchBar from "@/components/scheduler/ui/SchedulerSearchBar";

import {
  opsInboxFilters,
  opsInboxThreads,
  type OpsChatMessage,
  type OpsInboxThread,
  type OpsThreadStatus,
} from "../demo/opsIntakeDemoData";

export default function OpsWhatsAppInboxWorkspace({
  threads = opsInboxThreads,
}: {
  threads?: OpsInboxThread[];
}) {
  const [selectedThreadId, setSelectedThreadId] = useState(
    threads[0]?.id ?? "",
  );
  const [threadSearch, setThreadSearch] = useState("");

  const selectedThread = useMemo(() => {
    return (
      threads.find((thread) => thread.id === selectedThreadId) ??
      threads[0]
    );
  }, [threads, selectedThreadId]);

  const filteredThreads = useMemo(() => {
    const query = threadSearch.trim().toLowerCase();

    if (!query) return threads;

    return threads.filter((thread) =>
      [
        thread.title,
        thread.subtitle,
        thread.outlet,
        thread.statusLabel,
        thread.intent,
        thread.worker,
        ...thread.tags,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [threads, selectedThreadId]);

  if (!selectedThread) {
    return (
      <section className="rounded-xl border border-[#e2e8f0] bg-white p-5 text-sm font-medium text-[#64748b] shadow-sm">
        No WhatsApp inbox demo data available.
      </section>
    );
  }

  return (
    <section className="grid h-full min-h-0 gap-3 xl:grid-cols-[0.78fr_1fr_0.66fr]">
      <ThreadsPanel
        threads={filteredThreads}
        selectedThreadId={selectedThread.id}
        searchValue={threadSearch}
        onSearchChange={setThreadSearch}
        onSelectThread={setSelectedThreadId}
      />

      <ConversationPanel thread={selectedThread} />

      <AiSummaryPanel thread={selectedThread} />
    </section>
  );
}

function ThreadsPanel({
  threads,
  selectedThreadId,
  searchValue,
  onSearchChange,
  onSelectThread,
}: {
  threads: OpsInboxThread[];
  selectedThreadId: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSelectThread: (id: string) => void;
}) {
  return (
    <section className="flex h-full min-h-0 flex-col rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
      <div className="mb-3 flex shrink-0 items-center justify-between">
        <h2 className="text-base font-semibold text-[#0f172a]">Threads</h2>

        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dbe3ef] bg-white text-[#334155]"
        >
          <Settings2 className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-3 flex shrink-0 flex-wrap gap-2">
        {opsInboxFilters.map((filter) => (
          <button
            key={filter.label}
            type="button"
            className={[
              "rounded-lg border px-3 py-1.5 text-xs font-semibold",
              filter.active
                ? "border-[#2563eb] bg-[#2563eb] text-white"
                : "border-[#dbe3ef] bg-white text-[#334155]",
            ].join(" ")}
          >
            {filter.label}{" "}
            <span className={filter.active ? "text-white" : "text-[#ef4444]"}>
              ({filter.value})
            </span>
          </button>
        ))}
      </div>

      <div className="mb-3 shrink-0">
        <SchedulerSearchBar
          value={searchValue}
          onChange={onSearchChange}
          onReset={() => onSearchChange("")}
          placeholder="Search threads..."
          wrapperClassName="w-full"
          inputClassName="h-10 rounded-xl border-slate-200 bg-white text-xs text-slate-900 focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {threads.length > 0 ? (
          threads.map((thread) => (
            <ThreadRow
              key={thread.id}
              thread={thread}
              active={thread.id === selectedThreadId}
              onClick={() => onSelectThread(thread.id)}
            />
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-[#dbe3ef] bg-[#f8fafc] p-4 text-xs font-medium text-[#64748b]">
            No matching threads found.
          </div>
        )}
      </div>

      <button
        type="button"
        className="mt-3 flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#e2e8f0] bg-white text-xs font-semibold text-[#0f172a]"
      >
        Load more
        <ChevronDown className="h-4 w-4" />
      </button>
    </section>
  );
}

function ThreadRow({
  thread,
  active,
  onClick,
}: {
  thread: OpsInboxThread;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "w-full rounded-xl border p-3 text-left transition",
        active
          ? "border-[#fca5a5] bg-[#fff1f2]"
          : "border-transparent bg-white hover:border-[#e2e8f0] hover:bg-[#f8fafc]",
      ].join(" ")}
    >
      <div className="grid grid-cols-[34px_1fr_auto] gap-3">
        <StatusIcon status={thread.status} />

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#0f172a]">
            {thread.title}
          </p>
          <p className="mt-0.5 truncate text-xs font-medium text-[#64748b]">
            {thread.subtitle}
          </p>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {thread.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-medium text-[#334155]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs font-medium text-[#64748b]">{thread.time}</p>
          <StatusBadge status={thread.status} label={thread.statusLabel} />
        </div>
      </div>
    </button>
  );
}

function ConversationPanel({ thread }: { thread: OpsInboxThread }) {
  return (
    <section className="flex h-full min-h-0 flex-col rounded-xl border border-[#e2e8f0] bg-white shadow-sm">
      <div className="flex shrink-0 items-start justify-between border-b border-[#e2e8f0] px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-[#0f172a]">
              {thread.title}
            </h2>
            <StatusBadge status={thread.status} label={thread.statusLabel} />
          </div>

          <p className="mt-1 text-sm font-medium text-[#64748b]">
            Thread ID: #{thread.id}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <HeaderIcon icon={<Download className="h-4 w-4" />} />
          <HeaderIcon icon={<Star className="h-4 w-4" />} />
          <HeaderIcon icon={<Tag className="h-4 w-4" />} />
          <HeaderIcon icon={<MoreHorizontal className="h-4 w-4" />} />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col px-5 py-4">
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#16a34a]" />
            <p className="text-sm font-semibold text-[#0f172a]">
              WhatsApp Conversation
            </p>
          </div>

          <button
            type="button"
            className="h-9 rounded-xl border border-[#dbe3ef] bg-white px-4 text-xs font-semibold text-[#0f172a]"
          >
            View full thread
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto border-b border-[#dcfce7] pb-4 pr-1">
          {thread.messages.map((message) => (
            <ChatBubble key={message.id} message={message} />
          ))}
        </div>

        <div className="mt-4 flex shrink-0 items-center justify-between rounded-xl border border-[#fed7aa] bg-[#fff7ed] px-4 py-3">
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-[#9a3412]" />
            <p className="text-xs font-semibold text-[#9a3412]">
              {thread.alertText}
            </p>
          </div>

          <p className="text-xs font-medium text-[#9a3412]">
            {thread.expectedReply}
          </p>
        </div>

        <div className="mt-4 flex h-12 shrink-0 items-center rounded-xl border border-[#dbe3ef] bg-white px-4">
          <input
            placeholder="Type follow-up message..."
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#0f172a] outline-none placeholder:text-[#94a3b8]"
          />

          <div className="flex items-center gap-3 text-[#64748b]">
            <Smile className="h-5 w-5" />
            <Paperclip className="h-5 w-5" />
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dcfce7] text-[#16a34a]"
            >
              <MessageCircle className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function AiSummaryPanel({ thread }: { thread: OpsInboxThread }) {
  return (
    <section className="flex h-full min-h-0 flex-col rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
      <div className="mb-5 flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#334155]" />
          <h2 className="text-base font-semibold text-[#0f172a]">
            AI Detection Summary
          </h2>
        </div>

        <RefreshCcw className="h-4 w-4 text-[#64748b]" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="space-y-3">
          <SummaryRow label="Intent" value={thread.intent} />
          <SummaryRow label="Worker" value={thread.worker} />
          <SummaryRow label="Outlet" value={thread.outlet} />
          <SummaryRow label="Shift" value={thread.shift} />
          <SummaryRow label="Impact" value={thread.impact} />

          <div className="grid grid-cols-[90px_1fr] items-center gap-4">
            <p className="text-sm font-medium text-[#64748b]">Risk Level</p>
            <RiskBadge riskLevel={thread.riskLevel} />
          </div>

          <div className="grid grid-cols-[90px_1fr] items-center gap-4">
            <p className="text-sm font-medium text-[#64748b]">Confidence</p>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-[#0f172a]">
                {thread.confidence}%
              </span>
              <div className="h-2 flex-1 rounded-full bg-[#e2e8f0]">
                <div
                  className="h-2 rounded-full bg-[#16a34a]"
                  style={{ width: `${thread.confidence}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-[#e2e8f0] pt-4">
          <h3 className="mb-3 text-sm font-semibold text-[#0f172a]">Tags</h3>

          <div className="flex flex-wrap gap-2">
            <TagPill label={thread.tags[0] ?? "Operation"} />
            <TagPill label={thread.tags[1] ?? "Review"} />
            <TagPill label={thread.riskLevel === "High" ? "Urgent" : "Normal"} />
          </div>
        </div>

        <div className="mt-6 border-t border-[#e2e8f0] pt-4">
          <h3 className="mb-3 text-sm font-semibold text-[#0f172a]">
            Quick Actions
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <SummaryAction
              icon={<Sparkles className="h-4 w-4" />}
              label="Extract AI"
            />
            <SummaryAction
              icon={<UserRound className="h-4 w-4" />}
              label="Assign Owner"
            />
            <SummaryAction
              icon={<Flag className="h-4 w-4" />}
              label="Mark Priority"
            />
            <SummaryAction
              icon={<ChevronRight className="h-4 w-4" />}
              label="Open in Review"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 shrink-0 border-t border-[#e2e8f0] pt-4">
        <h3 className="mb-3 text-sm font-semibold text-[#0f172a]">Notes</h3>

        <div className="grid grid-cols-[1fr_42px] gap-3">
          <input
            placeholder="Add internal note..."
            className="h-11 rounded-xl border border-[#dbe3ef] bg-white px-3 text-sm font-medium outline-none placeholder:text-[#94a3b8]"
          />

          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#dbe3ef] bg-white text-[#64748b]"
          >
            <Save className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[90px_1fr] gap-4">
      <p className="text-sm font-medium text-[#64748b]">{label}</p>
      <p className="text-sm font-semibold text-[#0f172a]">{value}</p>
    </div>
  );
}

function SummaryAction({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <button
      type="button"
      className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#dbe3ef] bg-white text-xs font-semibold text-[#334155]"
    >
      {icon}
      {label}
    </button>
  );
}

function TagPill({ label }: { label: string }) {
  return (
    <span className="rounded-md bg-[#ede9fe] px-3 py-1.5 text-xs font-semibold text-[#4f46e5]">
      {label}
    </span>
  );
}

function RiskBadge({ riskLevel }: { riskLevel: OpsInboxThread["riskLevel"] }) {
  const className =
    riskLevel === "High"
      ? "bg-[#fee2e2] text-[#ef4444]"
      : riskLevel === "Medium"
        ? "bg-[#ffedd5] text-[#f97316]"
        : "bg-[#dcfce7] text-[#16a34a]";

  return (
    <span
      className={`w-fit rounded-md px-2 py-0.5 text-xs font-semibold ${className}`}
    >
      {riskLevel}
    </span>
  );
}

function ChatBubble({ message }: { message: OpsChatMessage }) {
  const isRight = message.side === "right";

  return (
    <div className={isRight ? "flex justify-end" : "flex justify-start"}>
      <div
        className={[
          "max-w-[72%] rounded-xl border px-4 py-3",
          message.compact ? "max-w-[44%]" : "",
          isRight
            ? "border-[#bbf7d0] bg-[#ecfdf5]"
            : "border-[#e2e8f0] bg-[#f8fafc]",
        ].join(" ")}
      >
        <div className="mb-1 flex items-center gap-2">
          <p className="text-xs font-semibold text-[#0f172a]">
            {message.sender}
          </p>
          <p className="text-xs font-medium text-[#64748b]">{message.time}</p>
        </div>

        <p className="text-sm font-medium leading-5 text-[#334155]">
          {message.text}
        </p>

        {isRight ? (
          <p className="mt-1 text-right text-xs font-semibold text-[#16a34a]">
            ✓✓
          </p>
        ) : null}
      </div>
    </div>
  );
}

function HeaderIcon({ icon }: { icon: ReactNode }) {
  return (
    <button
      type="button"
      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dbe3ef] bg-white text-[#334155]"
    >
      {icon}
    </button>
  );
}

function StatusIcon({ status }: { status: OpsThreadStatus }) {
  const config = {
    critical: {
      icon: <Bell className="h-4 w-4" />,
      className: "bg-[#ef4444] text-white",
    },
    pending: {
      icon: <Clock3 className="h-4 w-4" />,
      className: "bg-[#f97316] text-white",
    },
    reviewed: {
      icon: <MessageCircle className="h-4 w-4" />,
      className: "bg-[#22c55e] text-white",
    },
    escalated: {
      icon: <ChevronRight className="h-4 w-4" />,
      className: "bg-[#7c3aed] text-white",
    },
  }[status];

  return (
    <span
      className={`flex h-8 w-8 items-center justify-center rounded-full ${config.className}`}
    >
      {config.icon}
    </span>
  );
}

function StatusBadge({
  status,
  label,
}: {
  status: OpsThreadStatus;
  label: string;
}) {
  const className = {
    critical: "bg-[#fee2e2] text-[#ef4444]",
    pending: "bg-[#ffedd5] text-[#f97316]",
    reviewed: "bg-[#dbeafe] text-[#2563eb]",
    escalated: "bg-[#ede9fe] text-[#7c3aed]",
  }[status];

  return (
    <span
      className={`mt-2 inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold ${className}`}
    >
      {label}
    </span>
  );
}