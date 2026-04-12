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

   2026-04-12
   - FIX: make KPI label/note i18n-safe with translation-key-first resolution
   - REFINE: upgrade card polish, depth, and mobile readability
   - KEEP: existing RoomKpi data contract fully backward compatible

   2026-04-12 (type-aligned i18n)
   - FIX: use RoomKpi labelKey / noteKey instead of string pattern guessing
   - KEEP: raw string fallback for backward compatibility
   - REFINE: improve mobile chip density and card hierarchy
   ====================================================================== */

"use client";

import { useMemo } from "react";

import { useI18n } from "@/i18n/LanguageProvider";

import type { RoomKpi } from "../types";

type RoomControlKpiStripProps = {
  kpis: RoomKpi[];
};

type KpiTone = {
  border: string;
  value: string;
  glow: string;
  surface: string;
  orb: string;
  badge: string;
};

type ResolvedRoomKpi = RoomKpi & {
  resolvedLabel: string;
  resolvedNote?: string;
};

function getKpiTone(index: number): KpiTone {
  switch (index) {
    case 0:
      return {
        border: "border-sky-200/90",
        value: "text-sky-950",
        glow:
          "bg-[linear-gradient(90deg,rgba(59,130,246,0)_0%,rgba(59,130,246,0.45)_50%,rgba(59,130,246,0)_100%)]",
        surface:
          "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(239,246,255,0.88)_100%)]",
        orb: "bg-sky-400/18",
        badge: "text-sky-700 bg-sky-50 border-sky-100",
      };
    case 1:
      return {
        border: "border-emerald-200/90",
        value: "text-emerald-950",
        glow:
          "bg-[linear-gradient(90deg,rgba(16,185,129,0)_0%,rgba(16,185,129,0.45)_50%,rgba(16,185,129,0)_100%)]",
        surface:
          "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(236,253,245,0.88)_100%)]",
        orb: "bg-emerald-400/18",
        badge: "text-emerald-700 bg-emerald-50 border-emerald-100",
      };
    case 2:
      return {
        border: "border-amber-200/90",
        value: "text-amber-950",
        glow:
          "bg-[linear-gradient(90deg,rgba(245,158,11,0)_0%,rgba(245,158,11,0.45)_50%,rgba(245,158,11,0)_100%)]",
        surface:
          "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(255,251,235,0.9)_100%)]",
        orb: "bg-amber-400/18",
        badge: "text-amber-700 bg-amber-50 border-amber-100",
      };
    case 3:
      return {
        border: "border-rose-200/90",
        value: "text-rose-950",
        glow:
          "bg-[linear-gradient(90deg,rgba(244,63,94,0)_0%,rgba(244,63,94,0.45)_50%,rgba(244,63,94,0)_100%)]",
        surface:
          "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(255,241,242,0.9)_100%)]",
        orb: "bg-rose-400/18",
        badge: "text-rose-700 bg-rose-50 border-rose-100",
      };
    default:
      return {
        border: "border-neutral-200/90",
        value: "text-neutral-900",
        glow:
          "bg-[linear-gradient(90deg,rgba(115,115,115,0)_0%,rgba(115,115,115,0.28)_50%,rgba(115,115,115,0)_100%)]",
        surface:
          "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(249,250,251,0.94)_100%)]",
        orb: "bg-neutral-400/14",
        badge: "text-neutral-600 bg-neutral-50 border-neutral-100",
      };
  }
}

export function RoomControlKpiStrip({
  kpis,
}: RoomControlKpiStripProps) {
  const { t } = useI18n();

  const resolvedKpis = useMemo<ResolvedRoomKpi[]>(() => {
    return kpis.map((kpi) => {
      const resolvedLabel = kpi.labelKey ? t(kpi.labelKey) : kpi.label;
      const resolvedNote = kpi.noteKey
        ? t(kpi.noteKey)
        : typeof kpi.note === "string"
          ? kpi.note
          : undefined;

      return {
        ...kpi,
        resolvedLabel,
        resolvedNote,
      };
    });
  }, [kpis, t]);

  return (
    <>
      <style jsx>{`
        @keyframes kpiNoteFloat {
          0%,
          100% {
            transform: translateY(0);
            opacity: 0.84;
          }
          50% {
            transform: translateY(-1px);
            opacity: 1;
          }
        }

        @keyframes kpiOrbPulse {
          0%,
          100% {
            transform: scale(1);
            opacity: 0.5;
          }
          50% {
            transform: scale(1.06);
            opacity: 0.78;
          }
        }
      `}</style>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {resolvedKpis.map((kpi, index) => {
          const tone = getKpiTone(index);

          return (
            <div
              key={`${kpi.labelKey ?? kpi.label}-${index}`}
              className={[
                "group relative overflow-hidden border",
                "rounded-[18px] px-3.5 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_24px_rgba(15,23,42,0.05)]",
                "min-h-[112px] sm:min-h-[124px]",
                "xl:rounded-[24px] xl:px-5 xl:py-4 xl:min-h-[152px]",
                "backdrop-blur-sm transition-transform duration-200",
                "hover:-translate-y-[1px]",
                tone.border,
                tone.surface,
              ].join(" ")}
            >
              <div
                className={[
                  "absolute inset-x-0 top-0 h-[3px]",
                  tone.glow,
                ].join(" ")}
              />

              <div
                className={[
                  "pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full blur-2xl xl:h-24 xl:w-24",
                  tone.orb,
                ].join(" ")}
                style={{ animation: "kpiOrbPulse 4.2s ease-in-out infinite" }}
              />

              <div className="relative z-[1] flex h-full flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 text-[11px] font-semibold leading-4 tracking-[-0.01em] text-neutral-500 sm:text-[12px] xl:text-[13px]">
                    <span className="line-clamp-2">{kpi.resolvedLabel}</span>
                  </div>

                  <div
                    className={[
                      "hidden shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] sm:inline-flex",
                      tone.badge,
                    ].join(" ")}
                  >
                    KPI
                  </div>
                </div>

                <div
                  className={[
                    "mt-2.5 font-semibold leading-none tracking-[-0.04em]",
                    "text-[22px] sm:text-[26px] xl:text-[32px]",
                    tone.value,
                  ].join(" ")}
                >
                  {kpi.value}
                </div>

                {kpi.resolvedNote ? (
                  <div
                    className="mt-2.5 line-clamp-2 min-h-[2rem] text-[11px] leading-4 text-neutral-600 sm:text-[12px] xl:min-h-[2.5rem] xl:text-[13px] xl:leading-5"
                    style={{ animation: "kpiNoteFloat 2.8s ease-in-out infinite" }}
                  >
                    {kpi.resolvedNote}
                  </div>
                ) : (
                  <div className="mt-2.5 min-h-[2rem] xl:min-h-[2.5rem]" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}