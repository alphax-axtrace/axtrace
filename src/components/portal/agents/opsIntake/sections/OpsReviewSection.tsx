// ==============================================================================
// FILE
// ------------------------------------------------------------------------------
// src/components/portal/agents/opsIntake/sections/OpsReviewSection.tsx
// ==============================================================================

"use client";

import { useEffect, useMemo, useState } from "react";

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

  useEffect(() => {
    const stillVisible = visibleDrafts.some(
      (draft) => draft.id === selectedDraftId,
    );

    if (!selectedDraftId || !stillVisible) {
      setSelectedDraftId(visibleDrafts[0]?.id);
    }
  }, [selectedDraftId, visibleDrafts]);

  const selectedDraft = visibleDrafts.find(
    (draft) => draft.id === selectedDraftId,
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
        selectedDraftId={selectedDraftId}
        onSelectDraft={setSelectedDraftId}
      />

      <ReviewQueueTable
        drafts={visibleDrafts}
        selectedDraftId={selectedDraftId}
        onSelectDraft={setSelectedDraftId}
      />

      <ReviewInspectorPanel draft={selectedDraft} />
    </section>
  );
}