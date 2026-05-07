import { useState } from "react";
import type {
  MesKpis,
  MesProductRow,
  MesWorkCenterRow,
} from "@/lib/controlTower/types";
import type { PlantFilter } from "./PlantFilterTabs";

type OeeLens = "quality" | "availability" | "performance" | "fullOee";

type Props = {
  plantFilter: PlantFilter;
  kpis: MesKpis | null;
  workCenters: MesWorkCenterRow[];
  lastRefreshed: string | null;
  t: (key: string) => string;
  onRefresh: () => void;
};

const MIN_PRODUCT_OUTPUT_QTY = 50;

function formatPct(value: number): string {
  return Number.isFinite(value) ? `${value.toFixed(2)}%` : "-";
}

function qualityPct(product: MesProductRow): number {
  return product.outputQty > 0
    ? Number(((product.okQty / product.outputQty) * 100).toFixed(2))
    : 0;
}

function findTopProductRisk(
  workCenters: MesWorkCenterRow[]
): {
  wc: MesWorkCenterRow;
  product: MesProductRow;
} | null {
  const candidates = workCenters.flatMap((wc) =>
    (wc.products ?? [])
      .filter((product) => product.outputQty >= MIN_PRODUCT_OUTPUT_QTY)
      .map((product) => ({
        wc,
        product,
      }))
  );

  if (candidates.length === 0) return null;

  return candidates.sort((a, b) => {
    if (b.product.ngRatePct !== a.product.ngRatePct) {
      return b.product.ngRatePct - a.product.ngRatePct;
    }

    return b.product.ngQty - a.product.ngQty;
  })[0];
}

export function ExecutiveSummaryBar({
  plantFilter,
  kpis,
  workCenters,
  lastRefreshed,
  t,
  onRefresh,
}: Props) {
  const [oeeLens, setOeeLens] = useState<OeeLens>("quality");

  const topProductRisk = findTopProductRisk(workCenters);
  const topRisk = workCenters[0] ?? null;

  const selectedPlant =
    plantFilter === "all"
      ? t("controlTower.plantFilterAll")
      : plantFilter === "ATS"
        ? t("controlTower.plantFilterATS")
        : t("controlTower.plantFilterAOT");

  const qualityHeadline = topProductRisk
    ? `⚠️ ${topProductRisk.wc.plantId} · ${
        topProductRisk.wc.workCenterCode
      } · ${topProductRisk.product.mitemCode} —${t("controlTower.qualityPct")} ${formatPct(
  qualityPct(topProductRisk.product)
)} · ${t("controlTower.ngPct")} ${formatPct(
  topProductRisk.product.ngRatePct
)}`
    : topRisk
      ? `⚠️ ${topRisk.plantId} · ${topRisk.workCenterCode} — ${formatPct(
          topRisk.ngRatePct
        )} ${t("controlTower.actions.ngRate")}`
      : t("controlTower.title");

  const headline =
    oeeLens === "quality"
      ? qualityHeadline
      : oeeLens === "availability"
        ? `${t("controlTower.oeeAvailabilityComponent")} — ${t(
            "controlTower.oeePartial"
          )}`
        : oeeLens === "performance"
          ? `${t("controlTower.oeePerformanceComponent")} — ${t(
              "controlTower.oeeNotReady"
            )}`
          : `${t("controlTower.overallOee")} — ${t(
              "controlTower.oeeNotReady"
            )}`;

  return (
    <section className="rounded-[18px] border border-blue-100 bg-white/95 px-3 py-3 shadow-[0_14px_34px_rgba(30,64,175,0.08)] sm:px-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700">
            {t("controlTower.oeeLens")}:{" "}
            {oeeLens === "quality"
              ? t("controlTower.oeeLensQuality")
              : oeeLens === "availability"
                ? t("controlTower.oeeLensAvailability")
                : oeeLens === "performance"
                  ? t("controlTower.oeeLensPerformance")
                  : t("controlTower.oeeLensFullOee")}
          </div>

          <h1 className="mt-1 text-[15px] font-bold leading-snug text-slate-950 sm:text-[24px]">
            {headline}
          </h1>

          {oeeLens === "quality" && topProductRisk ? (
            <p className="mt-1 text-[10px] leading-4 text-slate-500 sm:text-sm">
              {topProductRisk.product.mitemName ?? "-"} ·{" "}
              {t("controlTower.oeeQualityComponent")}:{" "}
              {formatPct(qualityPct(topProductRisk.product))} ·{" "}
              {t("controlTower.table.output")}:{" "}
              {topProductRisk.product.outputQty.toLocaleString()} ·{" "}
              {t("controlTower.actions.ngQty")}:{" "}
              {topProductRisk.product.ngQty.toLocaleString()}
            </p>
          ) : (
            <p className="mt-1 text-[10px] leading-4 text-slate-500 sm:text-sm">
              {oeeLens === "quality"
                ? t("controlTower.executiveSignalSubtitle")
                : t("controlTower.oeeReadinessMessage")}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 text-[10px] sm:text-xs">
            {(["quality", "availability", "performance", "fullOee"] as OeeLens[]).map(
              (lens) => (
                <button
                  key={lens}
                  type="button"
                  onClick={() => setOeeLens(lens)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition sm:text-xs ${
                    oeeLens === lens
                      ? "bg-white text-blue-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {lens === "quality"
                    ? t("controlTower.oeeLensQuality")
                    : lens === "availability"
                      ? t("controlTower.oeeLensAvailability")
                      : lens === "performance"
                        ? t("controlTower.oeeLensPerformance")
                        : t("controlTower.oeeLensFullOee")}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50 sm:px-3 sm:py-2 sm:text-xs"
          >
            {t("controlTower.refresh")}
          </button>
<button
  type="button"
  disabled
  className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-semibold text-slate-400 sm:px-3 sm:py-2 sm:text-xs"
>
  {t("controlTower.validateInExcel")}
</button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
        <SignalItem
          label={t("controlTower.selectedPlant")}
          value={selectedPlant}
        />

        <SignalItem
          label={t("controlTower.mesReportsAnalyzed")}
          value={(kpis?.reportCount ?? 0).toLocaleString()}
        />

        <SignalItem
          label={
            oeeLens === "quality"
              ? t("controlTower.oeeQualityComponent")
              : oeeLens === "availability"
                ? t("controlTower.oeeAvailabilityComponent")
                : oeeLens === "performance"
                  ? t("controlTower.oeePerformanceComponent")
                  : t("controlTower.overallOee")
          }
          value={
            oeeLens === "quality"
              ? formatPct(kpis?.qualityRatePct ?? 0)
              : oeeLens === "availability"
                ? t("controlTower.oeePartial")
                : t("controlTower.oeeNotReady")
          }
        />

        <SignalItem
          label={t("controlTower.latestMesActivity")}
          value={lastRefreshed ?? kpis?.latestReportTime ?? "-"}
          compact
        />
      </div>
    </section>
  );
}

function SignalItem({
  label,
  value,
  compact = false,
}: {
  label: string;
  value: string;
  compact?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 px-2.5 py-2 sm:px-3">
      <div className="text-[10px] font-medium leading-4 text-slate-500">{label}</div>
      <div
        className={
          compact
            ? "mt-1 truncate text-[12px] font-bold text-slate-950"
            : "mt-1 text-[13px] font-bold leading-tight text-slate-950 sm:text-[15px]"
        }
      >
        {value}
      </div>
    </div>
  );
}