"use client";

import { Card } from "@/components/tracey/ui/Card";
import { Badge } from "@/components/tracey/ui/Badge";
import type { ApExceptionBucket } from "../../types";

type Props = {
  buckets: ApExceptionBucket[];
};

export default function ApExceptionBreakdownCard({ buckets }: Props) {
  if (!buckets || buckets.length === 0) return null;

  return (
    <Card title="Exception Breakdown" className="p-3">
      <div className="space-y-3">
        {buckets.map((b, idx) => (
          <div
            key={`${b.category}-${idx}`}
            className="border rounded-lg p-2"
            style={{
              borderColor:
                "color-mix(in srgb, var(--ax-text) 12%, transparent)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="font-semibold">{b.category}</div>

              {/* Remove tone if unsure about Badge tone union */}
              <Badge>{b.count}</Badge>
            </div>

            <div className="mt-2 space-y-2">
              {b.items.map((it, j) => (
                <div key={`${it.invoice}-${j}`} className="text-sm">
                  <div className="font-mono opacity-90">
                    {it.invoice}
                    {it.po ? ` | PO ${it.po}` : ""}
                    {it.item ? ` | Item ${it.item}` : ""}
                    {it.code ? ` | ${it.code}` : ""}
                  </div>
                  {it.action ? (
                    <div className="opacity-75 mt-1">
                      Action: {it.action}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}