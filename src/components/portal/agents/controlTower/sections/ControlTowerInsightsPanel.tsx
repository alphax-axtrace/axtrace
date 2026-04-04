"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/sections/ControlTowerInsightsPanel.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - REWORK: executive insights panel for single-screen CEO demo
   - FIX: compact spacing so panel stays above fold
   - FIX: stronger visual hierarchy for attention / watch / stable insights
   - ADD: insight cards with signal badges
   - KEEP: no any
   ====================================================================== */

import { renderInsightText, translateInsightText } from "../helpers";

type InsightVm = {
  text: string;
};

type ControlTowerInsightsPanelProps = {
  insights: InsightVm[];
  t: (key: string) => string;
};

export default function ControlTowerInsightsPanel({
  insights,
  t,
}: ControlTowerInsightsPanelProps) {
  return (
    <section className="rounded-[18px] border border-[rgba(148,163,184,0.14)] bg-white p-3 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#0f172a] sm:text-[18px]">
            {t("controlTower.factoryIntelligence")}
          </h2>
          <div className="mt-0.5 text-[11px] text-[#64748b]">
            {t("controlTower.intelligenceSubtitle")}
          </div>
        </div>

        <div className="rounded-full bg-[#f8fafc] px-2.5 py-0.5 text-[10px] font-medium text-[#475569]">
          {insights.length} {t("controlTower.keySignals")}
        </div>
      </div>

      <div className="space-y-2">
        {insights.map((item, index) => {
          const translated = translateInsightText(item.text, t);

          const toneClassName =
            index === 0
              ? "border-[#fecaca] bg-[#fff7f7]"
              : index === 1
              ? "border-[#fed7aa] bg-[#fffaf3]"
              : "border-[#dcfce7] bg-[#f7fcf8]";

          const badgeClassName =
            index === 0
              ? "bg-[#fee2e2] text-[#dc2626]"
              : index === 1
              ? "bg-[#fff7ed] text-[#ca8a04]"
              : "bg-[#ecfdf3] text-[#16a34a]";

          const badgeLabel =
            index === 0
              ? t("controlTower.attention")
              : index === 1
              ? t("controlTower.watch")
              : t("controlTower.stable");

          return (
            <div
              key={`${item.text}-${index}`}
              className={[
                "rounded-[14px] border px-3 py-2.5",
                toneClassName,
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 text-[12px] leading-[1.45] text-[#0f172a] sm:text-[13px]">
                  {renderInsightText(translated)}
                </div>

                <span
                  className={[
                    "shrink-0 rounded-full px-2 py-[3px] text-[10px] font-semibold",
                    badgeClassName,
                  ].join(" ")}
                >
                  {badgeLabel}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}