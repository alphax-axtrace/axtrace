import type { ExtractionDraft } from "../types";
import { aiReviewQueueStats } from "../demo/opsIntakeDemoData";

import { AxQueueSidebar } from "@/components/shared/ui/axQueue";

import type {
  AxQueueStat,
  AxQueueFilterGroup,
} from "@/components/shared/ui/axQueue/types";

import type { AxTone } from "@/lib/axUi/axTone";
import { useI18n } from "@/i18n/LanguageProvider";

interface ReviewQueueSidebarProps {
  drafts: ExtractionDraft[];
  selectedDraftId?: string;
  onSelectDraft: (draftId: string) => void;
}

function mapTone(tone: string): AxTone {
  switch (tone) {
    case "blue":
      return "info";
    case "green":
      return "success";
    case "orange":
      return "warning";
    case "red":
      return "danger";
    default:
      return "neutral";
  }
}

export default function ReviewQueueSidebar(
  _props: ReviewQueueSidebarProps,
) {
  const { t } = useI18n();

  /* =========================
     STATS (SAFE MAPPING)
  ========================= */
  const stats: AxQueueStat[] = aiReviewQueueStats.map((item) => ({
    key: item.key ?? item.label, // ✅ ADD THIS (CRITICAL FIX)

    label: item.label,
    value: item.value,
    tone: mapTone(item.tone),

    active: item.active === true,
    reviewed: item.reviewed === true,
  }));

  /* =========================
     FILTERS (FIXED KEY ISSUE)
  ========================= */
  const filterGroups: AxQueueFilterGroup[] = [
    {
      key: "intent",
      label: "opsIntake.filters.intentAll",
      options: [
        {
          key: "intent-all",
          label: "opsIntake.filters.intentAll",
          value: "all",
        },
      ],
    },
    {
      key: "outlet",
      label: "opsIntake.filters.outletAll",
      options: [
        {
          key: "outlet-all",
          label: "opsIntake.filters.outletAll",
          value: "all",
        },
      ],
    },
    {
      key: "worker",
      label: "opsIntake.filters.workerAll",
      options: [
        {
          key: "worker-all",
          label: "opsIntake.filters.workerAll",
          value: "all",
        },
      ],
    },
    {
      key: "source",
      label: "opsIntake.filters.sourceAll",
      options: [
        {
          key: "source-all",
          label: "opsIntake.filters.sourceAll",
          value: "all",
        },
      ],
    },
  ];

  return (
    <AxQueueSidebar
      titleKey="axQueue.reviewQueueTitle"
      t={t}
      stats={stats}
      filterGroups={filterGroups}
      onClearFilters={() => {
        // TODO: connect filter store later
      }}
    />
  );
}