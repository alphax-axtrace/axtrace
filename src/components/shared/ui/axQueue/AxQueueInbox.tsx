"use client";

import { useAxQueue } from "./state/AxQueueProvider";
import type { AxQueueInboxItem } from "./state/types";

type Props = {
  onSelect?: (item: AxQueueInboxItem) => void;
};

const typeLabelMap: Record<AxQueueInboxItem["type"], string> = {
  finance: "Finance",
  ops: "Operations",
  control: "Control Tower",
  system: "System",
};

const statusLabelMap: Record<AxQueueInboxItem["status"], string> = {
  open: "Open",
  pending: "Pending",
  resolved: "Resolved",
};

/* =========================
   SAFE ACCESS HELPERS
========================= */

function safeTypeLabel(type: string): string {
  if (type in typeLabelMap) {
    return typeLabelMap[type as keyof typeof typeLabelMap];
  }
  return "System";
}

function safeStatusLabel(status: string): string {
  if (status in statusLabelMap) {
    return statusLabelMap[status as keyof typeof statusLabelMap];
  }
  return "Open";
}

export function AxQueueInbox({ onSelect }: Props) {
  const { state, dispatch } = useAxQueue();

  const items = state.inbox.items;

  if (!items.length) {
    return (
      <div className="p-6 text-sm text-slate-500">
        No items in queue.
      </div>
    );
  }

  return (
    <div className="space-y-2 p-4">
      {items.map((item) => {
        const isSelected =
          state.selection?.itemId === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              dispatch({
                type: "SELECT_ITEM",
                itemId: item.id,
              });

              onSelect?.(item);
            }}
            className={[
              "w-full rounded-lg border p-3 text-left transition",
              isSelected
                ? "bg-blue-50 border-blue-300"
                : "bg-white border-slate-200 hover:bg-slate-50",
            ].join(" ")}
          >
            {/* HEADER */}
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-900">
                {item.title}
              </div>

              <div className="text-[10px] text-slate-400 uppercase">
                {safeTypeLabel(item.type)}
              </div>
            </div>

            {/* STATUS */}
            <div className="mt-1 text-xs text-slate-500">
              Status: {safeStatusLabel(item.status)}
            </div>
          </button>
        );
      })}
    </div>
  );
}