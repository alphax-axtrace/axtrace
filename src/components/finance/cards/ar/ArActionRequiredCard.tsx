"use client";

import { Card } from "@/components/tracey/ui/Card";
import type { ArSection } from "../../types";

type Props = {
  ar: ArSection;
};

export default function ArActionRequiredCard({ ar }: Props) {
  if (
    !ar.action_required_overdue_open ||
    ar.action_required_overdue_open.length === 0
  )
    return null;

  return (
    <Card
      title="Action Required (Overdue, OPEN)"
      className="p-3"
    >
      <div className="overflow-x-auto">
        <table className="min-w-[720px] w-full text-sm">
          <thead>
            <tr className="text-left opacity-70">
              <th className="py-2 pr-3">Invoice</th>
              <th className="py-2 pr-3">Customer</th>
              <th className="py-2 pr-3">Days</th>
              <th className="py-2 pr-3">Amount</th>
              <th className="py-2 pr-3">Due Date</th>
              <th className="py-2 pr-3">Suggested Action</th>
            </tr>
          </thead>
          <tbody>
            {ar.action_required_overdue_open.map((r, idx) => (
              <tr
                key={`${r.invoice}-${idx}`}
                className="border-t"
                style={{
                  borderColor:
                    "color-mix(in srgb, var(--ax-text) 10%, transparent)",
                }}
              >
                <td className="py-2 pr-3 font-mono">{r.invoice}</td>
                <td className="py-2 pr-3">{r.customer}</td>
                <td className="py-2 pr-3">{r.days_overdue}d</td>
                <td className="py-2 pr-3 font-mono">
                  {ar.summary.currency}{" "}
                  {r.amount.toLocaleString(undefined, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}
                </td>
                <td className="py-2 pr-3 font-mono">{r.due_date}</td>
                <td className="py-2 pr-3">{r.suggested_action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}