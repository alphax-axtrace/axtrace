"use client";

import { Card } from "@/components/tracey/ui/Card";
import type { ApSection } from "../../types";

type Props = {
  ap: ApSection;
};

export default function ApSummaryCard({ ap }: Props) {
  const s = ap.summary;

  return (
    <Card title="AP Executive Summary" className="p-3">
      <div className="mt-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: "Total invoices", value: String(s.total_invoices) },
          { label: "Auto-postable", value: String(s.auto_postable_invoices) },
          { label: "Exceptions", value: String(s.exception_count) },
          { label: "Auto-post rate", value: `${s.auto_post_rate_pct}%` },
        ].map((k, idx) => (
          <div
            key={`${k.label}-${idx}`}
            className="rounded-lg p-2"
            style={{
              background:
                "color-mix(in srgb, var(--ax-text) 6%, transparent)",
              border:
                "1px solid color-mix(in srgb, var(--ax-text) 10%, transparent)",
            }}
          >
            <div className="text-xs opacity-70">{k.label}</div>
            <div className="text-sm font-semibold">{k.value}</div>
          </div>
        ))}
      </div>

      {s.top_exception_bucket ? (
        <div className="mt-2 text-sm opacity-80">
          Top exception bucket: {s.top_exception_bucket}
        </div>
      ) : null}
    </Card>
  );
}