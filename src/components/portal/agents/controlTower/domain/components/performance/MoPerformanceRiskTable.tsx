import type { MoPerformanceRiskRow } from "@/lib/controlTower/types";

type Props = {
  rows: MoPerformanceRiskRow[];
  selectedMoCode: string | null;
  onSelect: (row: MoPerformanceRiskRow) => void;
  t: (key: string) => string;
};

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString() : "0";
}

function formatPct(value: number): string {
  return Number.isFinite(value) ? `${value.toFixed(2)}%` : "-";
}

function formatHours(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : "0.00";
}

function statusClass(value: string): string {
  const normalized = value.toLowerCase();

  if (normalized.includes("high") || normalized.includes("risk")) {
    return "bg-red-50 text-red-700";
  }

  if (normalized.includes("medium") || normalized.includes("review")) {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-emerald-50 text-emerald-700";
}

function mappingClass(value: string): string {
  const normalized = value.toUpperCase();

  if (normalized === "NEEDS_REVIEW") {
    return "bg-amber-50 text-amber-700";
  }

  if (normalized === "READY") {
    return "bg-emerald-50 text-emerald-700";
  }

  return "bg-slate-50 text-slate-600";
}

export function MoPerformanceRiskTable({
  rows,
  selectedMoCode,
  onSelect,
  t,
}: Props) {
  return (
    <div className="hidden overflow-auto md:block">
      <table className="w-full min-w-[980px] text-left text-xs">
        <thead className="text-slate-500">
          <tr>
            <th className="py-2 pr-3">
              {t("controlTower.performance.mo")}
            </th>
            <th className="py-2 pr-3">
              {t("controlTower.performance.product")}
            </th>
            <th className="py-2 pr-3">
              {t("controlTower.performance.actualOutput")}
            </th>
            <th className="py-2 pr-3">
              {t("controlTower.performance.expectedOutput")}
            </th>
            <th className="py-2 pr-3">
              {t("controlTower.performance.runtimeHours")}
            </th>
            <th className="py-2 pr-3">
              {t("controlTower.performance.performanceStatus")}
            </th>
            <th className="py-2 pr-3">
              {t("controlTower.performance.reviewRequiredPct")}
            </th>
            <th className="py-2 pr-3">
              {t("controlTower.performance.mappingStatus")}
            </th>
            <th className="py-2 pr-3">
              {t("controlTower.performance.readyRows")}
            </th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => {
            const isSelected = selectedMoCode === row.moCode;

            return (
              <tr
                key={`${row.plant}_${row.moCode}`}
                onClick={() => onSelect(row)}
                className={`cursor-pointer border-t border-slate-100 transition ${
                  isSelected ? "bg-blue-50" : "hover:bg-slate-50"
                }`}
              >
                <td
                  className={`py-2 pr-3 font-bold ${
                    isSelected
                      ? "border-l-4 border-blue-600 pl-2"
                      : "pl-3"
                  }`}
                >
                  <div>{row.moCode || "-"}</div>
                  <div className="text-[10px] font-semibold text-slate-400">
                    {row.plant || "-"}
                  </div>
                </td>

                <td className="py-2 pr-3">
                  <div className="font-semibold">
                    {row.mitemCode || "-"}
                  </div>
                  <div className="text-slate-500">
                    {row.mitemName || "-"}
                  </div>
                </td>

                <td className="py-2 pr-3">
                  {formatNumber(row.actualOutputQty)}
                </td>

                <td className="py-2 pr-3">
                  {formatNumber(row.expectedOutputQty)}
                </td>

                <td className="py-2 pr-3">
                  {formatHours(row.runtimeHours)}
                </td>

                <td className="py-2 pr-3">
                  <span
                    className={`rounded-full px-2 py-1 text-[11px] font-bold ${statusClass(
                      row.riskLevel
                    )}`}
                  >
                    {row.riskLevel || "-"}
                  </span>
                </td>

                <td className="py-2 pr-3 font-semibold text-amber-700">
                  {formatPct(row.reviewRequiredPct)}
                </td>

                <td className="py-2 pr-3">
                  <span
                    className={`rounded-full px-2 py-1 text-[11px] font-bold ${mappingClass(
                      row.mappingStatus
                    )}`}
                  >
                    {row.mappingStatus || "-"}
                  </span>
                </td>

                <td className="py-2 pr-3">
                  {formatNumber(row.readyRows)} /{" "}
                  {formatNumber(row.rowCount)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}