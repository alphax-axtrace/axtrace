/* ======================================================================
   src/components/portal/agents/roomControl/sections/RoomControlKpiStrip.tsx

   PURPOSE
   ----------------------------------------------------------------------
   KPI strip for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: KPI strip section
   - KEEP: strict typing
   - KEEP: no any

   2026-04-11 (layout refine)
   - REFINE: reduce KPI card height and whitespace
   - REFINE: align closer to Room Control mockup
   - KEEP: same props and rendering logic

   2026-04-11 (wow polish)
   - REFINE: improve KPI hierarchy and visual richness
   - ADD: subtle animated delta note
   - KEEP: same data contract

   2026-04-11 (mobile premium refine)
   - KEEP: premium desktop styling
   - ADD: compact 2x2 mobile grid without scrollbar
   - KEEP: glow, accent, and richer card treatment
   ====================================================================== */

import type { RoomKpi } from "../types";

type RoomControlKpiStripProps = {
  kpis: RoomKpi[];
};

function getKpiAccentBorder(index: number): string {
  switch (index) {
    case 0:
      return "border-sky-200";
    case 1:
      return "border-emerald-200";
    case 2:
      return "border-amber-200";
    case 3:
      return "border-rose-200";
    default:
      return "border-neutral-200";
  }
}

function getKpiValueTone(index: number): string {
  switch (index) {
    case 0:
      return "text-sky-950";
    case 1:
      return "text-emerald-950";
    case 2:
      return "text-amber-950";
    case 3:
      return "text-rose-950";
    default:
      return "text-neutral-900";
  }
}

function getKpiTopGlow(index: number): string {
  switch (index) {
    case 0:
      return "bg-[linear-gradient(90deg,rgba(59,130,246,0)_0%,rgba(59,130,246,0.42)_50%,rgba(59,130,246,0)_100%)]";
    case 1:
      return "bg-[linear-gradient(90deg,rgba(16,185,129,0)_0%,rgba(16,185,129,0.42)_50%,rgba(16,185,129,0)_100%)]";
    case 2:
      return "bg-[linear-gradient(90deg,rgba(245,158,11,0)_0%,rgba(245,158,11,0.42)_50%,rgba(245,158,11,0)_100%)]";
    case 3:
      return "bg-[linear-gradient(90deg,rgba(244,63,94,0)_0%,rgba(244,63,94,0.42)_50%,rgba(244,63,94,0)_100%)]";
    default:
      return "bg-[linear-gradient(90deg,rgba(115,115,115,0)_0%,rgba(115,115,115,0.28)_50%,rgba(115,115,115,0)_100%)]";
  }
}

function getKpiSurface(index: number): string {
  switch (index) {
    case 0:
      return "bg-[linear-gradient(180deg,rgba(255,255,255,1)_0%,rgba(239,246,255,0.68)_100%)]";
    case 1:
      return "bg-[linear-gradient(180deg,rgba(255,255,255,1)_0%,rgba(236,253,245,0.66)_100%)]";
    case 2:
      return "bg-[linear-gradient(180deg,rgba(255,255,255,1)_0%,rgba(255,251,235,0.72)_100%)]";
    case 3:
      return "bg-[linear-gradient(180deg,rgba(255,255,255,1)_0%,rgba(255,241,242,0.7)_100%)]";
    default:
      return "bg-[linear-gradient(180deg,rgba(255,255,255,1)_0%,rgba(249,250,251,0.92)_100%)]";
  }
}

export function RoomControlKpiStrip({
  kpis,
}: RoomControlKpiStripProps) {
  return (
    <>
      <style jsx>{`
        @keyframes kpiNoteFloat {
          0%,
          100% {
            transform: translateY(0);
            opacity: 0.82;
          }
          50% {
            transform: translateY(-1px);
            opacity: 1;
          }
        }
      `}</style>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((kpi, index) => (
          <div
            key={kpi.label}
            className={[
              "relative overflow-hidden border shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
              "rounded-[20px] px-4 py-3 xl:rounded-[24px] xl:px-5 xl:py-4",
              getKpiAccentBorder(index),
              getKpiSurface(index),
            ].join(" ")}
          >
            <div
              className={[
                "absolute inset-x-0 top-0 h-[3px]",
                getKpiTopGlow(index),
              ].join(" ")}
            />

            <div className="text-[12px] font-medium leading-4 tracking-[-0.01em] text-neutral-500 xl:text-[13px]">
              {kpi.label}
            </div>

            <div
              className={[
                "mt-2 font-semibold leading-none tracking-[-0.03em]",
                "text-[24px] xl:text-[32px]",
                getKpiValueTone(index),
              ].join(" ")}
            >
              {kpi.value}
            </div>

            {kpi.note ? (
              <div
                className="mt-2 text-[11px] leading-4 text-neutral-500 xl:text-[13px] xl:leading-5"
                style={{ animation: "kpiNoteFloat 2.8s ease-in-out infinite" }}
              >
                {kpi.note}
              </div>
            ) : (
              <div className="mt-2 h-4 xl:h-5" />
            )}
          </div>
        ))}
      </div>
    </>
  );
}