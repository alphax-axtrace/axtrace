// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/ReviewInspectorPanel.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// Human governance inspector panel for AI Review runtime.
//
// Responsibilities:
// - render selected extraction draft details
// - consume selector-derived inspector rows
// - remove duplicated aiReviewInspectorRows dependency
// - derive title / thread / source / rules / history from selected draft
// - support Extraction / Source / Rules / History tabs
// - use centralized runtime layout tokens for extraction grid
// - preserve review action dock
//
// Non-responsibilities:
// - no backend integration
// - no persistence
// - no Dify execution
// - no Twilio execution
// - no real approve/reject mutation
//
// CHANGELOG
// ------------------------------------------------------------------------------
// 2026-05-07
// - ADD: selector-driven inspector rows
// - FIX: remove direct aiReviewInspectorRows dependency
// - FIX: remove hardcoded inspector title / thread content
// - FIX: tokenize extraction grid columns
// - ADD: draft-derived source / rules / history summaries
// - KEEP: additive-only governance runtime structure
// ==============================================================================

"use client";

import { useState } from "react";
import { Edit3, Maximize2, MoreHorizontal, X } from "lucide-react";

import type { ExtractionDraft } from "../types";
import { OPS_RUNTIME_LAYOUT } from "../opsRuntimeLayout";
import {
  buildInspectorRowsFromDraft,
  getConfidencePercent,
  getDraftHistorySummary,
  getDraftRulesSummary,
  getDraftSourceSummary,
  getDraftTitle,
} from "../selectors";

interface ReviewInspectorPanelProps {
  draft?: ExtractionDraft;
}

type InspectorTab = "extraction" | "source" | "rules" | "history";

const TABS: Array<{
  key: InspectorTab;
  label: string;
}> = [
  { key: "extraction", label: "Extraction" },
  { key: "source", label: "Source" },
  { key: "rules", label: "Rules Matched" },
  { key: "history", label: "History" },
];

export default function ReviewInspectorPanel({
  draft,
}: ReviewInspectorPanelProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("extraction");

  if (!draft) {
    return (
      <aside className="flex h-full min-h-0 items-center justify-center rounded-r-xl bg-white p-6 text-center">
        <div>
          <p className="text-sm font-semibold text-[#0f172a]">
            No review selected
          </p>
          <p className="mt-2 text-xs text-[#64748b]">
            Select a row from the review queue.
          </p>
        </div>
      </aside>
    );
  }

  const title = getDraftTitle(draft);
  const confidence = getConfidencePercent(draft.confidence);
  const rows = buildInspectorRowsFromDraft(draft);

  return (
    <aside className="flex h-full min-h-0 flex-col rounded-r-xl bg-white">
      <div className="shrink-0 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-base font-semibold text-[#0f172a]">
                {title}
              </h3>

              <ConfidenceBadge confidence={confidence} />
            </div>

            <p className="mt-1 text-xs font-medium text-[#475569]">
              Thread ID: #{draft.thread_id}
            </p>
          </div>

          <div className="flex items-center gap-2 text-[#64748b]">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[#f8fafc]"
              aria-label="Expand inspector"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[#f8fafc]"
              aria-label="Close inspector"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex h-10 items-stretch gap-6 border-b border-[#e2e8f0]">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={[
                "relative text-xs font-medium",
                activeTab === tab.key
                  ? "text-[#2563eb]"
                  : "text-[#64748b] hover:text-[#0f172a]",
              ].join(" ")}
            >
              {tab.label}

              {activeTab === tab.key ? (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#2563eb]" />
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 pb-4">
        {activeTab === "extraction" ? (
          <ExtractionView rows={rows} summary={draft.summary} />
        ) : null}

        {activeTab === "source" ? (
          <PlaceholderPanel
            title="Source"
            body={getDraftSourceSummary(draft)}
          />
        ) : null}

        {activeTab === "rules" ? (
          <PlaceholderPanel
            title="Rules Matched"
            body={getDraftRulesSummary(draft)}
          />
        ) : null}

        {activeTab === "history" ? (
          <PlaceholderPanel
            title="History"
            body={getDraftHistorySummary(draft)}
          />
        ) : null}
      </div>

      <div className="shrink-0 border-t border-[#e2e8f0] px-5 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="h-10 rounded-xl bg-[#16a34a] px-5 text-xs font-semibold text-white shadow-sm"
          >
            Approve
          </button>

          <button
            type="button"
            className="h-10 rounded-xl border border-[#dbe3ef] bg-white px-5 text-xs font-medium text-[#0f172a] shadow-sm"
          >
            Approve & Next
          </button>

          <button
            type="button"
            className="h-10 rounded-xl border border-[#fecaca] bg-white px-5 text-xs font-medium text-[#ef4444]"
          >
            Reject
          </button>

          <button
            type="button"
            className="h-10 rounded-xl border border-[#c4b5fd] bg-white px-5 text-xs font-medium text-[#7c3aed]"
          >
            Clarify
          </button>

          <button
            type="button"
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-xl border border-[#dbe3ef] bg-white text-[#64748b]"
            aria-label="More review actions"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function ExtractionView({
  rows,
  summary,
}: {
  rows: ReturnType<typeof buildInspectorRowsFromDraft>;
  summary: string;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className="grid border-b border-[#e2e8f0] pb-2 text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]"
        style={{
          gridTemplateColumns:
            OPS_RUNTIME_LAYOUT.reviewInspector.extractionColumns,
        }}
      >
        <div>Field</div>
        <div>Extracted Value</div>
        <div>Confidence</div>
        <div className="text-right">Edit</div>
      </div>

      <div className="shrink-0 divide-y divide-[#e2e8f0]">
        {rows.map((row) => (
          <div
            key={row.field}
            className="grid items-center gap-3 py-3"
            style={{
              gridTemplateColumns:
                OPS_RUNTIME_LAYOUT.reviewInspector.extractionColumns,
            }}
          >
            <p className="text-xs font-medium text-[#475569]">{row.field}</p>

            <div className="min-w-0">
              {row.badge ? (
                <span className="rounded-md bg-[#fee2e2] px-2 py-1 text-xs font-medium text-[#ef4444]">
                  {row.value}
                </span>
              ) : (
                <p className="truncate text-xs text-[#0f172a]">{row.value}</p>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 text-xs font-medium text-[#0f172a]">
                  {row.confidence}%
                </span>

                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e2e8f0]">
                  <div
                    className={getConfidenceBarTone(row.confidence)}
                    style={{ width: `${row.confidence}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f8fafc]"
                aria-label={`Edit ${row.field}`}
                disabled={!row.editable}
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <section className="mt-4 rounded-xl border border-[#ede9fe] bg-[#faf5ff] p-4">
        <p className="text-xs font-semibold text-[#5b21b6]">AI Notes</p>

        <p className="mt-2 text-xs leading-5 text-[#334155]">{summary}</p>
      </section>
    </div>
  );
}

function PlaceholderPanel({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <section className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
      <p className="text-sm font-semibold text-[#0f172a]">{title}</p>
      <p className="mt-2 text-xs leading-5 text-[#64748b]">{body}</p>
    </section>
  );
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const className =
    confidence >= 90
      ? "bg-[#dcfce7] text-[#16a34a]"
      : confidence >= 70
        ? "bg-[#fef3c7] text-[#d97706]"
        : "bg-[#fee2e2] text-[#ef4444]";

  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${className}`}>
      {confidence}% confidence
    </span>
  );
}

function getConfidenceBarTone(confidence: number) {
  if (confidence >= 90) {
    return "h-full rounded-full bg-[#22c55e]";
  }

  if (confidence >= 70) {
    return "h-full rounded-full bg-[#f59e0b]";
  }

  return "h-full rounded-full bg-[#ef4444]";
}