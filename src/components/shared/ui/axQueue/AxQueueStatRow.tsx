import type { AxTone } from "@/lib/axUi/axTone";
import { useAxQueue } from "./state/AxQueueProvider";

export type AxQueueStat = {
  key: string; // ✅ ADD THIS (critical fix)
  label: string;
  value: string | number;
  tone: AxTone;
  active?: boolean;
  reviewed?: boolean;
};

export function AxQueueStatRow({ stat }: { stat: AxQueueStat }) {
  const { dispatch, state } = useAxQueue();

  const toneMap: Record<AxTone, string> = {
    info: "bg-blue-100 text-blue-700",
    success: "bg-green-100 text-green-700",
    warning: "bg-amber-100 text-amber-700",
    danger: "bg-red-100 text-red-700",
    neutral: "bg-slate-100 text-slate-600",
  };

  const dotMap: Record<AxTone, string> = {
    info: "bg-blue-600",
    success: "bg-green-600",
    warning: "bg-amber-600",
    danger: "bg-red-600",
    neutral: "bg-slate-400",
  };

  const isActive =
    state.selection?.statKey === stat.key;

  return (
    <div
      onClick={() =>
        dispatch({
          type: "SELECT_STAT",
          statKey: stat.key, // ✅ FIXED (was label)
        })
      }
      className={[
        "flex h-9 items-center justify-between rounded-lg px-3 text-xs font-semibold cursor-pointer",
        isActive
          ? "bg-slate-100 text-slate-900"
          : "text-slate-700 hover:bg-slate-50",
      ].join(" ")}
    >
      <span className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${dotMap[stat.tone]}`} />
        {stat.label}
      </span>

      <span
        className={[
          "rounded-full px-2 py-0.5 text-[10px]",
          isActive
            ? "bg-slate-200 text-slate-800"
            : toneMap[stat.tone],
        ].join(" ")}
      >
        {stat.value}
      </span>
    </div>
  );
}