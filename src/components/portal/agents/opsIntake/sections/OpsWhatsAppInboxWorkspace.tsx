// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsWhatsAppInboxWorkspace.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// WhatsApp Inbox operational intake workspace.
//
// Responsibilities:
// - render WhatsApp Inbox tab content
// - show inbox queue, filters, selected message detail, AI context panel
// - support local selected message state
// - preserve mock-only frontend behavior
// - match operational intake console UX
//
// Non-responsibilities:
// - no backend integration
// - no Twilio send
// - no AI execution
// - no persistence
// - no scheduler mutation
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - ADD: WhatsApp Inbox workspace UI
// - ADD: secondary workspace tabs
// - ADD: inbox queue filters and status counters
// - ADD: selected message detail panel
// - ADD: media / attachments panel
// - ADD: raw message info panel
// - ADD: right-side AI context / metadata tabs
// - ADD: conversation history and quick actions
// - KEEP: mock/local UI only
// ==============================================================================

"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  FileText,
  Filter,
  Forward,
  MessageCircle,
  MoreHorizontal,
  Paperclip,
  Play,
  Search,
  Send,
  Upload,
  Users,
  CheckCheck,
} from "lucide-react";

type WhatsAppInboxStatus = "unprocessed" | "processing" | "resolved";

type WhatsAppInboxMessage = {
  id: string;
  messageId: string;
  phone: string;
  name: string;
  preview: string;
  content: string;
  time: string;
  date: string;
  status: WhatsAppInboxStatus;
  type: "Schedule" | "Receipt" | "OT" | "Leave" | "Swap" | "Photo";
};

const INBOX_MESSAGES: WhatsAppInboxMessage[] = [
  {
    id: "wa_001",
    messageId: "wa_01H9Z8BJQKXO8GQ257M1A283C4D5E",
    phone: "+65 9001 2345",
    name: "Alex Tan",
    preview: "Tmr 9am-6pm @ Suntec #Sales",
    content: "Tmr 9am-6pm @ Suntec #Sales",
    time: "10:32 AM",
    date: "16/05/2025",
    status: "unprocessed",
    type: "Schedule",
  },
  {
    id: "wa_002",
    messageId: "wa_01H9Z8BJQKXO8GQ257M1A283C4D5F",
    phone: "+65 8123 4567",
    name: "Ben Lim",
    preview: "McDonald T3 outlet need 2 pax tmr night",
    content: "McDonald T3 outlet need 2 pax tmr night",
    time: "10:28 AM",
    date: "16/05/2025",
    status: "unprocessed",
    type: "Schedule",
  },
  {
    id: "wa_003",
    messageId: "wa_01H9Z8BJQKXO8GQ257M1A283C4D5G",
    phone: "+65 9234 5678",
    name: "Cindy Lee",
    preview: "Receipt for dinner $45.60",
    content: "Receipt for dinner $45.60",
    time: "10:20 AM",
    date: "16/05/2025",
    status: "resolved",
    type: "Receipt",
  },
  {
    id: "wa_004",
    messageId: "wa_01H9Z8BJQKXO8GQ257M1A283C4D5H",
    phone: "+65 8333 2222",
    name: "David Ng",
    preview: "OT 2hrs last night",
    content: "OT 2hrs last night",
    time: "10:15 AM",
    date: "16/05/2025",
    status: "processing",
    type: "OT",
  },
  {
    id: "wa_005",
    messageId: "wa_01H9Z8BJQKXO8GQ257M1A283C4D5I",
    phone: "+65 9117 7788",
    name: "Eve Ho",
    preview: "Apply leave 15 July",
    content: "Apply leave 15 July",
    time: "09:58 AM",
    date: "16/05/2025",
    status: "resolved",
    type: "Leave",
  },
  {
    id: "wa_006",
    messageId: "wa_01H9Z8BJQKXO8GQ257M1A283C4D5J",
    phone: "+65 9456 1122",
    name: "Hafiz",
    preview: "Can swap shift on Sat?",
    content: "Can swap shift on Sat?",
    time: "09:45 AM",
    date: "16/05/2025",
    status: "unprocessed",
    type: "Swap",
  },
  {
    id: "wa_007",
    messageId: "wa_01H9Z8BJQKXO8GQ257M1A283C4D5K",
    phone: "+65 9876 5432",
    name: "Jason",
    preview: "[Photo]",
    content: "[Photo]",
    time: "09:30 AM",
    date: "16/05/2025",
    status: "resolved",
    type: "Photo",
  },
];

const WORKSPACE_TABS = [
  { key: "inbox", label: "WhatsApp Inbox", icon: MessageCircle },
  { key: "review", label: "AI Review", icon: FileText },
  { key: "projections", label: "Projections", icon: ClipboardList },
  { key: "actions", label: "Action Center", icon: Users },
  { key: "audit", label: "Audit & Replay", icon: Copy },
] as const;

type WorkspaceTabKey = (typeof WORKSPACE_TABS)[number]["key"];

type RightPanelTab = "context" | "metadata";

export default function OpsWhatsAppInboxWorkspace() {
  const [selectedMessageId, setSelectedMessageId] = useState<string>("wa_001");
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTabKey>("inbox");
  const [rightTab, setRightTab] = useState<RightPanelTab>("context");

  const selectedMessage = useMemo(() => {
    return (
      INBOX_MESSAGES.find((message) => message.id === selectedMessageId) ??
      INBOX_MESSAGES[0]
    );
  }, [selectedMessageId]);

  return (
    <section className="flex min-h-0 w-full flex-col rounded-xl border border-[#e5e7eb] bg-white shadow-sm">
      <div className="border-b border-[#e5e7eb] px-5">
        <div className="flex h-14 items-center gap-8">
          {WORKSPACE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = workspaceTab === tab.key;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setWorkspaceTab(tab.key)}
                className={[
                  "flex h-14 items-center gap-2 border-b-2 text-sm font-bold transition",
                  active
                    ? "border-[#2563eb] text-[#2563eb]"
                    : "border-transparent text-[#334155] hover:text-[#2563eb]",
                ].join(" ")}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 bg-white p-5">
        <div className="mb-5">
          <h1 className="text-xl font-bold text-[#111827]">WhatsApp Inbox</h1>
        </div>

        <div className="grid min-h-[calc(100vh-235px)] gap-4 xl:grid-cols-[400px_minmax(520px,1fr)_380px]">
          <InboxQueue
            selectedMessageId={selectedMessageId}
            onSelectMessage={setSelectedMessageId}
          />

          <MessageDetailPanel message={selectedMessage} />

          <RightContextPanel
            message={selectedMessage}
            activeTab={rightTab}
            onTabChange={setRightTab}
          />
        </div>
      </div>
    </section>
  );
}

function InboxQueue({
  selectedMessageId,
  onSelectMessage,
}: {
  selectedMessageId: string;
  onSelectMessage: (id: string) => void;
}) {
  return (
    <aside className="flex min-h-0 flex-col rounded-xl border border-[#e5e7eb] bg-white">
      <div className="border-b border-[#e5e7eb] p-4">
        <div className="mb-3 grid grid-cols-[1fr_42px] gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-[#e5e7eb] px-3 py-2">
            <Search className="h-4 w-4 text-[#64748b]" />
            <input
              className="w-full bg-transparent text-sm text-[#334155] outline-none placeholder:text-[#94a3b8]"
              placeholder="Search messages, sender, content..."
            />
          </div>

          <button className="flex items-center justify-center rounded-lg border border-[#e5e7eb] text-[#334155]">
            <Filter className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2">
          <FilterButton label="All Status" />
          <FilterButton label="All Types" />
          <FilterButton label="16/05/2025 - 16/05/2025" icon={<CalendarDays className="h-3.5 w-3.5" />} />
        </div>

        <div className="flex items-center gap-5 border-b border-[#e5e7eb] pb-3 text-sm font-bold">
          <button className="border-b-2 border-[#2563eb] pb-3 text-[#2563eb]">
            All <span className="font-bold">128</span>
          </button>
          <button className="pb-3 text-violet-600">Unprocessed 24</button>
          <button className="pb-3 text-orange-500">Processing 3</button>
          <button className="pb-3 text-emerald-600">Resolved 101</button>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2 text-xs font-semibold text-[#475569]">
          Sort: Newest
          <span className="text-[#64748b]">↕</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {INBOX_MESSAGES.map((message) => (
          <InboxMessageRow
            key={message.id}
            message={message}
            selected={selectedMessageId === message.id}
            onSelect={() => onSelectMessage(message.id)}
          />
        ))}
      </div>

      <div className="border-t border-[#e5e7eb] p-4 text-center">
        <button className="inline-flex items-center gap-2 text-sm font-bold text-[#2563eb]">
          Load more
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}

function FilterButton({ label, icon }: { label: string; icon?: React.ReactNode }) {
  return (
    <button className="flex items-center justify-between gap-2 rounded-lg border border-[#e5e7eb] px-3 py-2 text-xs font-bold text-[#334155]">
      <span className="truncate">{label}</span>
      {icon ?? <ChevronDown className="h-3.5 w-3.5" />}
    </button>
  );
}

function InboxMessageRow({
  message,
  selected,
  onSelect,
}: {
  message: WhatsAppInboxMessage;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        "w-full border-b border-[#e5e7eb] px-4 py-4 text-left transition",
        selected
          ? "border-l-2 border-l-[#2563eb] bg-blue-50 ring-1 ring-inset ring-[#93c5fd]"
          : "bg-white hover:bg-[#f8fafc]",
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-emerald-600">
          <MessageCircle className="h-6 w-6" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#111827]">
                {message.phone} <span className="font-bold">({message.name})</span>
              </p>
              <p className="mt-1 truncate text-sm text-[#475569]">
                {message.preview}
              </p>
            </div>

            <span className="shrink-0 text-xs text-[#64748b]">{message.time}</span>
          </div>

          <div className="mt-3">
            <StatusBadge status={message.status} />
          </div>
        </div>
      </div>
    </button>
  );
}

function MessageDetailPanel({ message }: { message: WhatsAppInboxMessage }) {
  return (
    <main className="flex min-h-0 flex-col rounded-xl border border-[#e5e7eb] bg-white">
      <div className="flex items-center justify-between border-b border-[#e5e7eb] px-5 py-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="rounded-lg bg-violet-100 px-3 py-1 text-sm font-bold text-violet-700">
            Unprocessed
          </span>

          <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[#334155]">
            <span className="truncate">Message ID: {message.messageId}</span>
            <Copy className="h-4 w-4 shrink-0 text-[#64748b]" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <IconButton icon={<ChevronLeft className="h-4 w-4" />} />
          <IconButton icon={<ChevronRight className="h-4 w-4" />} />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <MessageCircle className="mt-1 h-9 w-9 shrink-0 text-emerald-600" />

            <div>
              <p className="text-base font-bold text-[#111827]">
                {message.phone} <span>({message.name})</span>
              </p>
              <p className="mt-1 text-sm text-[#64748b]">To: AxTrace Ops</p>
            </div>
          </div>

          <div className="text-right text-sm text-[#64748b]">
            <p>{message.time}</p>
            <p className="mt-2">{message.date}</p>
          </div>
        </div>

        <div className="mb-6 max-w-[320px] rounded-xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-4">
          <p className="text-sm font-medium text-[#111827]">{message.content}</p>
          <p className="mt-3 text-right text-xs text-[#64748b]">10:32 AM</p>
        </div>

        <InfoCard
          title="Media / Attachments (0)"
          right={<IconButton icon={<Paperclip className="h-4 w-4" />} />}
        >
          <p className="text-sm text-[#64748b]">No media</p>
        </InfoCard>

        <InfoCard title="Raw Message Info">
          <div className="grid gap-x-14 gap-y-5 text-sm md:grid-cols-2">
            <MetadataRow label="Channel" value="WhatsApp" />
            <MetadataRow label="Received At" value="16/05/2025 10:32:11" />
            <MetadataRow label="From" value={message.phone} />
            <MetadataRow label="Captured At" value="16/05/2025 10:32:12" />
            <MetadataRow label="To" value="AxTrace Ops" />
            <MetadataRow label="Status" value="Unprocessed" badge />
            <MetadataRow label="Message Type" value="Text" />
            <MetadataRow label="Tenant" value="Acme Retail SG" />
            <MetadataRow label="Direction" value="Inbound" />
            <MetadataRow label="Source" value="Twilio WhatsApp" />
          </div>
        </InfoCard>
      </div>

      <div className="flex items-center gap-6 border-t border-[#e5e7eb] px-5 py-4">
        <button className="flex items-center gap-2 rounded-lg border border-[#2563eb] px-5 py-3 text-sm font-bold text-[#2563eb]">
          <Play className="h-4 w-4" />
          Mark as Processing
        </button>

        <button className="flex items-center gap-3 rounded-lg border border-[#e5e7eb] px-5 py-3 text-sm font-bold text-[#334155]">
          <MoreHorizontal className="h-4 w-4" />
          More Actions
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>
    </main>
  );
}

function RightContextPanel({
  message,
  activeTab,
  onTabChange,
}: {
  message: WhatsAppInboxMessage;
  activeTab: RightPanelTab;
  onTabChange: (tab: RightPanelTab) => void;
}) {
  return (
    <aside className="flex min-h-0 flex-col rounded-xl border border-[#e5e7eb] bg-white p-4">
      <div className="mb-5 grid grid-cols-2 border-b border-[#e5e7eb] text-sm font-bold">
        <button
          type="button"
          onClick={() => onTabChange("context")}
          className={[
            "border-b-2 pb-3",
            activeTab === "context"
              ? "border-[#2563eb] text-[#2563eb]"
              : "border-transparent text-[#334155]",
          ].join(" ")}
        >
          Context
        </button>
        <button
          type="button"
          onClick={() => onTabChange("metadata")}
          className={[
            "border-b-2 pb-3",
            activeTab === "metadata"
              ? "border-[#2563eb] text-[#2563eb]"
              : "border-transparent text-[#334155]",
          ].join(" ")}
        >
          Metadata
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {activeTab === "context" ? (
          <ContextView message={message} />
        ) : (
          <MetadataView message={message} />
        )}
      </div>
    </aside>
  );
}

function ContextView({ message }: { message: WhatsAppInboxMessage }) {
  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-[#e5e7eb] p-4">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111827]">
            AI Classification (Auto)
          </h2>
        </div>

        <div className="mb-5 grid grid-cols-[1fr_auto] items-center gap-4 text-sm">
          <p className="font-semibold text-[#64748b]">Predicted Type</p>
          <span className="rounded-lg bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">
            {message.type === "OT" ? "Overtime" : message.type}
          </span>

          <p className="font-semibold text-[#64748b]">Confidence</p>
          <p className="text-right text-sm font-bold text-[#2563eb]">78%</p>
        </div>

        <div className="mb-5">
          <p className="mb-3 text-sm font-bold text-[#64748b]">
            Detected Entities
          </p>

          <div className="flex flex-wrap gap-2">
            <EntityChip label="Date: 17/05/2025 (Tomorrow)" />
            <EntityChip label="Time: 9am-6pm" />
            <EntityChip label="Outlet: Suntec City" />
            <EntityChip label="Role: Sales" />
          </div>
        </div>

        <div>
          <p className="mb-3 text-sm font-bold text-[#64748b]">Keywords</p>

          <div className="flex flex-wrap gap-2">
            <KeywordChip label="tmr" />
            <KeywordChip label="9am-6pm" />
            <KeywordChip label="@ Suntec" />
            <KeywordChip label="#Sales" />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#e5e7eb] p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111827]">
            Conversation History (3)
          </h2>
          <button className="text-sm font-bold text-[#2563eb]">View all</button>
        </div>

        <div className="space-y-4">
          <HistoryRow
            date="16/05/2025 09:15 AM"
            sender={message.phone}
            text="OT 2hrs last night"
          />
          <HistoryRow
            date="15/05/2025 05:40 PM"
            sender="You"
            text="Ok noted, thanks!"
          />
          <HistoryRow
            date="15/05/2025 05:39 PM"
            sender={message.phone}
            text="Need OT tmr"
          />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-base font-bold text-[#111827]">
          Quick Actions
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <RightActionButton icon={<FileText className="h-4 w-4" />} label="Create Draft" />
          <RightActionButton icon={<MessageCircle className="h-4 w-4 text-emerald-600" />} label="Send Reply" />
          <RightActionButton icon={<Forward className="h-4 w-4" />} label="Forward" />
          <RightActionButton icon={<MoreHorizontal className="h-4 w-4" />} label="More Actions" />
        </div>
      </section>
    </div>
  );
}

function MetadataView({ message }: { message: WhatsAppInboxMessage }) {
  return (
    <section className="rounded-xl border border-[#e5e7eb] p-4">
      <h2 className="mb-4 text-base font-bold text-[#111827]">
        Message Metadata
      </h2>

      <div className="space-y-4 text-sm">
        <MetadataRow label="Message ID" value={message.messageId} />
        <MetadataRow label="Source" value="Twilio WhatsApp" />
        <MetadataRow label="Tenant" value="Acme Retail SG" />
        <MetadataRow label="Direction" value="Inbound" />
        <MetadataRow label="Captured By" value="AxTrace Ops Intake" />
        <MetadataRow label="Extraction Version" value="mock-v0.1" />
      </div>
    </section>
  );
}

function InfoCard({
  title,
  children,
  right,
}: {
  title: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <section className="mb-6 rounded-xl border border-[#e5e7eb] p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-[#111827]">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

function MetadataRow({
  label,
  value,
  badge,
}: {
  label: string;
  value: string;
  badge?: boolean;
}) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-4">
      <span className="font-semibold text-[#64748b]">{label}</span>
      {badge ? (
        <span className="w-fit rounded-lg bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-700">
          {value}
        </span>
      ) : (
        <span className="font-medium text-[#334155]">{value}</span>
      )}
    </div>
  );
}

function IconButton({ icon }: { icon: React.ReactNode }) {
  return (
    <button className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e7eb] bg-white text-[#334155] hover:bg-[#f8fafc]">
      {icon}
    </button>
  );
}

function StatusBadge({ status }: { status: WhatsAppInboxStatus }) {
  const className =
    status === "resolved"
      ? "bg-emerald-100 text-emerald-700"
      : status === "processing"
        ? "bg-orange-100 text-orange-700"
        : "bg-violet-100 text-violet-700";

  return (
    <span className={`rounded-lg px-2 py-1 text-xs font-bold ${className}`}>
      {status}
    </span>
  );
}

function EntityChip({ label }: { label: string }) {
  return (
    <span className="rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700">
      {label}
    </span>
  );
}

function KeywordChip({ label }: { label: string }) {
  return (
    <span className="rounded-lg bg-[#f1f5f9] px-3 py-1.5 text-xs font-bold text-[#475569]">
      {label}
    </span>
  );
}

function HistoryRow({
  date,
  sender,
  text,
}: {
  date: string;
  sender: string;
  text: string;
}) {
  return (
    <div className="grid grid-cols-[130px_1fr_18px] gap-3 text-sm">
      <span className="text-[#64748b]">{date}</span>

      <div className="min-w-0">
        <p className="truncate font-semibold text-[#475569]">{sender}</p>
        <p className="mt-1 truncate text-[#334155]">{text}</p>
      </div>

      <CheckCheck className="mt-5 h-4 w-4 text-emerald-500" />
    </div>
  );
}

function RightActionButton({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button className="flex items-center justify-center gap-2 rounded-lg border border-[#e5e7eb] px-4 py-3 text-sm font-bold text-[#334155] hover:bg-[#f8fafc]">
      {icon}
      {label}
    </button>
  );
}