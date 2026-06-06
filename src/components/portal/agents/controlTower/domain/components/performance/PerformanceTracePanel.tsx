import type { PerformanceTraceResponse } from "@/lib/controlTower/types";
import { axPanelClass } from "@/components/shared/ui/axResponsive";

type Props = {
  trace: PerformanceTraceResponse | null;
  loading: boolean;
  error: string | null;
  selectedMoCode: string | null;
  onClearSelected: () => void;
  t: (key: string) => string;
};

function formatNumber(value: number | undefined): string {
  return Number.isFinite(value) ? Number(value).toLocaleString() : "0";
}

function formatPct(value: number | undefined): string {
  return Number.isFinite(value) ? `${Number(value).toFixed(2)}%` : "-";
}

function formatHours(value: number | undefined): string {
  return Number.isFinite(value) ? Number(value).toFixed(2) : "0.00";
}

export function PerformanceTracePanel({
  trace,
  loading,
  error,
  selectedMoCode,
  onClearSelected,
  t,
}: Props) {
  const rows = trace?.items ?? [];
  const first = rows[0] ?? null;

  return (
    <section className={`${axPanelClass} p-3 sm:p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-black text-slate-950">
            {t("controlTower.performance.performanceTrace")}
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {selectedMoCode
              ? `${t("controlTower.performance.mo")}: ${selectedMoCode}`
              : t("controlTower.performance.noPerformanceData")}
          </p>
        </div>

        {selectedMoCode ? (
          <button
            type="button"
            onClick={onClearSelected}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            {t("controlTower.clearFilters")}
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="mt-4 text-sm text-slate-500">
          {t("controlTower.loading")}
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {!loading && !error && !selectedMoCode ? (
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-sm text-slate-500">
          {t("controlTower.performance.viewTrace")}
        </div>
      ) : null}

      {!loading && !error && selectedMoCode && rows.length === 0 ? (
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-sm text-slate-500">
          {t("controlTower.performance.noPerformanceData")}
        </div>
      ) : null}

      {first ? (
        <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
          <Metric
            label={t("controlTower.performance.actualOutput")}
            value={formatNumber(first.actualOutputQty)}
          />
          <Metric
            label={t("controlTower.performance.expectedOutput")}
            value={formatNumber(first.expectedOutputQty)}
          />
          <Metric
            label={t("controlTower.performance.runtimeHours")}
            value={formatHours(first.runtimeHours)}
          />
          <Metric
            label={t("controlTower.performance.mappingConfidence")}
            value={formatPct(first.mappingConfidence)}
          />
        </div>
      ) : null}

      {rows.length > 0 ? (
        <div className="mt-4 space-y-3">
          {rows.map((row, index) => (
            <div
              key={`${row.moCode}_${row.mesWorkstationCode}_${index}`}
              className="rounded-2xl border border-slate-100 bg-slate-50 p-3"
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <EvidenceGroup
                  title="MES"
                  items={[
                    [
                      t("controlTower.performance.mesProcess"),
                      row.mesProcessName || "-",
                    ],
                    [
                      t("controlTower.performance.mesWorkCenter"),
                      `${row.mesWorkcenterCode || "-"} ${
                        row.mesWorkcenterName || ""
                      }`.trim(),
                    ],
                    [
                      t("controlTower.performance.mesWorkstation"),
                      `${row.mesWorkstationCode || "-"} ${
                        row.mesWorkstationName || ""
                      }`.trim(),
                    ],
                  ]}
                />

                <EvidenceGroup
                  title="ERP"
                  items={[
                    [
                      t("controlTower.performance.erpProcess"),
                      `${row.erpProcessCode || "-"} ${
                        row.erpProcessName || ""
                      }`.trim(),
                    ],
                    [
                      t("controlTower.performance.erpWorkCenter"),
                      `${row.erpWorkcenterCode || "-"} ${
                        row.erpWorkcenterName || ""
                      }`.trim(),
                    ],
                    [
                      t("controlTower.performance.standardUph"),
                      formatNumber(row.standardOutputPerHour),
                    ],
                  ]}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
                <Metric
                  label={t("controlTower.performance.performanceStatus")}
                  value={row.performanceStatus || "-"}
                />
                <Metric
                  label={t("controlTower.performance.mappingStatus")}
                  value={row.mappingStatus || "-"}
                />
                <Metric
                  label={t("controlTower.performance.actualOutput")}
                  value={formatNumber(row.actualOutputQty)}
                />
                <Metric
                  label={t("controlTower.performance.expectedOutput")}
                  value={formatNumber(row.expectedOutputQty)}
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-white px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        {label}
      </div>
      <div className="mt-1 text-sm font-black text-slate-950">
        {value}
      </div>
    </div>
  );
}

function EvidenceGroup({
  title,
  items,
}: {
  title: string;
  items: Array<[string, string]>;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-3">
      <div className="text-xs font-black text-slate-900">{title}</div>

      <div className="mt-2 space-y-2">
        {items.map(([label, value]) => (
          <div key={label}>
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              {label}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-slate-700">
              {value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}