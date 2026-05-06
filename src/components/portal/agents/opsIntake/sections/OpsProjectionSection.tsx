// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsProjectionSection.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Live projection board section for the Ops Intake workspace.
//
// Responsibilities:
// - render Scheduler, Claims, Payroll, and Attendance projection impact tabs
// - automatically align active projection tab with selected operational thread
// - make downstream operational impact more prominent in the Command Center UI
// - show projection status, review status, lifecycle state, source count,
//   and latest update metadata
// - keep MVP 1 projection UI backend-free and demo-data driven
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
// - REFACTOR: convert projection section from simple cards into Live Projection Board
// - ADD: auto-switch active projection tab based on selected thread domain
// - ADD: downstream impact summary strip
// - ADD: stronger projection hierarchy for Command Center layout
// - KEEP: additive-only; does not touch scheduler_v2 or scheduler logic
// ==============================================================================

"use client";

import { useEffect, useMemo, useState } from "react";

import type { OpsIntakeProjectionTab, ProjectionRow } from "../types";
import { getOpsIntakeDomainLabel } from "../selectors";
import { OpsStatusBadge } from "./OpsStatusBadge";

interface OpsProjectionSectionProps {
  rows: ProjectionRow[];
  selectedThreadId?: string;
}

const PROJECTION_TABS: Array<{
  key: OpsIntakeProjectionTab;
  label: string;
  description: string;
}> = [
  {
    key: "scheduler",
    label: "Scheduler",
    description: "Shift, availability, and assignment impact",
  },
  {
    key: "claims",
    label: "Claims",
    description: "Receipt, claim, and approval impact",
  },
  {
    key: "payroll",
    label: "Payroll",
    description: "Rate, OT, allowance, and payroll rule impact",
  },
  {
    key: "attendance",
    label: "Attendance",
    description: "No response, absence, leave, and clocking impact",
  },
];

function formatUpdatedAt(value: string): string {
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

function getTabCount(rows: ProjectionRow[], tab: OpsIntakeProjectionTab): number {
  return rows.filter((row) => row.tab === tab).length;
}

function getSelectedThreadProjectionTab(
  rows: ProjectionRow[],
  selectedThreadId?: string,
): OpsIntakeProjectionTab | undefined {
  if (!selectedThreadId) {
    return undefined;
  }

  return rows.find((row) => row.thread_id === selectedThreadId)?.tab;
}

export function OpsProjectionSection({
  rows,
  selectedThreadId,
}: OpsProjectionSectionProps) {
  const selectedThreadTab = useMemo(
    () => getSelectedThreadProjectionTab(rows, selectedThreadId),
    [rows, selectedThreadId],
  );

  const [activeTab, setActiveTab] = useState<OpsIntakeProjectionTab>(
    selectedThreadTab ?? "scheduler",
  );

  useEffect(() => {
    if (selectedThreadTab) {
      setActiveTab(selectedThreadTab);
    }
  }, [selectedThreadTab]);

  const visibleRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesTab = row.tab === activeTab;
      const matchesThread = selectedThreadId
        ? row.thread_id === selectedThreadId
        : true;

      return matchesTab && matchesThread;
    });
  }, [activeTab, rows, selectedThreadId]);

  const activeTabMeta =
    PROJECTION_TABS.find((tab) => tab.key === activeTab) ?? PROJECTION_TABS[0];

  const totalSources = visibleRows.reduce(
    (count, row) => count + row.source_count,
    0,
  );

  const pendingRows = visibleRows.filter(
    (row) => row.review_status === "PENDING_REVIEW",
  ).length;

  const projectedRows = visibleRows.filter(
    (row) => row.projection_status === "PROJECTED",
  ).length;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="border-b border-zinc-100 px-4 py-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Projections
            </p>
            <h2 className="mt-1 text-lg font-semibold text-zinc-950">
              Live downstream impact board
            </h2>
            <p className="mt-2 text-sm leading-6 text-zinc-500">
              Review what this operational thread may affect across Scheduler,
              Claims, Payroll, and Attendance before anything is committed.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <OpsStatusBadge
              kind="projection"
              value={projectedRows > 0 ? "PROJECTED" : "NOT_PROJECTED"}
              label={`${projectedRows} projected`}
            />
            <OpsStatusBadge
              kind="review"
              value="PENDING_REVIEW"
              label={`${pendingRows} pending`}
            />
            <OpsStatusBadge
              kind="capture"
              value="CAPTURED"
              label={`${totalSources} source`}
            />
          </div>
        </div>
      </div>

      <div className="border-b border-zinc-100 p-3">
        <div className="grid gap-2 md:grid-cols-4">
          {PROJECTION_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            const count = getTabCount(rows, tab.key);

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={[
                  "rounded-2xl border p-3 text-left transition",
                  isActive
                    ? "border-blue-300 bg-blue-50 text-blue-950"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50",
                ].join(" ")}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{tab.label}</p>
                    <p className="mt-1 text-xs leading-5 opacity-80">
                      {tab.description}
                    </p>
                  </div>

                  <span
                    className={[
                      "rounded-full px-2 py-0.5 text-xs font-semibold",
                      isActive
                        ? "bg-blue-100 text-blue-700"
                        : "bg-zinc-100 text-zinc-500",
                    ].join(" ")}
                  >
                    {count}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4">
        <div className="mb-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Active Projection Domain
              </p>
              <h3 className="mt-1 text-base font-semibold text-zinc-950">
                {activeTabMeta.label} Impact
              </h3>
              <p className="mt-1 text-sm leading-6 text-zinc-600">
                {activeTabMeta.description}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  Rows
                </p>
                <p className="mt-1 text-lg font-semibold text-zinc-950">
                  {visibleRows.length}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  Sources
                </p>
                <p className="mt-1 text-lg font-semibold text-zinc-950">
                  {totalSources}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  Pending
                </p>
                <p className="mt-1 text-lg font-semibold text-zinc-950">
                  {pendingRows}
                </p>
              </div>
            </div>
          </div>
        </div>

        {visibleRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 p-6 text-sm text-zinc-500">
            No projection rows for this selected operational case and domain.
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {visibleRows.map((row) => (
              <article
                key={row.id}
                className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-zinc-950">
                        {row.title}
                      </h3>

                      <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                        {getOpsIntakeDomainLabel(row.domain)}
                      </span>
                    </div>

                    <p className="mt-2 text-sm leading-6 text-zinc-600">
                      {row.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-start gap-1.5 lg:justify-end">
                    <OpsStatusBadge
                      kind="review"
                      value={row.review_status}
                      compact
                    />
                    <OpsStatusBadge
                      kind="projection"
                      value={row.projection_status}
                      compact
                    />
                    <OpsStatusBadge
                      kind="lifecycle"
                      value={row.lifecycle_state}
                      compact
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {row.owner ? (
                    <div className="rounded-xl bg-zinc-50 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Owner
                      </p>
                      <p className="mt-1 text-sm font-medium text-zinc-800">
                        {row.owner}
                      </p>
                    </div>
                  ) : null}

                  {row.worker ? (
                    <div className="rounded-xl bg-zinc-50 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Worker
                      </p>
                      <p className="mt-1 text-sm font-medium text-zinc-800">
                        {row.worker}
                      </p>
                    </div>
                  ) : null}

                  {row.outlet ? (
                    <div className="rounded-xl bg-zinc-50 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Outlet
                      </p>
                      <p className="mt-1 text-sm font-medium text-zinc-800">
                        {row.outlet}
                      </p>
                    </div>
                  ) : null}

                  {row.date ? (
                    <div className="rounded-xl bg-zinc-50 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Date
                      </p>
                      <p className="mt-1 text-sm font-medium text-zinc-800">
                        {row.date}
                      </p>
                    </div>
                  ) : null}

                  {row.amount ? (
                    <div className="rounded-xl bg-zinc-50 px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Amount
                      </p>
                      <p className="mt-1 text-sm font-medium text-zinc-800">
                        {row.amount}
                      </p>
                    </div>
                  ) : null}

                  <div className="rounded-xl bg-zinc-50 px-3 py-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                      Sources
                    </p>
                    <p className="mt-1 text-sm font-medium text-zinc-800">
                      {row.source_count} message
                      {row.source_count === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Projection Status
                    </p>
                    <p className="mt-1 text-sm font-medium text-zinc-800">
                      {row.status_label}
                    </p>
                  </div>

                  <p className="text-xs text-zinc-500">
                    Updated {formatUpdatedAt(row.last_updated_at)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}