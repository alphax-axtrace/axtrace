import type { MesKpis, MesWorkCenterRow } from "@/lib/controlTower/types";
import type { PlantFilter } from "./PlantFilterTabs";

type Props = {
  plantFilter: PlantFilter;
  kpis: MesKpis | null;
  workCenters: MesWorkCenterRow[];
  lastRefreshed: string | null;
  t: (key: string) => string;
  onRefresh: () => void; // 👈 ADD
};

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toLocaleString() : "0";
}

function formatPct(value: number): string {
  return Number.isFinite(value) ? `${value.toFixed(2)}%` : "-";
}

export function ExecutiveSummaryBar({
  plantFilter,
  kpis,
  workCenters,
  lastRefreshed,
  t,
  onRefresh,
}: Props) {
  const topRisk = workCenters[0] ?? null;

  const selectedPlant =
    plantFilter === "all"
      ? t("controlTower.plantFilterAll")
      : plantFilter === "ATS"
        ? t("controlTower.plantFilterATS")
        : t("controlTower.plantFilterAOT");

  return (
    <section className="rounded-[18px] border border-blue-100 bg-white/95 px-3 py-3 shadow-[0_14px_34px_rgba(30,64,175,0.08)] sm:px-4">
<div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
  <div className="min-w-0">
    <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700">
      {t("controlTower.executiveSignal")}
    </div>

    <h1 className="mt-1 text-[20px] font-bold leading-tight text-slate-950 sm:text-[24px]">
      {topRisk
        ? `⚠️ ${topRisk.plantId} · ${topRisk.workCenterCode} — ${formatPct(
            topRisk.ngRatePct
          )} NG Rate`
        : t("controlTower.title")}
    </h1>

    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
      {t("controlTower.executiveSignalSubtitle")}
    </p>
  </div>

  {/* 👇 ADD THIS */}
  <button
    type="button"
    onClick={onRefresh}
    className="self-start xl:self-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
  >
    {t("controlTower.refresh")}
  </button>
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
    <div className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2">
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div
        className={
          compact
            ? "mt-1 truncate text-[12px] font-bold text-slate-950"
            : "mt-1 text-[15px] font-bold text-slate-950"
        }
      >
        {value}
      </div>
    </div>
  );
}