/* ======================================================================
   src/components/portal/agents/finance/sections/FinanceCreateInvoiceDrawer.tsx
   ====================================================================== */

"use client";

import { useEffect, useMemo, useState } from "react";
import CruDocumentPreview from "@/components/shared/cruDocuments/CruDocumentPreview";
import FinanceInvoiceCreateDocuments from "./createInvoice/FinanceInvoiceCreateDocuments";
import type { CruSelectedDocument } from "@/components/shared/cruDocuments/types";
import AxModal from "@/components/shared/ui/AxModal";
import AxIndeterminateProgress from "@/components/shared/ui/AxIndeterminateProgress";

import type {
  ApInvoiceCreateInput,
  ApInvoiceItem,
  ApInvoiceItemisationMode,
} from "@/lib/finance/types";
import FinanceInvoiceCreateForm from "./createInvoice/FinanceInvoiceCreateForm";
import {
  mapFilesToSelectedDocuments,
  mergeSelectedDocuments,
} from "@/components/shared/cruDocuments/documentHelpers";
import { getDocumentPreviewUrl } from "@/lib/cruDocuments/getDocumentPreviewUrl";

type Props = {
  open: boolean;
  saving: boolean;
  onClose: () => void;
  onCreate: (input: ApInvoiceCreateInput, files: File[]) => Promise<void>;
  t: (key: string) => string;

  invoice?:
    | (ApInvoiceCreateInput & {
        invoice_id?: string;
      })
    | null;
  initialDocuments?: CruSelectedDocument[];
};

type FormState = {
  entity: string;
  payee: string;
  invoice_number: string;
  billing_date: string;
  due_date: string;
  planned_payment_date: string;
  invoice_currency: string;
  subtotal: string;
  tax: string;
  total_amount: string;
  tax_code: string;
  tax_display_name: string;
  tax_rate: string;
  department: string;
  group: string;
  account_code: string;
  account_category: string;
  cost_category: string;
  description: string;
  gst_claimable: boolean;
  project_code: string;
  itemisation_mode: ApInvoiceItemisationMode;
  items: ApInvoiceItem[];
};

const initialForm: FormState = {
  entity: "SG",
  payee: "",
  invoice_number: "",
  billing_date: "",
  due_date: "",
  planned_payment_date: "",
  invoice_currency: "SGD",
  subtotal: "",
  tax: "",
  total_amount: "",
  tax_code: "",
  tax_display_name: "",
  tax_rate: "",
  department: "Finance",
  group: "General & Administrative",
  account_code: "",
  account_category: "",
  cost_category: "",
  description: "",
  gst_claimable: true,
  project_code: "",
  itemisation_mode: "SIMPLE",
  items: [],
};

function tx(t: (key: string) => string, key: string, fallback: string): string {
  const value = t(key);
  return value && value !== key ? value : fallback;
}

function trimOrUndefined(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export default function FinanceCreateInvoiceDrawer({
  open,
  saving,
  onClose,
  onCreate,
  t,
  invoice,
  initialDocuments = [],
}: Props) {
  const [documents, setDocuments] = useState<CruSelectedDocument[]>(
    () => initialDocuments,
  );

  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(
    () => initialDocuments[0]?.id ?? null,
  );
  const [error, setError] = useState<string | null>(null);

  const [savedPreviewUrl, setSavedPreviewUrl] = useState<string | null>(null);

  const [previewLoading, setPreviewLoading] = useState(false);

  function initFormFromInvoice(inv?: Props["invoice"]) {
    if (!inv) return initialForm;

    return {
      entity: inv.entity ?? "",
      payee: inv.payee ?? "",
      invoice_number: inv.invoice_number ?? "",
      billing_date: inv.billing_date ?? "",
      due_date: inv.due_date ?? "",
      planned_payment_date: inv.planned_payment_date ?? "",
      invoice_currency: inv.invoice_currency ?? inv.currency ?? "SGD",
      subtotal: inv.subtotal ?? "",
      tax: inv.tax ?? "",
      total_amount: inv.total_amount ?? "",
      tax_code: inv.tax_code ?? "",
      tax_display_name: inv.tax_display_name ?? "",
      tax_rate: inv.tax_rate ?? "",
      department: inv.department ?? "",
      group: inv.group ?? "",
      account_code: inv.account_code ?? "",
      account_category: inv.account_category ?? "",
      cost_category: inv.cost_category ?? "",
      description: inv.description ?? "",
      gst_claimable: inv.gst_claimable ?? true,
      project_code: inv.project_code ?? "",
      itemisation_mode: inv.itemisation_mode ?? "SIMPLE",
      items: inv.items ?? [],
    };
  }
  const [form, setForm] = useState(() =>
    invoice ? initFormFromInvoice(invoice) : initialForm,
  );
  const initialDocumentKey = useMemo(
    () => initialDocuments.map((document) => document.id).join("|"),
    [initialDocuments],
  );
  useEffect(() => {
    if (!open) {
      return;
    }

    setForm(invoice ? initFormFromInvoice(invoice) : initialForm);

    setDocuments(initialDocuments);

    setSelectedDocumentId(initialDocuments[0]?.id ?? null);

    setError(null);
  }, [open, invoice, initialDocuments, initialDocumentKey]);

  const files = useMemo(
    () =>
      documents
        .map((doc) => doc.file)
        .filter((file): file is File => file instanceof File),
    [documents],
  );

  const selectedDocument = useMemo(
    () =>
      documents.find((document) => document.id === selectedDocumentId) ??
      documents[0],
    [documents, selectedDocumentId],
  );
  const browserPreviewUrl = useMemo(() => {
    if (!(selectedDocument?.file instanceof File)) {
      return null;
    }

    return URL.createObjectURL(selectedDocument.file);
  }, [selectedDocument]);

  useEffect(() => {
    if (!selectedDocument) {
      setSavedPreviewUrl(null);
      return;
    }

    if (selectedDocument.file instanceof File) {
      setSavedPreviewUrl(null);
      return;
    }

    if (!selectedDocument.s3_bucket || !selectedDocument.s3_key) {
      setSavedPreviewUrl(null);
      return;
    }

    let alive = true;

    async function loadPreview() {
      setPreviewLoading(true);
      setSavedPreviewUrl(null);

      try {
        const result = await getDocumentPreviewUrl({
          s3_bucket: selectedDocument.s3_bucket!,
          s3_key: selectedDocument.s3_key!,
          content_type:
            selectedDocument.content_type ?? "application/octet-stream",
        });

        if (alive) {
          setSavedPreviewUrl(result.preview_url);
        }
      } finally {
        if (alive) {
          setPreviewLoading(false);
        }
      }
    }

    void loadPreview();

    return () => {
      alive = false;
    };
  }, [selectedDocument]);

  const previewUrl = browserPreviewUrl ?? savedPreviewUrl;

  useEffect(() => {
    return () => {
      if (browserPreviewUrl) {
        URL.revokeObjectURL(browserPreviewUrl);
      }
    };
  }, [browserPreviewUrl]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function resetForm() {
    setForm(initialForm);
    setDocuments([]);
    setSelectedDocumentId(null);
    setError(null);
  }
  function addPreviewFiles(fileList: FileList | null): void {
    if (!fileList) {
      return;
    }

    const incoming = mapFilesToSelectedDocuments(Array.from(fileList));

    const merged = mergeSelectedDocuments(documents, incoming);

    setDocuments(merged);

    if (incoming[0]) {
      setSelectedDocumentId(incoming[0].id);
    }
  }

  function handleClose() {
    if (saving) {
      return;
    }

    resetForm();
    onClose();
  }

  async function handleSubmit() {
    setError(null);

    const required = [
      form.entity,
      form.payee,
      form.invoice_number,
      form.billing_date,
      form.invoice_currency,
      form.subtotal,
      form.tax,
      form.total_amount,
      form.department,
    ];

    if (required.some((value) => !String(value || "").trim())) {
      setError(
        tx(
          t,
          "finance.create.requiredError",
          "Please complete all required fields.",
        ),
      );
      return;
    }

    const input: ApInvoiceCreateInput & {
      invoice_id?: string;
    } = {
      ...(invoice?.invoice_id ? { invoice_id: invoice.invoice_id } : {}),

      entity: form.entity.trim(),
      payee: form.payee.trim(),
      vendor_name: form.payee.trim(),

      invoice_number: form.invoice_number.trim(),

      billing_date: form.billing_date.trim(),
      due_date: trimOrUndefined(form.due_date),
      planned_payment_date: trimOrUndefined(form.planned_payment_date),

      invoice_currency: form.invoice_currency.trim(),
      currency: form.invoice_currency.trim(),

      subtotal: form.subtotal.trim(),
      tax: form.tax.trim(),
      total_amount: form.total_amount.trim(),
      tax_code: trimOrUndefined(form.tax_code),
      tax_display_name: trimOrUndefined(form.tax_display_name),
      tax_rate: trimOrUndefined(form.tax_rate),
      department: form.department.trim(),
      group: trimOrUndefined(form.group),

      account_code: trimOrUndefined(form.account_code),
      account_category: trimOrUndefined(form.account_category),
      cost_category: trimOrUndefined(form.cost_category),

      description: trimOrUndefined(form.description),

      gst_claimable: form.gst_claimable,
      project_code: trimOrUndefined(form.project_code),

      itemisation_mode: form.itemisation_mode,
      line_count: form.items.length,
      items: form.items,
    };

    await onCreate(input, files);
  }

  return (
    <AxModal
      open={open}
      onClose={handleClose}
      title={tx(t, "finance.create.title", "New AP Invoice")}
      subtitle={tx(
        t,
        "finance.create.subtitle",
        "Create a draft invoice and attach supporting documents.",
      )}
      size="fullscreen"
    >
      <div className="flex h-full flex-col gap-4">
        {saving ? (
          <AxIndeterminateProgress label={t("finance.processing")} />
        ) : null}

        {error ? (
          <div className="rounded-2xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            {error}
          </div>
        ) : null}

        <div className="grid min-h-0 flex-1 gap-4 overflow-hidden xl:grid-cols-[minmax(900px,3fr)_minmax(520px,2fr)]">
          <div className="min-h-0 space-y-4 overflow-y-auto pr-5">
            <FinanceInvoiceCreateForm
              form={form}
              saving={saving}
              onChange={updateField}
            />

            <FinanceInvoiceCreateDocuments
              documents={documents}
              selectedDocumentId={selectedDocumentId}
              saving={saving}
              onChange={setDocuments}
              onSelectDocument={setSelectedDocumentId}
            />
          </div>

          <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-4">
            {selectedDocument ? (
              <div className="flex min-h-0 flex-1 flex-col gap-3">
                {previewLoading ? (
                  <div className="flex min-h-[760px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-center">
                    <div className="text-sm font-bold text-slate-700">
                      {t("common.cruDocuments.loadingPreview")}
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto w-full max-w-[640px]">
                    <CruDocumentPreview
                      filename={selectedDocument.filename}
                      contentType={selectedDocument.content_type}
                      previewUrl={previewUrl}
                      height={760}
                    />
                  </div>
                )}

                <label className="block">
                  <input
                    type="file"
                    multiple
                    disabled={saving}
                    className="hidden"
                    onChange={(event) => {
                      addPreviewFiles(event.target.files);

                      event.target.value = "";
                    }}
                  />

                  <span className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    {t("common.cruDocuments.addFiles")}
                  </span>
                </label>
              </div>
            ) : (
              <label className="flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center transition hover:border-blue-300 hover:bg-blue-50/40">
                <input
                  type="file"
                  multiple
                  disabled={saving}
                  className="hidden"
                  onChange={(event) => {
                    addPreviewFiles(event.target.files);

                    event.target.value = "";
                  }}
                />

                <div className="text-base font-semibold text-slate-700">
                  {t("common.cruDocuments.uploadInvoiceDocuments")}
                </div>

                <div className="mt-2 max-w-[320px] text-sm text-slate-500">
                  {t("common.cruDocuments.uploadInvoiceDocumentsHelp")}
                </div>

                <div className="mt-6 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-sm">
                  + {t("common.cruDocuments.addFiles")}
                </div>
              </label>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 z-30 mt-auto shrink-0 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-5 py-4 backdrop-blur">
          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            className="rounded-full px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t("common.cancel")}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSubmit}
            className="rounded-full bg-slate-900 px-5 py-2 text-sm font-bold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {saving
              ? tx(t, "finance.savingDraft", "Saving draft...")
              : tx(t, "finance.saveDraft", "Save Draft")}
          </button>
        </div>
      </div>
    </AxModal>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  type?: string;
  className?: string;
};

function Field({
  label,
  value,
  onChange,
  required,
  disabled,
  type = "text",
  className,
}: FieldProps) {
  return (
    <label className={className}>
      <div className="text-xs font-semibold text-slate-600">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
      </div>

      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
      />
    </label>
  );
}
