import type { ReactNode } from "react";
import type { AxTone } from "@/lib/axUi/axTone";
import { useAxQueue } from "./state/AxQueueProvider";

type Props = {
  title: string;
  subtitle?: string;

  metaLeft?: ReactNode;
  metaRight?: ReactNode;

  tone?: AxTone;

  itemId: string;

  onClick?: () => void;
};

function getBorderClass(tone: AxTone): string {
  switch (tone) {
    case "info":
      return "border-blue-200";
    case "success":
      return "border-green-200";
    case "warning":
      return "border-amber-200";
    case "danger":
      return "border-red-200";
    case "neutral":
    default:
      return "border-slate-200";
  }
}

export function AxQueueItemRow({
  title,
  subtitle,
  metaLeft,
  metaRight,
  tone = "neutral",
  onClick,
  itemId,
}: Props) {
  const { state, dispatch } = useAxQueue();

  const selected = state.selection?.itemId === itemId;

  return (
    <button
      type="button"
      onClick={() => {
        dispatch({
          type: "SELECT_ITEM",
          itemId,
        });

        onClick?.();
      }}
      className={[
        "w-full rounded-xl border p-3 text-left transition",
        selected
          ? "bg-blue-50 border-blue-300"
          : `bg-white hover:bg-slate-50 ${getBorderClass(tone)}`,
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900">
            {title}
          </div>

          {subtitle ? (
            <div className="mt-0.5 text-xs text-slate-500">
              {subtitle}
            </div>
          ) : null}
        </div>

        <div className="flex gap-2">{metaRight}</div>
      </div>

      {metaLeft ? (
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
          {metaLeft}
        </div>
      ) : null}
    </button>
  );
}