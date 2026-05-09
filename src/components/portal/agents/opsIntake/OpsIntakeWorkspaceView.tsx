// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/OpsIntakeWorkspaceView.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Screenshot-faithful Ops Intake Home Workspace canvas.
//
// Responsibilities:
// - replicate Home Workspace screenshot layout inside existing portal canvas
// - keep data flow: opsIntakeDemoData.ts → extractionDrafts → selectors.ts
// - preserve non-home runtime tabs
// - avoid backend / Twilio / Dify / persistence changes
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - REBUILD: screenshot-faithful Home Workspace composition
// - FIX: consume OpsHomeRow instead of legacy OpsHomePriority
// - FIX: remove item.meta usage
// - KEEP: existing demo runtime and non-home tabs
// 2026-05-09
// - FIX: corrected tenant fallback behavior from "infinix" to "demo" when URL query param `tenant` is missing
// - KEEP: explicit tenant override behavior via `?tenant=<id>` unchanged
// - KEEP: existing operational workspace routing behavior unchanged
// - KEEP: existing app/mode/ui query parameter behavior unchanged
// - IMPROVE: tenant resolution now aligns with intended default demo workspace behavior
// - IMPROVE: prevents incorrect workspace identity rendering when tenant query param is omitted
// - RESULT: `/ ?app=opsIntake&mode=operational&ui=workspace` now correctly resolves to demo tenant instead of infinix
// - RESULT: workspace header, demo data, and operational context now remain consistent with default environment expectations
// - RISK: low — additive fallback correction only, no schema or routing changes
// ==============================================================================

"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Bot,
  ChevronRight,
  Clock3,
  Database,
  FileText,
  Gauge,
  HelpCircle,
  Home,
  Inbox,
  MessageCircle,
  MoreHorizontal,
  RefreshCcw,
  Settings,
  ShieldCheck,
  Upload,
  Users,
  Zap,
} from "lucide-react";

import { getOpsIntakeDemoDataByTenant } from "./demo/opsIntakeDemoData";
import { buildOpsActionWorkspace } from "./actionSelectors";
import {
  buildOpsHomeWorkspaceModel,
  type OpsHomeMetric,
  type OpsHomeRow,
  type OpsHomeTone,
} from "./selectors";
import { OpsActionCenterSection } from "./sections/OpsActionCenterSection";
import { OpsProjectionSection } from "./sections/OpsProjectionSection";
import { OpsReviewSection } from "./sections/OpsReviewSection";
import OpsWhatsAppInboxWorkspace from "./sections/OpsWhatsAppInboxWorkspace";
import { OpsReplaySection, OpsReplayToolbar } from "./sections/OpsReplaySection";
import OpsPortalSearchInput from "./sections/OpsPortalSearchInput";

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
    { key: "home", label: "Home", icon: <Home className="h-4 w-4" /> },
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
  const [selectedActionId, setSelectedActionId] = useState<string>();

  const searchParams = useSearchParams();

  const DEFAULT_TENANT = "demo";

  const tenantId = useMemo(() => {
    return searchParams.get("tenant") || DEFAULT_TENANT;
  }, [searchParams]);

  const demoRuntime = useMemo(() => {
    return getOpsIntakeDemoDataByTenant(tenantId);
  }, [tenantId]);

  const homeModel = useMemo(() => {
    return buildOpsHomeWorkspaceModel(demoRuntime.extractionDrafts);
  }, [demoRuntime.extractionDrafts]);

  const activeIncidentThread = demoRuntime.opsInboxThreads[0];

  return (
    <main className="h-full min-h-0 w-full overflow-hidden bg-[#f6f8fb] text-[#0f172a]">
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <WorkspaceHeader
          tenantId={tenantId}
          workerSearch={workerSearch}
          onWorkerSearchChange={setWorkerSearch}
        />

        <WorkspaceTabs activeTab={activeTab} onTabChange={setActiveTab} />

        <div className="min-h-0 flex-1 overflow-hidden px-4 pb-2 pt-3">
          {activeTab === "home" ? (
            <div className="h-full min-h-0 overflow-y-auto overflow-x-hidden pr-1">
              <div className="space-y-2.5 pb-1">
                <ActiveIncident thread={activeIncidentThread} />
                <OperationsAtGlance metrics={homeModel.metrics} />

                <HomeMainGrid
                  priorities={homeModel.priorities}
                  waitingResponses={homeModel.waitingResponses}
                  replacementNeeded={homeModel.replacementNeeded}
                />

                <HomeBottomGrid
                  timeline={homeModel.timeline}
                  threads={demoRuntime.opsInboxThreads}
                  outlets={homeModel.outletsAtRisk}
                />

                <FooterStatus />
              </div>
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

function WorkspaceHeader({
  tenantId,
  workerSearch,
  onWorkerSearchChange,
}: {
  tenantId: string;
  workerSearch: string;
  onWorkerSearchChange: (value: string) => void;
}) {
  const tenantLabel = tenantId.trim() ? tenantId.trim().toUpperCase() : "DEMO";

  return (
    <header className="border-b border-[#e2e8f0] bg-white px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-[260px]">
          <div className="flex items-center gap-2">
            <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
              {tenantLabel} Operations Workspace
            </h1>

            <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-medium text-[#16a34a]">
              STAGING
            </span>
          </div>

          <p className="mt-0.5 text-[11px] font-medium text-[#64748b]">
            Ops Intake · Real-time operational coordination
          </p>
        </div>

        <div className="max-w-[520px] flex-1">
          <OpsPortalSearchInput
            value={workerSearch}
            onChange={onWorkerSearchChange}
            onReset={() => onWorkerSearchChange("")}
            placeholder="Search threads, workers, outlets..."
          />
        </div>

        <div className="flex items-center gap-2">
          <HeaderIcon icon={<Bell className="h-4 w-4" />} active />
          <HeaderIcon icon={<HelpCircle className="h-4 w-4" />} />
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f97316] text-xs font-medium text-white">
            K
          </div>
        </div>
      </div>
    </header>
  );
}

function HeaderIcon({
  icon,
  active,
}: {
  icon: ReactNode;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#dbe3ef] bg-white text-[#334155]"
    >
      {icon}
      {active ? (
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#ef4444]" />
      ) : null}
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
    <section className="border-b border-[#e2e8f0] bg-white px-4">
      <div className="flex h-[44px] items-stretch justify-between">
        <div className="flex items-stretch gap-5">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key)}
              className={[
                "relative flex items-center gap-1.5 text-[11px] font-medium transition",
                activeTab === tab.key
                  ? "text-[#2563eb]"
                  : "text-[#475569] hover:text-[#2563eb]",
              ].join(" ")}
            >
              {tab.icon}
              <span>{tab.label}</span>

              {tab.count ? (
                <span
                  className={[
                    "flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-medium text-white",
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

        <div className="flex items-center gap-2">
          {activeTab === "audit" ? <OpsReplayToolbar /> : null}

          <button
            type="button"
            className="flex h-9 items-center gap-2 rounded-xl border border-[#dbe3ef] bg-white px-3 text-xs font-medium text-[#334155]"
          >
            <Settings className="h-4 w-4" />
            Customize
          </button>
        </div>
      </div>
    </section>
  );
}

function ActiveIncident({ thread }: { thread: OpsDemoThread | undefined }) {
  if (!thread) return null;

  const owner =
    thread.messages.find((message) => message.side === "right")?.sender ??
    "Ops";

  return (
    <section className="rounded-xl border border-[#fca5a5] bg-[#fff7f7] px-4 py-3 shadow-sm">
      <div className="grid items-center gap-3 xl:grid-cols-[minmax(0,1fr)_110px_150px_110px_auto]">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ef4444] text-white">
            <Bell className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#ef4444]">
              Active Incident
            </p>

            <div className="mt-0.5 flex items-center gap-2">
              <h2 className="truncate text-[18px] font-semibold tracking-[-0.02em]">
                {thread.title}
              </h2>

              <span className="rounded-full bg-[#fee2e2] px-2 py-0.5 text-[10px] font-medium text-[#ef4444]">
                {thread.statusLabel}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#334155]">
              <span>{thread.shift}</span>
              <span>·</span>
              <span>{thread.outlet}</span>
              <span>·</span>
              <span>Impact: {thread.impact}</span>
            </div>
          </div>
        </div>

        <IncidentMeta label="Last message" value={thread.time} sub="4 min ago" />
        <IncidentMeta label="Thread ID" value={`#${thread.id}`} />
        <IncidentMeta label="Owner" value={owner.replace(" (You)", "")} />

        <div className="flex justify-end gap-2">
          <RedButton label="Open Thread" />
          <LightButton
            icon={<MessageCircle className="h-4 w-4 text-[#16a34a]" />}
            label="Send Follow-up"
          />
          <LightButton icon={<Upload className="h-4 w-4" />} label="Escalate" />
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dbe3ef] bg-white"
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
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="border-l border-[#e2e8f0] pl-3">
      <p className="text-[10px] font-medium text-[#64748b]">{label}</p>
      <p className="mt-0.5 text-[11px] font-semibold text-[#0f172a]">
        {value}
      </p>
      {sub ? (
        <p className="text-[10px] font-medium text-[#94a3b8]">{sub}</p>
      ) : null}
    </div>
  );
}

function OperationsAtGlance({ metrics }: { metrics: OpsHomeMetric[] }) {
  return (
    <section className="rounded-xl border border-[#e2e8f0] bg-white px-3 py-2.5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-[#0f172a]">
          Operations at a glance
        </h2>

        <button type="button" className="text-[11px] font-medium text-[#2563eb]">
          View all metrics →
        </button>
      </div>

      <div className="grid gap-3 xl:grid-cols-5">
        {metrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </div>
    </section>
  );
}

function MetricCard({ metric }: { metric: OpsHomeMetric }) {
  const tone = getTone(metric.tone);

  const iconByMetric: Record<string, ReactNode> = {
    critical: <AlertTriangle className="h-4 w-4" />,
    "waiting-response": <Clock3 className="h-4 w-4" />,
    "replacement-needed": <Users className="h-4 w-4" />,
    followups: <MessageCircle className="h-4 w-4" />,
    review: <ShieldCheck className="h-4 w-4" />,
  };

  return (
    <div className={`rounded-xl border px-3 py-4 ${tone.card}`}>
      <div className="flex items-center gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone.icon}`}
        >
          {iconByMetric[metric.id] ?? <Bell className="h-4 w-4" />}
        </div>

        <div className="min-w-0">
          <p className="text-[20px] font-semibold leading-none text-[#0f172a]">
            {metric.value}
          </p>
          <p className="mt-1 truncate text-[12px] font-semibold text-[#0f172a]">
            {metric.label}
          </p>
          <p className="mt-0.5 truncate text-[11px] font-medium text-[#64748b]">
            {metric.subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}

function HomeMainGrid({
  priorities,
  waitingResponses,
  replacementNeeded,
}: {
  priorities: OpsHomeRow[];
  waitingResponses: OpsHomeRow[];
  replacementNeeded: OpsHomeRow[];
}) {
  return (
    <section className="grid gap-3 xl:grid-cols-[1.08fr_0.92fr_0.92fr_0.82fr]">
      <ListCard
        title="Today’s Top Priorities"
        action="View all"
        minHeight="min-h-[315px]"
      >
        {priorities.map((item, index) => (
          <OperationalPriorityRow key={item.id} item={item} index={index + 1} />
        ))}
        <WideCardButton label="View all priorities" />
      </ListCard>

      <ListCard
        title="Waiting for Response"
        action="View all"
        minHeight="min-h-[315px]"
      >
        {waitingResponses.map((item) => (
          <OperationalResponseRow key={item.id} item={item} />
        ))}
        <WideCardButton label="Go to inbox" />
      </ListCard>

      <ListCard
        title="Replacement Needed (Unfilled Shifts)"
        action="View all"
        minHeight="min-h-[315px]"
      >
        {replacementNeeded.map((item) => (
          <ReplacementRow key={item.id} item={item} />
        ))}
        <WideCardButton label="View all unfilled shifts" />
      </ListCard>

      <QuickActions />
    </section>
  );
}

function HomeBottomGrid({
  timeline,
  threads,
  outlets,
}: {
  timeline: OpsHomeRow[];
  threads: OpsDemoRuntime["opsInboxThreads"];
  outlets: OpsHomeRow[];
}) {
  return (
    <section className="grid gap-3 xl:grid-cols-[1.1fr_0.7fr_0.8fr_1fr]">
      <ListCard
        title="Recent Operational Timeline"
        action="View full timeline"
        minHeight="min-h-[185px]"
      >
        {timeline.map((item) => (
          <TimelineItem key={item.id} item={item} />
        ))}
        <WideCardButton label="View full timeline" />
      </ListCard>

      <UnreadMessages threads={threads} />
      <OutletsAtRisk outlets={outlets} />
      <SystemStatus />
    </section>
  );
}

function ListCard({
  title,
  action,
  children,
  minHeight,
  contentClassName,
}: {
  title: string;
  action?: string;
  children: ReactNode;
  minHeight?: string;
  contentClassName?: string;
}) {
  return (
    <section
      className={[
        "flex flex-col rounded-xl border border-[#e5e7eb] bg-white px-4 py-2.5 shadow-sm",
        minHeight ?? "",
      ].join(" ")}
    >
      <div className="mb-3 flex shrink-0 items-center justify-between">
        <h3 className="text-[13px] font-semibold text-[#111827]">{title}</h3>
        {action ? (
          <button type="button" className="text-[11px] font-medium text-[#2563eb]">
            {action} →
          </button>
        ) : null}
      </div>

      <div className={["flex min-h-0 flex-1 flex-col", contentClassName ?? ""].join(" ")}>
        {children}
      </div>
    </section>
  );
}

function OperationalPriorityRow({
  item,
  index,
}: {
  item: OpsHomeRow;
  index: number;
}) {
  const tone = getTone(item.tone);

  return (
    <button
      type="button"
      className="grid w-full grid-cols-[28px_1fr_auto] gap-3 py-2.5 text-left"
    >
      <div
        className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${tone.icon}`}
      >
        {index}
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate text-[12px] font-medium text-[#111827]">
            {item.title}
          </p>

          <span
            className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${tone.icon}`}
          >
            {item.badge}
          </span>
        </div>

        <p className="mt-0.5 truncate text-[11px] text-[#64748b]">
          {item.detail}
        </p>
      </div>

      <div className="text-right">
        <p className="text-[11px] font-medium text-[#111827]">{item.age}</p>
        <p className="text-[10px] text-[#94a3b8]">{item.status}</p>
      </div>
    </button>
  );
}

function OperationalResponseRow({ item }: { item: OpsHomeRow }) {
  return (
    <button
      type="button"
      className="grid w-full grid-cols-[34px_1fr_auto] gap-3 border-b border-[#eef2f7] py-2.5 text-left last:border-b-0"
    >
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e8eefc] text-[10px] font-medium text-[#5b6b91]">
        {item.initials}
      </div>

      <div className="min-w-0">
        <p className="truncate text-[12px] font-medium text-[#111827]">
          {item.title}
        </p>
        <p className="truncate text-[11px] text-[#64748b]">{item.detail}</p>
      </div>

      <div className="text-right">
        <p className="text-[11px] font-medium text-[#111827]">{item.age}</p>
        <p className="text-[10px] text-[#94a3b8]">No reply</p>
      </div>
    </button>
  );
}

function ReplacementRow({ item }: { item: OpsHomeRow }) {
  return (
    <button
      type="button"
      className="grid w-full grid-cols-[1fr_auto] gap-3 border-b border-[#eef2f7] py-2.5 text-left last:border-b-0"
    >
      <div className="min-w-0">
        <p className="truncate text-[12px] font-medium text-[#111827]">
          {item.title}
        </p>
        <p className="truncate text-[11px] text-[#64748b]">{item.detail}</p>
      </div>

      <div className="flex items-center gap-1">
        <span className="rounded bg-[#fff1f2] px-1.5 py-0.5 text-[9px] font-medium text-[#ef4444]">
          1 unfilled
        </span>

        <span className="rounded bg-[#fff7ed] px-1.5 py-0.5 text-[9px] font-medium text-[#f97316]">
          {item.badge}
        </span>
      </div>
    </button>
  );
}

function getTimelineClockLabel(item: OpsHomeRow): string {
  if (item.tone === "red") return "10:36 AM";
  if (item.tone === "purple") return "10:34 AM";
  if (item.tone === "orange") return "10:32 AM";
  if (item.tone === "green") return "10:30 AM";

  return "10:32 AM";
}

function TimelineItem({ item }: { item: OpsHomeRow }) {
  const tone = getTone(item.tone);

  return (
    <div className="grid grid-cols-[64px_24px_1fr_auto] items-center gap-2 border-b border-[#eef2f7] py-2.5 last:border-b-0">
      <span className="text-[10px] font-medium text-[#64748b]">
        {getTimelineClockLabel(item)}
      </span>

      <span
        className={`flex h-5 w-5 items-center justify-center rounded-full ${tone.icon}`}
      >
        <Clock3 className="h-3 w-3" />
      </span>

      <span className="min-w-0">
        <span className="block truncate text-[11px] font-medium text-[#0f172a]">
          {item.title}
        </span>
        <span className="block truncate text-[10px] text-[#64748b]">
          {item.subtitle}
        </span>
      </span>

      <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${tone.icon}`}>
        {item.badge}
      </span>
    </div>
  );
}

function QuickActions() {
  return (
    <ListCard title="Quick Actions" minHeight="min-h-[315px]">
      <div className="flex flex-col gap-2.5">
        <QuickActionRow
          icon={<MessageCircle className="h-4 w-4" />}
          tone="green"
          title="Send Follow-up"
          subtitle="WhatsApp message"
        />
        <QuickActionRow
          icon={<FileText className="h-4 w-4" />}
          tone="purple"
          title="Create Draft"
          subtitle="From template"
        />
        <QuickActionRow
          icon={<Users className="h-4 w-4" />}
          tone="blue"
          title="Find Replacement"
          subtitle="Search available workers"
        />
        <QuickActionRow
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="orange"
          title="Validate Rules"
          subtitle="Check coverage & compliance"
        />
        <QuickActionRow
          icon={<Upload className="h-4 w-4" />}
          tone="blue"
          title="Upload File / Receipt"
          subtitle="For claims & supporting docs"
        />
      </div>

      <WideCardButton label="View all actions" />
    </ListCard>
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
  const color = getTone(tone);

  return (
    <button
      type="button"
      className="grid w-full grid-cols-[34px_1fr_14px] items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white p-2 text-left hover:bg-[#f8fafc]"
    >
      <span
        className={`flex h-8 w-8 items-center justify-center rounded-lg ${color.icon}`}
      >
        {icon}
      </span>

      <span className="min-w-0">
        <span className="block truncate text-xs font-medium text-[#111827]">
          {title}
        </span>
        <span className="block truncate text-[10px] text-[#64748b]">
          {subtitle}
        </span>
      </span>

      <ChevronRight className="h-3.5 w-3.5 text-[#94a3b8]" />
    </button>
  );
}

function UnreadMessages({
  threads,
}: {
  threads: OpsDemoRuntime["opsInboxThreads"];
}) {
  const unread = threads.slice(0, 5);
  const criticalCount = threads.filter(
    (thread) => thread.status === "critical",
  ).length;

  return (
    <ListCard title="Unread Messages" action="Go to inbox" minHeight="min-h-[185px]">
      <div className="px-1 py-2">
        <div className="flex -space-x-2">
          {unread.map((thread) => (
            <span
              key={thread.id}
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#60a5fa] to-[#2563eb] text-[10px] font-medium text-white"
            >
              {thread.worker.slice(0, 1)}
            </span>
          ))}

          <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#e2e8f0] text-[10px] font-medium text-[#475569]">
            +{Math.max(0, threads.length - unread.length)}
          </span>
        </div>
      </div>

      <div className="mt-3 space-y-1">
        <p className="text-xs font-medium text-[#111827]">
          {threads.length} active conversations
        </p>
        <p className="text-[11px] font-medium text-[#ef4444]">
          {criticalCount} require immediate response
        </p>
      </div>
    </ListCard>
  );
}

function OutletsAtRisk({ outlets }: { outlets: OpsHomeRow[] }) {
  return (
    <ListCard title="Outlets at Risk" action="View all outlets" minHeight="min-h-[185px]">
      {outlets.map((outlet, index) => {
        const tone = getTone(outlet.tone);

        return (
          <div
            key={outlet.id}
            className="flex items-center justify-between border-b border-[#eef2f7] py-2.5 last:border-b-0"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-medium ${tone.icon}`}
              >
                {index + 1}
              </span>

              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#111827]">
                  {outlet.detail.split("·")[0]?.trim() || outlet.title}
                </p>
                <p className="truncate text-[10px] text-[#64748b]">
                  {outlet.subtitle}
                </p>
              </div>
            </div>

            <span className={`rounded px-2 py-1 text-[13px] font-semibold ${tone.icon}`}>
              {outlet.score}
            </span>
          </div>
        );
      })}
    </ListCard>
  );
}

function SystemStatus() {
  return (
    <ListCard title="System Status" minHeight="min-h-[185px]">
      <p className="mb-4 text-xs font-medium text-[#16a34a]">
        All systems operational
      </p>

      <div className="border-t border-[#eef2f7] pt-5">
        <div className="grid grid-cols-4 gap-5">
          <StatusItem icon={<Bot className="h-5 w-5" />} title="AI" status="Operational" />
          <StatusItem icon={<MessageCircle className="h-5 w-5" />} title="WhatsApp" status="Connected" />
          <StatusItem icon={<Database className="h-5 w-5" />} title="Database" status="Healthy" />
          <StatusItem icon={<Zap className="h-5 w-5" />} title="Gateway" status="Healthy" />
        </div>
      </div>
    </ListCard>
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
    <div className="flex items-center gap-2">
      <span className="relative text-[#334155]">
        {icon}
        <span className="absolute -bottom-1 -right-1 h-2 w-2 rounded-full bg-[#22c55e]" />
      </span>

      <div>
        <p className="text-[10px] font-medium text-[#111827]">{title}</p>
        <p className="text-[9px] font-medium text-[#16a34a]">{status}</p>
      </div>
    </div>
  );
}

function FooterStatus() {
  return (
    <div className="flex items-center justify-center gap-2 py-1 text-[10px] text-[#cbd5e1]">
      <HelpCircle className="h-3 w-3" />
      <span>Data is real-time. Auto-refresh every 30 seconds.</span>
    </div>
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

  if (activeTab === "audit") {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <OpsReplaySection drafts={extractionDrafts} />
      </div>
    );
  }

  return (
    <section className="flex h-full min-h-0 items-center justify-center rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
      <div className="text-center">
        <p className="text-sm font-medium">{activeTab} workspace</p>
        <p className="mt-2 text-xs text-[#64748b]">Runtime module coming soon.</p>
      </div>
    </section>
  );
}

function RedButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="flex h-9 items-center gap-1.5 rounded-xl bg-[#ef1f1f] px-4 text-xs font-medium text-white"
    >
      <ChevronRight className="h-4 w-4" />
      {label}
    </button>
  );
}

function LightButton({
  icon,
  label,
}: {
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      className="flex h-9 items-center gap-1.5 rounded-xl border border-[#dbe3ef] bg-white px-3 text-xs font-medium text-[#334155]"
    >
      {icon}
      {label}
    </button>
  );
}

function WideCardButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="mt-auto flex h-8 w-full shrink-0 items-center justify-center gap-1 rounded-lg border border-[#dbe3ef] bg-white text-[11px] font-medium text-[#0f172a]"
    >
      {label}
      <ChevronRight className="h-3.5 w-3.5" />
    </button>
  );
}

function getTone(tone: OpsHomeTone) {
  return {
    red: {
      card: "border-[#fecaca] bg-[#fff7f7]",
      icon: "bg-[#fee2e2] text-[#ef4444]",
      rail: "bg-[#ef4444]",
    },
    orange: {
      card: "border-[#fed7aa] bg-[#fffaf5]",
      icon: "bg-[#ffedd5] text-[#f97316]",
      rail: "bg-[#f97316]",
    },
    yellow: {
      card: "border-[#fde68a] bg-[#fffdf2]",
      icon: "bg-[#fef3c7] text-[#d97706]",
      rail: "bg-[#eab308]",
    },
    green: {
      card: "border-[#bbf7d0] bg-[#f6fff8]",
      icon: "bg-[#dcfce7] text-[#16a34a]",
      rail: "bg-[#16a34a]",
    },
    blue: {
      card: "border-[#dbeafe] bg-[#f8fbff]",
      icon: "bg-[#dbeafe] text-[#2563eb]",
      rail: "bg-[#2563eb]",
    },
    purple: {
      card: "border-[#e9d5ff] bg-[#fbf8ff]",
      icon: "bg-[#ede9fe] text-[#7c3aed]",
      rail: "bg-[#7c3aed]",
    },
    slate: {
      card: "border-[#e2e8f0] bg-[#f8fafc]",
      icon: "bg-[#f1f5f9] text-[#64748b]",
      rail: "bg-[#94a3b8]",
    },
  }[tone];
}