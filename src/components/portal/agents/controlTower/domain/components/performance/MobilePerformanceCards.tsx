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

export function MobilePerformanceCards({
  rows,
  selectedMoCode,
  onSelect,
  t,
}: Props) {
  return (
    <div className="mt-3 space-y-2 md:hidden">
      {rows.map((row) => {
        const isSelected = selectedMoCode === row.moCode;

        return (
          <button
            key={`${row.plant}_${row.moCode}`}
            type="button"
            onClick={() => onSelect(row)}
            className={`w-full rounded-2xl border p-3 text-left shadow-sm transition ${
              isSelected
                ? "border-blue-300 bg-blue-50"
                : "border-slate-100 bg-white hover:bg-slate-50"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-black text-slate-950">
                  {row.moCode || "-"}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {row.plant || "-"} · {row.mitemCode || "-"}
                </div>
              </div>

              <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-black text-amber-700">
                {row.mappingStatus || "-"}
              </span>
            </div>

            <div className="mt-2 text-xs font-semibold text-slate-700">
              {row.mitemName || "-"}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <Metric
                label={t("controlTower.performance.actualOutput")}
                value={formatNumber(row.actualOutputQty)}
              />
              <Metric
                label={t("controlTower.performance.expectedOutput")}
                value={formatNumber(row.expectedOutputQty)}
              />
              <Metric
                label={t("controlTower.performance.runtimeHours")}
                value={formatHours(row.runtimeHours)}
              />
              <Metric
                label={t("controlTower.performance.reviewRequiredPct")}
                value={formatPct(row.reviewRequiredPct)}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-2 py-2">
      <div className="text-[10px] font-bold text-slate-400">
        {label}
      </div>
      <div className="mt-1 font-black text-slate-950">{value}</div>
    </div>
  );
}