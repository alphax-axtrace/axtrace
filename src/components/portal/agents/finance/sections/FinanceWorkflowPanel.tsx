"use client";

import type {
  ApInvoiceDetail,
  FinanceAction,
} from "@/lib/finance/types";

import {
  formatFinanceRaw,
  getFinanceStatusClass,
  getFinanceStatusLabelKey,
} from "../selectors";

type Props = {
  invoice: ApInvoiceDetail;
  saving: boolean;
  onRunTransition: (
    invoiceId: string,
    action: FinanceAction,
  ) => void;
  t: (key: string) => string;
};

function translateOrRaw(
  key: string,
  fallback: string,
  t: (key: string) => string,
): string {
  const translated = t(key);

  if (!translated || translated === key) {
    return fallback;
  }

  return translated;
}

function StepBadge({
  label,
  state,
}: {
  label: string;
  state: "done" | "current" | "future";
}) {
  const className =
    state === "done"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
      : state === "current"
        ? "bg-amber-50 text-amber-700 ring-amber-100"
        : "bg-slate-50 text-slate-500 ring-slate-100";

  return (
    <span
      className={[
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1",
        className,
      ].join(" ")}
    >
      {label}
    </span>
  );
}

function ActionButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
    >
      {label}
    </button>
  );
}

export default function FinanceWorkflowPanel({
  invoice,
  saving,
  onRunTransition,
  t,
}: Props) {
  const route = invoice.approval_route ?? [];
  const completed = new Set(invoice.completed_stages ?? []);
  const allowedActions = invoice.allowed_actions ?? [];

  const statusLabel = translateOrRaw(
    getFinanceStatusLabelKey(invoice.status),
    formatFinanceRaw(invoice.status),
    t,
  );

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {t("finance.fields.status")}
        </div>

        <span
          className={[
            "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1",
            getFinanceStatusClass(invoice.status),
          ].join(" ")}
        >
          {statusLabel}
        </span>
      </div>

      {route.length > 0 ? (
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            {t("finance.sections.workflow")}
          </div>

          <div className="flex flex-wrap gap-2">
            {route.map((stage) => {
              const state = completed.has(stage)
                ? "done"
                : invoice.current_stage === stage
                  ? "current"
                  : "future";

              return (
                <StepBadge
                  key={stage}
                  label={formatFinanceRaw(stage)}
                  state={state}
                />
              );
            })}
          </div>
        </div>
      ) : null}

      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {t("finance.sections.actions")}
        </div>

        {allowedActions.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
            {t("finance.actions.noActions")}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {allowedActions.map((action) => (
              <ActionButton
                key={action}
                disabled={saving}
                label={t(`finance.actions.${action}`)}
                onClick={() =>
                  onRunTransition(invoice.invoice_id, action)
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}