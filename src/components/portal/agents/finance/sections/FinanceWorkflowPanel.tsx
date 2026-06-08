"use client";

import AxStatusFlow from "@/components/shared/ui/AxStatusFlow";

import type {
  ApInvoiceDetail,
  FinanceAction,
} from "@/lib/finance/types";

import { buildApInvoiceStatusFlow } from "../status/buildApInvoiceStatusFlow";

type Props = {
  invoice: ApInvoiceDetail;
  saving: boolean;
  onRunTransition: (
    invoiceId: string,
    action: FinanceAction,
  ) => void;
  t: (key: string) => string;
};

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
  const steps = buildApInvoiceStatusFlow(invoice, t);
  const allowedActions = invoice.allowed_actions ?? [];

  return (
    <div className="space-y-3">
      <AxStatusFlow steps={steps} compact />

      <div className="flex flex-wrap items-center gap-2">
        {allowedActions.length === 0 ? (
          <div className="rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500 ring-1 ring-slate-100">
            {t("finance.actions.noActions")}
          </div>
        ) : (
          allowedActions.map((action) => (
            <ActionButton
              key={action}
              disabled={saving}
              label={t(`finance.actions.${action}`)}
              onClick={() =>
                onRunTransition(invoice.invoice_id, action)
              }
            />
          ))
        )}
      </div>
    </div>
  );
}