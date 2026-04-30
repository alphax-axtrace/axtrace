import type { MesTraceResponse } from "@/lib/controlTower/types";

export type SelectedWorkCenter = {
  plantId: string;
  workCenterCode: string;
};

type Props = {
  traceData: MesTraceResponse | null;
  traceLoading: boolean;
  traceError: string | null;
  selected: SelectedWorkCenter | null;
  onClearSelected: () => void;
  t: (key: string) => string;
};

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString() : "0";
}

function displayStatus(value: string, t: (key: string) => string): string {
  if (value === "complete") return t("controlTower.statusComplete");
  if (value === "partial") return t("controlTower.statusPartial");
  if (value === "delayed") return t("controlTower.statusDelayed");
  if (value === "reported") return t("controlTower.statusReported");
  return value || "-";
}

export function TracePanel({
  traceData,
  traceLoading,
  traceError,
  selected,
  onClearSelected,
  t,
}: Props) {
  return (
    <div className="rounded-[22px] border border-blue-100 bg-white/95 p-3 shadow-[0_18px_40px_rgba(30,64,175,0.10)] sm:p-4 xl:sticky xl:top-4">
      <h2 className="text-[16px] font-bold">{t("controlTower.trace.title")}</h2>

      {!selected ? (
        <div className="mt-3 text-sm text-slate-500">
          {t("controlTower.trace.empty")}
        </div>
      ) : traceLoading ? (
        <div className="mt-3 text-sm text-slate-500">
          {t("controlTower.loading")}
        </div>
      ) : traceError ? (
        <div className="mt-3 text-sm text-red-600">
          {t("controlTower.error")}: {traceError}
        </div>
      ) : traceData ? (
        <div className="mt-3 space-y-3">
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-4 text-xs text-slate-700 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-900">
                {traceData.trace.plantId} / {traceData.trace.workCenterCode}
              </div>

              <button
                type="button"
                onClick={onClearSelected}
                className="text-xs text-blue-600 hover:underline"
              >
                {t("controlTower.close")}
              </button>
            </div>

            <div className="mt-1">
              {traceData.trace.rows.length} {t("controlTower.traceSummary")}{" "}
              {
                new Set(
                  traceData.trace.rows
                    .map((row) => row.processName)
                    .filter(Boolean)
                ).size
              }{" "}
              {t("controlTower.traceSummaryProcesses")}{" "}
              {traceData.trace.rows.reduce((sum, row) => sum + row.ngQty, 0)}.
            </div>
          </div>

          <div className="max-h-[520px] space-y-2 overflow-auto pr-1">
            {traceData.trace.rows.slice(0, 50).map((row, index) => (
              <div
                key={`${row.reportId}_${row.reportDate}_${row.processName}_${
                  row.personName ?? ""
                }_${index}`}
                className="rounded-2xl border border-slate-100 bg-white p-3 text-xs shadow-sm hover:border-blue-200 hover:bg-blue-50/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold">{row.reportId}</div>
                  <div className="text-slate-500">{row.reportDate}</div>
                </div>

                <div className="mt-3 space-y-2 text-slate-600">
                  <div className="flex justify-between">
                    <div>
                      <div className="text-[11px] text-slate-400">
                        {t("controlTower.trace.process")}
                      </div>
                      <div className="font-semibold text-slate-900">
                        {row.processName || "-"}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">
                        {t("controlTower.trace.operator")}
                      </div>
                      <div className="font-semibold text-slate-900">
                        {row.personName || "-"}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between">
                    <div>
                      <div className="text-[11px] text-slate-400">
                        {t("controlTower.trace.okQty")}
                      </div>
                      <div className="font-semibold text-slate-900">
                        {formatNumber(row.okQty)}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">
                        {t("controlTower.trace.ngQty")}
                      </div>
                      <div
                        className={
                          row.ngQty > 0
                            ? "font-bold text-red-600"
                            : "font-semibold text-slate-900"
                        }
                      >
                        {formatNumber(row.ngQty)}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-400">
                      {t("controlTower.trace.status")}
                    </div>
                    <div className="font-semibold text-slate-900">
                      {displayStatus(row.status || "", t)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-3 text-sm text-slate-500">
          {t("controlTower.trace.empty")}
        </div>
      )}
    </div>
  );
}