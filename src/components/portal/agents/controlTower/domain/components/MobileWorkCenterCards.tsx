import type {
  MesTraceResponse,
  MesWorkCenterRow,
} from "@/lib/controlTower/types";
import type { SelectedWorkCenter } from "./TracePanel";

type Props = {
  rows: MesWorkCenterRow[];
  selected: SelectedWorkCenter | null;
  traceData: MesTraceResponse | null;
  traceLoading: boolean;
  traceError: string | null;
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

export function MobileWorkCenterCards({
  rows,
  selected,
  traceData,
  traceLoading,
  traceError,
  onSelect,
  t,
}: Props) {
  return (
    <div className="mt-3 space-y-2 md:hidden">
      {rows.slice(0, 10).map((row) => {
        const isSelected =
          selected?.plantId === row.plantId &&
          selected?.workCenterCode === row.workCenterCode;

        return (
          <div key={`${row.plantId}_${row.workCenterCode}_mobile_wrap`}>
            <button
              type="button"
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
              className={`w-full rounded-2xl border p-3 text-left shadow-sm ${
                isSelected
                  ? "border-blue-200 bg-blue-50"
                  : "border-slate-100 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    {row.plantId} · {row.workCenterCode}
                  </div>
                  <div className="mt-1 truncate text-[11px] text-slate-500">
                    {row.workCenterName ?? "-"}
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${ngRateClass(
                    row.ngRatePct
                  )}`}
                >
                  {row.ngRatePct.toFixed(2)}%
                </span>
              </div>

              <div className="mt-3 flex justify-between text-[11px] text-slate-500">
                <span>{formatNumber(row.outputQty)}</span>
                <span>{row.latestReportTime || "-"}</span>
              </div>
            </button>

            {isSelected && (
              <div className="mt-2 rounded-2xl border border-blue-100 bg-white p-3 text-xs shadow-sm">
                <div className="font-bold text-slate-900">
                  {t("controlTower.trace.title")}
                </div>

                {traceLoading ? (
                  <div className="mt-2 text-slate-500">
                    {t("controlTower.loading")}
                  </div>
                ) : traceError ? (
                  <div className="mt-2 text-red-600">{traceError}</div>
                ) : traceData ? (
                  <div className="mt-2 space-y-2">
                    {traceData.trace.rows.slice(0, 3).map((r, index) => (
                      <div
                        key={`${r.reportId}_${index}`}
                        className="rounded-xl bg-slate-50 p-2"
                      >
                        <div className="flex justify-between">
                          <span className="font-semibold">
                            {r.processName}
                          </span>
                          <span className="text-slate-500">
                            {r.reportDate}
                          </span>
                        </div>

                        <div className="mt-1 text-slate-600">
                          {t("controlTower.trace.operator")}:{" "}
                          {r.personName || "-"}
                        </div>

                        <div className="mt-1 flex justify-between">
                          <span>
                            {t("controlTower.trace.okQty")}:{" "}
                            {formatNumber(r.okQty)}
                          </span>
                          <span className="font-bold text-red-600">
                            {t("controlTower.trace.ngQty")}:{" "}
                            {formatNumber(r.ngQty)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-2 text-slate-500">
                    {t("controlTower.trace.empty")}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}