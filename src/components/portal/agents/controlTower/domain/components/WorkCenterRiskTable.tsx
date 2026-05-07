import { Fragment, useState } from "react";
import type { MesWorkCenterRow } from "@/lib/controlTower/types";
import type { SelectedWorkCenter } from "./TracePanel";

type Props = {
  rows: MesWorkCenterRow[];
  selected: SelectedWorkCenter | null;
  onSelect: (selected: SelectedWorkCenter | null) => void;
  t: (key: string) => string;
};

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString() : "0";
}
function qualityRate(okQty: number, totalQty: number): number {
  return totalQty > 0 ? (okQty / totalQty) * 100 : 0;
}

function workCenterQualityPct(
  row: MesWorkCenterRow
): number {
  const products = row.products ?? [];

  const totalOkQty = products.reduce(
    (sum, product) => sum + product.okQty,
    0
  );

  const totalQty = products.reduce(
    (sum, product) => sum + product.outputQty,
    0
  );

  return totalQty > 0
    ? (totalOkQty / totalQty) * 100
    : 0;
}
function ngRateClass(value: number): string {
  if (value >= 1) return "bg-red-50 text-red-700";
  if (value >= 0.05) return "bg-amber-50 text-amber-700";
  return "bg-slate-50 text-slate-600";
}

export function WorkCenterRiskTable({
  rows,
  selected,
  onSelect,
  t,
}: Props) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  function toggleExpand(key: string) {
    setExpanded((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  // ✅ NEW: detect if all expanded
  const allExpanded =
    rows.length > 0 &&
    rows.every((row) => expanded[`${row.plantId}_${row.workCenterCode}`]);

  // ✅ NEW: toggle all
  function toggleAll() {
    if (allExpanded) {
      setExpanded({});
    } else {
      const all: Record<string, boolean> = {};
      rows.forEach((row) => {
        all[`${row.plantId}_${row.workCenterCode}`] = true;
      });
      setExpanded(all);
    }
  }

  return (
    <div className="mt-3 hidden overflow-auto md:block">
      {/* ===== ACTION BAR (SMART TOGGLE) ===== */}
      <div className="mb-2 flex justify-end text-xs">
        <button
          onClick={toggleAll}
          className="flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 hover:bg-slate-100 transition"
        >
          <span>{allExpanded ? "▼" : "▶"}</span>
          {allExpanded
            ? t("controlTower.collapseAll")
            : t("controlTower.expandAll")}
        </button>
      </div>

      {/* ===== TABLE ===== */}
      <table className="w-full min-w-[760px] text-left text-xs">
        <thead className="text-slate-500">
          <tr>
            <th className="py-2 pr-2"></th>
            <th className="py-2 pr-3">{t("controlTower.table.plant")}</th>
            <th className="py-2 pr-3">{t("controlTower.table.workCenter")}</th>
<th className="py-2 pr-3">{t("controlTower.totalQty")}</th>
<th className="py-2 pr-3">{t("controlTower.qualityPct")}</th>
<th className="py-2 pr-3">{t("controlTower.ngPct")}</th>
<th className="py-2 pr-3">{t("controlTower.actions.ngQty")}</th>
<th className="py-2 pr-3">{t("controlTower.table.latest")}</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => {
            const key = `${row.plantId}_${row.workCenterCode}`;
            const isExpanded = expanded[key];

            const isSelected =
              selected?.plantId === row.plantId &&
              selected?.workCenterCode === row.workCenterCode &&
              !selected?.mitemCode;

            const products = row.products ?? [];

            return (
              <Fragment key={key}>
                {/* ===== WC ROW ===== */}
                <tr
                  className={`border-t border-slate-100 transition ${
                    isSelected ? "bg-blue-50" : "hover:bg-slate-50"
                  }`}
                >
                  <td className="py-2 pr-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(key);
                      }}
                      className="text-xs text-slate-400 hover:text-slate-700"
                    >
                      {isExpanded ? "▼" : "▶"}
                    </button>
                  </td>

                  <td
                    onClick={() =>
                      onSelect(
                        isSelected
                          ? null
                          : {
                              plantId: row.plantId,
                              workCenterCode: row.workCenterCode,
                            }
                      )
                    }
                    className={`cursor-pointer py-2 pr-3 font-semibold ${
                      isSelected ? "border-l-4 border-blue-600 pl-2" : "pl-3"
                    }`}
                  >
                    {row.plantId}
                  </td>

                  <td
                    onClick={() =>
                      onSelect(
                        isSelected
                          ? null
                          : {
                              plantId: row.plantId,
                              workCenterCode: row.workCenterCode,
                            }
                      )
                    }
                    className="cursor-pointer py-2 pr-3"
                  >
                    <div className="font-semibold">
                      {row.workCenterCode}
                    </div>
                    <div className="text-slate-500">
                      {row.workCenterName ?? "-"}
                    </div>
                  </td>

                  <td className="py-2 pr-3">
                    {formatNumber(row.outputQty)}
                  </td>

<td className="py-2 pr-3 font-semibold text-emerald-700">
  {workCenterQualityPct(row).toFixed(2)}%
</td>

<td className="py-2 pr-3 font-semibold">
  <span
    className={`rounded-full px-2 py-1 text-xs font-semibold ${ngRateClass(
      row.ngRatePct
    )}`}
  >
    {row.ngRatePct.toFixed(2)}%
  </span>
</td>

<td className="py-2 pr-3 font-semibold text-red-600">
  {formatNumber(row.ngQty)}
</td>

                  <td className="py-2 pr-3">
                    {row.latestReportTime || "-"}
                  </td>
                </tr>

                {/* ===== PRODUCT ROWS ===== */}
                {isExpanded &&
                  products.map((p) => {
                    const productKey = `${key}_${p.mitemCode}`;

                    const isProductSelected =
                      selected?.plantId === row.plantId &&
                      selected?.workCenterCode === row.workCenterCode &&
                      selected?.mitemCode === p.mitemCode;

                    return (
                      <tr
                        key={productKey}
                        onClick={() =>
                          onSelect(
                            isProductSelected
                              ? null
                              : {
                                  plantId: row.plantId,
                                  workCenterCode: row.workCenterCode,
                                  mitemCode: p.mitemCode,
                                  mitemName: p.mitemName,
                                }
                          )
                        }
                        className={`cursor-pointer text-[11px] transition ${
                          isProductSelected
                            ? "bg-blue-50"
                            : "bg-slate-50 hover:bg-blue-50/40"
                        }`}
                      >
                        <td></td>

                        <td className="py-1 pr-3 pl-6 text-slate-400">
                          ↳
                        </td>

                        <td className="py-1 pr-3">
                          <div className="font-medium">
                            {p.mitemCode}
                          </div>
                          <div className="text-slate-500">
                            {p.mitemName ?? "-"}
                          </div>
                        </td>

<td className="py-1 pr-3">
  {formatNumber(p.outputQty)}
</td>

<td className="py-1 pr-3 font-semibold text-emerald-700">
  {qualityRate(p.okQty, p.outputQty).toFixed(2)}%
</td>

<td className="py-1 pr-3 font-semibold">
  <span
    className={`rounded-full px-2 py-1 ${ngRateClass(p.ngRatePct)}`}
  >
    {p.ngRatePct.toFixed(2)}%
  </span>
</td>

<td className="py-1 pr-3 font-semibold text-red-600">
  {formatNumber(p.ngQty)}
</td>

<td className="py-1 pr-3 text-slate-400">
  {p.latestReportTime || "-"}
</td>
                      </tr>
                    );
                  })}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}