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
   ====================================================================== */

import { Receipt, Clock } from "lucide-react";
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
  return (
    <section className="overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="px-5 pb-4 pt-5">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-neutral-900">
          Invoice Modes
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-2 px-4 pb-4 xl:grid-cols-2">
        {modes.map((mode) => (
          <button
            key={mode.id}
            type="button"
            className={[
              "group w-full text-left",
              "rounded-[22px] border border-neutral-200 bg-white px-4 py-3",
              "shadow-[0_1px_2px_rgba(16,24,40,0.03)]",
              "transition-all duration-150",
              "hover:border-neutral-300 hover:shadow-[0_2px_6px_rgba(16,24,40,0.06)]",
              "active:scale-[0.98]",
            ].join(" ")}
          >
            <div className="flex items-start gap-3">
              {/* Icon */}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 transition-colors group-hover:bg-neutral-100">
                {getModeIcon(mode.title)}
              </div>

              {/* Content */}
              <div className="min-w-0">
                <div className="text-[15px] font-semibold leading-6 text-neutral-900">
                  {mode.title}
                </div>

                {mode.note ? (
                  <div className="mt-0.5 text-sm leading-5 text-neutral-500">
                    {mode.note}
                  </div>
                ) : (
                  <div className="mt-0.5 text-sm text-neutral-400">
                    Select mode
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