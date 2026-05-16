/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionMovementCard.tsx
   ====================================================================== */

import {
  getMovementAccentClass,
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

type FieldActionsProps = {
  item: SalesTractionItem;
  t: (key: string) => string;
  onMove: (id: string, action: MovementAction) => void;
};

function MobileFieldActions({
  item,
  t,
  onMove,
}: FieldActionsProps) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
      <button type="button" onClick={() => onMove(item.id, "visited")} className="min-h-[44px] rounded-[14px] bg-[#16a34a] px-3 py-2 text-[14px] font-bold text-white shadow-sm active:scale-[0.98]">
        {t("salesTraction.visited")}
      </button>

      <button type="button" onClick={() => onMove(item.id, "whatsapp")} className="min-h-[44px] rounded-[14px] bg-[#f0fdf4] px-3 py-2 text-[14px] font-bold text-[#166534] ring-1 ring-[#bbf7d0] active:scale-[0.98]">
        {t("salesTraction.action.whatsapp")}
      </button>

      <button type="button" onClick={() => onMove(item.id, "call")} className="min-h-[44px] rounded-[14px] bg-[#eff6ff] px-3 py-2 text-[14px] font-bold text-[#1d4ed8] ring-1 ring-[#bfdbfe] active:scale-[0.98]">
        {t("salesTraction.action.call")}
      </button>

      <button type="button" onClick={() => onMove(item.id, "note")} className="min-h-[44px] rounded-[14px] bg-[#f8fafc] px-3 py-2 text-[14px] font-bold text-[#334155] ring-1 ring-[#e2e8f0] active:scale-[0.98]">
        {t("salesTraction.note")}
      </button>

      <button type="button" onClick={() => onMove(item.id, "photo")} className="min-h-[44px] rounded-[14px] bg-[#faf5ff] px-3 py-2 text-[14px] font-bold text-[#6d28d9] ring-1 ring-[#ddd6fe] active:scale-[0.98]">
        {t("salesTraction.photo")}
      </button>

      <button type="button" onClick={() => onMove(item.id, "follow_up")} className="min-h-[44px] rounded-[14px] bg-[#fff7ed] px-3 py-2 text-[14px] font-bold text-[#c2410c] ring-1 ring-[#fed7aa] active:scale-[0.98]">
        {t("salesTraction.action.followUp")}
      </button>
    </div>
  );
}

function DesktopFieldActions({
  item,
  t,
  onMove,
}: FieldActionsProps) {
  return (
    <div className="mt-3 hidden flex-wrap gap-2 sm:flex">
      <button type="button" onClick={() => onMove(item.id, "visited")} className="rounded-[12px] bg-[#16a34a] px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#15803d]">
        {t("salesTraction.visited")}
      </button>

      <button type="button" onClick={() => onMove(item.id, "whatsapp")} className="rounded-[12px] border border-[#dcfce7] bg-[#f0fdf4] px-3.5 py-2 text-[13px] font-semibold text-[#166534] transition hover:border-[#16a34a]">
        {t("salesTraction.action.whatsapp")}
      </button>

      <button type="button" onClick={() => onMove(item.id, "call")} className="rounded-[12px] border border-[#dbeafe] bg-[#eff6ff] px-3.5 py-2 text-[13px] font-semibold text-[#1d4ed8] transition hover:border-[#2563eb]">
        {t("salesTraction.action.call")}
      </button>

      <button type="button" onClick={() => onMove(item.id, "note")} className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2 text-[13px] font-semibold text-[#334155] transition hover:border-[#94a3b8]">
        {t("salesTraction.note")}
      </button>

      <button type="button" onClick={() => onMove(item.id, "photo")} className="rounded-[12px] border border-[#ede9fe] bg-[#faf5ff] px-3.5 py-2 text-[13px] font-semibold text-[#6d28d9] transition hover:border-[#8b5cf6]">
        {t("salesTraction.photo")}
      </button>
    </div>
  );
}

export default function SalesTractionMovementCard({
  item,
  t,
  onMove,
}: SalesTractionMovementCardProps) {
  return (
    <article className="relative overflow-hidden rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-3 shadow-[0_8px_18px_rgba(15,23,42,0.045)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(15,23,42,0.075)] sm:p-4">
      <div className={`absolute left-0 top-0 h-full w-1 ${getMovementAccentClass(item)}`} />

      <div className="flex gap-3">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[13px] font-bold text-white ${getMovementAccentClass(item)}`}>
          {item.initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-semibold text-[#0f172a] sm:text-[16px]">
                {item.company}
              </h3>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#64748b] sm:text-[13px]">
                <span>{item.industry}</span>
                <span>
                  {t("salesTraction.owner")}:{" "}
                  <span className="font-medium text-[#334155]">
                    {item.owner.name}
                  </span>
                </span>

                {item.nextFollowUpAt ? (
                  <span>
                    {t("salesTraction.nextFollowUp")}:{" "}
                    <span className="font-medium text-[#334155]">
                      {item.nextFollowUpAt}
                    </span>
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${getMovementStatusClass(item)}`}>
                {t(getMovementStatusKey(item))}
              </span>

              <span className={item.status === "moving" ? "text-[12px] font-bold text-[#16a34a]" : "text-[12px] font-bold text-[#dc2626]"}>
                {item.daysSinceMovement === null
                  ? "-"
                  : item.daysSinceMovement === 0
                    ? t("salesTraction.today")
                    : `${item.daysSinceMovement}d`}
              </span>
            </div>
          </div>

          <MobileFieldActions item={item} t={t} onMove={onMove} />

          <div className="mt-3 space-y-2">
            <div className="grid gap-2 rounded-[16px] bg-[#f8fafc] p-3 sm:grid-cols-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#2563eb]">
                  {t("salesTraction.painSignal")}
                </div>

                <div className="mt-1 text-[13px] font-medium leading-snug text-[#1e293b]">
                  {item.painSignal}
                </div>

                {item.whoFeelsThePain ? (
                  <div className="mt-1 text-[12px] text-[#64748b]">
                    <span className="font-semibold">
                      {t("salesTraction.whoFeelsPain")}:
                    </span>{" "}
                    {item.whoFeelsThePain}
                  </div>
                ) : null}
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#2563eb]">
                  {t("salesTraction.nextAction")}
                </div>

                <div className="mt-1 text-[13px] font-medium leading-snug text-[#1e293b]">
                  {item.suggestedNextAction || item.suggestedNextMove}
                </div>

                {item.attackAngle ? (
                  <div className="mt-1 text-[12px] text-[#64748b]">
                    <span className="font-semibold">
                      {t("salesTraction.attackAngle")}:
                    </span>{" "}
                    {item.attackAngle}
                  </div>
                ) : null}
              </div>
            </div>

            {item.confidenceScore !== undefined || item.icpFit || item.aiReadinessHint ? (
              <div className="flex flex-wrap gap-2">
                {item.confidenceScore !== undefined ? (
                  <div className="rounded-full bg-[#eff6ff] px-2.5 py-1 text-[11px] font-semibold text-[#1d4ed8]">
                    {t("salesTraction.confidence")}: {item.confidenceScore}
                  </div>
                ) : null}

                {item.icpFit ? (
                  <div className="rounded-full bg-[#f8fafc] px-2.5 py-1 text-[11px] font-semibold text-[#334155] ring-1 ring-[#e2e8f0]">
                    ICP: {item.icpFit}
                  </div>
                ) : null}

                {item.aiReadinessHint ? (
                  <div className="rounded-full bg-[#ecfeff] px-2.5 py-1 text-[11px] font-semibold text-[#0f766e]">
                    {item.aiReadinessHint}
                  </div>
                ) : null}
              </div>
            ) : null}

            {item.weeklyStorytellingSummary ? (
              <div className="rounded-[14px] border border-[#e2e8f0] bg-white px-3 py-2">
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748b]">
                  {t("salesTraction.weeklyStory")}
                </div>

                <div className="mt-1 text-[12px] leading-relaxed text-[#334155]">
                  {item.weeklyStorytellingSummary}
                </div>
              </div>
            ) : null}
          </div>

          {item.lastMove ? (
            <div className="mt-2 text-[12px] text-[#64748b]">
              {t("salesTraction.lastMove")}:{" "}
              <span className="font-semibold text-[#334155]">
                {item.lastMove}
              </span>
            </div>
          ) : null}

          <DesktopFieldActions item={item} t={t} onMove={onMove} />
        </div>
      </div>
    </article>
  );
}