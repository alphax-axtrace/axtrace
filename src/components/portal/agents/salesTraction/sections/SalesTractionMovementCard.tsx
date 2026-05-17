/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionMovementCard.tsx
   ====================================================================== */

import type { MouseEvent } from "react";

import {
  getMovementAccentClass,
  getMovementStatusClass,
  getMovementStatusKey,
} from "../selectors";

import type {
  MovementAction,
  SalesTractionItem,
} from "../types";

type Translate = (
  key: string,
  vars?: Record<string, string | number>,
) => string;

type SalesTractionMovementCardProps = {
  item: SalesTractionItem;
  t: Translate;
  onMove: (
    id: string,
    action: MovementAction,
  ) => void;
  onSelect: (id: string) => void;
};

type FieldActionsProps = {
  item: SalesTractionItem;
  t: Translate;
  onMove: (
    id: string,
    action: MovementAction,
  ) => void;
};

type ActionConfig = {
  action: MovementAction;
  label: string;
  className: string;
};

function handleActionClick(
  event: MouseEvent<HTMLButtonElement>,
  item: SalesTractionItem,
  action: MovementAction,
  onMove: (
    id: string,
    action: MovementAction,
  ) => void,
): void {
  event.preventDefault();
  event.stopPropagation();
  onMove(item.id, action);
}

function ActionButton({
  item,
  action,
  label,
  className,
  onMove,
}: {
  item: SalesTractionItem;
  action: MovementAction;
  label: string;
  className: string;
  onMove: (
    id: string,
    action: MovementAction,
  ) => void;
}) {
  return (
    <button
      type="button"
      onClick={(event) =>
        handleActionClick(
          event,
          item,
          action,
          onMove,
        )
      }
      className={className}
    >
      {label}
    </button>
  );
}

function buildMobileActions(t: Translate): ActionConfig[] {
  return [
    {
      action: "visited",
      label: t("salesTraction.visited"),
      className:
        "h-9 rounded-[10px] bg-[#16a34a] px-2 text-[12px] font-semibold text-white active:scale-[0.98]",
    },
    {
      action: "whatsapp",
      label: t("salesTraction.action.whatsapp"),
      className:
        "h-9 rounded-[10px] bg-[#f0fdf4] px-2 text-[12px] font-semibold text-[#166534] ring-1 ring-[#bbf7d0] active:scale-[0.98]",
    },
    {
      action: "call",
      label: t("salesTraction.action.call"),
      className:
        "h-9 rounded-[10px] bg-[#eff6ff] px-2 text-[12px] font-semibold text-[#1d4ed8] ring-1 ring-[#bfdbfe] active:scale-[0.98]",
    },
    {
      action: "email",
      label: t("salesTraction.action.email"),
      className:
        "h-9 rounded-[10px] bg-[#fff7ed] px-2 text-[12px] font-semibold text-[#c2410c] ring-1 ring-[#fed7aa] active:scale-[0.98]",
    },
    {
      action: "linkedin",
      label: t("salesTraction.action.linkedin"),
      className:
        "h-9 rounded-[10px] bg-[#eef6ff] px-2 text-[12px] font-semibold text-[#075985] ring-1 ring-[#bae6fd] active:scale-[0.98]",
    },
    {
      action: "survey",
      label: t("salesTraction.action.survey"),
      className:
        "h-9 rounded-[10px] bg-[#fefce8] px-2 text-[12px] font-semibold text-[#854d0e] ring-1 ring-[#fef08a] active:scale-[0.98]",
    },
    {
      action: "note",
      label: t("salesTraction.note"),
      className:
        "h-9 rounded-[10px] bg-[#f8fafc] px-2 text-[12px] font-semibold text-[#334155] ring-1 ring-[#e2e8f0] active:scale-[0.98]",
    },
    {
      action: "photo",
      label: t("salesTraction.photo"),
      className:
        "h-9 rounded-[10px] bg-[#faf5ff] px-2 text-[12px] font-semibold text-[#6d28d9] ring-1 ring-[#ddd6fe] active:scale-[0.98]",
    },
  ];
}

function buildDesktopActions(t: Translate): ActionConfig[] {
  return [
    {
      action: "visited",
      label: t("salesTraction.visited"),
      className:
        "rounded-[12px] bg-[#16a34a] px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#15803d]",
    },
    {
      action: "whatsapp",
      label: t("salesTraction.action.whatsapp"),
      className:
        "rounded-[12px] border border-[#dcfce7] bg-[#f0fdf4] px-3.5 py-2 text-[13px] font-semibold text-[#166534] transition hover:border-[#16a34a]",
    },
    {
      action: "call",
      label: t("salesTraction.action.call"),
      className:
        "rounded-[12px] border border-[#dbeafe] bg-[#eff6ff] px-3.5 py-2 text-[13px] font-semibold text-[#1d4ed8] transition hover:border-[#2563eb]",
    },
    {
      action: "email",
      label: t("salesTraction.action.email"),
      className:
        "rounded-[12px] border border-[#fed7aa] bg-[#fff7ed] px-3.5 py-2 text-[13px] font-semibold text-[#c2410c] transition hover:border-[#fb923c]",
    },
    {
      action: "linkedin",
      label: t("salesTraction.action.linkedin"),
      className:
        "rounded-[12px] border border-[#bae6fd] bg-[#eef6ff] px-3.5 py-2 text-[13px] font-semibold text-[#075985] transition hover:border-[#38bdf8]",
    },
    {
      action: "survey",
      label: t("salesTraction.action.survey"),
      className:
        "rounded-[12px] border border-[#fef08a] bg-[#fefce8] px-3.5 py-2 text-[13px] font-semibold text-[#854d0e] transition hover:border-[#eab308]",
    },
    {
      action: "note",
      label: t("salesTraction.note"),
      className:
        "rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2 text-[13px] font-semibold text-[#334155] transition hover:border-[#94a3b8]",
    },
    {
      action: "photo",
      label: t("salesTraction.photo"),
      className:
        "rounded-[12px] border border-[#ede9fe] bg-[#faf5ff] px-3.5 py-2 text-[13px] font-semibold text-[#6d28d9] transition hover:border-[#8b5cf6]",
    },
  ];
}

function MobileFieldActions({
  item,
  t,
  onMove,
}: FieldActionsProps) {
  return (
    <div className="mt-2 grid grid-cols-3 gap-1.5 sm:hidden">
      {buildMobileActions(t).map((action) => (
        <ActionButton
          key={action.action}
          item={item}
          action={action.action}
          label={action.label}
          className={action.className}
          onMove={onMove}
        />
      ))}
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
      {buildDesktopActions(t).map((action) => (
        <ActionButton
          key={action.action}
          item={item}
          action={action.action}
          label={action.label}
          className={action.className}
          onMove={onMove}
        />
      ))}
    </div>
  );
}

export default function SalesTractionMovementCard({
  item,
  t,
  onMove,
  onSelect,
}: SalesTractionMovementCardProps) {
  return (
    <article className="relative overflow-hidden rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-2 shadow-[0_8px_18px_rgba(15,23,42,0.045)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(15,23,42,0.075)] sm:p-4">
      <div
        className={`absolute left-0 top-0 h-full w-1 ${getMovementAccentClass(
          item,
        )}`}
      />

      <div className="flex gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] text-[13px] font-bold text-white ${getMovementAccentClass(
            item,
          )}`}
        >
          {item.initials}
        </div>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onSelect(item.id)}
            className="flex w-full cursor-pointer flex-wrap items-start justify-between gap-2 text-left"
          >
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

              <span
                className={
                  item.status === "moving"
                    ? "text-[12px] font-bold text-[#16a34a]"
                    : "text-[12px] font-bold text-[#dc2626]"
                }
              >
                {item.daysSinceMovement === null
                  ? "-"
                  : item.daysSinceMovement === 0
                    ? t("salesTraction.today")
                    : `${item.daysSinceMovement}d`}
              </span>
            </div>
          </button>

          <MobileFieldActions
            item={item}
            t={t}
            onMove={onMove}
          />

          <div className="mt-3 space-y-2">
            <div className="grid gap-2 rounded-[16px] bg-[#f8fafc] p-3 sm:grid-cols-2">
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
                  {t("salesTraction.nextAction")}
                </div>

                <div className="mt-1 text-[13px] font-medium leading-snug text-[#1e293b]">
                  {item.suggestedNextAction ||
                    item.suggestedNextMove}
                </div>
              </div>
            </div>
          </div>

          <DesktopFieldActions
            item={item}
            t={t}
            onMove={onMove}
          />
        </div>
      </div>
    </article>
  );
}