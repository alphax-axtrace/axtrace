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

function ngRateClass(value: number): string {
  if (value >= 1) return "bg-red-50 text-red-700";
  if (value >= 0.05) return "bg-amber-50 text-amber-700";
  return "bg-slate-50 text-slate-600";
}

export function WorkCenterRiskTable({ rows, selected, onSelect, t }: Props) {
  return (
    <div className="mt-3 hidden overflow-auto md:block">
      <table className="w-full min-w-[760px] text-left text-xs">
        <thead className="text-slate-500">
          <tr>
            <th className="py-2 pr-3">{t("controlTower.table.plant")}</th>
            <th className="py-2 pr-3">{t("controlTower.table.workCenter")}</th>
            <th className="py-2 pr-3">{t("controlTower.table.output")}</th>
            <th className="py-2 pr-3">{t("controlTower.table.ngRate")}</th>
            <th className="py-2 pr-3">{t("controlTower.table.latest")}</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => {
            const isSelected =
              selected?.plantId === row.plantId &&
              selected?.workCenterCode === row.workCenterCode;

            return (
              <tr
                key={`${row.plantId}_${row.workCenterCode}`}
                onClick={() => {
                  onSelect(
                    isSelected
                      ? null
                      : {
                          plantId: row.plantId,
                          workCenterCode: row.workCenterCode,
                        }
                  );
                }}
                className={`cursor-pointer border-t border-slate-100 transition ${
                  isSelected ? "bg-blue-50" : "hover:bg-slate-50"
                }`}
              >
                <td
                  className={`py-2 pr-3 font-semibold ${
                    isSelected ? "border-l-4 border-blue-600 pl-2" : "pl-3"
                  }`}
                >
                  {row.plantId}
                </td>

                <td className="py-2 pr-3">
                  <div className="font-semibold">{row.workCenterCode}</div>
                  <div className="text-slate-500">
                    {row.workCenterName ?? "-"}
                  </div>
                </td>

                <td className="py-2 pr-3">{formatNumber(row.outputQty)}</td>

                <td className="py-2 pr-3 font-semibold">
                  <span
                    className={`rounded-full px-2 py-1 ${ngRateClass(
                      row.ngRatePct
                    )}`}
                  >
                    {row.ngRatePct.toFixed(2)}%
                  </span>
                </td>

                <td className="py-2 pr-3">{row.latestReportTime || "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}