"use client";
import type { ReactNode } from "react";
import { useAxQueue } from "./state/AxQueueProvider";
import type { AxQueueInboxItem } from "./state/types";

type Props = {
  t?: (key: string) => string;
  onSelect?: (item: AxQueueInboxItem) => void;
  renderExpandedItem?: (item: AxQueueInboxItem) => ReactNode;
};

function typeLabelKey(type: AxQueueInboxItem["type"]): string {
  switch (type) {
    case "finance":
      return "common.axQueue.type.finance";
    case "ops":
      return "common.axQueue.type.ops";
    case "control":
      return "common.axQueue.type.control";
    case "system":
      return "common.axQueue.type.system";
    default:
      return "common.axQueue.type.system";
  }
}

function statusLabelKey(status: AxQueueInboxItem["status"]): string {
  switch (status) {
    case "open":
      return "common.axQueue.status.open";
    case "pending":
      return "common.axQueue.status.pending";
    case "resolved":
      return "common.axQueue.status.resolved";
    default:
      return "common.axQueue.status.open";
  }
}

export function AxQueueInbox({
  t = (key) => key,
  onSelect,
  renderExpandedItem,
}: Props) {
  const { state, dispatch } = useAxQueue();

  const items = state.inbox.items;

  if (!items.length) {
    return (
      <div className="p-6 text-sm text-slate-500">
        {t("common.axQueue.empty")}
      </div>
    );
  }

  return (
    <div className="space-y-2 p-3">
      {items.map((item) => {
        const isSelected = state.selection?.itemId === item.id;

        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => {
                dispatch({
                  type: "SELECT_ITEM",
                  itemId: item.id,
                });

                onSelect?.(item);
              }}
              className={[
                "w-full rounded-lg border px-3 py-2 text-left transition",
                isSelected
                  ? "border-blue-300 bg-blue-50"
                  : "border-slate-200 bg-white hover:bg-slate-50",
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {item.title}
                  </div>

                  {item.subtitle ? (
                    <div className="mt-0.5 truncate text-[10px] font-medium text-slate-400">
                      {item.subtitle}
                    </div>
                  ) : null}

                  {item.meta ? (
                    <div className="mt-1 truncate text-[11px] leading-4 text-slate-500">
                      {item.meta}
                    </div>
                  ) : null}

                  {item.metaLines?.length ? (
                    <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1">
                      {item.metaLines.map((line) => (
                        <span
                          key={line}
                          className="truncate text-[11px] leading-4 text-slate-500"
                        >
                          {line}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="rounded-full border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    {t(statusLabelKey(item.status))}
                  </span>

                  <span className="text-[10px] font-semibold uppercase text-slate-400">
                    {t(typeLabelKey(item.type))}
                  </span>
                </div>
              </div>
            </button>

            {isSelected && renderExpandedItem ? renderExpandedItem(item) : null}
          </div>
        );
      })}
    </div>
  );
}
