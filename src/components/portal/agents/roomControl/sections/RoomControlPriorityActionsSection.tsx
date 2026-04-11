/* ======================================================================
   src/components/portal/agents/roomControl/sections/RoomControlPriorityActionsSection.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Priority actions section for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: priority actions section
   - KEEP: strict typing
   - KEEP: no any

   2026-04-11 (layout refine)
   - REFINE: tighten card density and hierarchy
   - REFINE: align panel closer to Room Control mockup
   - KEEP: same props and action rendering logic

   2026-04-11 (wow polish)
   - ADD: small semantic status icons per action
   - ADD: intelligence banner above actions
   - REFINE: stronger action scanning and visual hierarchy
   - KEEP: existing data contract and badge logic
   ====================================================================== */

import {
  AlertTriangle,
  BadgeCheck,
  CreditCard,
  LogIn,
} from "lucide-react";
import { getPriorityBadgeClasses } from "../selectors";
import type { RoomActionItem } from "../types";

type RoomControlPriorityActionsSectionProps = {
  actions: RoomActionItem[];
};

type PriorityIconKey = "login" | "payment" | "alert" | "check";

function getPriorityAccent(priority: RoomActionItem["priority"]): string {
  switch (priority) {
    case "high":
      return "border-l-rose-400";
    case "medium":
      return "border-l-sky-400";
    case "low":
      return "border-l-emerald-400";
    default:
      return "border-l-neutral-300";
  }
}

function getPriorityIconKey(
  priority: RoomActionItem["priority"],
  title: string,
): PriorityIconKey {
  const lowerTitle = title.toLowerCase();

  if (lowerTitle.includes("check-in")) {
    return "login";
  }

  if (lowerTitle.includes("payment") || lowerTitle.includes("invoice")) {
    return "payment";
  }

  if (priority === "high") {
    return "alert";
  }

  return "check";
}

function getPriorityIconClasses(
  priority: RoomActionItem["priority"],
): string {
  switch (priority) {
    case "high":
      return "border-rose-200 bg-rose-50 text-rose-600";
    case "medium":
      return "border-sky-200 bg-sky-50 text-sky-600";
    case "low":
      return "border-emerald-200 bg-emerald-50 text-emerald-600";
    default:
      return "border-neutral-200 bg-neutral-50 text-neutral-500";
  }
}

function PriorityIcon({
  iconKey,
}: {
  iconKey: PriorityIconKey;
}) {
  if (iconKey === "login") {
    return <LogIn size={16} strokeWidth={2.2} />;
  }

  if (iconKey === "payment") {
    return <CreditCard size={16} strokeWidth={2.2} />;
  }

  if (iconKey === "alert") {
    return <AlertTriangle size={16} strokeWidth={2.2} />;
  }

  return <BadgeCheck size={16} strokeWidth={2.2} />;
}

export function RoomControlPriorityActionsSection({
  actions,
}: RoomControlPriorityActionsSectionProps) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="px-5 pb-3 pt-5">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-neutral-900">
          Priority Actions
        </h2>

        <div className="mt-3 rounded-[16px] border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] font-medium text-amber-700">
          Next critical: Room B check-in in 10 mins
        </div>
      </div>

      <div className="space-y-3 px-4 pb-4">
        {actions.map((action) => {
          const iconKey = getPriorityIconKey(action.priority, action.title);

          return (
            <div
              key={action.id}
              className={[
                "rounded-[22px] border border-neutral-200 bg-white px-4 py-4",
                "shadow-[0_1px_2px_rgba(16,24,40,0.03)]",
                "border-l-4",
                getPriorityAccent(action.priority),
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={[
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border",
                      getPriorityIconClasses(action.priority),
                    ].join(" ")}
                  >
                    <PriorityIcon iconKey={iconKey} />
                  </div>

                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold leading-6 text-neutral-900">
                      {action.title}
                    </div>

                    {action.note ? (
                      <div className="mt-1 text-sm leading-5 text-neutral-500">
                        {action.note}
                      </div>
                    ) : null}
                  </div>
                </div>

                <span
                  className={[
                    "shrink-0 rounded-full px-3 py-1",
                    "text-[11px] font-semibold uppercase tracking-[0.04em]",
                    getPriorityBadgeClasses(action.priority),
                  ].join(" ")}
                >
                  {action.priority}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}