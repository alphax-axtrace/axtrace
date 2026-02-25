"use client";

import { Card } from "@/components/tracey/ui/Card";
import { Badge } from "@/components/tracey/ui/Badge";
import type { ArSection } from "../../types";

type Props = {
  ar: ArSection;
};

function buildEmailPrefill(e: ArSection["chaser_emails"][number]): string {
  return `Subject: ${e.subject}
To: ${e.to}
${e.cc ? `CC: ${e.cc}\n` : ""}Invoice no: ${e.invoice}
Customer name: ${e.customer}
Outstanding amount: ${e.currency} ${e.amount}
Due date: ${e.due_date}
Days overdue: ${e.days_overdue}
Suggested action: ${e.suggested_action}

Hello ${e.customer},
This is a reminder that invoice ${e.invoice} remains outstanding. Please advise payment status or any disputes.
Thank you.`;
}

export default function ArChaserEmailsCard({ ar }: Props) {
  if (!ar.chaser_emails || ar.chaser_emails.length === 0) return null;

  return (
    <Card title="Chaser Emails" className="p-3">
      <div className="space-y-2">
        {ar.chaser_emails.map((e, idx) => (
          <div
            key={`${e.invoice}-${idx}`}
            className="border rounded-lg p-2"
            style={{
              borderColor:
                "color-mix(in srgb, var(--ax-text) 12%, transparent)",
            }}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="font-semibold">{e.subject}</div>

              {/* Remove tone if unsure about Badge Tone union */}
              <Badge>{e.suggested_action}</Badge>
            </div>

            <div className="text-sm opacity-80 mt-1">
              To: {e.to}
              {e.cc ? (
                <span className="opacity-70"> • CC: {e.cc}</span>
              ) : null}
            </div>

            <div className="text-sm opacity-80 mt-1">
              {e.invoice} • {e.customer} • {e.currency}{" "}
              {e.amount.toLocaleString()} • Due {e.due_date} •{" "}
              {e.days_overdue}d overdue
            </div>

            <div className="mt-2">
              <button
                type="button"
                className="px-3 py-1.5 rounded-md text-sm"
                style={{
                  background:
                    "color-mix(in srgb, var(--ax-text) 10%, transparent)",
                  border:
                    "1px solid color-mix(in srgb, var(--ax-text) 12%, transparent)",
                }}
                onClick={() =>
                  navigator.clipboard?.writeText(buildEmailPrefill(e))
                }
              >
                Copy Email Prefill
              </button>
            </div>
          </div>
        ))}
      </div>

      {ar.disclaimer ? (
        <div className="text-xs opacity-60 mt-3">
          {ar.disclaimer}
        </div>
      ) : null}
    </Card>
  );
}