import type {
  MesTraceResponse,
  MesWorkCenterRow,
} from "@/lib/controlTower/types";
import type { SelectedWorkCenter } from "./TracePanel";
import { formatInt, formatNumber, formatPercent, n } from "@/lib/utils/number";

type Props = {
  rows: MesWorkCenterRow[];
  selected: SelectedWorkCenter | null;
  traceData: MesTraceResponse | null;
  traceLoading: boolean;
  traceError: string | null;
  onSelect: (selected: SelectedWorkCenter | null) => void;
  t: (key: string) => string;
};

function qualityRate(okQty: number, totalQty: number): number {
  return totalQty > 0 ? (okQty / totalQty) * 100 : 0;
}

function qualityFromNgRate(ngRatePct: number): number {
  return 100 - ngRatePct;
}
function ngRateClass(value: number): string {
  if (value >= 1) return "bg-red-50 text-red-700";
  if (value >= 0.05) return "bg-amber-50 text-amber-700";
  return "bg-slate-50 text-slate-600";
}
function MobileMetric({
  label,
  value,
  strong = false,
  danger = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="rounded-xl bg-slate-50 px-2 py-2">
      <div className="text-[10px] font-medium text-slate-400">{label}</div>

      <div
        className={`mt-1 font-bold ${
          strong
            ? "text-emerald-700"
            : danger
              ? "text-red-600"
              : "text-slate-900"
        }`}
      >
        {value}
      </div>
    </div>
  );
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
        const isSameWorkCenter =
          selected?.plantId === row.plantId &&
          selected?.workCenterCode === row.workCenterCode;

        const isWcSelected = isSameWorkCenter && !selected?.mitemCode;
        const products = row.products ?? [];

        return (
          <div key={`${row.plantId}_${row.workCenterCode}_mobile_wrap`}>
            <button
              type="button"
              onClick={() => {
                onSelect(
                  isWcSelected
                    ? null
                    : {
                        plantId: row.plantId,
                        workCenterCode: row.workCenterCode,
                      },
                );
              }}
              className={`w-full rounded-2xl border p-3 text-left shadow-sm ${
                isSameWorkCenter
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

                <div className="shrink-0 text-right">
                  <div className="text-xs font-bold text-emerald-700">
                    {qualityFromNgRate(row.ngRatePct).toFixed(2)}%
                  </div>
                  <div
                    className={`mt-1 rounded-full px-2 py-1 text-[10px] font-semibold ${ngRateClass(
                      row.ngRatePct,
                    )}`}
                  >
                    NG {Number(row.ngRatePct ?? 0).toFixed(2)}%
                  </div>
                </div>
              </div>

              <div className="mt-3 flex justify-between text-[11px] text-slate-500">
                <span>
                  {t("controlTower.totalQty")}: {formatNumber(row.outputQty)}
                </span>
                <span>
                  {t("controlTower.actions.ngQty")}: {formatNumber(row.ngQty)}
                </span>
                <span>{row.latestReportTime || "-"}</span>
              </div>
            </button>

            {isSameWorkCenter && products.length > 0 && (
              <div className="mt-2 space-y-1 rounded-2xl border border-blue-100 bg-white p-2 shadow-sm">
                <div className="px-1 text-[11px] font-bold text-blue-700">
                  {t("controlTower.table.product")}
                </div>

                {products.map((product) => {
                  const isProductSelected =
                    selected?.plantId === row.plantId &&
                    selected?.workCenterCode === row.workCenterCode &&
                    selected?.mitemCode === product.mitemCode;

                  return (
                    <button
                      key={`${row.plantId}_${row.workCenterCode}_${product.mitemCode}_mobile`}
                      type="button"
                      onClick={() =>
                        onSelect(
                          isProductSelected
                            ? {
                                plantId: row.plantId,
                                workCenterCode: row.workCenterCode,
                              }
                            : {
                                plantId: row.plantId,
                                workCenterCode: row.workCenterCode,
                                mitemCode: product.mitemCode,
                                mitemName: product.mitemName,
                              },
                        )
                      }
                      className={`w-full rounded-xl border px-2 py-2 text-left text-[11px] transition ${
                        isProductSelected
                          ? "border-blue-200 bg-blue-50"
                          : "border-slate-100 bg-slate-50 hover:bg-blue-50/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900">
                            {product.mitemCode}
                          </div>
                          <div className="mt-0.5 truncate text-slate-500">
                            {product.mitemName ?? "-"}
                          </div>
                          <div className="mt-1 text-[10px] font-semibold text-blue-600">
                            PO: {formatInt(product.poCount)}{" "}
                            {isProductSelected ? "▲" : "▼"}
                          </div>

                          {isProductSelected &&
                          (product.moList?.length ?? 0) > 0 ? (
                            <div className="mt-1 space-y-0.5 text-[10px] text-slate-400">
                              {(product.moList ?? []).map((mo) => (
                                <div key={`${product.mitemCode}_${mo}`}>
                                  {mo}
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="font-bold text-emerald-700">
                            {formatPercent(
                              (n(product.okQty) / n(product.outputQty)) * 100,
                            )}
                          </div>
                          <div
                            className={`mt-1 rounded-full px-2 py-1 text-[10px] font-semibold ${ngRateClass(
                              product.ngRatePct,
                            )}`}
                          >
                            NG {formatPercent(product.ngRatePct)}
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 flex justify-between text-slate-500">
                        <span>
                          {t("controlTower.table.output")}:{" "}
                          {formatNumber(product.outputQty)}
                        </span>
                        <span>
                          {t("controlTower.actions.ngQty")}:{" "}
                          {formatNumber(product.ngQty)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {isSameWorkCenter && (
              <div className="mt-2 rounded-2xl border border-blue-100 bg-white p-3 text-xs shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">
                      {t("controlTower.trace.title")}
                    </div>

                    {selected?.mitemCode ? (
                      <div className="mt-1 rounded-full bg-blue-100 px-2 py-1 text-[11px] font-semibold text-blue-700">
                        {selected.mitemCode}
                        {selected.mitemName ? ` · ${selected.mitemName}` : ""}
                      </div>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelect(null)}
                    className="text-[11px] font-semibold text-blue-600"
                  >
                    {t("controlTower.close")}
                  </button>
                </div>

                {traceLoading ? (
                  <div className="mt-2 text-slate-500">
                    {t("controlTower.loading")}
                  </div>
                ) : traceError ? (
                  <div className="mt-2 text-red-600">{traceError}</div>
                ) : traceData ? (
                  (() => {
                    const traceRows = traceData.trace.rows;
                    const totalOkQty = traceRows.reduce(
                      (sum, row) => sum + row.okQty,
                      0,
                    );
                    const totalNgQty = traceRows.reduce(
                      (sum, row) => sum + row.ngQty,
                      0,
                    );
                    const totalQty = totalOkQty + totalNgQty;
                    const qualityPct =
                      totalQty > 0 ? (totalOkQty / totalQty) * 100 : 0;
                    const ngPct =
                      totalQty > 0 ? (totalNgQty / totalQty) * 100 : 0;

                    return (
                      <div className="mt-2 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <MobileMetric
                            label={t("controlTower.qualityPct")}
                            value={formatPercent(qualityPct)}
                            strong
                          />
                          <MobileMetric
                            label={t("controlTower.ngPct")}
                            value={formatPercent(ngPct)}
                          />
                          <MobileMetric
                            label={t("controlTower.trace.okQty")}
                            value={formatNumber(totalOkQty)}
                          />
                          <MobileMetric
                            label={t("controlTower.trace.ngQty")}
                            value={formatNumber(totalNgQty)}
                            danger
                          />
                          <MobileMetric
                            label={t("controlTower.totalQty")}
                            value={formatNumber(totalQty)}
                          />
                          <MobileMetric
                            label={t("controlTower.rawMesEvidence")}
                            value={`${traceRows.length}`}
                          />
                        </div>

                        <div className="rounded-xl bg-slate-50 px-2 py-2 text-[11px] text-slate-600">
                          {traceRows.length} {t("controlTower.traceSummary")}{" "}
                          {
                            new Set(
                              traceRows
                                .map((traceRow) => traceRow.processName)
                                .filter(Boolean),
                            ).size
                          }{" "}
                          {t("controlTower.traceSummaryProcesses")}{" "}
                          {formatNumber(totalNgQty)}.
                        </div>

                        {traceRows.slice(0, 5).map((traceRow, index) => (
                          <div
                            key={`${traceRow.reportId}_${traceRow.reportDate}_${traceRow.mitemCode ?? ""}_${index}_mobile_trace`}
                            className="rounded-xl border border-slate-100 bg-slate-50 px-2 py-2"
                          >
                            <div className="flex justify-between gap-2">
                              <div className="font-semibold text-slate-900">
                                {traceRow.processName || "-"}
                              </div>
                              <div className="text-slate-500">
                                {traceRow.reportDate || "-"}
                              </div>
                            </div>

                            <div className="mt-1 text-[11px] text-slate-500">
                              {traceRow.mitemCode || "-"}
                              {traceRow.mitemName
                                ? ` · ${traceRow.mitemName}`
                                : ""}
                            </div>

                            <div className="mt-2 flex justify-between text-[11px]">
                              <span>
                                {t("controlTower.trace.operator")}:{" "}
                                <b>{traceRow.personName || "-"}</b>
                              </span>
                              <span>
                                {t("controlTower.trace.ngQty")}:{" "}
                                <b
                                  className={
                                    traceRow.ngQty > 0
                                      ? "text-red-600"
                                      : "text-slate-900"
                                  }
                                >
                                  {formatNumber(traceRow.ngQty)}
                                </b>
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()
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
