// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsInboxSection.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// WhatsApp-style operational inbox section for the Ops Intake workspace.
//
// Responsibilities:
// - render raw operational messages from demo data
// - show sender, domain, priority, lifecycle, source text, and tags
// - keep inbox UI backend-free for MVP 1
// - support scheduler, claims, payroll, attendance, and operations intake examples
//
// Non-responsibilities:
// - no backend integration
// - no Dify integration
// - no Twilio integration
// - no scheduler business logic
// - no persistence logic
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - ADD: Ops Intake inbox section
// - ADD: render raw operational messages with priority and lifecycle badges
// - ADD: selected thread highlighting for workspace shell integration
// - KEEP: additive-only; does not touch scheduler_v2 or scheduler logic
// ==============================================================================

import type { RawMessage } from "../types";
import { getOpsIntakeDomainLabel } from "../selectors";
import { OpsStatusBadge } from "./OpsStatusBadge";

interface OpsInboxSectionProps {
  messages: RawMessage[];
  selectedThreadId?: string;
  onSelectThread?: (threadId: string) => void;
}

function formatReceivedAt(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("en-SG", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OpsInboxSection({
  messages,
  selectedThreadId,
  onSelectThread,
}: OpsInboxSectionProps) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="border-b border-zinc-100 px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              WhatsApp Inbox
            </p>
            <h2 className="mt-1 text-base font-semibold text-zinc-950">
              Operational intake
            </h2>
          </div>

          <OpsStatusBadge
            kind="lifecycle"
            value="CAPTURED"
            label={`${messages.length} captured`}
            compact
          />
        </div>

        <p className="mt-2 text-sm text-zinc-500">
          Raw supervisor and ops messages captured before AI review.
        </p>
      </div>

      <div className="max-h-[520px] space-y-3 overflow-y-auto p-3">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-200 p-4 text-sm text-zinc-500">
            No operational messages captured yet.
          </div>
        ) : (
          messages.map((message) => {
            const isSelected = message.thread_id === selectedThreadId;

            return (
              <button
                key={message.id}
                type="button"
                onClick={() => onSelectThread?.(message.thread_id)}
                className={[
                  "w-full rounded-xl border p-3 text-left transition",
                  isSelected
                    ? "border-blue-300 bg-blue-50"
                    : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-zinc-950">
                      {message.sender.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {message.sender.role ?? message.sender.type} ·{" "}
                      {formatReceivedAt(message.received_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-end gap-1.5">
                    <OpsStatusBadge
                      kind="priority"
                      value={message.priority}
                      compact
                    />
                    <OpsStatusBadge
                      kind="lifecycle"
                      value={message.lifecycle_state}
                      compact
                    />
                  </div>
                </div>

                <div className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-sm leading-6 text-zinc-700">
                  {message.source_text}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                    {getOpsIntakeDomainLabel(message.domain)}
                  </span>

                  <span className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                    {message.channel}
                  </span>

                  {message.tags.map((tag) => (
                    <span
                      key={`${message.id}-${tag}`}
                      className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500"
                    >
                      #{tag.label}
                    </span>
                  ))}
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}