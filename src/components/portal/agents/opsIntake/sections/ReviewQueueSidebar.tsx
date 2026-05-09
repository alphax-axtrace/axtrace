import { Circle, Dot } from "lucide-react";

import type { ExtractionDraft } from "../types";
import { aiReviewQueueStats } from "../demo/opsIntakeDemoData";

interface ReviewQueueSidebarProps {
  drafts: ExtractionDraft[];
  selectedDraftId?: string;
  onSelectDraft: (draftId: string) => void;
}

export default function ReviewQueueSidebar(_props: ReviewQueueSidebarProps) {
  return (
    <aside className="flex h-full min-h-0 flex-col overflow-y-auto rounded-l-xl border-r border-[#e2e8f0] bg-white">
      <div className="shrink-0 px-4 py-4">
        <h3 className="text-[15px] font-semibold text-[#0f172a]">
          AI Review Queue
        </h3>

        <div className="mt-4 space-y-2">
          {aiReviewQueueStats.map((item) => (
            <QueueRow
              key={item.label}
              label={item.label}
              value={item.value}
              tone={item.tone}
              active={item.active === true}
              reviewed={item.reviewed === true}
            />
          ))}
        </div>
      </div>

      <div className="shrink-0 border-t border-[#e2e8f0] px-4 py-4">
        <h4 className="text-xs font-semibold text-[#0f172a]">Filters</h4>

        <div className="mt-3 space-y-2">
          <FilterButton label="Intent: All" />
          <FilterButton label="Outlet: All" />
          <FilterButton label="Worker: All" />
          <FilterButton label="Source: All" />
        </div>

        <button
          type="button"
          className="mt-5 w-full text-center text-xs font-medium text-[#64748b] hover:text-[#2563eb]"
        >
          Clear filters
        </button>
      </div>
    </aside>
  );
}

function QueueRow({
  label,
  value,
  tone,
  active,
  reviewed,
}: {
  label: string;
  value: string;
  tone: "blue" | "red" | "orange" | "amber" | "green" | "slate";
  active?: boolean;
  reviewed?: boolean;
}) {
  const dotClass = {
    blue: "bg-[#2563eb]",
    red: "bg-[#ef4444]",
    orange: "bg-[#f97316]",
    amber: "bg-[#f59e0b]",
    green: "bg-[#22c55e]",
    slate: "bg-[#94a3b8]",
  }[tone];

  const countClass = {
    blue: "bg-[#dbeafe] text-[#2563eb]",
    red: "bg-[#fee2e2] text-[#ef4444]",
    orange: "bg-[#ffedd5] text-[#f97316]",
    amber: "bg-[#fef3c7] text-[#d97706]",
    green: "bg-[#dcfce7] text-[#16a34a]",
    slate: "bg-[#f1f5f9] text-[#64748b]",
  }[tone];

  return (
    <button
      type="button"
      className={[
        "flex h-9 w-full items-center justify-between rounded-lg px-3 text-xs font-semibold transition",
        active
          ? "bg-[#eff6ff] text-[#2563eb]"
          : "bg-white text-[#334155] hover:bg-[#f8fafc]",
      ].join(" ")}
    >
      <span className="flex items-center gap-2">
        {reviewed ? (
          <Circle className="h-3 w-3 fill-[#94a3b8] text-[#94a3b8]" />
        ) : active ? (
          <Dot className="h-4 w-4 text-[#2563eb]" />
        ) : (
          <span className={`h-2 w-2 rounded-full ${dotClass}`} />
        )}

        {label}
      </span>

      <span
        className={[
          "min-w-6 rounded-full px-2 py-0.5 text-center text-[10px] font-semibold",
          active ? "bg-[#dbeafe] text-[#2563eb]" : countClass,
        ].join(" ")}
      >
        {value}
      </span>
    </button>
  );
}

function FilterButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="flex h-8 w-full items-center justify-between rounded-lg border border-[#dbe3ef] bg-white px-3 text-[11px] font-medium text-[#475569]"
    >
      {label}
      <span className="text-[#94a3b8]">⌄</span>
    </button>
  );
}