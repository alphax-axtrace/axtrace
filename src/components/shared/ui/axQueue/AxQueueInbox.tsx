"use client";

import { useAxQueue } from "./state/AxQueueProvider";
import type { AxQueueInboxItem } from "./state/types";

type Props = {
  t: (key: string) => string;
  onSelect?: (item: AxQueueInboxItem) => void;
};

function typeLabelKey(type: AxQueueInboxItem["type"]): string {
  switch (type) {
    case "finance":
      return "controlTower.validationQueue.type.finance";
    case "ops":
      return "controlTower.validationQueue.type.ops";
    case "control":
      return "controlTower.validationQueue.type.control";
    case "system":
      return "controlTower.validationQueue.type.system";
    default:
      return "controlTower.validationQueue.type.system";
  }
}

function statusLabelKey(status: AxQueueInboxItem["status"]): string {
  switch (status) {
    case "open":
      return "controlTower.validationQueue.status.open";
    case "pending":
      return "controlTower.validationQueue.status.inReview";
    case "resolved":
      return "controlTower.validationQueue.status.resolved";
    default:
      return "controlTower.validationQueue.status.open";
  }
}

export function AxQueueInbox({ t, onSelect }: Props) {
  const { state, dispatch } = useAxQueue();

  const items = state.inbox.items;

  if (!items.length) {
    return (
      <div className="p-6 text-sm text-slate-500">
        {t("controlTower.validationQueue.queue.empty")}
      </div>
    );
  }

  return (
    <div className="space-y-2 p-4">
      {items.map((item) => {
        const isSelected = state.selection?.itemId === item.id;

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
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  {item.title}
                </div>

                {item.subtitle ? (
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    {item.subtitle}
                  </div>
                ) : null}
              </div>

              <div className="text-[10px] text-slate-400 uppercase">
                {t(typeLabelKey(item.type))}
              </div>
            </div>

            <div className="mt-1 text-xs text-slate-500">
              {t("controlTower.validationQueue.fields.status")}:{" "}
              {t(statusLabelKey(item.status))}
            </div>
          </button>
        );
      })}
    </div>
  );
}
