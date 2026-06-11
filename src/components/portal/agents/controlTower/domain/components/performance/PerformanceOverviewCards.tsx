import type { PerformanceOverviewRow } from "@/lib/controlTower/types";
import { axPanelClass } from "@/components/shared/ui/axResponsive";

type Props = {
  overview: PerformanceOverviewRow | null;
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

export function PerformanceOverviewCards({ overview, t }: Props) {
  const cards = [
    {
      label: t("controlTower.performance.actualOutput"),
      value: formatNumber(overview?.actualOutputQty ?? 0),
    },
    {
      label: t("controlTower.performance.idealProductionTime"),
      value: formatHours(
        overview?.idealProductionTimeHours ??
          overview?.earnedStandardHours ??
          0,
      ),
    },
    {
      label: t("controlTower.performance.runTime"),
      value: formatHours(overview?.runtimeHours ?? 0),
    },
    {
      label: t("controlTower.performance.performancePct"),
      value: formatPct(
        overview?.performanceCappedPct ?? overview?.performancePct ?? 0,
      ),
    },
    {
      label: t("controlTower.performance.recordsRequiringValidation"),
      value: formatPct(overview?.reviewRequiredPct ?? 0),
    },
    {
      label: t("controlTower.performance.readyRows"),
      value: `${formatNumber(overview?.readyRows ?? 0)} / ${formatNumber(
        overview?.rowCount ?? 0,
      )}`,
    },
  ];

  return (
    <section className={`${axPanelClass} p-3 sm:p-4`}>
      <div className="mb-3">
        <h2 className="text-[16px] font-black text-slate-950">
          {t("controlTower.performance.performanceOverview")}
        </h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          {t("controlTower.performance.systemDefaultMappingReviewRequired")}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-3"
          >
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              {card.label}
            </div>
            <div className="mt-2 text-[18px] font-black text-slate-950">
              {card.value}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
