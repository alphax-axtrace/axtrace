// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsReviewSection.tsx

//  CHANGE LOG
//  2026-05-25
//     - CHANGE: remove setState-in-effect pattern in OpsReviewSection.tsx
//     - CHANGE: introduce derived state `effectiveSelectedDraftId` using useMemo
//     - CHANGE: replace usage of `selectedDraftId` with `effectiveSelectedDraftId` for rendering and selection
//     - CHANGE: fix selectedDraft resolution to use derived id instead of raw state
//     - CHANGE: remove unused useEffect import
//     - KEEP: existing selection behavior, sidebar/table interaction, and inspector panel logic unchanged
//     - RESULT: eliminate cascading render risk and ensure stable draft selection without side effects
// ==============================================================================

"use client";

import { useMemo, useState } from "react";

import type { ExtractionDraft } from "../types";

import { OPS_RUNTIME_LAYOUT } from "../opsRuntimeLayout";

import ReviewInspectorPanel from "./ReviewInspectorPanel";
import ReviewQueueSidebar from "./ReviewQueueSidebar";
import ReviewQueueTable from "./ReviewQueueTable";

interface OpsReviewSectionProps {
  drafts: ExtractionDraft[];
  selectedThreadId?: string;
}

export function OpsReviewSection({
  drafts,
  selectedThreadId,
}: OpsReviewSectionProps) {
  const visibleDrafts = useMemo(() => {
    return selectedThreadId
      ? drafts.filter((draft) => draft.thread_id === selectedThreadId)
      : drafts;
  }, [drafts, selectedThreadId]);

  const [selectedDraftId, setSelectedDraftId] = useState<string | undefined>(
    visibleDrafts[0]?.id,
  );

  const effectiveSelectedDraftId = useMemo(() => {
    const stillVisible = visibleDrafts.some(
      (draft) => draft.id === selectedDraftId
    );

    if (selectedDraftId && stillVisible) {
      return selectedDraftId;
    }

    return visibleDrafts[0]?.id ?? null;
  }, [selectedDraftId, visibleDrafts]);

  const selectedDraft = visibleDrafts.find(
    (draft) => draft.id === effectiveSelectedDraftId,
  );

  return (
    <section
      className="grid h-full max-h-full min-h-0 overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm"
      style={{
        gridTemplateColumns: `
      ${OPS_RUNTIME_LAYOUT.review.sidebarWidth}
      minmax(${OPS_RUNTIME_LAYOUT.review.minTableWidth}, 1fr)
      ${OPS_RUNTIME_LAYOUT.review.inspectorWidth}
    `,
      }}
    >
      <ReviewQueueSidebar
        drafts={visibleDrafts}
        selectedDraftId={effectiveSelectedDraftId}
        onSelectDraft={setSelectedDraftId}
      />

      <ReviewQueueTable
        drafts={visibleDrafts}
        selectedDraftId={effectiveSelectedDraftId}
        onSelectDraft={setSelectedDraftId}
      />

      <ReviewInspectorPanel draft={selectedDraft} />
    </section>
  );
}