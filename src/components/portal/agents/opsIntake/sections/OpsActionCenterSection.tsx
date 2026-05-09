// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsActionCenterSection.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Enterprise-polished Operational Coordination Cockpit.
//
// Responsibilities:
// - render Action Center as dense operational cockpit
// - consume OpsActionWorkspaceModel from actionSelectors.ts
// - preserve runtime-derived data flow
// - improve surface layering, visual hierarchy, queue focus, command emphasis,
//   and audit rail semantics
// - keep all execution passive / display-only for MVP
//
// Non-responsibilities:
// - no Twilio execution
// - no backend mutation
// - no persistence
// - no workflow execution
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - POLISH: add enterprise cockpit surface system
// - POLISH: strengthen main workspace dominance
// - POLISH: improve selected queue card focus state
// - POLISH: strengthen Take Action command hierarchy
// - POLISH: make timeline read as audit rail
// - KEEP: runtime-derived Action Workspace contract
// - ADD: clickable My Actions queue cards
// - ADD: onSelectAction callback for selected action switching
// - ADD: runtime selected card updates from parent workspace state
// ==============================================================================

import {
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Download,
  FileText,
  MessageCircle,
  MoreHorizontal,
  Phone,
  Save,
  Send,
  ShieldAlert,
  User,
  UserPlus,
} from "lucide-react";

import type {
  OpsActionQueueItem,
  OpsActionTimelineEntry,
  OpsActionWorkspaceModel,
  OpsIntakeActionStatus,
  OpsIntakePriority,
} from "../types";

interface OpsActionCenterSectionProps {
  workspace: OpsActionWorkspaceModel;
  onSelectAction?: (actionId: string) => void;
}

export function OpsActionCenterSection({
  workspace,
  onSelectAction,
}: OpsActionCenterSectionProps) {
  const selected = workspace.selected_action;

  if (!selected) {
    return (
      <section className="flex h-full min-h-0 items-center justify-center rounded-xl border border-slate-100 bg-white text-sm text-slate-500">
        No action selected.
      </section>
    );
  }

  return (
    <section className="flex h-full min-h-0 flex-col gap-2.5 overflow-hidden">
      <div className="grid min-h-0 flex-1 gap-2.5 overflow-hidden xl:grid-cols-[400px_minmax(0,1.25fr)_500px_300px]">
        <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-100 bg-[#fbfdff] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                My Actions
              </p>
            </div>

            <button
              type="button"
              disabled
              className="flex h-7 w-7 cursor-not-allowed items-center justify-center rounded-lg border border-slate-100 bg-white text-slate-400"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex gap-1.5 border-b border-slate-100 px-3.5 py-2.5">
            <FilterPill label={`All (${workspace.queue.length})`} active />
            <FilterPill
              label={`Overdue (${workspace.queue.filter((item) => item.due_label === "Overdue").length})`}
              danger
            />
            <FilterPill label="Due Today" />
          </div>

          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-2.5 py-2.5">
            {workspace.queue.map((item) => (
              <QueueCard
                key={item.id}
                item={item}
                onClick={() => onSelectAction?.(item.action_id)}
              />
            ))}
          </div>
        </aside>

        <main className="min-h-0 overflow-y-auto rounded-xl border border-slate-100 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.05),0_16px_40px_rgba(15,23,42,0.035)]">
          <div className="flex items-start justify-between border-b border-slate-100 bg-gradient-to-r from-white via-white to-slate-50/70 px-4 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-[17px] font-bold text-slate-950">
                  {selected.title}
                </h2>

                <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600">
                  Overdue
                </span>
              </div>

              <p className="mt-1 text-[11px] font-medium text-slate-500">
                Task ID: {selected.id} · Created by AI · 26h overdue
              </p>
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                disabled
                className="flex h-8 cursor-not-allowed items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-[11px] font-bold text-emerald-700 shadow-[0_1px_2px_rgba(16,185,129,0.12)]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Done
              </button>

              <button
                type="button"
                disabled
                className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-lg border border-slate-100 bg-white text-slate-500"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5 px-4 py-3">
            <Panel title="Task Overview">
              <div className="grid gap-x-8 gap-y-2.5 md:grid-cols-2">
                <MetaRow icon={<Bell />} label="Intent" value={selected.label} />
                <MetaRow
                  icon={<ShieldAlert />}
                  label="Priority"
                  value={selected.priority}
                  badgeTone={priorityTone(selected.priority)}
                />
                <MetaRow
                  icon={<User />}
                  label="Owner"
                  value={selected.owner ?? "Unassigned"}
                />
                <MetaRow
                  icon={<CalendarDays />}
                  label="Due"
                  value="May 13, 6:00 PM (26h overdue)"
                  danger
                />
                <MetaRow
                  icon={<MessageCircle />}
                  label="Channel"
                  value={selected.target_channel}
                />
                <MetaRow
                  icon={<Clock3 />}
                  label="Status"
                  value={selected.status}
                  badgeTone={statusTone(selected.status)}
                />
              </div>

              <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Impact
                </p>
                <p className="mt-1 text-[11px] font-semibold leading-5 text-slate-800">
                  {selected.description}
                </p>
              </div>
            </Panel>

            <Panel
              title="Thread Context"
              action={
                <button
                  type="button"
                  disabled
                  className="cursor-not-allowed text-[11px] font-bold text-blue-600"
                >
                  View thread →
                </button>
              }
            >
              <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <MessageCircle className="h-3.5 w-3.5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[11px] font-bold text-slate-900">
                        Last message
                      </p>
                      <p className="text-[10px] font-medium text-slate-400">
                        Yesterday 8:13 PM
                      </p>
                    </div>

                    <div className="mt-2 inline-block rounded-lg bg-slate-100 px-3 py-2 text-[11px] font-medium text-slate-700">
                      {workspace.thread_context?.last_message ??
                        "No thread message available."}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between rounded-lg border border-orange-200 bg-orange-50 px-3 py-2">
                <div className="flex items-center gap-2 text-[11px] font-bold text-orange-700">
                  <Clock3 className="h-3.5 w-3.5" />
                  No response for 26 hours
                </div>

                <p className="text-[10px] font-semibold text-orange-700">
                  {workspace.thread_context?.expected_reply ??
                    "Expected reply pending"}
                </p>
              </div>
            </Panel>

            <Panel title="AI Suggested Next Step">
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-white px-3.5 py-2.5">
                <p className="text-[11px] font-semibold text-emerald-950">
                  {workspace.suggested_action?.description ??
                    "Send follow-up message to confirm availability."}
                </p>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled
                    className="flex h-8 cursor-not-allowed items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 text-[11px] font-bold text-emerald-700 shadow-[0_1px_2px_rgba(16,185,129,0.12)]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Send Follow-up
                  </button>

                  <button
                    type="button"
                    disabled
                    className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-lg border border-emerald-200 bg-white text-emerald-700"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </Panel>
          </div>
        </main>

        <aside className="min-h-0 overflow-y-auto rounded-xl border border-slate-100 bg-[#fbfdff] p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="border-b border-slate-100 pb-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Task Actions
            </p>
          </div>

          <div className="mt-3">
            <div className="mb-2.5 flex gap-1.5">
              <FilterPill label="Recommended" active />
              <FilterPill label="All Actions" />
            </div>

            <div className="rounded-xl border border-slate-100 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="border-b border-slate-100 px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <MessageCircle className="h-3.5 w-3.5" />
                  </div>

                  <div>
                    <p className="text-[11px] font-bold text-slate-950">
                      Send Follow-up Message
                    </p>
                    <p className="text-[10px] font-medium text-slate-500">
                      Use AI suggested message or edit before sending
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-3 py-2.5">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Preview Message
                </p>

                <div className="rounded-lg bg-emerald-50 px-3 py-2.5 text-[11px] font-medium leading-5 text-slate-800">
                  {workspace.suggested_action?.recommended_message ??
                    "Please confirm your availability when possible."}

                  <div className="mt-2 text-right text-[10px] text-emerald-700">
                    10:36 AM ✓✓
                  </div>
                </div>

                <button
                  type="button"
                  disabled
                  className="mt-2.5 flex h-8 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-slate-100 bg-white text-[11px] font-bold text-slate-500"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Edit Message
                </button>

                <button
                  type="button"
                  disabled
                  className="mt-2.5 flex h-9 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-emerald-600 text-[11px] font-bold text-white opacity-90 shadow-[0_8px_18px_rgba(16,185,129,0.22)]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send via WhatsApp
                </button>
              </div>
            </div>

            <div className="mt-2.5 rounded-xl border border-slate-100 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <ActionRow icon={<Phone />} title="Call Worker" subtitle="Place a direct call" />
              <ActionRow icon={<ShieldAlert />} title="Escalate to Manager" subtitle="Escalate if no response" />
              <ActionRow icon={<UserPlus />} title="Reassign Task" subtitle="Assign to another team member" />
            </div>
          </div>
        </aside>

        <aside className="min-h-0 overflow-y-auto rounded-xl border border-slate-100 bg-[#fbfdff] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="border-b border-slate-100 px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Task Timeline
            </p>
            {/* <h3 className="mt-0.5 text-[15px] font-bold text-slate-950">
              Replay preview
            </h3> */}
          </div>

          <div className="space-y-3 px-3.5 py-3">
            <div className="relative space-y-3 before:absolute before:left-[11px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-blue-100">
              {workspace.timeline.map((item) => (
                <TimelineItem key={item.id} item={item} />
              ))}
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2.5 text-[11px] font-bold text-slate-950">
                Related Docs ({workspace.related_documents.length})
              </p>

              <div className="space-y-1.5">
                {workspace.related_documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-white px-2.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-red-500" />
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold text-slate-900">
                          {doc.title}
                        </p>
                        <p className="truncate text-[10px] text-slate-500">
                          {doc.subtitle}
                        </p>
                      </div>
                    </div>

                    <Download className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-bold text-slate-950">Notes</p>
              <div className="flex gap-1.5">
                <textarea
                  disabled
                  placeholder="Add internal note..."
                  className="h-11 flex-1 resize-none rounded-lg border border-slate-100 bg-white px-2.5 py-2 text-[11px] text-slate-400 outline-none"
                />
                <button
                  type="button"
                  disabled
                  className="flex h-11 w-11 cursor-not-allowed items-center justify-center rounded-lg border border-slate-100 bg-slate-50 text-slate-400"
                >
                  <Save className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <footer className="rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-2.5 text-[11px] font-medium text-slate-600">
        All actions are logged and auditable. System time: May 14, 2024 10:36 AM (SGT)
      </footer>
    </section>
  );
}

function FilterPill({
  label,
  active,
  danger,
}: {
  label: string;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <span
      className={[
        "rounded-full px-2.5 py-1 text-[10px] font-bold",
        active
          ? "bg-blue-600 text-white shadow-[0_1px_2px_rgba(37,99,235,0.22)]"
          : danger
            ? "bg-red-50 text-red-600"
            : "bg-slate-100 text-slate-600",
      ].join(" ")}
    >
      {label}
    </span>
  );
}

function QueueCard({
  item,
  onClick,
}: {
  item: OpsActionQueueItem;
  onClick?: () => void;
}) {
  return (
    <article
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick?.();
        }
      }}
      className={[
        "relative cursor-pointer rounded-xl border px-3 py-2.5 transition",
        item.selected
          ? "border-blue-300 bg-blue-50 shadow-[0_0_0_1px_rgba(59,130,246,0.12),0_8px_20px_rgba(59,130,246,0.08)]"
          : "border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50/70",
      ].join(" ")}
    >
      {item.selected ? (
        <span className="absolute bottom-2.5 left-0 top-2.5 w-1 rounded-r-full bg-red-500" />
      ) : null}

      <div className="flex items-start gap-2 pl-1">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <MessageCircle className="h-3.5 w-3.5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-[11px] font-bold text-slate-950">
              {item.title}
            </p>

            <MoreHorizontal className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </div>

          <p className="mt-1 line-clamp-1 text-[10px] leading-4 text-slate-500">
            {item.subtitle}
          </p>

          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <MiniBadge label={item.priority} tone={priorityTone(item.priority)} />
            <MiniBadge label={item.status} tone={statusTone(item.status)} />
            <MiniBadge
              label={item.due_label}
              tone={item.due_label === "Overdue" ? "red" : "amber"}
            />
          </div>

          <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-500">
            <span>{item.owner ?? "Unassigned"}</span>
            <span>{item.age_label}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

function Panel({
  title,
  action,
  children,
  flush,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  flush?: boolean;
}) {
  return (
    <section
      className={
        flush ? "" : "rounded-xl border border-slate-100 bg-white px-3.5 py-3"
      }
    >
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="text-[11px] font-semibold text-slate-950">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function MetaRow({
  icon,
  label,
  value,
  badgeTone,
  danger,
}: {
  icon: React.ReactElement;
  label: string;
  value: string;
  badgeTone?: "red" | "orange" | "amber" | "green" | "blue" | "slate";
  danger?: boolean;
}) {
  return (
    <div className="grid grid-cols-[16px_72px_1fr] items-center gap-2 text-[11px]">
      <span className="text-slate-500 [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>
      <span className="font-medium text-slate-500">{label}</span>
      {badgeTone ? (
        <MiniBadge label={value} tone={badgeTone} />
      ) : (
        <span
          className={[
            "font-semibold",
            danger ? "text-red-600" : "text-slate-900",
          ].join(" ")}
        >
          {value}
        </span>
      )}
    </div>
  );
}

function MiniBadge({
  label,
  tone,
}: {
  label: string;
  tone: "red" | "orange" | "amber" | "green" | "blue" | "slate";
}) {
  const styles = {
    red: "bg-red-100 text-red-600",
    orange: "bg-orange-100 text-orange-600",
    amber: "bg-amber-100 text-amber-700",
    green: "bg-emerald-100 text-emerald-700",
    blue: "bg-blue-100 text-blue-700",
    slate: "bg-slate-100 text-slate-600",
  }[tone];

  return (
    <span className={`w-fit rounded-full px-2 py-0.5 text-[9px] font-bold ${styles}`}>
      {label}
    </span>
  );
}

function ActionRow({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactElement;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      disabled
      className="flex w-full cursor-not-allowed items-center justify-between border-b border-slate-100 px-3 py-2.5 text-left last:border-b-0"
    >
      <span className="flex items-center gap-2.5">
        <span className="text-slate-500 [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>
        <span>
          <span className="block text-[11px] font-semibold text-slate-800">
            {title}
          </span>
          <span className="block text-[10px] text-slate-500">{subtitle}</span>
        </span>
      </span>
      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
    </button>
  );
}

function TimelineItem({ item }: { item: OpsActionTimelineEntry }) {
  return (
    <div className="relative grid grid-cols-[24px_1fr] gap-2.5">
      <div className="z-10 flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-blue-600 ring-4 ring-[#fbfdff]">
        <Clock3 className="h-3.5 w-3.5" />
      </div>

      <div>
        <p className="text-[11px] font-semibold text-slate-950">{item.label}</p>
        <p className="mt-0.5 text-[10px] leading-4 text-slate-600">
          {item.description}
        </p>
        <p className="mt-0.5 text-[10px] text-slate-400">
          {item.timestamp_label} · {item.actor}
        </p>
      </div>
    </div>
  );
}

function priorityTone(
  priority: OpsIntakePriority,
): "red" | "orange" | "amber" | "green" | "blue" | "slate" {
  if (priority === "critical") return "red";
  if (priority === "high") return "orange";
  if (priority === "medium") return "amber";
  return "slate";
}

function statusTone(
  status: OpsIntakeActionStatus,
): "red" | "orange" | "amber" | "green" | "blue" | "slate" {
  if (status === "READY") return "green";
  if (status === "BLOCKED") return "amber";
  if (status === "SENT") return "blue";
  return "slate";
}

export default OpsActionCenterSection;