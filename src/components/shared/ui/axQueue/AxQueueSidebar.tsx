import { ReactNode } from "react";

import { AxQueueStatRow } from "./AxQueueStatRow";
import { AxQueueFilterButton } from "./AxQueueFilterButton";

import type { AxQueueStat, AxQueueFilter } from "./types";
import { useAxQueue } from "./state/AxQueueProvider";

type Props = {
  titleKey: string;
  t: (key: string) => string;

  stats: AxQueueStat[];
  filters: AxQueueFilter[];

  onClearFilters?: () => void;

  footer?: ReactNode;
};

export function AxQueueSidebar({
  titleKey,
  t,
  stats,
  filters,
  onClearFilters,
  footer,
}: Props) {
  const { state, dispatch } = useAxQueue();

  return (
    <aside className="flex h-full min-h-0 flex-col overflow-y-auto rounded-l-xl border-r border-slate-200 bg-white">
      {/* HEADER */}
      <div className="shrink-0 px-4 py-4">
        <h3 className="text-[15px] font-semibold text-slate-900">
          {t(titleKey)}
        </h3>

        <div className="mt-4 space-y-2">
{stats.map((s) => {
  const isActive =
    state.selection?.statKey === s.key;

            return (
              <AxQueueStatRow
                key={s.key}
                stat={{
                  ...s,
                  active: isActive,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* FILTERS */}
      <div className="shrink-0 border-t border-slate-200 px-4 py-4">
        <h4 className="text-xs font-semibold text-slate-900">
          {t("common.axQueue.filtersTitle")}
        </h4>

        <div className="mt-3 space-y-2">
          {filters.map((f) => {
            const isActive = state.filters.some(
              (sf) =>
                sf.key === f.key &&
                sf.value === f.value,
            );

            return (
              <AxQueueFilterButton
                key={`${f.key}:${f.value}`}
                filter={f}
                active={isActive}   // ❗ pass separately, NOT inside object
                t={t}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            dispatch({ type: "CLEAR_FILTERS" });
            onClearFilters?.();
          }}
          className="mt-5 w-full text-center text-xs font-medium text-slate-500 hover:text-blue-600 transition"
        >
          {t("common.axQueue.clearFilters")}
        </button>
      </div>

      {/* FOOTER */}
      {footer ? (
        <div className="mt-auto border-t border-slate-200 px-4 py-3">
          {footer}
        </div>
      ) : null}
    </aside>
  );
}