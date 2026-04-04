"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/sections/ControlTowerKpiStrip.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - REWORK: executive KPI strip with 1 hero + 3 supporting cards
   - FIX: stronger visual hierarchy for CEO-facing demo
   - FIX: premium card styling for Monday demo
   - KEEP: no any
   ====================================================================== */

type KpiItem = {
  label: string;
  value: string;
  signal: string;
  signalClassName?: string;
};

type ControlTowerKpiStripProps = {
  hero: KpiItem;
  items: KpiItem[];
};

export default function ControlTowerKpiStrip({
  hero,
  items,
}: ControlTowerKpiStripProps) {
  return (
    <section className="grid grid-cols-1 gap-2 xl:grid-cols-[minmax(280px,1.15fr)_minmax(0,1fr)]">
      <HeroKpiCard
        label={hero.label}
        value={hero.value}
        signal={hero.signal}
        signalClassName={hero.signalClassName}
      />

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {items.map((item, index) => (
          <CompactKpiCard
            key={`${item.label}-${index}`}
            label={item.label}
            value={item.value}
            signal={item.signal}
            signalClassName={item.signalClassName}
          />
        ))}
      </div>
    </section>
  );
}

function HeroKpiCard({
  label,
  value,
  signal,
  signalClassName,
}: {
  label: string;
  value: string;
  signal: string;
  signalClassName?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-[22px] border border-[rgba(37,99,235,0.10)] bg-[linear-gradient(135deg,#ffffff_0%,#f8fbff_56%,#eef5ff_100%)] px-4 py-3 shadow-[0_16px_34px_rgba(15,23,42,0.08)] sm:px-5 sm:py-4">
      <div className="absolute right-[-18px] top-[-18px] h-24 w-24 rounded-full bg-[#2563eb]/6 blur-2xl" />
      <div className="absolute bottom-[-22px] left-[-10px] h-20 w-20 rounded-full bg-[#93c5fd]/12 blur-2xl" />

      <div className="relative">
        <div className="text-[11px] font-medium tracking-[0.02em] text-[#64748b] sm:text-[12px]">
          {label}
        </div>

        <div className="mt-2 text-[34px] font-semibold leading-none tracking-[-0.045em] text-[#0f172a] sm:text-[40px] xl:text-[44px]">
          {value}
        </div>

        <div
          className={`mt-2 text-[12px] font-semibold sm:text-[13px] ${
            signalClassName ?? "text-[#64748b]"
          }`}
        >
          {signal}
        </div>
      </div>
    </div>
  );
}

function CompactKpiCard({
  label,
  value,
  signal,
  signalClassName,
}: {
  label: string;
  value: string;
  signal: string;
  signalClassName?: string;
}) {
  return (
    <div className="rounded-[18px] border border-[rgba(148,163,184,0.14)] bg-white px-3 py-3 shadow-[0_8px_18px_rgba(15,23,42,0.045)] sm:min-h-[104px] sm:px-4">
      <div className="text-[10px] text-[#64748b] sm:text-[11px] md:text-[12px]">
        {label}
      </div>

      <div className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.035em] text-[#0f172a] sm:text-[28px] xl:text-[30px]">
        {value}
      </div>

      <div
        className={`mt-2 text-[10px] font-medium sm:text-[11px] md:text-[12px] ${
          signalClassName ?? "text-[#64748b]"
        }`}
      >
        {signal}
      </div>
    </div>
  );
}