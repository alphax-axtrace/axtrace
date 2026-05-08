import type { MesTraceResponse } from "@/lib/controlTower/types";
import { downloadCsvFile } from "@/lib/utils/csv";
export type SelectedWorkCenter = {
  plantId: string;
  workCenterCode: string;
  mitemCode?: string;
  mitemName?: string;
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
function Metric({
  label,
  value,
  strong = false,
  danger = false,
  compact = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
  danger?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="rounded-xl bg-white px-3 py-2">
      <div className="text-[10px] font-medium text-slate-400">
        {label}
      </div>

      <div
        className={`mt-1 font-bold ${
          compact
            ? "truncate text-[11px]"
            : strong
              ? "text-[16px] text-emerald-700"
              : danger
                ? "text-[13px] text-red-600"
                : "text-[13px] text-slate-900"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
function DetailItem({
  label,
  value,
  danger = false,
  right = false,
}: {
  label: string;
  value: string;
  danger?: boolean;
  right?: boolean;
}) {
  return (
    <div className={right ? "text-right" : ""}>
      <div className="text-[11px] text-slate-400">{label}</div>
      <div
        className={
          danger
            ? "font-bold text-red-600"
            : "font-semibold text-slate-900"
        }
      >
        {value}
      </div>
    </div>
  );
}
function exportTraceRows(
  rows: MesTraceResponse["trace"]["rows"],
  selected: SelectedWorkCenter | null
): void {
  const headers = [
    "plantId",
    "plantName",
    "workCenterCode",
    "workCenterName",
    "mitemCode",
    "mitemName",
    "moCode",
    "reportId",
    "reportBillNo",
    "reportDate",
    "processCode",
    "processName",
    "personCode",
    "personName",
    "okQty",
    "ngQty",
    "totalQty",
    "qualityPct",
    "ngPct",
    "reportType",
    "reportStatus",
  ];

  const csvRows = rows.map((row) => {
    const totalQty = row.okQty + row.ngQty;

    const qualityPct =
      totalQty > 0
        ? (row.okQty / totalQty) * 100
        : 0;

    const ngPct =
      totalQty > 0
        ? (row.ngQty / totalQty) * 100
        : 0;

    return [
      row.plantId,
      row.plantName,
      row.workCenterCode,
      row.workCenterName,
      row.mitemCode,
      row.mitemName,
      row.moCode,
      row.reportId,
      row.reportBillNo,
      row.reportDate,
      row.processCode,
      row.processName,
      row.personCode,
      row.personName,
      row.okQty,
      row.ngQty,
      totalQty,
      qualityPct.toFixed(2),
      ngPct.toFixed(2),
      row.reportType,
      row.reportStatus || row.status,
    ];
  });

const timestamp = new Date()
  .toISOString()
  .replaceAll(":", "-")
  .replace("T", "_")
  .slice(0, 19);

const scope = [
  selected?.plantId,
  selected?.workCenterCode,
  selected?.mitemCode,
]
  .filter(Boolean)
  .join("-")
  .replaceAll("/", "-")
  .replaceAll(" ", "_");

const filename = scope
  ? `axtrace-quality-validation-${scope}-${timestamp}.csv`
  : `axtrace-quality-validation-${timestamp}.csv`;

downloadCsvFile(filename, headers, csvRows);
}
export function TracePanel({
  traceData,
  traceLoading,
  traceError,
  selected,
  onClearSelected,
  t,
}: Props) {
  const rows = traceData?.trace.rows ?? [];
  const totalNgQty = rows.reduce((sum, row) => sum + row.ngQty, 0);
const totalOkQty = rows.reduce((sum, row) => sum + row.okQty, 0);
const totalQty = totalOkQty + totalNgQty;
const qualityRatePct = totalQty > 0 ? (totalOkQty / totalQty) * 100 : 0;
const ngRatePct = totalQty > 0 ? (totalNgQty / totalQty) * 100 : 0;
const latestReportDate =
  rows.map((row) => row.reportDate).filter(Boolean).sort().at(-1) ?? "-";  
  const processCount = new Set(rows.map((row) => row.processName).filter(Boolean)).size;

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
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-bold text-slate-900">
                  {traceData.trace.plantId} / {traceData.trace.workCenterCode}
                </div>

                {selected.mitemCode ? (
                  <div className="mt-1 rounded-full bg-blue-100 px-2 py-1 text-[11px] font-semibold text-blue-700">
                    {selected.mitemCode}
                    {selected.mitemName ? ` · ${selected.mitemName}` : ""}
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={onClearSelected}
                className="text-xs text-blue-600 hover:underline"
              >
                {t("controlTower.close")}
              </button>
            </div>

<div className="mt-3 grid grid-cols-2 gap-2">
  <Metric label={t("controlTower.qualityPct")} value={`${qualityRatePct.toFixed(2)}%`} strong />
  <Metric label={t("controlTower.ngPct")} value={`${ngRatePct.toFixed(2)}%`} />
  <Metric label={t("controlTower.trace.okQty")} value={formatNumber(totalOkQty)} />
  <Metric label={t("controlTower.trace.ngQty")} value={formatNumber(totalNgQty)} danger />
  <Metric label={t("controlTower.totalQty")} value={formatNumber(totalQty)} />
  <Metric label={t("controlTower.mesReportDate")} value={latestReportDate} compact />
</div>

<div className="mt-3 rounded-xl border border-blue-100 bg-white px-3 py-2 text-[11px] text-slate-600">
  <div className="font-bold text-slate-900">
    {t("controlTower.howComputed")}
  </div>
  <div className="mt-1">
    {t("controlTower.formulaQuality")}
  </div>
</div>
<div className="mt-3 flex justify-end">
  <button
    type="button"
    onClick={() => exportTraceRows(rows, selected)}
    className="rounded-xl bg-blue-600 px-3 py-2 text-[11px] font-bold text-white hover:bg-blue-700"
  >
    {t("controlTower.validateInExcel")}
  </button>
</div>
<div className="mt-2 text-[11px] text-slate-500">
  {rows.length} {t("controlTower.traceSummary")} {processCount}{" "}
  {t("controlTower.traceSummaryProcesses")} {formatNumber(totalNgQty)}.
</div>
          </div>

          <div className="max-h-[520px] space-y-2 overflow-auto pr-1">
            {rows.slice(0, 50).map((row, index) => (
              <div
                key={`${row.reportId}_${row.reportDate}_${row.mitemCode ?? ""}_${
                  row.processName ?? ""
                }_${row.personName ?? ""}_${index}`}
                className="rounded-2xl border border-slate-100 bg-white p-3 text-xs shadow-sm hover:border-blue-200 hover:bg-blue-50/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold">{row.reportId}</div>
                  <div className="text-slate-500">{row.reportDate}</div>
                </div>

                <div className="mt-2 rounded-xl bg-slate-50 px-3 py-2">
                  <div className="text-[11px] text-slate-400">
                    {t("controlTower.table.product")}
                  </div>
                  <div className="font-semibold text-slate-900">
                    {row.mitemCode || "-"}
                    {row.mitemName ? ` · ${row.mitemName}` : ""}
                  </div>
                </div>

<div className="mt-3 grid grid-cols-2 gap-2 text-slate-600">
  <DetailItem
    label={t("controlTower.trace.process")}
    value={`${row.processName || "-"}${
      row.processCode ? ` · ${row.processCode}` : ""
    }`}
  />

  <DetailItem
    label={t("controlTower.trace.operator")}
    value={`${row.personName || "-"}${
      row.personCode ? ` · ${row.personCode}` : ""
    }`}
    right
  />

  <DetailItem
    label={t("controlTower.trace.okQty")}
    value={formatNumber(row.okQty)}
  />

  <DetailItem
    label={t("controlTower.trace.ngQty")}
    value={formatNumber(row.ngQty)}
    danger={row.ngQty > 0}
    right
  />

  <DetailItem
    label={t("controlTower.totalQty")}
    value={formatNumber(row.okQty + row.ngQty)}
  />

  <DetailItem
    label={t("controlTower.mesReportDate")}
    value={row.reportDate || "-"}
    right
  />

  <DetailItem
    label="MO / Job ID"
    value={row.moCode || "-"}
  />

  <DetailItem
    label="Report Bill No"
    value={row.reportBillNo || "-"}
    right
  />

  <DetailItem
    label="Report Type"
    value={row.reportType || "-"}
  />

  <DetailItem
    label={t("controlTower.trace.status")}
    value={displayStatus(row.status || row.reportStatus || "", t)}
    right
  />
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