"use client";

import { useEffect, useMemo, useState } from "react";

import AxMasterDetailLayout from "@/components/shared/ui/AxMasterDetailLayout";
import { axMobileSafePageClass } from "@/components/shared/ui/axResponsive";
import { useI18n } from "@/i18n/LanguageProvider";

import { useFinanceData } from "./hooks/useFinanceData";
import FinanceEntityInspector from "./sections/FinanceEntityInspector";
import FinanceEntityList from "./sections/FinanceEntityList";
import FinanceRuntimeControls from "./sections/FinanceRuntimeControls";
import FinanceCreateInvoiceDrawer from "./sections/FinanceCreateInvoiceDrawer";
import { mapInvoiceDetailToCreateInput } from "./hooks/mapInvoiceDetailToCreateInput";
import type { CruSelectedDocument } from "@/components/shared/cruDocuments/types";

function isMobileViewport(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia("(max-width: 1023px)").matches;
}

export default function FinanceOperationsView() {
  const { t } = useI18n();

  const finance = useFinanceData();

  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<ReturnType<
    typeof mapInvoiceDetailToCreateInput
  > | null>(null);
  const [editingDocuments, setEditingDocuments] = useState<
    CruSelectedDocument[]
  >([]);

  useEffect(() => {
    if (!mobileDetailOpen) {
      return;
    }

    function closeIfDesktop() {
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(min-width: 1024px)").matches
      ) {
        setMobileDetailOpen(false);
      }
    }

    closeIfDesktop();

    window.addEventListener("resize", closeIfDesktop);

    return () => {
      window.removeEventListener("resize", closeIfDesktop);
    };
  }, [mobileDetailOpen]);

  const stageOptions = useMemo(() => {
    return Array.from(
      new Set(
        finance.invoices
          .map((invoice) => invoice.current_stage)
          .filter(
            (stage): stage is string =>
              typeof stage === "string" && stage.trim().length > 0,
          ),
      ),
    );
  }, [finance.invoices]);

  const entityOptions = useMemo(() => {
    return Array.from(
      new Set(
        finance.invoices
          .map((invoice) => invoice.entity)
          .filter(
            (entity): entity is string =>
              typeof entity === "string" && entity.trim().length > 0,
          ),
      ),
    );
  }, [finance.invoices]);

  const departmentOptions = useMemo(() => {
    return Array.from(
      new Set(
        finance.invoices
          .map((invoice) => invoice.department)
          .filter(
            (department): department is string =>
              typeof department === "string" && department.trim().length > 0,
          ),
      ),
    );
  }, [finance.invoices]);

  const currencyOptions = useMemo(() => {
    return Array.from(
      new Set(
        finance.invoices
          .map((invoice) => invoice.currency)
          .filter(
            (currency): currency is string =>
              typeof currency === "string" && currency.trim().length > 0,
          ),
      ),
    );
  }, [finance.invoices]);

  function handleSelectInvoice(invoiceId: string) {
    finance.selectInvoice(invoiceId);

    setMobileDetailOpen(true);
  }

  return (
    <div className="min-h-full w-full bg-[#f6f8fc] text-[#0f172a] lg:flex lg:h-full lg:min-h-0 lg:flex-col">
      <div
        className={[
          "mx-auto flex w-full max-w-[1400px] flex-col gap-3 px-3 py-4 sm:px-4 lg:h-full lg:min-h-0 lg:px-6",
          axMobileSafePageClass,
        ].join(" ")}
      >
        <div className="shrink-0 rounded-[24px] border border-[rgba(148,163,184,0.18)] bg-white p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[18px] font-bold">{t("finance.title")}</div>

              <div className="mt-1 text-[13px] text-[#64748b]">
                {t("finance.subtitle")}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingInvoice(null);
                setCreateOpen(true);
              }}
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700"
            >
              + Create Invoice
            </button>
          </div>

          {finance.error ? (
            <div className="mt-3 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {finance.error}
            </div>
          ) : null}
        </div>

        <div className="shrink-0">
          <FinanceRuntimeControls
            searchQuery={finance.searchQuery}
            onSearchQueryChange={finance.setSearchQuery}
            statusFilter={finance.statusFilter}
            onStatusFilterChange={finance.setStatusFilter}
            stageFilter={finance.stageFilter}
            onStageFilterChange={finance.setStageFilter}
            currencyFilter={finance.currencyFilter}
            onCurrencyFilterChange={finance.setCurrencyFilter}
            entityFilter={finance.entityFilter}
            onEntityFilterChange={finance.setEntityFilter}
            departmentFilter={finance.departmentFilter}
            onDepartmentFilterChange={finance.setDepartmentFilter}
            sortMode={finance.sortMode}
            onSortModeChange={finance.setSortMode}
            stageOptions={stageOptions}
            currencyOptions={currencyOptions}
            entityOptions={entityOptions}
            departmentOptions={departmentOptions}
            t={t}
          />
        </div>

        <AxMasterDetailLayout
          mobileMode="drawer"
          detailOpen={mobileDetailOpen && Boolean(finance.selectedInvoiceId)}
          detailTitle={
            finance.selectedInvoice?.invoice_ref ?? t("finance.invoice")
          }
          detailSubtitle={
            finance.selectedInvoice?.vendor_name ??
            finance.selectedInvoice?.payee
          }
          closeLabel={t("common.close")}
          onCloseDetail={() => setMobileDetailOpen(false)}
          master={
            <FinanceEntityList
              invoices={finance.visibleInvoices}
              selectedInvoiceId={finance.selectedInvoiceId}
              loading={finance.loading}
              onSelectInvoice={handleSelectInvoice}
              t={t}
            />
          }
          detail={
            <FinanceEntityInspector
              invoice={finance.selectedInvoice}
              approvalEvents={finance.approvalEvents}
              loading={finance.detailLoading}
              timelineLoading={finance.timelineLoading}
              saving={finance.saving}
              error={finance.detailError}
              timelineError={finance.timelineError}
              onRunTransition={finance.runTransition}
              onEdit={(invoice) => {
                setEditingInvoice(mapInvoiceDetailToCreateInput(invoice));

                setEditingDocuments(
                  (invoice.documents ?? []).map((doc) => ({
                    id: doc.s3_key ?? doc.filename ?? crypto.randomUUID(),

                    filename: doc.filename,

                    document_type: doc.document_type ?? "invoice",

                    content_type:
                      doc.content_type ?? "application/octet-stream",

                    size_bytes: Number(doc.size_bytes ?? 0),

                    s3_bucket: doc.s3_bucket,
                    s3_key: doc.s3_key,
                  })),
                );

                setCreateOpen(true);
              }}
              t={t}
            />
          }
        />
      </div>
      <FinanceCreateInvoiceDrawer
        key={
          editingInvoice?.invoice_id ??
          editingInvoice?.invoice_number ??
          "create"
        }
        open={createOpen}
        saving={finance.saving}
        onClose={() => {
          setCreateOpen(false);
          setEditingInvoice(null);
          setEditingDocuments([]);
        }}
        onCreate={finance.saveInvoice}
        t={t}
        invoice={editingInvoice}
        initialDocuments={editingDocuments}
      />
    </div>
  );
}
