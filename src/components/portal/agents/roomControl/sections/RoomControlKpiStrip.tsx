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
   ====================================================================== */

import type { RoomKpi } from "../types";

type RoomControlKpiStripProps = {
  kpis: RoomKpi[];
};

function getKpiAccent(index: number): string {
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
      return "bg-[linear-gradient(90deg,rgba(59,130,246,0)_0%,rgba(59,130,246,0.45)_50%,rgba(59,130,246,0)_100%)]";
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
            opacity: 0.78;
          }
          50% {
            transform: translateY(-1px);
            opacity: 1;
          }
        }
      `}</style>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, index) => (
          <div
            key={kpi.label}
            className={[
              "relative overflow-hidden rounded-[24px] border bg-white px-5 py-4",
              "shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
              "bg-[linear-gradient(180deg,rgba(255,255,255,1)_0%,rgba(249,250,251,0.92)_100%)]",
              getKpiAccent(index),
            ].join(" ")}
          >
            <div
              className={[
                "absolute inset-x-0 top-0 h-[3px]",
                getKpiTopGlow(index),
              ].join(" ")}
            />

            <div className="text-[13px] font-medium tracking-[-0.01em] text-neutral-500">
              {kpi.label}
            </div>

            <div
              className={[
                "mt-2 text-[32px] font-semibold leading-none tracking-[-0.03em]",
                getKpiValueTone(index),
              ].join(" ")}
            >
              {kpi.value}
            </div>

            {kpi.note ? (
              <div
                className="mt-2 text-[13px] leading-5 text-neutral-500"
                style={{ animation: "kpiNoteFloat 2.8s ease-in-out infinite" }}
              >
                {kpi.note}
              </div>
            ) : (
              <div className="mt-2 h-5" />
            )}
          </div>
        ))}
      </div>
    </>
  );
}