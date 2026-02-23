// src/components/hr/adapters/hydrateHrReportForDemo.ts

import type { HrReport } from "../types";

export function hydrateHrReportForDemo(partial?: Partial<HrReport>): HrReport {
  return {
    audience: "hr",
    confidence: 88,
    statusLabel: "Ready",
    executiveSummary:
      "Employees with ≥ 3 months service are entitled to paid annual leave. Leave increases with service length and is pro-rated for incomplete years.",
    policySummary:
      "### Policy Summary\n- Annual leave entitlement depends on length of continuous service.\n- Pro-rating applies when the employee has not completed 12 months.\n- Keep written leave records and approval trail for audit readiness.\n",
    entitlements: [
      {
        name: "Annual Leave",
        eligibility: "After 3 months continuous service",
        calculation: "7 days for first 12 months; +1 day per subsequent 12 months up to 14 days",
        caveats: "If < 12 months in the year, entitlement is proportionate to completed months",
      },
    ],
    actionItems: [
      "Confirm employee start date and service continuity.",
      "Check company policy for any enhanced entitlement beyond statutory baseline.",
      "Document pro-ration method and approval in HRIS for audit trail.",
    ],
    risks: [
      {
        level: "medium",
        title: "Incorrect pro-ration",
        detail: "Pro-ration errors may cause under/over allocation and disputes.",
        mitigation: "Standardize pro-ration formula in HRIS and add approval checks.",
      },
    ],
    references: [
      {
        title: "Singapore MOM — Employment Act (Annual Leave)",
        source: "MOM",
        url: "https://www.mom.gov.sg/employment-practices/leave/annual-leave",
      },
    ],
    ...partial,
  };
}