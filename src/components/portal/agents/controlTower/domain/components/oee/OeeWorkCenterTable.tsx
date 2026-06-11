import { Fragment, useState } from "react";
import type { OeeMetricChildRow, OeeMetricWorkCenterRow } from "./types";

type Props = {
  rows: OeeMetricWorkCenterRow[];
  selectedId: string | null;
  selectedChildId: string | null;
  onSelectWorkCenter: (row: OeeMetricWorkCenterRow) => void;
  onSelectChild: (
    row: OeeMetricWorkCenterRow,
    child: OeeMetricChildRow,
  ) => void;
  t: (key: string) => string;
};

function toneClass(
  tone: "default" | "good" | "warning" | "bad" = "default",
): string {
  if (tone === "good") return "text-emerald-700";
  if (tone === "warning") return "text-amber-700";
  if (tone === "bad") return "text-red-600";
  return "text-slate-700";
}

export function OeeWorkCenterTable({
  rows,
  selectedId,
  selectedChildId,
  onSelectWorkCenter,
  onSelectChild,
  t,
}: Props) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const allExpanded = rows.length > 0 && rows.every((row) => expanded[row.id]);

  function toggleExpand(id: string) {
    setExpanded((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }

  function toggleAll() {
    if (allExpanded) {
      setExpanded({});
      return;
    }

    const next: Record<string, boolean> = {};
    rows.forEach((row) => {
      next[row.id] = true;
    });
    setExpanded(next);
  }

  return (
    <div className="mt-3 hidden overflow-auto md:block">
      <div className="mb-2 flex justify-end text-xs">
        <button
          type="button"
          onClick={toggleAll}
          className="flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 transition hover:bg-slate-100"
        >
          <span>{allExpanded ? "▼" : "▶"}</span>
          {allExpanded
            ? t("controlTower.collapseAll")
            : t("controlTower.expandAll")}
        </button>
      </div>

      <table className="w-full min-w-[760px] text-left text-xs">
        <thead className="text-slate-500">
          <tr>
            <th className="py-2 pr-2"></th>
            <th className="py-2 pr-3">{t("controlTower.table.plant")}</th>
            <th className="py-2 pr-3">{t("controlTower.table.workCenter")}</th>
            {rows[0]?.metrics.map((metric) => (
              <th key={metric.label} className="py-2 pr-3">
                {metric.label}
              </th>
            ))}
            <th className="py-2 pr-3">{t("controlTower.table.latest")}</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => {
            const isExpanded = expanded[row.id];
            const isSelected = selectedId === row.id && !selectedChildId;

            return (
              <Fragment key={row.id}>
                <tr
                  className={`border-t border-slate-100 transition ${
                    isSelected ? "bg-blue-50" : "hover:bg-slate-50"
                  }`}
                >
                  <td className="py-2 pr-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        toggleExpand(row.id);
                      }}
                      className="relative z-10 rounded px-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      {isExpanded ? "▼" : "▶"}
                    </button>
                  </td>

                  <td
                    onClick={() => onSelectWorkCenter(row)}
                    className={`cursor-pointer py-2 pr-3 font-semibold ${
                      isSelected ? "border-l-4 border-blue-600 pl-2" : "pl-3"
                    }`}
                  >
                    {row.plantId}
                  </td>

                  <td
                    onClick={() => onSelectWorkCenter(row)}
                    className="cursor-pointer py-2 pr-3"
                  >
                    <div className="font-semibold">
                      {row.workCenterCode || "-"}
                    </div>
                    <div className="text-slate-500">
                      {row.workCenterName ?? "-"}
                    </div>
                  </td>

                  {row.metrics.map((metric) => (
                    <td
                      key={`${row.id}_${metric.label}`}
                      className={`py-2 pr-3 font-semibold ${toneClass(
                        metric.tone,
                      )}`}
                    >
                      {metric.value}
                    </td>
                  ))}

                  <td className="py-2 pr-3">{row.latestActivityTime || "-"}</td>
                </tr>

                {isExpanded
                  ? row.children.map((child) => {
                      const isChildSelected =
                        selectedId === row.id && selectedChildId === child.id;

                      return (
                        <tr
                          key={child.id}
                          onClick={() => onSelectChild(row, child)}
                          className={`cursor-pointer text-[11px] transition ${
                            isChildSelected
                              ? "bg-blue-50"
                              : "bg-slate-50 hover:bg-blue-50/40"
                          }`}
                        >
                          <td></td>

                          <td className="py-1 pr-3 pl-6 text-slate-400">↳</td>

                          <td className="py-1 pr-3">
                            <div className="font-medium">{child.label}</div>
                            <div className="text-slate-500">
                              {child.sublabel ?? "-"}
                            </div>
                            {child.meta ? (
                              <div className="mt-0.5 text-[10px] font-semibold text-blue-600">
                                {child.meta}
                              </div>
                            ) : null}
                          </td>

                          {child.metrics.map((metric) => (
                            <td
                              key={`${child.id}_${metric.label}`}
                              className={`py-1 pr-3 font-semibold ${toneClass(
                                metric.tone,
                              )}`}
                            >
                              {metric.value}
                            </td>
                          ))}

                          <td className="py-1 pr-3 text-slate-400">-</td>
                        </tr>
                      );
                    })
                  : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
