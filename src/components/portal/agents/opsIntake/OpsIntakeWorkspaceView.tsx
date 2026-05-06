// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/OpsIntakeWorkspaceView.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Stateful Ops Intake operational workspace shell.
//
// Responsibilities:
// - render full-width Ops Intelligence workspace
// - place Quick Actions at the top as operational tabs
// - add Home tab for returning to homepage cockpit
// - when New WhatsApp is clicked, replace the homepage content area with
//   WhatsApp Inbox Workspace
// - preserve natural browser scroll
// - avoid h-screen / overflow-hidden clipping
// - avoid global CSS changes
//
// Non-responsibilities:
// - no backend integration
// - no Dify execution
// - no Twilio execution
// - no persistence
// - no scheduler mutation
// - no external state management
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - FIX: add Home tab
// - FIX: default active tab is Home
// - FIX: New WhatsApp replaces homepage content instead of appearing below it
// - ADD: HomeWorkspace to contain Welcome, Health, Queue KPI, and default cockpit
// - ADD: OpsWhatsAppInboxWorkspace integration
// - KEEP: additive-only UI change
// - KEEP: backward compatibility
// ==============================================================================

"use client";

import { useState, type ReactNode } from "react";
import {
  Bell,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileText,
  Gauge,
  Home,
  Info,
  MessageCircle,
  PhoneCall,
  Receipt,
  RefreshCcw,
  Send,
  ShieldAlert,
  Upload,
  UserCircle2,
  Users,
  WalletCards,
} from "lucide-react";

import OpsWhatsAppInboxWorkspace from "./sections/OpsWhatsAppInboxWorkspace";

type OperationalTabKey =
  | "home"
  | "whatsapp"
  | "drafts"
  | "reminder"
  | "conversations"
  | "receipts"
  | "validation"
  | "audit"
  | "aliases";

const OPERATIONAL_TABS: Array<{
  key: OperationalTabKey;
  label: string;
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
    icon: <MessageCircle className="h-4 w-4" />,
  },
  {
    key: "drafts",
    label: "Create Draft",
    icon: <FileText className="h-4 w-4" />,
  },
  {
    key: "reminder",
    label: "Send Reminder",
    icon: <Bell className="h-4 w-4" />,
  },
  {
    key: "conversations",
    label: "Conversations",
    icon: <PhoneCall className="h-4 w-4" />,
  },
  {
    key: "receipts",
    label: "Upload Receipt",
    icon: <Upload className="h-4 w-4" />,
  },
  {
    key: "validation",
    label: "Validate Rules",
    icon: <Gauge className="h-4 w-4" />,
  },
  {
    key: "audit",
    label: "Audit Replay",
    icon: <RefreshCcw className="h-4 w-4" />,
  },
  {
    key: "aliases",
    label: "Aliases",
    icon: <UserCircle2 className="h-4 w-4" />,
  },
];

export default function OpsIntakeWorkspaceView() {
  const [activeTab, setActiveTab] = useState<OperationalTabKey>("home");

  return (
    <main className="min-h-full w-full bg-[#f5f7fb] px-3 py-3 text-[#111827]">
      <div className="grid min-h-[calc(100vh-79px)] w-full grid-rows-[auto_minmax(0,1fr)] gap-3">
        <OperationalTabs activeTab={activeTab} onTabChange={setActiveTab} />
        <WorkspaceContent activeTab={activeTab} />
      </div>
    </main>
  );
}

function OperationalTabs({
  activeTab,
  onTabChange,
}: {
  activeTab: OperationalTabKey;
  onTabChange: (tab: OperationalTabKey) => void;
}) {
  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white px-3 py-2 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-[#111827]">Quick Actions</h2>

        <div className="flex flex-wrap gap-2">
          {OPERATIONAL_TABS.map((tab) => (
            <WorkspaceTab
              key={tab.key}
              active={activeTab === tab.key}
              icon={tab.icon}
              label={tab.label}
              onClick={() => onTabChange(tab.key)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkspaceTab({
  icon,
  label,
  active,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition",
        active
          ? "border-[#bfdbfe] bg-blue-50 text-[#2563eb]"
          : "border-[#e5e7eb] bg-[#fafafa] text-[#475569] hover:border-[#bfdbfe] hover:bg-white",
      ].join(" ")}
    >
      {icon}
      {label}
    </button>
  );
}

function WorkspaceContent({ activeTab }: { activeTab: OperationalTabKey }) {
  if (activeTab === "home") {
    return <HomeWorkspace />;
  }

  if (activeTab === "whatsapp") {
    return <OpsWhatsAppInboxWorkspace />;
  }

  if (activeTab === "drafts") {
    return <DraftsWorkspace />;
  }

  if (activeTab === "reminder") {
    return <ReminderWorkspace />;
  }

  if (activeTab === "conversations") {
    return <ConversationsWorkspace />;
  }

  if (activeTab === "receipts") {
    return <ReceiptsWorkspace />;
  }

  if (activeTab === "validation") {
    return <ValidationWorkspace />;
  }

  if (activeTab === "audit") {
    return <AuditWorkspace />;
  }

  if (activeTab === "aliases") {
    return <AliasesWorkspace />;
  }

  return <HomeWorkspace />;
}

function HomeWorkspace() {
  return (
    <div className="grid min-h-0 w-full grid-rows-[auto_auto_minmax(320px,1fr)] gap-3">
      <section className="grid gap-3 xl:grid-cols-[280px_1fr]">
        <WelcomeCard />
        <HealthPanel />
      </section>

      <section className="grid gap-3 xl:grid-cols-4">
        <QueueKpiCard
          icon={<FileText className="h-4 w-4 text-violet-500" />}
          iconBg="bg-violet-100"
          title="AI Review"
          value="8"
          subtitle="5 high · 2 medium · 1 low"
          cta="Review →"
        />
        <QueueKpiCard
          icon={<ShieldAlert className="h-4 w-4 text-orange-500" />}
          iconBg="bg-orange-100"
          title="Human Approval"
          value="5"
          subtitle="1 critical · 2 high · 2 normal"
          cta="Approve →"
        />
        <QueueKpiCard
          icon={<MessageCircle className="h-4 w-4 text-blue-500" />}
          iconBg="bg-blue-100"
          title="No Response"
          value="24"
          subtitle="6 over 24h · 8 over 12h"
          cta="View →"
        />
        <QueueKpiCard
          icon={<Send className="h-4 w-4 text-emerald-500" />}
          iconBg="bg-emerald-100"
          title="Follow-up"
          value="5"
          subtitle="2 overdue · 2 due today"
          cta="Open →"
        />
      </section>

      <DefaultCockpitWorkspace />
    </div>
  );
}

function DefaultCockpitWorkspace() {
  return (
    <section className="grid min-h-0 gap-3 xl:grid-cols-[1.1fr_1fr_0.95fr_0.8fr]">
      <Panel title="Operational Timeline" action="View all →">
        <div className="flex h-full flex-col justify-between">
          <div className="space-y-3">
            <TimelineItem
              time="10:36"
              icon={<MessageCircle className="h-3.5 w-3.5 text-emerald-500" />}
              title="No response escalated"
              badge="Critical"
              subtitle="Alex Tan has no response for 26h"
            />
            <TimelineItem
              time="10:34"
              icon={<FileText className="h-3.5 w-3.5 text-violet-500" />}
              title="AI extraction completed"
              subtitle="Schedule change request captured"
            />
            <TimelineItem
              time="10:32"
              icon={<Receipt className="h-3.5 w-3.5 text-orange-500" />}
              title="Draft requires review"
              subtitle="Receipt claim from Cindy Lee"
            />
            <TimelineItem
              time="10:30"
              icon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
              title="Draft approved"
              subtitle="Overtime request approved"
            />
          </div>

          <PanelFooter text="4 latest activities shown · 18 more in audit timeline" />
        </div>
      </Panel>

      <Panel title="Top Unprocessed Messages" action="Inbox →">
        <div className="flex h-full flex-col justify-between">
          <div className="space-y-3">
            <MessageRow
              name="Alex Tan"
              time="10:32"
              message="Tmr 9am-6pm @ Suntec #Sales"
              tag="Schedule"
              tagTone="violet"
            />
            <MessageRow
              name="Ben Lim"
              time="10:28"
              message="Need 2 pax tomorrow night"
              tag="Schedule"
              tagTone="violet"
            />
            <MessageRow
              name="Cindy Lee"
              time="10:20"
              message="Receipt for dinner $45.60"
              tag="Receipt"
              tagTone="red"
            />
            <MessageRow
              name="David Ng"
              time="10:15"
              message="OT 2hrs last night"
              tag="OT"
              tagTone="green"
            />
          </div>

          <PanelFooter text="WhatsApp intake pending classification" />
        </div>
      </Panel>

      <ProjectionPanel />
      <RiskPanel />
    </section>
  );
}

function DraftsWorkspace() {
  return (
    <section className="grid min-h-0 gap-3 xl:grid-cols-[1fr_1fr_1fr]">
      <Panel title="AI Draft Queue" action="Review all →">
        <div className="space-y-3">
          <DraftRow title="Schedule change request" confidence="92%" status="Ready" />
          <DraftRow title="Receipt claim extraction" confidence="84%" status="Review" />
          <DraftRow title="OT request summary" confidence="78%" status="Review" />
          <DraftRow title="Leave request draft" confidence="69%" status="Low confidence" />
        </div>
      </Panel>

      <Panel title="Draft Preview" action="Edit →">
        <div className="flex h-full flex-col justify-between">
          <div className="rounded-xl bg-[#f8fafc] p-3 text-xs leading-5 text-[#475569]">
            Worker requested schedule update for tomorrow shift. AI extracted
            outlet, date, time range, and role. Human review is recommended
            before sending confirmation.
          </div>

          <PanelFooter text="Preview only · no message sent" />
        </div>
      </Panel>

      <Panel title="Approval Risk" action="Rules →">
        <div className="space-y-3">
          <RiskListRow label="Low confidence extraction" value="1" tone="orange" />
          <RiskListRow label="Missing outlet mapping" value="2" tone="yellow" />
          <RiskListRow label="Ready to approve" value="5" tone="green" />
        </div>
      </Panel>
    </section>
  );
}

function ReminderWorkspace() {
  return (
    <section className="grid min-h-0 gap-3 xl:grid-cols-[1fr_1fr_1fr]">
      <Panel title="Reminder Targets" action="Send batch →">
        <div className="space-y-3">
          <MessageRow name="Alex Tan" time="26h" message="No response for tonight shift" tag="Critical" tagTone="red" />
          <MessageRow name="Ben Lim" time="14h" message="Pending schedule confirmation" tag="Pending" tagTone="violet" />
          <MessageRow name="David Ng" time="8h" message="Awaiting OT confirmation" tag="OT" tagTone="green" />
        </div>
      </Panel>

      <Panel title="Reminder Template" action="Edit →">
        <div className="rounded-xl bg-[#f8fafc] p-3 text-xs leading-5 text-[#475569]">
          Hi, please confirm your assigned shift. Reply 1 to accept or 2 to
          reject. If no response, supervisor will follow up.
        </div>
      </Panel>

      <Panel title="Reminder Safety" action="Check →">
        <div className="space-y-3">
          <RiskListRow label="Duplicate reminder blocked" value="0" tone="green" />
          <RiskListRow label="Overdue responses" value="6" tone="orange" />
          <RiskListRow label="Safe to send" value="18" tone="green" />
        </div>
      </Panel>
    </section>
  );
}

function ConversationsWorkspace() {
  return (
    <section className="grid min-h-0 gap-3 xl:grid-cols-[1fr_1.2fr_0.8fr]">
      <Panel title="Conversation Threads" action="Open all →">
        <div className="space-y-3">
          <MessageRow name="Alex Tan" time="10:32" message="Schedule confirmation thread" tag="Open" tagTone="violet" />
          <MessageRow name="Cindy Lee" time="10:20" message="Receipt claim thread" tag="Receipt" tagTone="red" />
          <MessageRow name="David Ng" time="10:15" message="OT request thread" tag="OT" tagTone="green" />
        </div>
      </Panel>

      <Panel title="Selected Conversation" action="Reply →">
        <div className="flex h-full flex-col justify-between">
          <div className="space-y-2 text-xs text-[#475569]">
            <div className="rounded-xl bg-[#f8fafc] p-3">Worker: Can I change tomorrow shift?</div>
            <div className="rounded-xl bg-blue-50 p-3 text-[#2563eb]">AI: Drafted schedule change request.</div>
            <div className="rounded-xl bg-[#f8fafc] p-3">Supervisor review required.</div>
          </div>

          <PanelFooter text="Conversation view is mock only" />
        </div>
      </Panel>

      <Panel title="Thread Signals" action="Analyze →">
        <div className="space-y-3">
          <RiskListRow label="Schedule intent" value="High" tone="green" />
          <RiskListRow label="Needs supervisor" value="Yes" tone="orange" />
          <RiskListRow label="Ready for draft" value="Yes" tone="green" />
        </div>
      </Panel>
    </section>
  );
}

function ReceiptsWorkspace() {
  return (
    <section className="grid min-h-0 gap-3 xl:grid-cols-[1fr_1fr_1fr]">
      <Panel title="Receipt Intake" action="Upload →">
        <div className="space-y-3">
          <DraftRow title="Dinner receipt" confidence="86%" status="Review" />
          <DraftRow title="Transport claim" confidence="91%" status="Ready" />
          <DraftRow title="Staff meal claim" confidence="74%" status="Review" />
        </div>
      </Panel>

      <Panel title="Extraction Preview" action="Edit →">
        <div className="rounded-xl bg-[#f8fafc] p-3 text-xs leading-5 text-[#475569]">
          Extracted amount: $45.60. Category: Meal. Worker: Cindy Lee. Missing:
          outlet confirmation.
        </div>
      </Panel>

      <Panel title="Claim Risks" action="Rules →">
        <div className="space-y-3">
          <RiskListRow label="Duplicate receipt" value="0" tone="green" />
          <RiskListRow label="Missing outlet" value="1" tone="orange" />
          <RiskListRow label="Ready for approval" value="2" tone="green" />
        </div>
      </Panel>
    </section>
  );
}

function ValidationWorkspace() {
  return (
    <section className="grid min-h-0 gap-3 xl:grid-cols-[1fr_1fr_1fr]">
      <Panel title="Rule Validation" action="Run →">
        <div className="space-y-3">
          <RiskListRow label="Missing worker mapping" value="2" tone="orange" />
          <RiskListRow label="Invalid outlet alias" value="1" tone="yellow" />
          <RiskListRow label="Safe records" value="42" tone="green" />
        </div>
      </Panel>

      <Panel title="Validation Detail" action="Export →">
        <div className="rounded-xl bg-[#f8fafc] p-3 text-xs leading-5 text-[#475569]">
          Validation checks run locally against mock data. Backend rules engine
          not connected yet.
        </div>
      </Panel>

      <Panel title="Operational Impact" action="Details →">
        <ProjectionRow
          icon={<Gauge className="h-3.5 w-3.5 text-fuchsia-500" />}
          iconBg="bg-fuchsia-100"
          title="Blocked Actions"
          subtitle="Need review"
          value="3"
          trend="P0"
          trendTone="red"
        />
      </Panel>
    </section>
  );
}

function AuditWorkspace() {
  return (
    <section className="grid min-h-0 gap-3 xl:grid-cols-[1fr_1fr_1fr]">
      <Panel title="Audit Timeline" action="Replay →">
        <div className="space-y-3">
          <TimelineItem time="10:36" icon={<RefreshCcw className="h-3.5 w-3.5 text-blue-500" />} title="No response escalated" subtitle="System generated event" />
          <TimelineItem time="10:34" icon={<FileText className="h-3.5 w-3.5 text-violet-500" />} title="Extraction completed" subtitle="AI draft created" />
          <TimelineItem time="10:30" icon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />} title="Draft approved" subtitle="Human approval event" />
        </div>
      </Panel>

      <Panel title="Replay Detail" action="Inspect →">
        <div className="rounded-xl bg-[#f8fafc] p-3 text-xs leading-5 text-[#475569]">
          Select an audit event to inspect source message, extracted fields,
          confidence, human action, and final output.
        </div>
      </Panel>

      <Panel title="Governance" action="Policy →">
        <div className="space-y-3">
          <RiskListRow label="Human approved" value="5" tone="green" />
          <RiskListRow label="AI-only blocked" value="3" tone="orange" />
          <RiskListRow label="Replay available" value="18" tone="green" />
        </div>
      </Panel>
    </section>
  );
}

function AliasesWorkspace() {
  return (
    <section className="grid min-h-0 gap-3 xl:grid-cols-[1fr_1fr_1fr]">
      <Panel title="Alias Mappings" action="Manage →">
        <div className="space-y-3">
          <DraftRow title="Alex Tan → WORKER_ALEX_TAN" confidence="100%" status="Active" />
          <DraftRow title="Suntec → OUTLET_SUNTEC" confidence="100%" status="Active" />
          <DraftRow title="T3 → OUTLET_TERMINAL_3" confidence="88%" status="Review" />
        </div>
      </Panel>

      <Panel title="Unmapped Terms" action="Resolve →">
        <div className="space-y-3">
          <RiskListRow label="Unknown worker names" value="2" tone="orange" />
          <RiskListRow label="Unknown outlet aliases" value="1" tone="yellow" />
          <RiskListRow label="Safe mappings" value="36" tone="green" />
        </div>
      </Panel>

      <Panel title="Mapping Rules" action="Configure →">
        <div className="rounded-xl bg-[#f8fafc] p-3 text-xs leading-5 text-[#475569]">
          Alias rules should stay tenant-scoped. No cross-tenant alias learning
          should happen without explicit approval.
        </div>
      </Panel>
    </section>
  );
}

function WelcomeCard() {
  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white p-3 shadow-sm">
      <h1 className="text-xl font-bold leading-tight tracking-tight text-[#111827]">
        Good morning, MG! 👋
      </h1>

      <p className="mt-2 text-xs leading-5 text-[#475569]">
        Operational overview for today.
      </p>

      <div className="mt-3 flex items-center gap-2 text-xs text-[#64748b]">
        <span>Updated: 10:36 AM</span>
        <RefreshCcw className="h-3.5 w-3.5" />
      </div>
    </section>
  );
}

function HealthPanel() {
  return (
    <section className="rounded-xl border border-[#e5e7eb] bg-white p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-[#111827]">
            Operational Health
          </h2>
          <Info className="h-3.5 w-3.5 text-[#94a3b8]" />
        </div>

        <button className="text-xs font-semibold text-[#2563eb]">
          Metrics →
        </button>
      </div>

      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-5">
        <HealthMetric icon={<ShieldAlert className="h-4 w-4 text-red-500" />} value="1" title="Critical" subtitle="Immediate" />
        <HealthMetric icon={<CircleAlert className="h-4 w-4 text-orange-500" />} value="4" title="At Risk" subtitle="Watch" />
        <HealthMetric icon={<Clock3 className="h-4 w-4 text-yellow-500" />} value="12" title="Pending" subtitle="Review" />
        <HealthMetric icon={<MessageCircle className="h-4 w-4 text-blue-500" />} value="24" title="No Reply" subtitle="Waiting" />
        <HealthMetric icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />} value="78%" title="AI Conf." subtitle="Average" />
      </div>
    </section>
  );
}

function HealthMetric({
  icon,
  value,
  title,
  subtitle,
}: {
  icon: ReactNode;
  value: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="rounded-xl border border-[#e5e7eb] bg-[#fafafa] px-3 py-2.5">
      <div className="flex items-center gap-2">
        {icon}
        <p className="text-2xl font-bold leading-none tracking-tight text-[#020617]">
          {value}
        </p>
      </div>

      <p className="mt-1.5 text-xs font-bold text-[#111827]">{title}</p>
      <p className="text-[11px] text-[#64748b]">{subtitle}</p>
    </div>
  );
}

function QueueKpiCard({
  icon,
  iconBg,
  title,
  value,
  subtitle,
  cta,
}: {
  icon: ReactNode;
  iconBg: string;
  title: string;
  value: string;
  subtitle: string;
  cta: string;
}) {
  return (
    <article className="rounded-xl border border-[#e5e7eb] bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
            {icon}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#111827]">{title}</p>
            <p className="mt-1 truncate text-xs text-[#64748b]">{subtitle}</p>
          </div>
        </div>

        <p className="text-3xl font-bold leading-none text-[#020617]">
          {value}
        </p>
      </div>

      <button className="mt-2 text-xs font-semibold text-[#2563eb]">
        {cta}
      </button>
    </article>
  );
}

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-h-[320px] min-w-0 flex-col rounded-xl border border-[#e5e7eb] bg-white p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="truncate text-sm font-bold text-[#111827]">{title}</h2>
        <button className="shrink-0 text-xs font-semibold text-[#2563eb]">
          {action}
        </button>
      </div>

      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}

function TimelineItem({
  time,
  icon,
  title,
  subtitle,
  badge,
}: {
  time: string;
  icon: ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
}) {
  return (
    <div className="grid grid-cols-[42px_24px_1fr] gap-2">
      <div className="pt-1 text-[11px] font-medium text-[#64748b]">{time}</div>

      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f8fafc] ring-1 ring-[#e5e7eb]">
        {icon}
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate text-xs font-bold text-[#111827]">{title}</p>
          {badge ? (
            <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-bold text-red-600">
              {badge}
            </span>
          ) : null}
        </div>
        <p className="truncate text-[11px] leading-4 text-[#64748b]">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function MessageRow({
  name,
  time,
  message,
  tag,
  tagTone,
}: {
  name: string;
  time: string;
  message: string;
  tag: string;
  tagTone: "violet" | "red" | "green";
}) {
  return (
    <article className="flex items-start gap-2">
      <MessageCircle className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-bold text-[#111827]">{name}</p>
          <span className="shrink-0 text-[11px] font-medium text-[#64748b]">
            {time}
          </span>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="truncate text-xs text-[#475569]">{message}</p>
          <span
            className={[
              "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
              tagTone === "violet" ? "bg-violet-100 text-violet-600" : "",
              tagTone === "red" ? "bg-red-100 text-red-600" : "",
              tagTone === "green" ? "bg-emerald-100 text-emerald-600" : "",
            ].join(" ")}
          >
            {tag}
          </span>
        </div>
      </div>
    </article>
  );
}

function ProjectionPanel() {
  return (
    <Panel title="Projection Impact" action="Details →">
      <div className="mb-2 flex border-b border-[#e5e7eb] text-xs font-semibold text-[#64748b]">
        <button className="border-b-2 border-[#2563eb] px-3 pb-1 text-[#2563eb]">
          Week
        </button>
        <button className="px-3 pb-1">Month</button>
        <button className="px-3 pb-1">MTD</button>
      </div>

      <div className="flex h-[calc(100%-28px)] flex-col justify-between divide-y divide-[#e5e7eb]">
        <ProjectionRow icon={<Users className="h-3.5 w-3.5 text-blue-500" />} iconBg="bg-blue-100" title="Scheduler" subtitle="Affected" value="23" trend="↑12%" trendTone="green" />
        <ProjectionRow icon={<Receipt className="h-3.5 w-3.5 text-emerald-500" />} iconBg="bg-emerald-100" title="Claims" subtitle="In progress" value="12" trend="↑8%" trendTone="green" />
        <ProjectionRow icon={<WalletCards className="h-3.5 w-3.5 text-orange-500" />} iconBg="bg-orange-100" title="Payroll" subtitle="To process" value="5" trend="↑5%" trendTone="green" />
        <ProjectionRow icon={<CircleAlert className="h-3.5 w-3.5 text-violet-500" />} iconBg="bg-violet-100" title="Attendance" subtitle="Anomalies" value="2" trend="↑2" trendTone="red" />
      </div>
    </Panel>
  );
}

function ProjectionRow({
  icon,
  iconBg,
  title,
  subtitle,
  value,
  trend,
  trendTone,
}: {
  icon: ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  value: string;
  trend: string;
  trendTone: "green" | "red";
}) {
  return (
    <div className="grid grid-cols-[1fr_38px_48px] items-center gap-2 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-[#111827]">{title}</p>
          <p className="truncate text-[11px] text-[#64748b]">{subtitle}</p>
        </div>
      </div>

      <p className="text-right text-xl font-bold leading-none text-[#020617]">
        {value}
      </p>

      <div className="text-right">
        <span
          className={[
            "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
            trendTone === "green"
              ? "bg-emerald-100 text-emerald-600"
              : "bg-red-100 text-red-600",
          ].join(" ")}
        >
          {trend}
        </span>
      </div>
    </div>
  );
}

function RiskPanel() {
  return (
    <Panel title="Risk Radar" action="">
      <div className="flex h-full flex-col">
        <div className="flex flex-1 items-center justify-center">
          <div className="relative h-44 w-44 rounded-full border border-red-100 bg-red-50/20">
            <div className="absolute inset-5 rounded-full border border-orange-100" />
            <div className="absolute inset-10 rounded-full border border-yellow-100" />
            <div className="absolute inset-[60px] rounded-full border border-emerald-100" />
            <div className="absolute inset-0 rounded-full bg-gradient-to-b from-red-100/60 via-yellow-100/30 to-emerald-100/50" />

            <RiskDot className="left-[50%] top-[20%] bg-red-500" />
            <RiskDot className="left-[28%] top-[42%] bg-orange-500" />
            <RiskDot className="right-[21%] top-[38%] bg-orange-500" />
            <RiskDot className="left-[41%] top-[37%] bg-yellow-500" />
            <RiskDot className="left-[47%] top-[58%] bg-emerald-500" />
            <RiskDot className="right-[30%] bottom-[28%] bg-emerald-500" />
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px]">
          <RiskLegend color="bg-red-500" label="Critical 1" />
          <RiskLegend color="bg-orange-500" label="High 3" />
          <RiskLegend color="bg-yellow-500" label="Medium 5" />
          <RiskLegend color="bg-emerald-500" label="Low 10" />
        </div>
      </div>
    </Panel>
  );
}

function DraftRow({
  title,
  confidence,
  status,
}: {
  title: string;
  confidence: string;
  status: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f8fafc] px-3 py-2">
      <div className="min-w-0">
        <p className="truncate text-xs font-bold text-[#111827]">{title}</p>
        <p className="mt-0.5 text-[11px] text-[#64748b]">
          Confidence {confidence}
        </p>
      </div>
      <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#2563eb]">
        {status}
      </span>
    </div>
  );
}

function RiskListRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "green" | "orange" | "yellow" | "red";
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f8fafc] px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={[
            "h-2 w-2 shrink-0 rounded-full",
            tone === "green" ? "bg-emerald-500" : "",
            tone === "orange" ? "bg-orange-500" : "",
            tone === "yellow" ? "bg-yellow-500" : "",
            tone === "red" ? "bg-red-500" : "",
          ].join(" ")}
        />
        <p className="truncate text-xs font-semibold text-[#334155]">{label}</p>
      </div>
      <span className="shrink-0 text-xs font-bold text-[#111827]">{value}</span>
    </div>
  );
}

function PanelFooter({ text }: { text: string }) {
  return (
    <div className="mt-4 rounded-xl bg-[#f8fafc] px-3 py-2 text-xs text-[#64748b]">
      {text}
    </div>
  );
}

function RiskDot({ className }: { className: string }) {
  return (
    <span
      className={["absolute h-2.5 w-2.5 rounded-full shadow-sm", className].join(
        " ",
      )}
    />
  );
}

function RiskLegend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`h-2 w-2 shrink-0 rounded-full ${color}`} />
      <p className="truncate font-semibold text-[#334155]">{label}</p>
    </div>
  );
}