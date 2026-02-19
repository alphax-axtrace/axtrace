import { Card } from "../ui/Card";
import type { TraceyReport } from "../types";

export function AnalyticalBreakdownCard({
  analysis,
}: {
  analysis: TraceyReport["analysis"];
}) {
  const sections = [
    { title: "Governance & Compliance", items: analysis.governanceAndCompliance },
    { title: "Risk Exposure", items: analysis.riskExposure },
    { title: "Commercial Advantage", items: analysis.commercialAdvantage },
  ];

  return (
    <Card title="Analytical Breakdown">
      <div className="space-y-4">
        {sections.map((s) => (
          <div
            key={s.title}
            className="rounded-2xl px-5 py-4 border transition-all"
            style={{
              borderColor: "var(--ax-border-active)",

              // 🔥 This is the key: visible dark separation
              boxShadow:
                "inset 0 0 0 1px rgba(255,255,255,0.04)",
              background: "var(--ax-panel-2)",
            }}
          >
            <div className="flex items-center justify-between">
              <div
                className="text-sm font-semibold"
                style={{ color: "var(--ax-text)" }}
              >
                {s.title}
              </div>

              <span
                className="text-xs px-2 py-1 rounded-md border"
                style={{
                  borderColor: "var(--ax-border-active)",
                  background: "var(--ax-panel)",
                  color: "var(--ax-muted)",
                }}
              >
                Toggle
              </span>
            </div>

            {/* 🔥 Stronger internal divider */}
            <div
              className="mt-4"
              style={{
                height: "1px",
                background: "var(--ax-border-active)",
              }}
            />

            <div
              className="mt-4 space-y-3 text-sm leading-relaxed"
              style={{ color: "var(--ax-text)" }}
            >
              {s.items.map((item, idx) => (
                <div key={idx} className="flex gap-3">
                  <span
                    className="mt-[6px] h-2 w-2 rounded-full shrink-0"
                    style={{
                      background:
                        "linear-gradient(135deg, #4f8cff, #6aa8ff)",
                    }}
                  />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
