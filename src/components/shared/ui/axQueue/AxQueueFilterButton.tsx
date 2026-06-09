import type { AxQueueFilter } from "./types";

type Props = {
  filter: AxQueueFilter;
  t: (key: string) => string;
  active?: boolean; // ✅ ADD THIS
};

export function AxQueueFilterButton({
  filter,
  t,
  active = false,
}: Props) {
  return (
    <button
      type="button"
      className={[
        "flex h-8 w-full items-center justify-between rounded-lg border px-3 text-[11px] font-medium transition",
        active
          ? "bg-blue-50 border-blue-300 text-blue-700"
          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
      ].join(" ")}
    >
      <span>{t(filter.label)}</span>

      <span className="text-slate-400">⌄</span>
    </button>
  );
}