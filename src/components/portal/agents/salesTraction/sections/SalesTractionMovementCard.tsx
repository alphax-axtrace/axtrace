/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionMovementCard.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-11
   - ADD: Sales Traction movement card
   - ADD: one-tap movement actions
   - KEEP: i18n labels via parent t()
   - KEEP: strict typing
   - KEEP: no any
   ====================================================================== */

import {
  getMovementAccentClass,
  getMovementActionKey,
  getMovementStatusClass,
  getMovementStatusKey,
} from "../selectors";

import type {
  MovementAction,
  SalesTractionItem,
} from "../types";

type SalesTractionMovementCardProps = {
  item: SalesTractionItem;
  t: (key: string) => string;
  onMove: (id: string, action: MovementAction) => void;
};

function getPrimaryAction(
  item: SalesTractionItem,
): MovementAction {
  if (item.status === "dormant") {
    return "revive";
  }

  if (item.status === "follow_up_due") {
    return "follow_up";
  }

  return "call";
}

export default function SalesTractionMovementCard({
  item,
  t,
  onMove,
}: SalesTractionMovementCardProps) {
  const primaryAction = getPrimaryAction(item);

  return (
    <article className="relative overflow-hidden rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-3 shadow-[0_8px_18px_rgba(15,23,42,0.045)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(15,23,42,0.075)] sm:p-4">
      <div
        className={`absolute left-0 top-0 h-full w-1 ${getMovementAccentClass(
          item,
        )}`}
      />

      <div className="flex gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[13px] font-bold text-white ${getMovementAccentClass(
            item,
          )}`}
        >
          {item.initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-semibold text-[#0f172a] sm:text-[16px]">
                {item.company}
              </h3>
              <div className="mt-0.5 text-[12px] text-[#64748b] sm:text-[13px]">
                {item.industry}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${getMovementStatusClass(
                  item,
                )}`}
              >
                {t(getMovementStatusKey(item))}
              </span>

              <span className="text-[12px] font-bold text-[#dc2626]">
                {item.daysSinceMovement === 0
                  ? t("salesTraction.today")
                  : `${item.daysSinceMovement}d`}
              </span>
            </div>
          </div>

          <div className="mt-3 grid gap-2 rounded-[16px] bg-[#f8fafc] p-3 sm:grid-cols-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#2563eb]">
                {t("salesTraction.painSignal")}
              </div>
              <div className="mt-1 text-[13px] font-medium leading-snug text-[#1e293b]">
                {item.painSignal}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#2563eb]">
                {item.suggestedOpener
                  ? t("salesTraction.suggestedOpener")
                  : t("salesTraction.suggestedNextMove")}
              </div>
              <div className="mt-1 text-[13px] font-medium leading-snug text-[#1e293b]">
                {item.suggestedOpener
                  ? `“${item.suggestedOpener}”`
                  : item.suggestedNextMove}
              </div>
            </div>
          </div>

          {item.lastMove ? (
            <div className="mt-2 text-[12px] text-[#64748b]">
              {t("salesTraction.lastMove")}:{" "}
              <span className="font-semibold text-[#334155]">
                {item.lastMove}
              </span>
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onMove(item.id, primaryAction)}
              className="rounded-[12px] border border-[rgba(148,163,184,0.28)] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0f172a] shadow-sm transition hover:border-[#2563eb] hover:text-[#1d4ed8]"
            >
              {t(getMovementActionKey(item))}
            </button>

            <button
              type="button"
              onClick={() => onMove(item.id, "whatsapp")}
              className="rounded-[12px] border border-[rgba(148,163,184,0.28)] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0f172a] shadow-sm transition hover:border-[#16a34a] hover:text-[#15803d]"
            >
              {t("salesTraction.action.whatsapp")}
            </button>

            <button
              type="button"
              onClick={() => onMove(item.id, "email")}
              className="rounded-[12px] border border-[rgba(148,163,184,0.28)] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0f172a] shadow-sm transition hover:border-[#7c3aed] hover:text-[#6d28d9]"
            >
              {t("salesTraction.action.email")}
            </button>

            <button
              type="button"
              onClick={() => onMove(item.id, "linkedin")}
              className="rounded-[12px] border border-[rgba(148,163,184,0.28)] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0f172a] shadow-sm transition hover:border-[#2563eb] hover:text-[#1d4ed8]"
            >
              {t("salesTraction.action.linkedin")}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}