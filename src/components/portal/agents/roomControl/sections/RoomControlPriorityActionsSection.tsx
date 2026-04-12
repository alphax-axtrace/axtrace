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

   2026-04-12
   - FIX: remove hardcoded English i18n leaks
   - FIX: support titleKey / noteKey fallback rendering
   - REFINE: improve premium card polish without changing action logic
   - REFINE: keep mobile spacing compact and readable
   ====================================================================== */

"use client";

import {
  AlertTriangle,
  BadgeCheck,
  CreditCard,
  LogIn,
} from "lucide-react";

import { useI18n } from "@/i18n/LanguageProvider";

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

function getPriorityLabel(
  priority: RoomActionItem["priority"],
  t: (key: string) => string,
): string {
  switch (priority) {
    case "high":
      return t("roomControl.priority.high");
    case "medium":
      return t("roomControl.priority.medium");
    case "low":
      return t("roomControl.priority.low");
    default:
      return priority;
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
  const { t } = useI18n();

  const resolvedActions = actions.map((action) => ({
    ...action,
    resolvedTitle: action.titleKey ? t(action.titleKey) : action.title,
    resolvedNote: action.noteKey ? t(action.noteKey) : action.note,
  }));

  const bannerTitle = resolvedActions[0]?.resolvedTitle;
  const bannerText = bannerTitle
    ? `${t("roomControl.priority.nextCritical")} ${bannerTitle}`
    : t("roomControl.priority.noCritical");

  return (
    <section className="overflow-hidden rounded-[24px] border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_28px_rgba(16,24,40,0.05)] xl:rounded-[28px]">
      <div className="px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-neutral-900 sm:text-[18px]">
          {t("roomControl.priority.title")}
        </h2>

        <div className="mt-3 rounded-[16px] border border-amber-200 bg-[linear-gradient(180deg,rgba(255,251,235,1)_0%,rgba(254,243,199,0.76)_100%)] px-3 py-2 text-[12px] font-medium text-amber-700 shadow-[0_1px_2px_rgba(16,24,40,0.03)] sm:px-3.5 sm:py-2.5 sm:text-[13px]">
          {bannerText}
        </div>
      </div>

      <div className="space-y-3 px-3 pb-3 sm:px-4 sm:pb-4">
        {resolvedActions.map((action) => {
          const iconKey = getPriorityIconKey(
            action.priority,
            action.resolvedTitle,
          );

          return (
            <div
              key={action.id}
              className={[
                "rounded-[20px] border border-neutral-200 bg-[linear-gradient(180deg,rgba(255,255,255,1)_0%,rgba(250,250,250,0.92)_100%)] px-3.5 py-3.5",
                "shadow-[0_1px_2px_rgba(16,24,40,0.03)]",
                "border-l-4",
                "sm:rounded-[22px] sm:px-4 sm:py-4",
                getPriorityAccent(action.priority),
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={[
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border sm:h-10 sm:w-10",
                      getPriorityIconClasses(action.priority),
                    ].join(" ")}
                  >
                    <PriorityIcon iconKey={iconKey} />
                  </div>

                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold leading-5 text-neutral-900 sm:text-[15px] sm:leading-6">
                      {action.resolvedTitle}
                    </div>

                    {action.resolvedNote ? (
                      <div className="mt-1 text-[12px] leading-5 text-neutral-500 sm:text-sm">
                        {action.resolvedNote}
                      </div>
                    ) : null}
                  </div>
                </div>

                <span
                  className={[
                    "shrink-0 rounded-full px-2.5 py-1",
                    "text-[10px] font-semibold uppercase tracking-[0.04em] sm:px-3 sm:text-[11px]",
                    getPriorityBadgeClasses(action.priority),
                  ].join(" ")}
                >
                  {getPriorityLabel(action.priority, t)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}