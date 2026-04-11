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
   ====================================================================== */

"use client";

import { useMemo, useState } from "react";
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

function getActivityIconKey(title: string): "alert" | "clock" | "check" | "calendar" {
  const t = title.toLowerCase();

  if (t.includes("check-in")) return "alert";
  if (t.includes("arrival")) return "clock";
  if (t.includes("payment")) return "check";
  if (t.includes("booking")) return "calendar";

  return "clock";
}

function getActivityIconClasses(status: RoomActivityItem["status"]) {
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

function ActivityIcon({
  iconKey,
}: {
  iconKey: "alert" | "clock" | "check" | "calendar";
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
}: {
  item: RoomActivityItem;
}) {
  const iconKey = getActivityIconKey(item.title);

  return (
    <div className="rounded-[22px] border border-neutral-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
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
          <div className="text-[14px] font-semibold leading-5 text-neutral-900">
            {item.time} · {item.title}
          </div>

          <div className="mt-0.5 text-[13px] leading-5 text-neutral-500">
            {item.detail}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RoomControlLiveActivitySection({
  items,
}: RoomControlLiveActivitySectionProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const visibleItems = useMemo(() => items.slice(0, 3), [items]);
  const remainingCount = Math.max(items.length - visibleItems.length, 0);

  return (
    <>
      <section className="overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="px-5 pb-4 pt-5">
          <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-neutral-900">
            Live Activity
          </h2>
        </div>

        <div className="space-y-2 px-4 pb-4">
          {visibleItems.map((item) => (
            <ActivityCard key={item.id} item={item} />
          ))}

          {remainingCount > 0 ? (
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="w-full rounded-[18px] border border-dashed border-neutral-200 bg-neutral-50 px-4 py-3 text-left text-sm font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-700"
            >
              +{remainingCount} more activity item{remainingCount > 1 ? "s" : ""}
            </button>
          ) : null}
        </div>
      </section>

      {isDrawerOpen ? (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close activity drawer"
            onClick={() => setIsDrawerOpen(false)}
            className="absolute inset-0 bg-black/20 backdrop-blur-[1px]"
          />

          <div className="absolute right-0 top-0 h-full w-full max-w-[380px] border-l border-neutral-200 bg-white shadow-2xl">
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
                <div>
                  <h3 className="text-[18px] font-semibold text-neutral-900">
                    All Activity
                  </h3>
                  <p className="mt-1 text-sm text-neutral-500">
                    Full room operations timeline
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label="Close"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-50"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
                {items.map((item) => (
                  <ActivityCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}