"use client";

import { useMemo, useState } from "react";
import { Card } from "../ui/Card";
import type { TraceyReport } from "../types";

type SectionKey =
  | "Governance & Compliance"
  | "Risk Exposure"
  | "Commercial Advantage";

export function AnalyticalBreakdownCard({
  analysis,
}: {
  analysis: TraceyReport["analysis"];
}) {
  const sections = useMemo(
    () => [
      {
        title: "Governance & Compliance" as const,
        items: analysis.governanceAndCompliance,
      },
      { title: "Risk Exposure" as const, items: analysis.riskExposure },
      {
        title: "Commercial Advantage" as const,
        items: analysis.commercialAdvantage,
      },
    ],
    [analysis]
  );

  // Default expanded = true
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    "Governance & Compliance": true,
    "Risk Exposure": true,
    "Commercial Advantage": true,
  });

  const toggle = (key: SectionKey) => {
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const sectionId = (title: string) =>
    `ax-section-${title.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <Card title="Analytical Breakdown">
      <div className="space-y-4">
        {sections.map((s) => {
          const isOpen = open[s.title];
          const previewCount = 1;
          const visibleItems = isOpen ? s.items : s.items.slice(0, previewCount);
          const remaining = Math.max(0, s.items.length - previewCount);

          return (
            <div
              key={s.title}
              className="rounded-2xl px-5 py-4 border transition-all"
              style={{
                borderColor: "var(--ax-border-active)",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.04)",
                background: "var(--ax-panel-2)",
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div
                  className="text-sm font-semibold min-w-0 truncate"
                  style={{ color: "var(--ax-text)" }}
                >
                  {s.title}
                </div>

                <button
                  type="button"
                  onClick={() => toggle(s.title)}
                  className="text-xs px-2 py-1 rounded-md border transition-all active:scale-[0.99] hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                  style={{
                    borderColor: "var(--ax-border-active)",
                    background: "var(--ax-panel)",
                    color: "var(--ax-muted)",
                  }}
                  aria-expanded={isOpen}
                  aria-controls={sectionId(s.title)}
                >
                  {isOpen ? "Hide" : "Show"}
                </button>
              </div>

              {/* Internal divider */}
              <div
                className="mt-4"
                style={{
                  height: "1px",
                  background: "var(--ax-border-active)",
                }}
              />

              {/* Collapsible content with preview */}
              <div
                id={sectionId(s.title)}
                className="mt-4 space-y-3 text-sm leading-relaxed"
                style={{ color: "var(--ax-text)" }}
              >
                {visibleItems.map((item, idx) => (
                  <div key={idx} className="flex gap-3">
                    <span
                      className="mt-[6px] h-2 w-2 rounded-full shrink-0"
                      style={{
                        background: "linear-gradient(135deg, #4f8cff, #6aa8ff)",
                      }}
                    />
                    <span>{item}</span>
                  </div>
                ))}

                {!isOpen && remaining > 0 && (
                  <div
                    className="text-xs mt-2 pl-5"
                    style={{ color: "var(--ax-muted)" }}
                  >
                    +{remaining} more insights…
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2 text-xs" style={{ color: "var(--ax-muted)" }}>
        Toggle each section to focus on the most relevant governance signals.
      </div>
    </Card>
  );
}