import type {
  OperationSummary,
  ProductionOrderSummary,
} from "@/lib/controlTower/services/mes/buildTraceValidationSummary";

type Props = {
  summaries: ProductionOrderSummary[];
  t: (key: string) => string;
};

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString() : "0";
}

function formatPct(value: number): string {
  return Number.isFinite(value) ? `${value.toFixed(2)}%` : "-";
}

export function ProductionOrderSummaryCard({
  summaries,
  t,
}: Props) {
  if (summaries.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-slate-950">
            {t("controlTower.productionOrderSummary")}
          </h3>
<p className="mt-1 text-[11px] text-slate-500">
  {t("controlTower.productionOrders")} ({summaries.length})
</p>
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        {summaries.slice(0, 20).map((summary) => (
          <div
            key={`${summary.productCode}_${summary.moCode}`}
            className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
          >
            <div className="grid grid-cols-[minmax(0,1.5fr)_0.7fr_0.7fr] gap-2">
              <div className="min-w-0">
                <div className="truncate text-[12px] font-black text-slate-950">
                  {summary.moCode}
                </div>
                <div className="mt-0.5 truncate text-[10px] text-slate-500">
                  {summary.productCode}
                  {summary.productName !== "-"
                    ? ` · ${summary.productName}`
                    : ""}
                </div>
              </div>

              <div className="text-right">
                <div className="text-[10px] text-slate-400">
                  {t("controlTower.qualityPct")}
                </div>
                <div className="text-[12px] font-black text-emerald-700">
                  {formatPct(summary.qualityRatePct)}
                </div>
              </div>

              <div className="text-right">
                <div className="text-[10px] text-slate-400">
                  {t("controlTower.trace.ngQty")}
                </div>
                <div
                  className={
                    summary.ngQty > 0
                      ? "text-[12px] font-black text-red-600"
                      : "text-[12px] font-black text-slate-900"
                  }
                >
                  {formatNumber(summary.ngQty)}
                </div>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-4 gap-2 rounded-lg bg-white px-2 py-1.5 text-[10px]">
              <CompactMetric
                label={t("controlTower.trace.okQty")}
                value={formatNumber(summary.okQty)}
              />
              <CompactMetric
                label={t("controlTower.totalQty")}
                value={formatNumber(summary.totalQty)}
              />
              <CompactMetric
                label={t("controlTower.uniqueMesReports")}
                value={formatNumber(summary.reportCount)}
              />
              <CompactMetric
                label={t("controlTower.latestMesReport")}
                value={summary.latestReport}
                compact
              />
            </div>

            <CompactOperationSummary
              operations={summary.operations}
              t={t}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function CompactOperationSummary({
  operations,
  t,
}: {
  operations: OperationSummary[];
  t: (key: string) => string;
}) {
  if (operations.length === 0) return null;

  const topOperation = operations[0];

  return (
    <div className="mt-2 rounded-lg border border-slate-100 bg-white px-2 py-1.5 text-[10px] text-slate-600">
      <span className="font-bold text-slate-800">
        {t("controlTower.operationSummary")}:
      </span>{" "}
      <span className="font-semibold text-slate-900">
        {topOperation.processName}
      </span>
      {topOperation.processCode ? (
        <span className="text-slate-400"> · {topOperation.processCode}</span>
      ) : null}
      <span className="ml-1 font-bold text-emerald-700">
        {formatPct(topOperation.qualityRatePct)}
      </span>
      <span
        className={
          topOperation.ngQty > 0
            ? "ml-1 font-bold text-red-600"
            : "ml-1 text-slate-500"
        }
      >
        NG {formatNumber(topOperation.ngQty)}
      </span>
      {operations.length > 1 ? (
        <span className="ml-1 text-slate-400">
          · +{operations.length - 1}
        </span>
      ) : null}
    </div>
  );
}

function CompactMetric({
  label,
  value,
  compact = false,
}: {
  label: string;
  value: string;
  compact?: boolean;
}) {
  return (
    <div className="min-w-0">
      <div className="truncate text-slate-400">{label}</div>
      <div
        className={
          compact
            ? "truncate font-bold text-slate-900"
            : "font-bold text-slate-900"
        }
      >
        {value}
      </div>
    </div>
  );
}