// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsReviewSection.tsx
//
// PURPOSE
// ------------------------------------------------------------------------------
// AI extraction review section for the Ops Intake workspace.
//
// Responsibilities:
// - render extraction drafts generated from raw operational messages
// - show AI summary, extracted fields, confidence, and review status
// - provide MVP 1 approve / reject / clarify UI buttons as non-persistent actions
// - keep review workflow backend-free and human-governed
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
// - ADD: Ops Intake AI review section
// - ADD: render extraction drafts with editable-looking fields
// - ADD: confidence and review status badges
// - ADD: approve, reject, and clarify button placeholders
// - KEEP: additive-only; does not touch scheduler_v2 or scheduler logic
// ==============================================================================

import type { ExtractionDraft } from "../types";
import { getOpsIntakeDomainLabel } from "../selectors";
import { OpsStatusBadge } from "./OpsStatusBadge";

interface OpsReviewSectionProps {
  drafts: ExtractionDraft[];
  selectedThreadId?: string;
}

function formatExtractedAt(value: string): string {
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

export function OpsReviewSection({
  drafts,
  selectedThreadId,
}: OpsReviewSectionProps) {
  const visibleDrafts = selectedThreadId
    ? drafts.filter((draft) => draft.thread_id === selectedThreadId)
    : drafts;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="border-b border-zinc-100 px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              AI Review Table
            </p>
            <h2 className="mt-1 text-base font-semibold text-zinc-950">
              Human approval queue
            </h2>
          </div>

          <OpsStatusBadge
            kind="review"
            value="PENDING_REVIEW"
            label={`${visibleDrafts.length} pending`}
            compact
          />
        </div>

        <p className="mt-2 text-sm text-zinc-500">
          AI suggestions are not final truth. Ops must review before projection.
        </p>
      </div>

      <div className="space-y-3 p-3">
        {visibleDrafts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-200 p-4 text-sm text-zinc-500">
            No extraction drafts require review.
          </div>
        ) : (
          visibleDrafts.map((draft) => (
            <article
              key={draft.id}
              className="rounded-xl border border-zinc-200 bg-white p-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-zinc-950">
                      {draft.suggested_intent}
                    </h3>

                    <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                      {getOpsIntakeDomainLabel(draft.domain)}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-zinc-500">
                    Extracted {formatExtractedAt(draft.extracted_at)}
                  </p>
                </div>

                <div className="flex flex-wrap justify-end gap-1.5">
                  <OpsStatusBadge
                    kind="confidence"
                    value={draft.confidence_level}
                    label={`${Math.round(draft.confidence * 100)}% confidence`}
                    compact
                  />
                  <OpsStatusBadge
                    kind="review"
                    value={draft.review_status}
                    compact
                  />
                </div>
              </div>

              <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm leading-6 text-blue-900">
                {draft.summary}
              </p>

              <div className="mt-3 overflow-hidden rounded-xl border border-zinc-200">
                <div className="grid grid-cols-12 bg-zinc-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  <div className="col-span-4">Field</div>
                  <div className="col-span-5">Value</div>
                  <div className="col-span-3 text-right">Confidence</div>
                </div>

                <div className="divide-y divide-zinc-100">
                  {draft.fields.map((field) => (
                    <div
                      key={`${draft.id}-${field.key}`}
                      className="grid grid-cols-12 items-center gap-2 px-3 py-2"
                    >
                      <div className="col-span-4">
                        <p className="text-sm font-medium text-zinc-800">
                          {field.label}
                          {field.required ? (
                            <span className="ml-1 text-red-500">*</span>
                          ) : null}
                        </p>
                      </div>

                      <div className="col-span-5">
                        <div className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-700">
                          {field.value}
                        </div>
                      </div>

                      <div className="col-span-3 flex justify-end">
                        <OpsStatusBadge
                          kind="confidence"
                          value={field.confidence_level}
                          label={`${Math.round(field.confidence * 100)}%`}
                          compact
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Clarify
                </button>
                <button
                  type="button"
                  className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Reject
                </button>
                <button
                  type="button"
                  className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  Approve
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}