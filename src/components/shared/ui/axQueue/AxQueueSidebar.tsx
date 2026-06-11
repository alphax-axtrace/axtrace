import type { ReactNode } from "react";

import { AxQueueStatRow } from "./AxQueueStatRow";

import type { AxQueueFilterGroup, AxQueueStat } from "./types";
import { useAxQueue } from "./state/AxQueueProvider";

type Props = {
  titleKey: string;
  t: (key: string) => string;

  stats: AxQueueStat[];
  filterGroups?: AxQueueFilterGroup[];

  onClearFilters?: () => void;

  footer?: ReactNode;
};

const STATS_GROUP_KEY = "__stats__";

export function AxQueueSidebar({
  titleKey,
  t,
  stats,
  filterGroups = [],
  onClearFilters,
  footer,
}: Props) {
  const { state, dispatch } = useAxQueue();

  const collapsibleGroupKeys = [
    STATS_GROUP_KEY,
    ...filterGroups.map((group) => group.key),
  ];

  const allGroupsCollapsed =
    collapsibleGroupKeys.length > 0 &&
    collapsibleGroupKeys.every((key) =>
      state.collapsedFilterGroupKeys.includes(key),
    );

  const statsCollapsed =
    state.collapsedFilterGroupKeys.includes(STATS_GROUP_KEY);

  const selectedValueCount = state.filters.reduce(
    (total, filter) => total + filter.values.length,
    0,
  );

  return (
    <aside className="flex h-full min-h-0 flex-col overflow-y-auto rounded-l-xl border-r border-slate-200 bg-white">
      {/* HEADER */}
      <div className="shrink-0 px-4 py-4">
        <h3 className="text-[15px] font-semibold text-slate-900">
          {t(titleKey)}
        </h3>

        {/* TOOLBAR */}
        <div className="mt-2 flex items-center gap-2 text-[10px]">
          <button
            type="button"
            onClick={() => {
              dispatch({
                type: "SET_COLLAPSED_FILTER_GROUPS",
                keys: allGroupsCollapsed ? [] : collapsibleGroupKeys,
              });
            }}
            className="font-medium text-slate-500 hover:text-slate-700"
          >
            {allGroupsCollapsed
              ? t("common.axQueue.expandAll")
              : t("common.axQueue.collapseAll")}
          </button>

          <span className="text-slate-300">•</span>

          <button
            type="button"
            onClick={() => {
              dispatch({ type: "CLEAR_FILTERS" });
              onClearFilters?.();
            }}
            className="font-medium text-slate-500 hover:text-slate-700"
          >
            {t("common.axQueue.clearAll")}
            {selectedValueCount > 0 ? ` (${selectedValueCount})` : ""}
          </button>
        </div>
      </div>

      {/* GROUPS */}
      <div className="min-h-0 flex-1 space-y-3 border-t border-slate-200 px-4 py-4">
        {/* STATS GROUP */}
        <div className="rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => {
              dispatch({
                type: "TOGGLE_FILTER_GROUP",
                key: STATS_GROUP_KEY,
              });
            }}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-bold text-slate-800"
          >
            <span>{t("common.axQueue.statsTitle")}</span>
            <span className="text-slate-400">{statsCollapsed ? "▶" : "▼"}</span>
          </button>

          {!statsCollapsed ? (
            <div className="space-y-2 border-t border-slate-100 px-2 py-2">
              {stats.map((stat) => {
                const isActive = state.selection?.statKey === stat.key;

                return (
                  <AxQueueStatRow
                    key={stat.key}
                    stat={{
                      ...stat,
                      active: isActive,
                    }}
                  />
                );
              })}
            </div>
          ) : null}
        </div>

        {/* FILTER GROUPS */}
        {filterGroups.map((group) => {
          const isCollapsed = state.collapsedFilterGroupKeys.includes(
            group.key,
          );

          const selectedValues =
            state.filters.find((filter) => filter.key === group.key)?.values ??
            [];

          return (
            <div
              key={group.key}
              className="rounded-xl border border-slate-200 bg-white"
            >
              <button
                type="button"
                onClick={() => {
                  dispatch({
                    type: "TOGGLE_FILTER_GROUP",
                    key: group.key,
                  });
                }}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-bold text-slate-800"
              >
                <span>{t(group.label)}</span>
                <span className="text-slate-400">
                  {isCollapsed ? "▶" : "▼"}
                </span>
              </button>

              {!isCollapsed ? (
                <div className="space-y-1 border-t border-slate-100 px-2 py-2">
                  {group.options.map((option) => {
                    const active = selectedValues.includes(option.value);

                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => {
                          dispatch({
                            type: "TOGGLE_FILTER_VALUE",
                            key: group.key,
                            value: option.value,
                          });
                        }}
                        className={[
                          "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] font-semibold transition",
                          active
                            ? "bg-blue-50 text-blue-700"
                            : "text-slate-600 hover:bg-slate-50",
                        ].join(" ")}
                      >
                        <span>{t(option.label)}</span>

                        {typeof option.count === "number" ? (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                            {option.count}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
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
