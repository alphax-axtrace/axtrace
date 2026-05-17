"use client";

import type {
  MovementAction,
  SalesTractionItem,
} from "../types";

type Props = {
  item?: SalesTractionItem | null;
  t: (
    key: string,
    vars?: Record<string, string | number>,
  ) => string;
  open: boolean;
  onClose: () => void;
  onMove: (
    id: string,
    action: MovementAction,
  ) => void;
};

export default function SalesTractionCompanyDetails({
  item,
  t,
  open,
  onClose,
  onMove,
}: Props) {
  const emptyText = t("salesTraction.emptyValue");

  if (!item) {
    return (
      <div className="hidden h-full items-center justify-center rounded-[20px] border border-dashed border-[#dbe3ef] bg-white p-6 text-center text-[13px] font-medium text-[#64748b] lg:flex">
        {t("salesTraction.selectCompany")}
      </div>
    );
  }

  const industry =
    item.industry || t("salesTraction.unknown");

  return (
    <>
      <div
        className={[
          "fixed inset-0 z-50 bg-black/30 transition lg:hidden",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        ].join(" ")}
        onClick={onClose}
      />

      <div
        className={[
          "fixed inset-x-0 bottom-0 z-[60] flex max-h-[88dvh] flex-col rounded-t-[28px] bg-white shadow-[0_-12px_40px_rgba(15,23,42,0.18)] transition duration-300 lg:hidden",
          open ? "translate-y-0" : "translate-y-full",
        ].join(" ")}
      >
        <Header item={item} industry={industry} t={t} onClose={onClose} />

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-[max(24px,env(safe-area-inset-bottom))]">
          <DetailsContent item={item} t={t} emptyText={emptyText} />

          <div className="mt-4 lg:hidden">
            <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[#64748b]">
              {t("salesTraction.quickActions")}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <ActionButton label={t("salesTraction.visited")} onClick={() => onMove(item.id, "visited")} />
              <ActionButton label={t("salesTraction.action.call")} onClick={() => onMove(item.id, "call")} />
              <ActionButton label={t("salesTraction.action.whatsapp")} onClick={() => onMove(item.id, "whatsapp")} />
              <ActionButton label={t("salesTraction.note")} onClick={() => onMove(item.id, "note")} />
            </div>
          </div>
        </div>
      </div>

      <div className="hidden h-full lg:block">
        <div className="sticky top-3 flex max-h-[calc(100vh-96px)] flex-col overflow-hidden rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
          <div className="shrink-0 border-b border-[#e2e8f0] px-5 py-4">
            <div className="text-[18px] font-bold text-[#0f172a]">
              {item.company}
            </div>

            <div className="mt-1 text-[13px] text-[#64748b]">
              {industry}
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
            <DetailsContent item={item} t={t} emptyText={emptyText} />
          </div>
        </div>
      </div>
    </>
  );
}

function Header({
  item,
  industry,
  t,
  onClose,
}: {
  item: SalesTractionItem;
  industry: string;
  t: Props["t"];
  onClose: () => void;
}) {
  return (
    <div className="shrink-0 border-b border-[#e2e8f0] px-4 py-3">
      <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#cbd5e1]" />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-[16px] font-bold text-[#0f172a]">
            {item.company}
          </div>

          <div className="mt-0.5 truncate text-[12px] text-[#64748b]">
            {industry}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t("salesTraction.close")}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f1f5f9] text-[18px] font-bold text-[#0f172a]"
        >
          ×
        </button>
      </div>
    </div>
  );
}

function DetailsContent({
  item,
  t,
  emptyText,
}: {
  item: SalesTractionItem;
  t: Props["t"];
  emptyText: string;
}) {
  return (
    <div className="space-y-4">
      <InfoBlock label={t("salesTraction.detailsBuilding")} value={item.building} emptyText={emptyText} />
      <InfoBlock label={t("salesTraction.detailsBlock")} value={item.buildingBlock} emptyText={emptyText} />
      <InfoBlock label={t("salesTraction.detailsAddress")} value={item.buildingAddress} emptyText={emptyText} />
      <InfoBlock label={t("salesTraction.painSignal")} value={item.painSignal} emptyText={emptyText} />
      <InfoBlock label={t("salesTraction.nextAction")} value={item.suggestedNextAction || item.suggestedNextMove} emptyText={emptyText} />
      <InfoBlock label={t("salesTraction.detailsDecisionMaker")} value={item.decisionMakerGuess} emptyText={emptyText} />
    </div>
  );
}

function InfoBlock({
  label,
  value,
  emptyText,
}: {
  label: string;
  value?: string;
  emptyText: string;
}) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
        {label}
      </div>

      <div className="rounded-[14px] bg-[#f8fafc] px-3 py-3 text-[13px] font-medium leading-relaxed text-[#0f172a]">
        {value || emptyText}
      </div>
    </div>
  );
}

function ActionButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-11 rounded-[14px] border border-[#dbe3ef] bg-white px-3 text-[13px] font-semibold text-[#0f172a] shadow-sm"
    >
      {label}
    </button>
  );
}