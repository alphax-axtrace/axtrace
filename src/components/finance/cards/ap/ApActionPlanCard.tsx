"use client";

import { Card } from "@/components/tracey/ui/Card";

type Props = {
  items: string[];
};

export default function ApActionPlanCard({ items }: Props) {
  if (!items || items.length === 0) return null;

  return (
    <Card
      title="Action Plan (Next 24–48 Hours)"
      className="p-3"
    >
      <ul className="space-y-2 text-sm">
        {items.map((s, idx) => (
          <li key={`${s}-${idx}`} className="flex gap-2">
            <span className="mt-[2px] opacity-60">☐</span>
            <span className="opacity-90">{s}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}