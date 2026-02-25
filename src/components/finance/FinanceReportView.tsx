/* =========================================================
   src/components/finance/FinanceReportView.tsx
   ✅ Backward compatible:
      - prefers legacy report.default_tab (if present)
      - else uses report.mode (current schema)
      - else defaults to "ar"
   ✅ No `any` (eslint safe)
   ✅ No TS error when default_tab is missing on FinanceReport type
   ========================================================= */

"use client";

import { useMemo, useState } from "react";
import type { FinanceMode, FinanceReport } from "./types";

import FinanceExecutionHeaderCard from "./cards/FinanceExecutionHeaderCard";
import FinanceKpiStripCard from "./cards/FinanceKpiStripCard";

// AP
import ApSummaryCard from "./cards/ap/ApSummaryCard";
import ApExceptionsChartCard from "./cards/ap/ApExceptionsChartCard";
import ApExceptionBreakdownCard from "./cards/ap/ApExceptionBreakdownCard";
import ApActionPlanCard from "./cards/ap/ApActionPlanCard";

// AR
import ArSummaryCard from "./cards/ar/ArSummaryCard";
import ArAgingChartsCard from "./cards/ar/ArAgingChartsCard";
import ArTopExposureCard from "./cards/ar/ArTopExposureCard";
import ArActionRequiredCard from "./cards/ar/ArActionRequiredCard";
import ArChaserEmailsCard from "./cards/ar/ArChaserEmailsCard";

type Props = {
  report: FinanceReport;
  className?: string;
};

// Legacy payloads may still send `default_tab`.
// We keep it typed without `any`.
type LegacyFinanceReport = FinanceReport & {
  default_tab?: FinanceMode | null;
};

function isMode(v: unknown): v is FinanceMode {
  return v === "ap" || v === "ar" || v === "control_tower";
}

export default function FinanceReportView({ report, className }: Props) {
  const initialTab: FinanceMode = useMemo(() => {
    const legacyTab = (report as LegacyFinanceReport).default_tab;

    // Priority: legacy default_tab -> report.mode -> "ar"
    const wanted = isMode(legacyTab) ? legacyTab : report.mode;

    // This view only renders AP/AR content; if "control_tower" is requested,
    // fall back to AR (or AP if AR missing).
    if (wanted === "ap" || wanted === "ar") return wanted;

    // Default fallback (prefer AR; if missing, AP)
    if (report.ar) return "ar";
    if (report.ap) return "ap";
    return "ar";
  }, [report]);

  const [tab, setTab] = useState<FinanceMode>(initialTab);

  return (
    <div className={["space-y-2", className ?? ""].join(" ")}>
      <FinanceExecutionHeaderCard report={report} tab={tab} onTab={setTab} />
      <FinanceKpiStripCard kpis={report.kpis} />

      {tab === "ap" ? (
        report.ap ? (
          <div className="space-y-2">
            <ApSummaryCard ap={report.ap} />
            <ApExceptionsChartCard chart={report.ap.exceptions_by_category} />
            <ApExceptionBreakdownCard buckets={report.ap.breakdown} />
            <ApActionPlanCard items={report.ap.action_plan_24_48h} />
          </div>
        ) : (
          <div className="opacity-70 text-sm">No AP payload found.</div>
        )
      ) : null}

      {tab === "ar" ? (
        report.ar ? (
          <div className="space-y-2">
            <ArSummaryCard ar={report.ar} />
            <ArAgingChartsCard ar={report.ar} />
            <ArTopExposureCard ar={report.ar} />
            <ArTopExposureCard ar={report.ar} />
            <ArActionRequiredCard ar={report.ar} />
            <ArChaserEmailsCard ar={report.ar} />
          </div>
        ) : (
          <div className="opacity-70 text-sm">No AR payload found.</div>
        )
      ) : null}
    </div>
  );
}