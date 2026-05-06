// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/ReviewQueueTable.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Operational governance review queue table for AI Review runtime.
//
// Responsibilities:
// - render operational review queue
// - support row selection
// - display governance confidence indicators
// - display operational priority
// - standardize runtime review density
// - consume centralized runtime layout tokens
// - consume selector-derived runtime rows
//
// Non-responsibilities:
// - no backend integration
// - no persistence
// - no Dify execution
// - no Twilio execution
// - no business logic
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - ADD: centralized runtime layout token usage
// - ADD: selector-driven runtime derivation
// - FIX: remove hardcoded review table grid layout
// - FIX: remove hardcoded row height
// - FIX: remove direct aiReviewTableRows dependency
// - ADD: confidence severity visualization
// - KEEP: additive-only runtime architecture
// ==============================================================================

"use client";

import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
} from "lucide-react";

import type { ExtractionDraft } from "../types";

import { OPS_RUNTIME_LAYOUT } from "../opsRuntimeLayout";

import {
  buildReviewQueueRowsFromDrafts,
} from "../selectors";

interface ReviewQueueTableProps {
  drafts: ExtractionDraft[];
  selectedDraftId?: string;
  onSelectDraft: (draftId: string) => void;
}

export default function ReviewQueueTable({
  drafts,
  selectedDraftId,
  onSelectDraft,
}: ReviewQueueTableProps) {
  const rows = buildReviewQueueRowsFromDrafts(drafts);

  const fallbackSelectedId =
    selectedDraftId ?? rows[0]?.id ?? "draft-001";

  return (
    <section className="flex h-full min-h-0 flex-col border-r border-[#e2e8f0] bg-white">
      {/* Header */}
      <div className="shrink-0 px-6 py-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-[#0f172a]">
            Review Queue{" "}
            <span className="font-medium text-[#64748b]">
              ({rows.length})
            </span>
          </h3>

          <button
            type="button"
            className="h-10 rounded-xl border border-[#dbe3ef] bg-white px-4 text-xs font-medium text-[#0f172a] shadow-sm"
          >
            Bulk Actions ⌄
          </button>
        </div>
      </div>

      {/* Table Header */}
      <div
        className="grid shrink-0 items-center border-b border-[#e2e8f0] px-6 pb-3 text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]"
        style={{
          gridTemplateColumns:
            OPS_RUNTIME_LAYOUT.reviewTable.columns,
        }}
      >
        <div>
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-[#cbd5e1]"
          />
        </div>

        <div>Priority</div>
        <div>Thread / Message</div>
        <div>Intent</div>
        <div>Worker</div>
        <div>Outlet</div>
        <div>Confidence</div>
        <div>Status</div>
        <div className="text-right">Age</div>
      </div>

      {/* Table Body */}
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {rows.map((row) => {
          const selected =
            row.id === fallbackSelectedId;

          return (
            <button
              key={row.id}
              type="button"
              onClick={() => {
                onSelectDraft(row.id);
              }}
              className={[
                "grid w-full items-center border-b border-[#e2e8f0] px-6 text-left transition",
                selected
                  ? "bg-[#fff7f7] ring-1 ring-inset ring-[#fecaca]"
                  : "bg-white hover:bg-[#f8fafc]",
              ].join(" ")}
              style={{
                gridTemplateColumns:
                  OPS_RUNTIME_LAYOUT.reviewTable.columns,
                height:
                  OPS_RUNTIME_LAYOUT.reviewTable.rowHeight,
              }}
            >
              {/* Checkbox */}
              <div>
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-[#cbd5e1]"
                  onClick={(event) =>
                    event.stopPropagation()
                  }
                />
              </div>

              {/* Priority */}
              <div>
                {renderPriorityIcon(row.priority)}
              </div>

              {/* Thread */}
              <div className="min-w-0 pr-4">
                <p className="truncate text-xs font-medium text-[#0f172a]">
                  {row.title}
                </p>

                <p className="mt-0.5 truncate text-[11px] text-[#64748b]">
                  {row.subtitle}
                </p>
              </div>

              {/* Intent */}
              <div>
                <IntentBadge label={row.intent} />
              </div>

              {/* Worker */}
              <div className="truncate pr-3 text-xs text-[#0f172a]">
                {row.worker}
              </div>

              {/* Outlet */}
              <div className="truncate pr-3 text-xs text-[#0f172a]">
                {row.outlet}
              </div>

              {/* Confidence */}
              <div className="pr-4">
                <div className="mb-1 text-xs font-medium text-[#0f172a]">
                  {row.confidence}%
                </div>

                <div className="h-1.5 overflow-hidden rounded-full bg-[#e2e8f0]">
                  <div
                    className={getConfidenceBarTone(
                      row.confidence,
                    )}
                    style={{
                      width: `${row.confidence}%`,
                    }}
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <span className="rounded-md bg-[#fff7ed] px-2 py-1 text-[11px] font-medium text-[#f97316]">
                  {row.status}
                </span>
              </div>

              {/* Age */}
              <div className="text-right text-xs text-[#475569]">
                {row.age}
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-between border-t border-[#e2e8f0] px-6 py-4">
        <p className="text-xs text-[#64748b]">
          Showing 1 to {rows.length} of {rows.length}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f8fafc]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {[1, 2, 3, 4].map((page) => (
            <button
              key={page}
              type="button"
              className={[
                "h-8 min-w-8 rounded-lg px-2 text-xs font-medium",
                page === 1
                  ? "border border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb]"
                  : "text-[#64748b] hover:bg-[#f8fafc]",
              ].join(" ")}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f8fafc]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#64748b]">
          Rows per page:

          <button
            type="button"
            className="h-8 rounded-lg border border-[#dbe3ef] bg-white px-3 font-medium text-[#0f172a]"
          >
            10 ⌄
          </button>
        </div>
      </div>
    </section>
  );
}

function renderPriorityIcon(
  priority: string,
) {
  if (priority === "critical") {
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ef4444] text-white shadow-sm">
        <AlertCircle className="h-4 w-4" />
      </span>
    );
  }

  if (priority === "high") {
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f97316] text-white shadow-sm">
        <AlertCircle className="h-4 w-4" />
      </span>
    );
  }

  if (priority === "medium") {
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f59e0b] text-white shadow-sm">
        <CircleDot className="h-4 w-4" />
      </span>
    );
  }

  return (
    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#22c55e] text-white shadow-sm">
      <CheckCircle2 className="h-4 w-4" />
    </span>
  );
}

function IntentBadge({
  label,
}: {
  label: string;
}) {
  const value = label.toLowerCase();

  const tone = value.includes("no response")
    ? "border-[#fecaca] bg-[#fee2e2] text-[#ef4444]"
    : value.includes("replacement")
      ? "border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb]"
      : value.includes("ot")
        ? "border-[#ddd6fe] bg-[#f5f3ff] text-[#7c3aed]"
        : value.includes("mc") ||
            value.includes("leave")
          ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#16a34a]"
          : value.includes("schedule")
            ? "border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb]"
            : "border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e]";

  return (
    <span
      className={[
        "inline-flex rounded-md border px-2 py-1 text-[11px] font-medium",
        tone,
      ].join(" ")}
    >
      {label}
    </span>
  );
}

function getConfidenceBarTone(
  confidence: number,
) {
  if (confidence >= 90) {
    return "h-full rounded-full bg-[#22c55e]";
  }

  if (confidence >= 70) {
    return "h-full rounded-full bg-[#f59e0b]";
  }

  return "h-full rounded-full bg-[#ef4444]";
}