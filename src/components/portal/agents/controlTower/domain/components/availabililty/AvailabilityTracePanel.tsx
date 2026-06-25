import type { AvailabilityTraceResponse } from "@/lib/controlTower/types";

type Props = {
  trace: AvailabilityTraceResponse | null;
  loading: boolean;
  error: string | null;
  selectedWorkCenterCode: string | null;
  onClearSelected: () => void;
  t: (key: string) => string;
};

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString() : "0";
}

export function AvailabilityTracePanel({
  trace,
  loading,
  error,
  selectedWorkCenterCode,
  onClearSelected,
  t,
}: Props) {
  if (loading) {
    return (
      <section className="rounded-[20px] border border-slate-100 bg-white/95 p-4 text-sm text-slate-500 shadow-sm">
        {t("controlTower.loading")}
      </section>
    );
  }

  if (error) {
    return (
      <section className="rounded-[20px] border border-red-100 bg-white/95 p-4 text-sm text-red-600 shadow-sm">
        {t("controlTower.error")}: {error}
      </section>
    );
  }

  if (!trace || trace.items.length === 0) {
    return (
      <section className="rounded-[20px] border border-slate-100 bg-white/95 p-4 text-sm text-slate-500 shadow-sm">
        {t("controlTower.availability.noTraceData")}
      </section>
    );
  }

  return (
    <section className="rounded-[20px] border border-slate-100 bg-white/95 p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-slate-950">
            {t("controlTower.availability.availabilityTrace")}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {selectedWorkCenterCode ?? "-"} · {trace.items.length}{" "}
            {t("controlTower.rows")}
          </p>
        </div>

        <button
          type="button"
          onClick={onClearSelected}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          {t("common.close")}
        </button>
      </div>

      <div className="mt-3 max-h-[520px] overflow-auto">
        <table className="w-full min-w-[880px] text-left text-xs">
          <thead className="text-slate-500">
            <tr>
              <th className="py-2 pr-3">{t("controlTower.table.plant")}</th>
              <th className="py-2 pr-3">
                {t("controlTower.table.workCenter")}
              </th>
              <th className="py-2 pr-3">
                {t("controlTower.availability.workstation")}
              </th>
              <th className="py-2 pr-3">
                {t("controlTower.availability.workDate")}
              </th>
              <th className="py-2 pr-3">
                {t("controlTower.availability.runtimeHours")}
              </th>
              <th className="py-2 pr-3">
                {t("controlTower.availability.holdHour")}
              </th>
              <th className="py-2 pr-3">
                {t("controlTower.availability.reportBillNo")}
              </th>
              <th className="py-2 pr-3">
                {t("controlTower.availability.matchStatus")}
              </th>
            </tr>
          </thead>

          <tbody>
            {trace.items.map((row, index) => (
              <tr
                key={`${row.runtimeId ?? "runtime"}_${row.reportId ?? index}`}
                className="border-t border-slate-100"
              >
                <td className="py-2 pr-3 font-semibold">{row.plant || "-"}</td>
                <td className="py-2 pr-3">
                  <div className="font-semibold">
                    {row.workCenterCode || "-"}
                  </div>
                  <div className="text-slate-500">
                    {row.workCenterName || "-"}
                  </div>
                </td>
                <td className="py-2 pr-3">
                  {row.workstationCode || row.runtimeWorkstationCode || "-"}
                </td>
                <td className="py-2 pr-3">{row.workDate || "-"}</td>
                <td className="py-2 pr-3 font-semibold">
                  {formatNumber(row.runtimeHours)}
                </td>
                <td className="py-2 pr-3">{formatNumber(row.holdHour)}</td>
                <td className="py-2 pr-3">{row.reportBillNo || "-"}</td>
                <td className="py-2 pr-3">{row.matchStatus || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
