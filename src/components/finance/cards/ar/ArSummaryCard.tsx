"use client";

import { Card } from "@/components/tracey/ui/Card";
import type { ArSection } from "../../types";

type Props = {
  ar: ArSection;
};

export default function ArSummaryCard({ ar }: Props) {
  const s = ar.summary;

  return (
    <Card title="AR Executive Summary" className="p-3">
      <div className="mt-1 text-sm space-y-1 opacity-90">
        <div>Total invoices: {s.total_invoices}</div>
        <div>
          Total outstanding: {s.currency}{" "}
          {s.total_outstanding.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </div>
        <div>Overdue invoices: {s.overdue_invoices}</div>
        {s.highest_risk_bucket ? (
          <div>
            Highest risk bucket: {s.highest_risk_bucket}
            {typeof s.highest_risk_amount === "number"
              ? ` — ${s.currency} ${s.highest_risk_amount.toLocaleString()}`
              : ""}
          </div>
        ) : null}
      </div>

      {ar.key_alerts && ar.key_alerts.length > 0 ? (
        <div className="mt-3">
          <div className="text-xs font-semibold opacity-70">Key alerts</div>
          <ul className="text-sm mt-1 space-y-1">
            {ar.key_alerts.map((a) => (
              <li key={a} className="opacity-90">
                • {a}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {ar.executive_insights && ar.executive_insights.length > 0 ? (
        <div className="mt-3">
          <div className="text-xs font-semibold opacity-70">
            Executive insights
          </div>
          <ul className="text-sm mt-1 space-y-1">
            {ar.executive_insights.slice(0, 3).map((a) => (
              <li key={a} className="opacity-90">
                • {a}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}