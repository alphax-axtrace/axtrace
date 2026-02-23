// src/components/hr/cards/HrEntitlementsCard.tsx
"use client";

import { Card } from "@/components/tracey/ui/Card";
import type { HrEntitlement } from "../types";

export default function HrEntitlementsCard({
  entitlements,
  actionItems,
}: {
  entitlements?: HrEntitlement[];
  actionItems?: string[];
}) {
  const hasEntitlements = Boolean(entitlements?.length);
  const hasActions = Boolean(actionItems?.length);
  if (!hasEntitlements && !hasActions) return null;

  return (
    <Card title="Entitlements & Next Actions" className="p-3 sm:p-4 space-y-3">
      {hasEntitlements ? (
        <div className="space-y-2">
          {entitlements!.map((e, idx) => (
            <div
              key={`${e.name}-${idx}`}
              className="rounded-lg border border-[color-mix(in_srgb,var(--ax-text)_12%,transparent)] p-3"
            >
              <div className="font-medium">{e.name}</div>

              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                {e.eligibility ? (
                  <div>
                    <div className="text-xs opacity-70">Eligibility</div>
                    <div className="opacity-90">{e.eligibility}</div>
                  </div>
                ) : null}

                {e.calculation ? (
                  <div>
                    <div className="text-xs opacity-70">Calculation</div>
                    <div className="opacity-90">{e.calculation}</div>
                  </div>
                ) : null}

                {e.rule ? (
                  <div className="sm:col-span-2">
                    <div className="text-xs opacity-70">Rule</div>
                    <div className="opacity-90">{e.rule}</div>
                  </div>
                ) : null}

                {e.caveats ? (
                  <div className="sm:col-span-2">
                    <div className="text-xs opacity-70">Caveats</div>
                    <div className="opacity-90">{e.caveats}</div>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {hasActions ? (
        <div className="rounded-lg border border-[color-mix(in_srgb,var(--ax-text)_12%,transparent)] p-3">
          <div className="text-xs opacity-70 mb-2">Recommended Next Steps</div>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {actionItems!.map((a, i) => (
              <li key={i} className="opacity-90">
                {a}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}