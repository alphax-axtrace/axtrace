import { ReactNode } from "react";

type Props = {
  children: ReactNode;
  onClear?: () => void;
  t: (key: string) => string;
};

export function AxQueueFilterPanel({
  children,
  onClear,
  t,
}: Props) {
  return (
    <div className="border-t border-slate-200 px-4 py-4">
      {/* FILTER CONTENT */}
      <div className="space-y-2">{children}</div>

      {/* ACTION FOOTER */}
      <div className="mt-4 flex items-center justify-between">
        <span className="text-[11px] text-slate-400">
          {t("common.axQueue.activeFilters")}
        </span>

        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-slate-500 hover:text-blue-600 transition"
        >
          {t("common.axQueue.clearFilters")}
        </button>
      </div>
    </div>
  );
}