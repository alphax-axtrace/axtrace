"use client";

import { useMemo, useState } from "react";

import AxCollapsibleSection from "@/components/shared/ui/AxCollapsibleSection";
import AxCopyButton from "@/components/shared/ui/AxCopyButton";
import AxIndeterminateProgress from "@/components/shared/ui/AxIndeterminateProgress";

import type {
  ApInvoiceDetail,
  FinanceAction,
  FinanceApprovalEvent,
} from "@/lib/finance/types";

import {
  getMissingRequiredDocuments,
  getRequiredDocuments,
} from "../helpers/financeDocumentValidation";

import {
  formatFinanceAmount,
  formatFinanceDate,
  formatFinanceRaw,
  getFinanceStatusClass,
  getFinanceStatusLabelKey,
} from "../selectors";

import FinanceAuditTimeline from "./FinanceAuditTimeline";
import FinanceDocumentsPanel from "./FinanceDocumentsPanel";
import FinanceRequiredDocumentsChecklist from "./FinanceRequiredDocumentsChecklist";
import FinanceWorkflowPanel from "./FinanceWorkflowPanel";

type Props = {
  invoice: ApInvoiceDetail | null;
  approvalEvents: FinanceApprovalEvent[];
  loading: boolean;
  timelineLoading: boolean;
  saving: boolean;
  error: string;
  timelineError: string;
  onRunTransition: (invoiceId: string, action: FinanceAction) => void;
  onEdit?: (invoice: ApInvoiceDetail) => void;
  t: (key: string) => string;
};

function InfoBlock({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </div>
      <div className="mt-1 break-words text-sm font-medium text-slate-800">
        {value || "-"}
      </div>
    </div>
  );
}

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

export default function FinanceEntityInspector({
  invoice,
  approvalEvents,
  loading,
  timelineLoading,
  saving,
  error,
  timelineError,
  onRunTransition,
  onEdit,
  t,
}: Props) {
  const [localValidationError, setLocalValidationError] = useState("");

  const requiredDocuments = useMemo(() => {
    if (!invoice) {
      return [];
    }

    return getRequiredDocuments(invoice);
  }, [invoice]);

  const missingRequiredDocuments = useMemo(() => {
    if (!invoice) {
      return [];
    }

    return getMissingRequiredDocuments(invoice);
  }, [invoice]);

  if (loading) {
    return (
      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-4 text-sm text-slate-500 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        {t("common.loading")}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-[24px] border border-red-100 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-4 text-sm text-slate-500 shadow-[0_18px_40px_rgba(15,23,42,0.05)]">
        {t("finance.empty.selectInvoice")}
      </div>
    );
  }

  const amount = formatFinanceAmount(invoice.total_amount, invoice.currency);

  const statusLabel = translateOrRaw(
    getFinanceStatusLabelKey(invoice.status),
    formatFinanceRaw(invoice.status),
    t,
  );

  function handleRunTransition(invoiceId: string, action: FinanceAction): void {
    if (action === "submit" && missingRequiredDocuments.length > 0) {
      setLocalValidationError(t("finance.validation.uploadRequiredDocuments"));
      return;
    }

    setLocalValidationError("");
    onRunTransition(invoiceId, action);
  }

  return (
    <div className="rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.05)] lg:min-h-0 lg:overflow-y-auto">
      <div className="border-b border-slate-100 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1 text-xs font-semibold text-slate-500">
              <span className="truncate">{invoice.invoice_ref}</span>

              <AxCopyButton text={invoice.invoice_ref} size="xs" />
            </div>

            <div className="mt-1 text-lg font-bold text-slate-950">
              {invoice.vendor_name || invoice.payee || "-"}
            </div>

            <div className="mt-2 text-sm font-semibold text-slate-700">
              {amount}
            </div>

            <div className="mt-1 text-xs text-slate-500">
              {t("finance.fields.dueDate")}:{" "}
              {formatFinanceDate(invoice.due_date)}
            </div>
          </div>

          {onEdit ? (
            <button
              type="button"
              onClick={() => onEdit(invoice)}
              className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t("common.edit")}
            </button>
          ) : null}
        </div>
      </div>

      <div className="space-y-4 p-4">
        {saving ? (
          <AxIndeterminateProgress label={t("finance.processing")} />
        ) : null}

        {localValidationError && missingRequiredDocuments.length > 0 ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {localValidationError}
          </div>
        ) : null}

        <FinanceRequiredDocumentsChecklist
          requiredDocuments={requiredDocuments}
          missingDocuments={missingRequiredDocuments}
          t={t}
        />

        <AxCollapsibleSection
          title={t("finance.sections.workflow")}
          defaultOpen
          headerRight={
            <span
              className={[
                "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1",
                getFinanceStatusClass(invoice.status),
              ].join(" ")}
            >
              {statusLabel}
            </span>
          }
        >
          <FinanceWorkflowPanel
            invoice={invoice}
            saving={saving}
            onRunTransition={handleRunTransition}
            t={t}
          />
        </AxCollapsibleSection>

        <AxCollapsibleSection title={t("finance.sections.details")} defaultOpen>
          <div className="grid gap-2 sm:grid-cols-2">
            <InfoBlock
              label={t("finance.fields.invoiceNumber")}
              value={invoice.invoice_number}
            />
            <InfoBlock
              label={t("finance.fields.vendor")}
              value={invoice.vendor_name}
            />
            <InfoBlock
              label={t("finance.fields.payee")}
              value={invoice.payee}
            />
            <InfoBlock
              label={t("finance.fields.billingDate")}
              value={formatFinanceDate(invoice.billing_date)}
            />
            <InfoBlock
              label={t("finance.fields.plannedPaymentDate")}
              value={formatFinanceDate(invoice.planned_payment_date)}
            />
            <InfoBlock
              label={t("finance.fields.currency")}
              value={invoice.currency}
            />
            <InfoBlock
              label={t("finance.fields.department")}
              value={invoice.department}
            />
            <InfoBlock
              label={t("finance.fields.group")}
              value={invoice.group}
            />
            <InfoBlock
              label={t("finance.fields.accountCode")}
              value={invoice.account_code}
            />
            <InfoBlock
              label={t("finance.fields.accountCategory")}
              value={invoice.account_category}
            />
            <InfoBlock
              label={t("finance.fields.costCategory")}
              value={invoice.cost_category}
            />
            <InfoBlock
              label={t("finance.fields.currentStage")}
              value={formatFinanceRaw(invoice.current_stage)}
            />
          </div>

          {invoice.description ? (
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
              {invoice.description}
            </div>
          ) : null}
        </AxCollapsibleSection>

        <AxCollapsibleSection
          title={t("finance.sections.documents")}
          badge={invoice.documents?.length ?? 0}
          defaultOpen={false}
        >
          <FinanceDocumentsPanel documents={invoice.documents ?? []} t={t} />
        </AxCollapsibleSection>

        <AxCollapsibleSection
          title={t("finance.sections.timeline")}
          badge={approvalEvents.length}
          defaultOpen={false}
        >
          <FinanceAuditTimeline
            events={approvalEvents}
            loading={timelineLoading}
            error={timelineError}
            t={t}
          />
        </AxCollapsibleSection>
      </div>
    </div>
  );
}
