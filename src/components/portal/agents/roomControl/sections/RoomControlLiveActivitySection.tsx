/* ======================================================================
   src/components/portal/agents/roomControl/sections/RoomControlLiveActivitySection.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Live activity section for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: live activity section
   - KEEP: strict typing
   - KEEP: no any

   2026-04-11 (compact dashboard refine)
   - CHANGE: show top 3 items only for dashboard compactness
   - ADD: "+X more" summary footer

   2026-04-11 (wow polish)
   - ADD: semantic icons per activity
   - ADD: clickable drawer for remaining activity
   - REFINE: tighter, more premium layout
   - KEEP: no business logic change

   2026-04-11 (react compiler fix)
   - FIX: avoid creating icon components during render
   - KEEP: same visual output and interaction

   2026-04-12 (wow live refine)
   - ADD: i18n via useI18n()
   - ADD: live status chip in header
   - ADD: newest-item highlight treatment
   - REFINE: activity cards to feel more like live event feed
   - REFINE: drawer copy to be dictionary-driven
   - FIX: keep t() usage single-argument compatible
   - KEEP: same props contract
   ====================================================================== */

"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  X,
} from "lucide-react";
import type { RoomActivityItem } from "../types";

type RoomControlLiveActivitySectionProps = {
  items: RoomActivityItem[];
};

type ActivityIconKey = "alert" | "clock" | "check" | "calendar";

function getActivityIconKey(title: string): ActivityIconKey {
  const normalized = title.toLowerCase();

  if (normalized.includes("check-in")) {
    return "alert";
  }

  if (normalized.includes("arrival")) {
    return "clock";
  }

  if (normalized.includes("payment")) {
    return "check";
  }

  if (normalized.includes("booking")) {
    return "calendar";
  }

  return "clock";
}

function getActivityIconClasses(status: RoomActivityItem["status"]): string {
  switch (status) {
    case "attention":
      return "border-rose-200 bg-rose-50 text-rose-600";
    case "watch":
      return "border-amber-200 bg-amber-50 text-amber-600";
    case "stable":
      return "border-emerald-200 bg-emerald-50 text-emerald-600";
    default:
      return "border-neutral-200 bg-neutral-50 text-neutral-500";
  }
}

function getActivityCardClasses(
  status: RoomActivityItem["status"],
  isLatest: boolean,
): string {
  const base =
    "rounded-[22px] border px-4 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-all duration-300";

  if (status === "attention") {
    return [
      base,
      isLatest
        ? "border-rose-200 bg-[linear-gradient(180deg,#fff1f2_0%,#ffffff_100%)] shadow-[0_8px_22px_rgba(244,63,94,0.10)]"
        : "border-rose-100 bg-white",
    ].join(" ");
  }

  if (status === "watch") {
    return [
      base,
      isLatest
        ? "border-amber-200 bg-[linear-gradient(180deg,#fffbeb_0%,#ffffff_100%)] shadow-[0_8px_22px_rgba(245,158,11,0.10)]"
        : "border-amber-100 bg-white",
    ].join(" ");
  }

  if (status === "stable") {
    return [
      base,
      isLatest
        ? "border-emerald-200 bg-[linear-gradient(180deg,#ecfdf5_0%,#ffffff_100%)] shadow-[0_8px_22px_rgba(16,185,129,0.09)]"
        : "border-neutral-200 bg-white",
    ].join(" ");
  }

  return `${base} border-neutral-200 bg-white`;
}

function getStatusDotClasses(status: RoomActivityItem["status"]): string {
  switch (status) {
    case "attention":
      return "bg-rose-500";
    case "watch":
      return "bg-amber-500";
    case "stable":
      return "bg-emerald-500";
    default:
      return "bg-neutral-400";
  }
}

function ActivityIcon({
  iconKey,
}: {
  iconKey: ActivityIconKey;
}) {
  if (iconKey === "alert") {
    return <AlertTriangle size={15} strokeWidth={2.2} />;
  }

  if (iconKey === "check") {
    return <CheckCircle2 size={15} strokeWidth={2.2} />;
  }

  if (iconKey === "calendar") {
    return <CalendarPlus size={15} strokeWidth={2.2} />;
  }

  return <Clock size={15} strokeWidth={2.2} />;
}

function ActivityCard({
  item,
  isLatest = false,
  latestLabel,
}: {
  item: RoomActivityItem;
  isLatest?: boolean;
  latestLabel: string;
}) {
  const iconKey = getActivityIconKey(item.title);

  return (
    <div
      className={[
        getActivityCardClasses(item.status, isLatest),
        isLatest ? "animate-[activityLiftIn_0.45s_ease-out]" : "",
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        <div
          className={[
            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
            getActivityIconClasses(item.status),
          ].join(" ")}
        >
          <ActivityIcon iconKey={iconKey} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={[
                "h-2 w-2 shrink-0 rounded-full",
                getStatusDotClasses(item.status),
                isLatest ? "animate-pulse" : "",
              ].join(" ")}
            />

            <div className="min-w-0 text-[14px] font-semibold leading-5 text-neutral-900">
              {item.time} · {item.title}
            </div>

            {isLatest ? (
              <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-sky-700">
                {latestLabel}
              </span>
            ) : null}
          </div>

          <div className="mt-0.5 text-[13px] leading-5 text-neutral-500">
            {item.detail}
          </div>
        </div>
      </div>
    </div>
  );
}

function getMoreItemsLabel(
  count: number,
  singleLabel: string,
  pluralLabel: string,
): string {
  return count === 1
    ? `+${count} ${singleLabel}`
    : `+${count} ${pluralLabel}`;
}

export function RoomControlLiveActivitySection({
  items,
}: RoomControlLiveActivitySectionProps) {
  const { t } = useI18n();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const visibleItems = useMemo(() => items.slice(0, 3), [items]);
  const remainingCount = Math.max(items.length - visibleItems.length, 0);

  return (
    <>
      <style jsx>{`
        @keyframes activityLiftIn {
          0% {
            transform: translateY(8px);
            opacity: 0.55;
          }
          100% {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>

      <section className="overflow-hidden rounded-[28px] border border-neutral-200 bg-[linear-gradient(180deg,#ffffff_0%,#fcfcfd_100%)] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_24px_rgba(16,24,40,0.04)]">
        <div className="flex items-center justify-between px-5 pb-4 pt-5">
          <div className="min-w-0">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-neutral-900">
              {t("roomControl.liveActivity.title")}
            </h2>
            <p className="mt-0.5 text-[12px] text-neutral-500">
              {t("roomControl.liveActivity.subtitle")}
            </p>
          </div>

          <div className="ml-3 inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
            <span className="h-2 w-2 rounded-full bg-sky-500 animate-pulse" />
            {t("roomControl.liveActivity.live")}
          </div>
        </div>

        <div className="space-y-2 px-4 pb-4">
          {visibleItems.map((item, index) => (
            <ActivityCard
              key={item.id}
              item={item}
              isLatest={index === 0}
              latestLabel={t("roomControl.liveActivity.latest")}
            />
          ))}

          {remainingCount > 0 ? (
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="w-full rounded-[18px] border border-dashed border-neutral-200 bg-neutral-50 px-4 py-3 text-left text-sm font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-700"
            >
              {getMoreItemsLabel(
                remainingCount,
                t("roomControl.liveActivity.moreSingle"),
                t("roomControl.liveActivity.morePlural"),
              )}
            </button>
          ) : null}
        </div>
      </section>

      {isDrawerOpen ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label={t("roomControl.liveActivity.closeDrawerAriaLabel")}
            onClick={() => setIsDrawerOpen(false)}
            className="absolute inset-0 bg-black/20 backdrop-blur-[1px]"
          />

          <div className="absolute right-0 top-0 h-full w-full max-w-[380px] border-l border-neutral-200 bg-white shadow-2xl">
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
                <div>
                  <h3 className="text-[18px] font-semibold text-neutral-900">
                    {t("roomControl.liveActivity.drawerTitle")}
                  </h3>
                  <p className="mt-1 text-sm text-neutral-500">
                    {t("roomControl.liveActivity.drawerSubtitle")}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label={t("roomControl.liveActivity.closeButtonAriaLabel")}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-50"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
                {items.map((item, index) => (
                  <ActivityCard
                    key={item.id}
                    item={item}
                    isLatest={index === 0}
                    latestLabel={t("roomControl.liveActivity.latest")}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}