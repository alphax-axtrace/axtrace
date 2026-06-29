"use client";

import type { ApInvoiceCompact } from "@/lib/finance/types";
import AxCopyButton from "@/components/shared/ui/AxCopyButton";

import {
  formatFinanceAmount,
  formatFinanceDate,
  formatFinanceRaw,
  getFinanceStatusClass,
  getFinanceStatusLabelKey,
} from "../selectors";

type Props = {
  invoices: ApInvoiceCompact[];
  selectedInvoiceId: string | null;
  loading: boolean;
  onSelectInvoice: (invoiceId: string) => void;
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

function Chip({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
        className,
      ].join(" ")}
    >
      {label}
    </span>
  );
}

export default function FinanceEntityList({
  invoices,
  selectedInvoiceId,
  loading,
  onSelectInvoice,
  t,
}: Props) {
  return (
    <div className="flex min-h-0 flex-col rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.05)] lg:min-h-0 lg:overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <div className="text-sm font-bold">{t("finance.invoices")}</div>

          <div className="text-xs text-slate-500">
            {invoices.length} {t("common.total")}
          </div>
        </div>
      </div>

      <div className="lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pb-8">
        {loading ? (
          <div className="p-4 text-sm text-slate-500">
            {t("common.loading")}
          </div>
        ) : invoices.length === 0 ? (
          <div className="p-4 text-sm text-slate-500">
            {t("finance.empty.noInvoices")}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 pb-6">
            {invoices.map((invoice) => {
              const active = invoice.invoice_id === selectedInvoiceId;

              const statusLabel = translateOrRaw(
                getFinanceStatusLabelKey(invoice.status),
                formatFinanceRaw(invoice.status),
                t,
              );

              return (
                <div
                  key={invoice.invoice_id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectInvoice(invoice.invoice_id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectInvoice(invoice.invoice_id);
                    }
                  }}
                  className={[
                    "block w-full cursor-pointer px-4 py-3 text-left transition",
                    active ? "bg-blue-50" : "bg-white hover:bg-slate-50",
                  ].join(" ")}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                        <span className="truncate">{invoice.invoice_ref}</span>

                        <span
                          onClick={(event) => {
                            event.stopPropagation();
                          }}
                        >
                          <AxCopyButton text={invoice.invoice_ref} size="xs" />
                        </span>
                      </div>

                      <div className="mt-1 line-clamp-2 break-words text-sm font-bold text-slate-900">
                        {invoice.vendor_name || invoice.payee || "-"}
                      </div>

                      <div className="mt-1 line-clamp-2 break-words text-xs text-slate-500 sm:truncate">
                        {invoice.department || "-"} ·{" "}
                        {invoice.account_category || "-"}
                      </div>
                    </div>

                    <div className="shrink-0 text-left text-[11px] text-slate-500 sm:text-right">
                      <div className="font-bold text-slate-800">
                        {formatFinanceAmount(
                          invoice.total_amount,
                          invoice.currency,
                        )}
                      </div>

                      <div className="mt-1 text-slate-400">
                        {formatFinanceDate(invoice.due_date)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Chip
                      label={statusLabel}
                      className={getFinanceStatusClass(invoice.status)}
                    />

                    {invoice.current_stage ? (
                      <Chip
                        label={formatFinanceRaw(invoice.current_stage)}
                        className="bg-slate-50 text-slate-700 ring-slate-100"
                      />
                    ) : null}

                    {invoice.currency ? (
                      <Chip
                        label={invoice.currency}
                        className="bg-slate-50 text-slate-700 ring-slate-100"
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
