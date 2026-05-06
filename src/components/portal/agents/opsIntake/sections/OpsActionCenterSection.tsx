// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsActionCenterSection.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Command Center action panel for the Ops Intake workspace.
//
// Responsibilities:
// - render follow-up actions for the selected operational thread
// - show action readiness, blocked reason, target channel, and execution mode
// - make future outbound WhatsApp / manual follow-up visible without executing it
// - keep MVP 1 passive-first and backend-free
//
// Non-responsibilities:
// - no backend integration
// - no Dify integration
// - no Twilio integration
// - no scheduler business logic
// - no actual outbound messaging
// - no persistence logic
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-06
// - REFACTOR: convert action center from simple cards into Command Center panel
// - ADD: action readiness summary
// - ADD: channel and execution-mode emphasis
// - ADD: blocked reason visibility
// - KEEP: passive-first MVP 1; actions are display-only
// ==============================================================================

import type { OpsAction } from "../types";
import { getOpsIntakeDomainLabel } from "../selectors";
import { OpsStatusBadge } from "./OpsStatusBadge";

interface OpsActionCenterSectionProps {
  actions: OpsAction[];
  selectedThreadId?: string;
}

function getActionSummary(actions: OpsAction[]) {
  return {
    total: actions.length,
    ready: actions.filter((action) => action.status === "READY").length,
    blocked: actions.filter((action) => action.status === "BLOCKED").length,
    notReady: actions.filter((action) => action.status === "NOT_READY").length,
  };
}

export function OpsActionCenterSection({
  actions,
  selectedThreadId,
}: OpsActionCenterSectionProps) {
  const visibleActions = selectedThreadId
    ? actions.filter((action) => action.thread_id === selectedThreadId)
    : actions;

  const summary = getActionSummary(visibleActions);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="border-b border-zinc-100 px-4 py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Action Center
            </p>
            <h2 className="mt-1 text-lg font-semibold text-zinc-950">
              Follow-up command queue
            </h2>
            <p className="mt-2 text-sm leading-6 text-zinc-500">
              Review manual and outbound follow-up actions. MVP 1 does not send
              WhatsApp or commit workflow changes.
            </p>
          </div>

          <OpsStatusBadge
            kind="action"
            value={summary.ready > 0 ? "READY" : "NOT_READY"}
            label={`${summary.total} action${summary.total === 1 ? "" : "s"}`}
          />
        </div>
      </div>

      <div className="grid gap-3 border-b border-zinc-100 p-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
            Ready
          </p>
          <p className="mt-1 text-2xl font-semibold text-emerald-900">
            {summary.ready}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
            Blocked
          </p>
          <p className="mt-1 text-2xl font-semibold text-amber-900">
            {summary.blocked}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 px-3 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            Not Ready
          </p>
          <p className="mt-1 text-2xl font-semibold text-zinc-950">
            {summary.notReady}
          </p>
        </div>
      </div>

      <div className="space-y-3 p-3">
        {visibleActions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 p-5 text-sm text-zinc-500">
            No follow-up actions available for this selected operational case.
          </div>
        ) : (
          visibleActions.map((action) => (
            <article
              key={action.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4"
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-zinc-950">
                      {action.label}
                    </h3>

                    <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                      {getOpsIntakeDomainLabel(action.domain)}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-6 text-zinc-600">
                    {action.description}
                  </p>
                </div>

                <OpsStatusBadge kind="action" value={action.status} />
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                    Target Channel
                  </p>
                  <p className="mt-1 text-sm font-semibold text-zinc-900">
                    {action.target_channel ?? "Not selected"}
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                    Execution Mode
                  </p>
                  <p className="mt-1 text-sm font-semibold text-zinc-900">
                    Preview only
                  </p>
                </div>
              </div>

              {action.blocked_reason ? (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                    Blocked Reason
                  </p>
                  <p className="mt-1 text-sm leading-6 text-amber-900">
                    {action.blocked_reason}
                  </p>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                    Governance
                  </p>
                  <p className="mt-1 text-sm leading-6 text-emerald-900">
                    This action is visible for review. Execution remains disabled
                    in MVP 1.
                  </p>
                </div>
              )}

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled
                  className="cursor-not-allowed rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-400"
                >
                  Preview
                </button>
                <button
                  type="button"
                  disabled
                  className="cursor-not-allowed rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-400"
                >
                  Send Disabled
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}