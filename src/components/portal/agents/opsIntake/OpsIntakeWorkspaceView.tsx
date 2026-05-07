// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/OpsIntakeWorkspaceView.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Compact screenshot-faithful Ops Intake workspace shell.
//
// Responsibilities:
// - render tenant-aware Ops Intake workspace cockpit
// - fit initial load within first viewport before scrollbar appears
// - reuse existing SchedulerSearchBar
// - preserve WhatsApp Inbox integration
// - mount AI Review governance runtime
// - consume tenant-aware demo runtime from opsIntakeDemoData.ts
// - preserve additive-only architecture
//
// Non-responsibilities:
// - no backend integration
// - no Twilio execution
// - no Dify execution
// - no persistence
// - no scheduler mutation
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - ADD: mount AI Review governance runtime
// - ADD: connect extractionDrafts demo data
// - UPDATE: AI Review count aligned to demo drafts
// - KEEP: existing operational shell
//
// 2026-05-07
// - ADD: read tenant from URL search params
// - ADD: consume getOpsIntakeDemoDataByTenant()
// - ADD: tenant-aware WorkspaceTitleRow
// - ADD: tenant-aware ActiveIncident
// - ADD: tenant-aware TopOutletsRisk
// - KEEP: Home layout and visual design unchanged
// - KEEP: additive-only / backward-compatible demo runtime wiring
// - ADD: selectedActionId runtime state for Action Center
// - ADD: pass selectedActionId into buildOpsActionWorkspace()
// - ADD: wire Action Center queue selection callback
// ==============================================================================

"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  Bell,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Database,
  FileText,
  Gauge,
  Home,
  Inbox,
  MessageCircle,
  MoreHorizontal,
  RefreshCcw,
  Send,
  Settings,
  ShieldCheck,
  TrendingUp,
  Upload,
  Users,
  WalletCards,
  Zap,
} from "lucide-react";

import SchedulerSearchBar from "@/components/scheduler/ui/SchedulerSearchBar";

import { getOpsIntakeDemoDataByTenant } from "./demo/opsIntakeDemoData";
import { OpsReviewSection } from "./sections/OpsReviewSection";
import OpsWhatsAppInboxWorkspace from "./sections/OpsWhatsAppInboxWorkspace";
import { OpsProjectionSection } from "./sections/OpsProjectionSection";
import { OpsActionCenterSection } from "./sections/OpsActionCenterSection";

import { buildOpsActionWorkspace } from "./actionSelectors";


type OperationalTabKey =
  | "home"
  | "whatsapp"
  | "review"
  | "projections"
  | "actions"
  | "audit";

type OpsDemoRuntime = ReturnType<typeof getOpsIntakeDemoDataByTenant>;
type OpsDemoThread = OpsDemoRuntime["opsInboxThreads"][number];

const TABS: Array<{
  key: OperationalTabKey;
  label: string;
  count?: string;
  icon: ReactNode;
}> = [
    {
      key: "home",
      label: "Home",
      icon: <Home className="h-4 w-4" />,
    },
    {
      key: "whatsapp",
      label: "WhatsApp Inbox",
      count: "4",
      icon: <MessageCircle className="h-4 w-4" />,
    },
    {
      key: "review",
      label: "AI Review",
      count: "7",
      icon: <Bot className="h-4 w-4" />,
    },
    {
      key: "projections",
      label: "Projections",
      icon: <Gauge className="h-4 w-4" />,
    },
    {
      key: "actions",
      label: "Action Center",
      count: "2",
      icon: <Inbox className="h-4 w-4" />,
    },
    {
      key: "audit",
      label: "Audit & Replay",
      icon: <RefreshCcw className="h-4 w-4" />,
    },
  ];

export default function OpsIntakeWorkspaceView() {
  const [activeTab, setActiveTab] = useState<OperationalTabKey>("home");
  const [workerSearch, setWorkerSearch] = useState("");

  const [selectedActionId, setSelectedActionId] = useState<string | undefined>();

  const searchParams = useSearchParams();

  const tenantId = useMemo(() => {
    return searchParams.get("tenant") || "infinix";
  }, [searchParams]);

  const demoRuntime = useMemo(() => {
    return getOpsIntakeDemoDataByTenant(tenantId);
  }, [tenantId]);

  const activeIncidentThread =
    demoRuntime.opsInboxThreads[0] ?? undefined;

  return (
    <main className="h-[calc(100vh-48px)] w-full overflow-hidden bg-[#f8fafc] px-4 py-3 text-[#0f172a]">
      <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
        <WorkspaceTitleRow
          tenantId={tenantId}
          workerSearch={workerSearch}
          onWorkerSearchChange={setWorkerSearch}
        />

        <OperationalPulse />

        {activeIncidentThread ? (
          <ActiveIncident thread={activeIncidentThread} />
        ) : null}

        <WorkspaceTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        <div className="min-h-0 flex-1 overflow-hidden">
          {activeTab === "home" ? (
            <div className="h-full min-h-0 overflow-y-auto overflow-x-hidden pr-1 pb-3">
              <DashboardGrid threads={demoRuntime.opsInboxThreads} />
            </div>
          ) : (
            <WorkspaceContent
              activeTab={activeTab}
              extractionDrafts={demoRuntime.extractionDrafts}
              opsInboxThreads={demoRuntime.opsInboxThreads}
              selectedActionId={selectedActionId}
              onSelectAction={setSelectedActionId}
            />
          )}
        </div>
      </div>
    </main>
  );
}

function WorkspaceTitleRow({
  tenantId,
  workerSearch,
  onWorkerSearchChange,
}: {
  tenantId: string;
  workerSearch: string;
  onWorkerSearchChange: (value: string) => void;
}) {
  const tenantLabel = tenantId.trim()
    ? tenantId.trim().toUpperCase()
    : "DEMO";

  return (
    <section className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="truncate text-[24px] font-bold tracking-[-0.03em] text-[#0f172a]">
            {tenantLabel} Operations Workspace
          </h1>

          <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-semibold text-[#16a34a]">
            STAGING
          </span>
        </div>

        <p className="mt-0.5 text-xs font-medium text-[#64748b]">
          App: Ops Intake
          <span className="mx-1.5">·</span>
          Mode: Operational
          <span className="mx-1.5">·</span>
          UI: Workspace
        </p>
      </div>

      <div className="flex min-w-[280px] flex-1 justify-end">
        <SchedulerSearchBar
          value={workerSearch}
          onChange={onWorkerSearchChange}
          onReset={() => onWorkerSearchChange("")}
          placeholder="Search threads, workers, outlets..."
          wrapperClassName="min-w-[260px] max-w-[460px] flex-1"
          inputClassName="rounded-xl border-slate-200 bg-white text-slate-900 focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
        />
      </div>
    </section>
  );
}

function OperationalPulse() {
  return (
    <section className="rounded-xl border border-[#e2e8f0] bg-white p-3 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-semibold text-[#0f172a]">
            Operational Pulse
          </h2>

          <p className="text-xs font-medium text-[#64748b]">
            Overview for today
            <span className="mx-1.5">·</span>
            Updated 10:36 AM
            <span className="mx-1.5">·</span>
          </p>

          <RefreshCcw className="h-3.5 w-3.5 text-[#64748b]" />
        </div>

        <button
          type="button"
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#dbe3ef] bg-white px-3 text-xs font-semibold text-[#0f172a]"
        >
          <BarChart3 className="h-3.5 w-3.5" />
          View all metrics
        </button>
      </div>

      <div className="grid gap-3 xl:grid-cols-5">
        <PulseCard
          tone="red"
          icon={<Bell className="h-5 w-5" />}
          value="1"
          title="Critical"
          subtitle="Needs immediate action"
        />

        <PulseCard
          tone="orange"
          icon={<Clock3 className="h-5 w-5" />}
          value="4"
          title="Pending"
          subtitle="Awaiting review / action"
        />

        <PulseCard
          tone="blue"
          icon={<CheckCircle2 className="h-5 w-5" />}
          value="12"
          title="Reviewed"
          subtitle="Completed reviews"
        />

        <PulseCard
          tone="purple"
          icon={<TrendingUp className="h-5 w-5" />}
          value="2"
          title="Escalated"
          subtitle="Escalated issues"
        />

        <PulseCard
          tone="green"
          icon={<Gauge className="h-5 w-5" />}
          value="78%"
          title="AI Confidence"
          subtitle="Daily average"
        />
      </div>
    </section>
  );
}

function PulseCard({
  tone,
  icon,
  value,
  title,
  subtitle,
}: {
  tone: "red" | "orange" | "blue" | "purple" | "green";
  icon: ReactNode;
  value: string;
  title: string;
  subtitle: string;
}) {
  const toneClass = {
    red: "border-[#fecaca] bg-[#fff7f7]",
    orange: "border-[#fed7aa] bg-[#fffaf5]",
    blue: "border-[#dbeafe] bg-[#f8fbff]",
    purple: "border-[#e9d5ff] bg-[#fbf8ff]",
    green: "border-[#bbf7d0] bg-[#f6fff8]",
  }[tone];

  const iconClass = {
    red: "bg-[#fee2e2] text-[#ef4444]",
    orange: "bg-[#ffedd5] text-[#f97316]",
    blue: "bg-[#dbeafe] text-[#2563eb]",
    purple: "bg-[#ede9fe] text-[#7c3aed]",
    green: "bg-[#d1fae5] text-[#10b981]",
  }[tone];

  return (
    <div className={`rounded-xl border p-3 ${toneClass}`}>
      <div className="flex items-center gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}
        >
          {icon}
        </div>

        <div>
          <p className="text-[24px] font-semibold leading-none text-[#0f172a]">
            {value}
          </p>

          <p className="mt-1 text-xs font-semibold text-[#0f172a]">
            {title}
          </p>

          <p className="mt-0.5 text-[11px] font-medium text-[#64748b]">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}

function ActiveIncident({ thread }: { thread: OpsDemoThread }) {
  const owner =
    thread.messages.find((message) => message.side === "right")?.sender ??
    "Ops";

  return (
    <section className="rounded-xl border border-[#fca5a5] bg-[#fff9f9] p-4 shadow-sm">
      <div className="grid items-center gap-4 xl:grid-cols-[minmax(0,1fr)_120px_170px_130px_auto_auto]">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[#ef4444] text-white">
            <Bell className="h-6 w-6" />
          </div>

          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#ef4444]">
              Active Incident
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[22px] font-semibold tracking-[-0.03em] text-[#0f172a]">
                {thread.title}
              </h2>

              <span className="rounded-full bg-[#fee2e2] px-2 py-0.5 text-[10px] font-semibold text-[#ef4444]">
                {thread.statusLabel}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-[#334155]">
              <span className="rounded-md bg-[#fee2e2] px-2 py-0.5 text-[#b91c1c]">
                Review Required
              </span>

              <span>Outlet: {thread.outlet}</span>

              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                Impact: {thread.impact}
              </span>
            </div>
          </div>
        </div>

        <IncidentMeta label="Last message" value={thread.time} sub="4 min ago" />

        <IncidentMeta label="Thread ID" value={`#${thread.id}`} />

        <IncidentMeta label="Owner" value={owner} avatar />

        <button
          type="button"
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#ef1f1f] px-5 text-xs font-semibold text-white"
        >
          <ChevronRight className="h-4 w-4" />
          Open Thread
        </button>

        <div className="flex items-center gap-2">
          <ActionButton
            icon={<MessageCircle className="h-4 w-4 text-[#16a34a]" />}
            label="Send Follow-up"
          />

          <ActionButton icon={<Upload className="h-4 w-4" />} label="Escalate" />

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dbe3ef] bg-white text-[#0f172a]"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

function IncidentMeta({
  label,
  value,
  sub,
  avatar,
}: {
  label: string;
  value: string;
  sub?: string;
  avatar?: boolean;
}) {
  return (
    <div className="border-l border-[#e2e8f0] pl-4">
      <p className="text-[10px] font-medium text-[#64748b]">{label}</p>

      <div className="mt-1 flex items-center gap-2">
        {avatar ? (
          <div className="h-5 w-5 rounded-full bg-gradient-to-br from-[#fed7aa] to-[#f97316]" />
        ) : null}

        <p className="text-xs font-semibold text-[#0f172a]">{value}</p>
      </div>

      {sub ? (
        <p className="mt-0.5 text-[10px] font-medium text-[#64748b]">
          {sub}
        </p>
      ) : null}
    </div>
  );
}

function ActionButton({
  icon,
  label,
}: {
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      className="flex h-10 items-center gap-2 rounded-xl border border-[#dbe3ef] bg-white px-4 text-xs font-semibold text-[#0f172a]"
    >
      {icon}
      {label}
    </button>
  );
}

function WorkspaceTabs({
  activeTab,
  onTabChange,
}: {
  activeTab: OperationalTabKey;
  onTabChange: (tab: OperationalTabKey) => void;
}) {
  return (
    <section className="flex items-center justify-between rounded-xl border border-[#e2e8f0] bg-white px-3 shadow-sm">
      <div className="flex h-[52px] items-stretch gap-5">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => onTabChange(tab.key)}
            className={[
              "relative flex items-center gap-2 px-1 text-xs font-semibold transition",
              activeTab === tab.key
                ? "text-[#2563eb]"
                : "text-[#0f172a] hover:text-[#2563eb]",
            ].join(" ")}
          >
            {tab.icon}

            <span>{tab.label}</span>

            {tab.count ? (
              <span
                className={[
                  "flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white",
                  tab.key === "actions" ? "bg-[#7c3aed]" : "bg-[#ef4444]",
                ].join(" ")}
              >
                {tab.count}
              </span>
            ) : null}

            {activeTab === tab.key ? (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#2563eb]" />
            ) : null}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="flex h-9 items-center gap-2 rounded-xl border border-[#dbe3ef] bg-white px-3 text-xs font-semibold text-[#0f172a]"
      >
        <Settings className="h-4 w-4" />
        Customize
      </button>
    </section>
  );
}

function WorkspaceContent({
  activeTab,
  extractionDrafts,
  opsInboxThreads,
  selectedActionId,
  onSelectAction,
}: {
  activeTab: OperationalTabKey;
  extractionDrafts: OpsDemoRuntime["extractionDrafts"];
  opsInboxThreads: OpsDemoRuntime["opsInboxThreads"];
  selectedActionId?: string;
  onSelectAction?: (actionId: string) => void;
}) {
  const actionWorkspace = buildOpsActionWorkspace({
    drafts: extractionDrafts,
    threads: opsInboxThreads,
    selectedActionId,
  });
  if (activeTab === "whatsapp") {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <OpsWhatsAppInboxWorkspace threads={opsInboxThreads} />
      </div>
    );
  }

  if (activeTab === "review") {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <OpsReviewSection drafts={extractionDrafts} />
      </div>
    );
  }

  if (activeTab === "projections") {
    return (
      <div className="h-full min-h-0 overflow-y-auto overflow-x-hidden pr-1 pb-3">
        <OpsProjectionSection drafts={extractionDrafts} />
      </div>
    );
  }

  if (activeTab === "actions") {
    return (
      <div className="h-full min-h-0 overflow-y-auto overflow-x-hidden pr-1 pb-3">
        <OpsActionCenterSection
          workspace={actionWorkspace}
          onSelectAction={onSelectAction}
        />
      </div>
    );
  }

  return (
    <section className="flex h-full min-h-0 items-center justify-center rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
      <div className="text-center">
        <p className="text-sm font-semibold text-[#0f172a]">
          {activeTab} workspace
        </p>

        <p className="mt-2 text-xs text-[#64748b]">
          Runtime module coming soon.
        </p>
      </div>
    </section>
  );
}

function DashboardGrid({ threads }: { threads: OpsDemoRuntime["opsInboxThreads"] }) {
  return (
    <div className="space-y-3">
      <section className="grid gap-3 xl:grid-cols-[1.32fr_0.84fr_0.76fr_0.9fr]">
        <OperationalTimeline />
        <ReviewQueues />
        <ProjectionImpact />
        <QuickActions />
      </section>

      <section className="grid gap-3 xl:grid-cols-[1fr_0.8fr_1.1fr]">
        <TopOutletsRisk threads={threads} />
        <UnreadMessages />
        <SystemStatus />
      </section>
    </div>
  );
}

function CardShell({
  title,
  action,
  children,
}: {
  title: string;
  action?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#0f172a]">{title}</h3>

        {action ? (
          <button type="button" className="text-xs font-semibold text-[#2563eb]">
            {action}
          </button>
        ) : null}
      </div>

      {children}
    </section>
  );
}

function OperationalTimeline() {
  return (
    <CardShell title="Operational Timeline" action="View all timeline →">
      <div className="space-y-4">
        <TimelineRow
          time="10:36 AM"
          tone="red"
          icon={<Bell className="h-3.5 w-3.5" />}
          title="No response escalated"
          subtitle="Alex Tan has not responded for 26h"
          badge="Critical"
          owner="Kasen"
        />

        <TimelineRow
          time="10:34 AM"
          tone="purple"
          icon={<FileText className="h-3.5 w-3.5" />}
          title="AI extraction completed"
          subtitle="Schedule change request captured"
          owner="AI Engine"
        />

        <TimelineRow
          time="10:32 AM"
          tone="orange"
          icon={<FileText className="h-3.5 w-3.5" />}
          title="Draft requires review"
          subtitle="Receipt claim from Cindy Lee"
          owner="Clara"
        />

        <TimelineRow
          time="10:30 AM"
          tone="green"
          icon={<CheckCircle2 className="h-3.5 w-3.5" />}
          title="Draft approved"
          subtitle="Overtime request approved"
          owner="Eugene"
        />
      </div>

      <WideButton label="View full timeline & audit trail" />
    </CardShell>
  );
}

function TimelineRow({
  time,
  tone,
  icon,
  title,
  subtitle,
  badge,
  owner,
}: {
  time: string;
  tone: "red" | "purple" | "orange" | "green";
  icon: ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
  owner: string;
}) {
  const color = {
    red: "bg-[#ef4444] text-white",
    purple: "bg-[#ede9fe] text-[#7c3aed]",
    orange: "bg-[#ffedd5] text-[#f97316]",
    green: "bg-[#dcfce7] text-[#16a34a]",
  }[tone];

  return (
    <div className="grid grid-cols-[68px_24px_1fr_64px] items-start gap-2">
      <span className="pt-0.5 text-[11px] font-medium text-[#334155]">
        {time}
      </span>

      <div
        className={`flex h-6 w-6 items-center justify-center rounded-full ${color}`}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate text-xs font-semibold text-[#0f172a]">
            {title}
          </p>

          {badge ? (
            <span className="rounded-full bg-[#fee2e2] px-1.5 py-0.5 text-[9px] font-semibold text-[#ef4444]">
              {badge}
            </span>
          ) : null}
        </div>

        <p className="mt-0.5 truncate text-[11px] font-medium text-[#64748b]">
          {subtitle}
        </p>
      </div>

      <div className="flex items-center justify-end gap-1.5">
        <SmallAvatar name={owner} />
      </div>
    </div>
  );
}

function ReviewQueues() {
  return (
    <CardShell title="Review Queues" action="View all →">
      <div className="space-y-3">
        <QueueRow
          icon={<FileText className="h-4 w-4" />}
          tone="purple"
          title="AI Review"
          subtitle="7 review drafts"
          value="7"
        />

        <QueueRow
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="orange"
          title="Human Approval"
          subtitle="1 critical · 2 high · 2 normal"
          value="5"
        />

        <QueueRow
          icon={<MessageCircle className="h-4 w-4" />}
          tone="blue"
          title="No Response"
          subtitle="6 over 24h · 8 over 12h"
          value="24"
        />

        <QueueRow
          icon={<Send className="h-4 w-4" />}
          tone="green"
          title="Follow-up Due"
          subtitle="2 overdue · 2 due today"
          value="5"
        />
      </div>

      <WideButton label="Go to all queues" />
    </CardShell>
  );
}

function QueueRow({
  icon,
  tone,
  title,
  subtitle,
  value,
}: {
  icon: ReactNode;
  tone: "purple" | "orange" | "blue" | "green";
  title: string;
  subtitle: string;
  value: string;
}) {
  const color = {
    purple: "bg-[#ede9fe] text-[#7c3aed]",
    orange: "bg-[#ffedd5] text-[#f97316]",
    blue: "bg-[#dbeafe] text-[#2563eb]",
    green: "bg-[#dcfce7] text-[#16a34a]",
  }[tone];

  return (
    <div className="grid grid-cols-[36px_1fr_24px] items-center gap-3 border-b border-[#e2e8f0] pb-3 last:border-b-0">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-lg ${color}`}
      >
        {icon}
      </div>

      <div>
        <p className="text-xs font-semibold text-[#0f172a]">{title}</p>

        <p className="mt-0.5 text-[11px] font-medium text-[#64748b]">
          {subtitle}
        </p>
      </div>

      <p className="text-lg font-semibold text-[#0f172a]">{value}</p>
    </div>
  );
}

function ProjectionImpact() {
  return (
    <CardShell title="Projection Impact" action="View details →">
      <div className="mb-3 flex gap-5 border-b border-[#e2e8f0]">
        {["Week", "Month", "MTD"].map((item, index) => (
          <button
            key={item}
            type="button"
            className={[
              "pb-2 text-xs font-semibold",
              index === 0
                ? "border-b-2 border-[#2563eb] text-[#2563eb]"
                : "text-[#64748b]",
            ].join(" ")}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <ProjectionRow
          icon={<Users className="h-4 w-4" />}
          tone="blue"
          title="Scheduler"
          subtitle="Affected shifts"
          value="23"
          trend="+112%"
        />

        <ProjectionRow
          icon={<FileText className="h-4 w-4" />}
          tone="green"
          title="Claims"
          subtitle="In progress"
          value="12"
          trend="+18%"
        />

        <ProjectionRow
          icon={<WalletCards className="h-4 w-4" />}
          tone="orange"
          title="Payroll"
          subtitle="To process"
          value="5"
          trend="+15%"
        />

        <ProjectionRow
          icon={<Clock3 className="h-4 w-4" />}
          tone="purple"
          title="Attendance"
          subtitle="Anomalies"
          value="2"
          trend="+12"
          danger
        />
      </div>

      <WideButton label="View full impact analysis" />
    </CardShell>
  );
}

function ProjectionRow({
  icon,
  tone,
  title,
  subtitle,
  value,
  trend,
  danger,
}: {
  icon: ReactNode;
  tone: "blue" | "green" | "orange" | "purple";
  title: string;
  subtitle: string;
  value: string;
  trend: string;
  danger?: boolean;
}) {
  const color = {
    blue: "bg-[#dbeafe] text-[#2563eb]",
    green: "bg-[#dcfce7] text-[#16a34a]",
    orange: "bg-[#ffedd5] text-[#f97316]",
    purple: "bg-[#ede9fe] text-[#7c3aed]",
  }[tone];

  return (
    <div className="grid grid-cols-[36px_1fr_auto] items-center gap-3">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-lg ${color}`}
      >
        {icon}
      </div>

      <div>
        <p className="text-xs font-semibold text-[#0f172a]">{title}</p>

        <p className="mt-0.5 text-[11px] font-medium text-[#64748b]">
          {subtitle}
        </p>
      </div>

      <div className="text-right">
        <p className="text-lg font-semibold text-[#0f172a]">{value}</p>

        <span
          className={[
            "rounded-full px-1.5 py-0.5 text-[9px] font-semibold",
            danger
              ? "bg-[#fee2e2] text-[#ef4444]"
              : "bg-[#dcfce7] text-[#16a34a]",
          ].join(" ")}
        >
          ↑ {trend}
        </span>
      </div>
    </div>
  );
}

function QuickActions() {
  return (
    <CardShell title="Quick Actions">
      <div className="space-y-2.5">
        <QuickActionRow
          icon={<MessageCircle className="h-4 w-4" />}
          tone="green"
          title="Send Follow-up WhatsApp"
          subtitle="Use templates or start new"
        />

        <QuickActionRow
          icon={<FileText className="h-4 w-4" />}
          tone="purple"
          title="Create Draft"
          subtitle="From conversation or template"
        />

        <QuickActionRow
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="orange"
          title="Validate Rules"
          subtitle="Check rules & compliance"
        />

        <QuickActionRow
          icon={<Upload className="h-4 w-4" />}
          tone="blue"
          title="Upload Receipt / File"
          subtitle="For claims or supporting docs"
        />

        <QuickActionRow
          icon={<RefreshCcw className="h-4 w-4" />}
          tone="purple"
          title="Audit Replay"
          subtitle="Replay thread & actions"
        />
      </div>

      <WideButton label="View all actions" />
    </CardShell>
  );
}

function QuickActionRow({
  icon,
  tone,
  title,
  subtitle,
}: {
  icon: ReactNode;
  tone: "green" | "purple" | "orange" | "blue";
  title: string;
  subtitle: string;
}) {
  const color = {
    green: "bg-[#dcfce7] text-[#16a34a]",
    purple: "bg-[#ede9fe] text-[#7c3aed]",
    orange: "bg-[#ffedd5] text-[#f97316]",
    blue: "bg-[#dbeafe] text-[#2563eb]",
  }[tone];

  return (
    <button
      type="button"
      className="grid w-full grid-cols-[36px_1fr_16px] items-center gap-3 rounded-xl border border-[#e2e8f0] bg-white p-2.5 text-left"
    >
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-lg ${color}`}
      >
        {icon}
      </span>

      <span>
        <span className="block text-xs font-semibold text-[#0f172a]">
          {title}
        </span>

        <span className="mt-0.5 block text-[11px] font-medium text-[#64748b]">
          {subtitle}
        </span>
      </span>

      <ChevronRight className="h-4 w-4 text-[#64748b]" />
    </button>
  );
}

function TopOutletsRisk({
  threads,
}: {
  threads: OpsDemoRuntime["opsInboxThreads"];
}) {
  type RiskOutletTone = "red" | "orange" | "yellow";

  const outlets = Array.from(
    new Map(
      threads.map((thread, index) => {
        const tone: RiskOutletTone =
          thread.riskLevel === "High"
            ? "red"
            : thread.riskLevel === "Medium"
              ? "orange"
              : "yellow";

        return [
          thread.outlet,
          {
            rank: String(index + 1),
            name: thread.outlet,
            issues: thread.impact,
            tone,
            badge: thread.riskLevel,
          },
        ];
      })
    ).values()
  ).slice(0, 3);

  return (
    <CardShell title="Top Outlets by Risk" action="View all →">
      <div className="grid gap-2 md:grid-cols-3">
        {outlets.map((outlet) => (
          <RiskOutlet
            key={outlet.name}
            rank={outlet.rank}
            name={outlet.name}
            issues={outlet.issues}
            tone={outlet.tone}
            badge={outlet.badge}
          />
        ))}
      </div>
    </CardShell>
  );
}

function RiskOutlet({
  rank,
  name,
  issues,
  tone,
  badge,
}: {
  rank: string;
  name: string;
  issues: string;
  tone: "red" | "orange" | "yellow";
  badge: string;
}) {
  const color = {
    red: "bg-[#ef4444] text-white",
    orange: "bg-[#f97316] text-white",
    yellow: "bg-[#eab308] text-[#0f172a]",
  }[tone];

  const badgeColor = {
    red: "bg-[#fee2e2] text-[#ef4444]",
    orange: "bg-[#ffedd5] text-[#f97316]",
    yellow: "bg-[#dbeafe] text-[#2563eb]",
  }[tone];

  return (
    <div className="rounded-xl border border-[#e2e8f0] p-3">
      <div className="flex items-center gap-2">
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-semibold ${color}`}
        >
          {rank}
        </span>

        <p className="text-xs font-semibold text-[#0f172a]">{name}</p>

        <span
          className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${badgeColor}`}
        >
          {badge}
        </span>
      </div>

      <p className="mt-2 pl-8 text-[11px] font-medium text-[#64748b]">
        {issues}
      </p>
    </div>
  );
}

function UnreadMessages() {
  return (
    <CardShell title="Unread Messages" action="Go to inbox →">
      <div className="flex items-center gap-4">
        <div className="flex -space-x-2">
          {["E", "K", "C", "B", "H"].map((name, index) => (
            <div
              key={name}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#fed7aa] to-[#f97316] text-xs font-semibold text-white"
            >
              {name}

              {index < 2 ? (
                <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#ef4444] text-[8px] font-semibold text-white">
                  {index + 1}
                </span>
              ) : null}
            </div>
          ))}

          <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#e2e8f0] text-xs font-semibold text-[#475569]">
            +6
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#64748b]">
            10 unread conversations
          </p>

          <p className="mt-0.5 text-xs font-medium text-[#64748b]">
            4 require response
          </p>
        </div>
      </div>
    </CardShell>
  );
}

function SystemStatus() {
  return (
    <CardShell title="System Status">
      <p className="-mt-1 mb-4 text-xs font-semibold text-[#16a34a]">
        All systems operational
      </p>

      <div className="grid gap-3 md:grid-cols-4">
        <StatusItem
          icon={<Bot className="h-5 w-5" />}
          title="Dify AI"
          status="Operational"
        />

        <StatusItem
          icon={<MessageCircle className="h-5 w-5" />}
          title="WhatsApp"
          status="Connected"
        />

        <StatusItem
          icon={<Database className="h-5 w-5" />}
          title="Database"
          status="Healthy"
        />

        <StatusItem
          icon={<Zap className="h-5 w-5" />}
          title="Gateway"
          status="Healthy"
        />
      </div>
    </CardShell>
  );
}

function StatusItem({
  icon,
  title,
  status,
}: {
  icon: ReactNode;
  title: string;
  status: string;
}) {
  return (
    <div className="flex items-center gap-2 border-r border-[#e2e8f0] last:border-r-0">
      <div className="relative text-[#334155]">
        {icon}

        <span className="absolute -bottom-1 -right-1 h-2 w-2 rounded-full bg-[#22c55e]" />
      </div>

      <div>
        <p className="text-xs font-semibold text-[#0f172a]">{title}</p>

        <p className="mt-0.5 text-[10px] font-semibold text-[#16a34a]">
          {status}
        </p>
      </div>
    </div>
  );
}

function WideButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="mt-4 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-white text-xs font-semibold text-[#0f172a]"
    >
      {label}
      <ChevronRight className="h-4 w-4" />
    </button>
  );
}

function SmallAvatar({ name }: { name: string }) {
  const initial = name.slice(0, 1).toUpperCase();

  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#fed7aa] to-[#f97316] text-[9px] font-semibold text-white">
      {initial}
    </span>
  );
}