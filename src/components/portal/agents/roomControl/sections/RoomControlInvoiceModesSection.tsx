/* ======================================================================
   src/components/portal/agents/roomControl/sections/RoomControlInvoiceModesSection.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Invoice modes section for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: invoice modes section
   - KEEP: strict typing
   - KEEP: no any

   2026-04-11 (layout refine)
   - REFINE: reduce panel height and whitespace
   - REFINE: align closer to Room Control mockup
   - KEEP: same props and rendering logic

   2026-04-11 (desktop side-by-side refine)
   - REFINE: render invoice modes side by side on desktop
   - KEEP: stacked layout on smaller screens

   2026-04-11 (wow upgrade)
   - ADD: semantic icons per mode
   - ADD: selectable tile interaction (UI only)
   - ADD: hover + active visual feedback
   - REFINE: convert to "action tiles" instead of static cards

   2026-04-12
   - FIX: remove hardcoded i18n leaks
   - FIX: support titleKey / noteKey translation-first rendering
   - REFINE: upgrade tile polish and mobile readability
   - KEEP: same interaction model and props contract
   ====================================================================== */

"use client";

import { Clock, Receipt } from "lucide-react";

import { useI18n } from "@/i18n/LanguageProvider";

import type { RoomInvoiceMode } from "../types";

type RoomControlInvoiceModesSectionProps = {
  modes: RoomInvoiceMode[];
};

function getModeIcon(title: string) {
  const lower = title.toLowerCase();

  if (lower.includes("long")) {
    return <Receipt size={16} strokeWidth={2.2} />;
  }

  return <Clock size={16} strokeWidth={2.2} />;
}

export function RoomControlInvoiceModesSection({
  modes,
}: RoomControlInvoiceModesSectionProps) {
  const { t } = useI18n();

  const resolvedModes = modes.map((mode) => ({
    ...mode,
    resolvedTitle: mode.titleKey ? t(mode.titleKey) : mode.title,
    resolvedNote: mode.noteKey ? t(mode.noteKey) : mode.note,
  }));

  return (
    <section className="overflow-hidden rounded-[24px] border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_28px_rgba(16,24,40,0.05)] xl:rounded-[28px]">
      <div className="px-4 pb-3 pt-4 sm:px-5 sm:pb-4 sm:pt-5">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-neutral-900 sm:text-[18px]">
          {t("roomControl.invoice.title")}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 px-3 pb-3 sm:px-4 sm:pb-4 xl:grid-cols-2">
        {resolvedModes.map((mode) => (
          <button
            key={mode.id}
            type="button"
            className={[
              "group relative w-full overflow-hidden text-left",
              "rounded-[20px] border border-neutral-200",
              "bg-[linear-gradient(180deg,rgba(255,255,255,1)_0%,rgba(249,250,251,0.9)_100%)]",
              "px-3.5 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]",
              "transition-all duration-150",
              "hover:-translate-y-[1px] hover:border-neutral-300 hover:shadow-[0_8px_20px_rgba(16,24,40,0.06)]",
              "active:scale-[0.985]",
              "sm:rounded-[22px] sm:px-4 sm:py-4",
            ].join(" ")}
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-[linear-gradient(90deg,rgba(59,130,246,0)_0%,rgba(59,130,246,0.28)_50%,rgba(59,130,246,0)_100%)] opacity-0 transition-opacity duration-150 group-hover:opacity-100" />

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 transition-colors duration-150 group-hover:border-neutral-300 group-hover:bg-white sm:h-10 sm:w-10">
                {getModeIcon(mode.resolvedTitle)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-semibold leading-5 text-neutral-900 sm:text-[15px] sm:leading-6">
                  {mode.resolvedTitle}
                </div>

                {mode.resolvedNote ? (
                  <div className="mt-0.5 text-[12px] leading-5 text-neutral-500 sm:text-sm">
                    {mode.resolvedNote}
                  </div>
                ) : (
                  <div className="mt-0.5 text-[12px] leading-5 text-neutral-400 sm:text-sm">
                    {t("roomControl.invoice.selectMode")}
                  </div>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}