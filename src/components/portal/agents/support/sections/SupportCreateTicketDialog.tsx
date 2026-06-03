"use client";

/* ======================================================================
   src/components/portal/agents/support/sections/SupportCreateTicketDialog.tsx
   ====================================================================== */

import { useState } from "react";

import CruDocumentUploader from "@/components/shared/cruDocuments/CruDocumentUploader";
import type { CruSelectedDocument } from "@/components/shared/cruDocuments/types";
import {
  axInputClass,
  axSelectClass,
  axTextareaClass,
} from "@/components/shared/ui/axResponsive";

import {
  SUPPORT_PRIORITY_OPTIONS,
  SUPPORT_TYPE_OPTIONS,
  getPriorityLabelKey,
  getTypeLabelKey,
} from "../selectors";
import type { SupportTenantConfig } from "../supportConfig";
import type {
  SupportTicketCreateInput,
  SupportTicketPriority,
  SupportTicketType,
} from "../types";

type Props = {
  open: boolean;
  saving: boolean;
  tenantConfig: SupportTenantConfig;
  requesterName?: string;
  requesterEmail?: string;
  onClose: () => void;
  onSubmit: (
    input: SupportTicketCreateInput,
    files: File[],
  ) => void;
  t: (key: string) => string;
};

type FormState = {
  location: string;
  title: string;
  description: string;
  ticket_type: SupportTicketType;
  priority: SupportTicketPriority;
  category: string;
  raised_on_behalf: boolean;
  requester_name: string;
  requester_email: string;
};

function buildDefaultForm(
  tenantConfig: SupportTenantConfig,
): FormState {
  return {
    location: "",
    title: "",
    description: "",
    ticket_type: "issue",
    priority: "medium",
    category: tenantConfig.defaultCategory,
    raised_on_behalf: false,
    requester_name: "",
    requester_email: "",
  };
}

function FieldLabel({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
      {children}
    </div>
  );
}

function TextInput({
  value,
  onChange,
  required,
  readOnly,
}: {
  value: string;
  onChange?: (value: string) => void;
  required?: boolean;
  readOnly?: boolean;
}) {
  return (
    <input
      value={value}
      required={required}
      readOnly={readOnly}
      onChange={(event) => {
        if (onChange) {
          onChange(event.target.value);
        }
      }}
      className={[
        axInputClass,
        readOnly
          ? "cursor-not-allowed bg-slate-50 text-slate-600"
          : "",
      ].join(" ")}
    />
  );
}

function EmailInput({
  value,
  onChange,
  required,
  readOnly,
}: {
  value: string;
  onChange?: (value: string) => void;
  required?: boolean;
  readOnly?: boolean;
}) {
  return (
    <input
      type="email"
      value={value}
      required={required}
      readOnly={readOnly}
      onChange={(event) => {
        if (onChange) {
          onChange(event.target.value);
        }
      }}
      className={[
        axInputClass,
        readOnly
          ? "cursor-not-allowed bg-slate-50 text-slate-600"
          : "",
      ].join(" ")}
    />
  );
}

export default function SupportCreateTicketDialog({
  open,
  saving,
  tenantConfig,
  requesterName = "",
  requesterEmail = "",
  onClose,
  onSubmit,
  t,
}: Props) {
  const [form, setForm] = useState<FormState>(() =>
    buildDefaultForm(tenantConfig),
  );
  const [documents, setDocuments] =
    useState<CruSelectedDocument[]>([]);

  const configuredLocations =
    tenantConfig.locations ?? [];

  const hasConfiguredLocations =
    configuredLocations.length > 0;

  if (!open) return null;

  function update<K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function resetForm() {
    setForm(buildDefaultForm(tenantConfig));
    setDocuments([]);
  }

  function handleClose() {
    if (!saving) {
      resetForm();
      onClose();
    }
  }

  function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const input: SupportTicketCreateInput = {
      ticket_type: form.ticket_type,
      priority: form.priority,
      location: form.location.trim(),
      category: form.category.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      ...(form.raised_on_behalf
        ? {
            raised_on_behalf: true,
            requester_name: form.requester_name.trim(),
            requester_email: form.requester_email.trim(),
          }
        : {}),
    };

const files = documents
  .map((doc) => doc.file)
  .filter(
    (file): file is File =>
      file instanceof File,
  );

onSubmit(input, files);

    resetForm();
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 px-3 py-6 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_24px_80px_rgba(15,23,42,0.28)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <div className="text-lg font-bold text-slate-950">
              {t("supportHub.createTicket")}
            </div>
            <div className="mt-1 text-sm text-slate-500">
              {t("supportHub.subtitle")}
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-full px-3 py-1.5 text-sm font-semibold text-slate-500 hover:bg-slate-100"
          >
            {t("common.close")}
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <section>
            <div className="mb-3 text-sm font-bold text-slate-900">
              {t("supportHub.requester")}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <FieldLabel>
                  {t("supportHub.requesterName")}
                </FieldLabel>
                <TextInput
                  value={requesterName}
                  readOnly
                />
              </label>

              <label>
                <FieldLabel>
                  {t("supportHub.requesterEmail")}
                </FieldLabel>
                <EmailInput
                  value={requesterEmail}
                  readOnly
                />
              </label>
            </div>

            <label className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.raised_on_behalf}
                onChange={(event) =>
                  update(
                    "raised_on_behalf",
                    event.target.checked,
                  )
                }
                className="h-4 w-4 rounded border-slate-300"
              />
              {t("supportHub.raiseOnBehalf")}
            </label>

            {form.raised_on_behalf ? (
              <div className="mt-3 grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 sm:grid-cols-2">
                <label>
                  <FieldLabel>
                    {t("supportHub.onBehalfRequesterName")}
                  </FieldLabel>
                  <TextInput
                    required
                    value={form.requester_name}
                    onChange={(value) =>
                      update("requester_name", value)
                    }
                  />
                </label>

                <label>
                  <FieldLabel>
                    {t("supportHub.onBehalfRequesterEmail")}
                  </FieldLabel>
                  <EmailInput
                    required
                    value={form.requester_email}
                    onChange={(value) =>
                      update("requester_email", value)
                    }
                  />
                </label>

                <div className="sm:col-span-2 text-xs text-slate-500">
                  {t("supportHub.raiseOnBehalfHelp")}
                </div>
              </div>
            ) : null}
          </section>

          <section>
            <div className="mb-3 text-sm font-bold text-slate-900">
              {t("supportHub.ticket")}
            </div>

            <div className="grid gap-3">
              <label>
                <FieldLabel>
                  {t("supportHub.ticketTitle")}
                </FieldLabel>
                <TextInput
                  required
                  value={form.title}
                  onChange={(value) =>
                    update("title", value)
                  }
                />
              </label>

              <label>
                <FieldLabel>
                  {t("supportHub.description")}
                </FieldLabel>
                <textarea
                  required
                  value={form.description}
                  onChange={(event) =>
                    update(
                      "description",
                      event.target.value,
                    )
                  }
                  className={[
                    axTextareaClass,
                    "resize-none",
                  ].join(" ")}
                />
              </label>

              <label>
                <FieldLabel>
                  {t("supportHub.location")}
                </FieldLabel>

                {hasConfiguredLocations ? (
                  <select
                    required
                    value={form.location}
                    onChange={(event) =>
                      update(
                        "location",
                        event.target.value,
                      )
                    }
                    className={axSelectClass}
                  >
                    <option value="">
                      {t("supportHub.selectLocation")}
                    </option>

                    {configuredLocations.map((location) => (
                      <option
                        key={location}
                        value={location}
                      >
                        {location}
                      </option>
                    ))}
                  </select>
                ) : (
                  <TextInput
                    value={form.location}
                    onChange={(value) =>
                      update("location", value)
                    }
                  />
                )}
              </label>
            </div>
          </section>

          <section>
            <div className="mb-3 text-sm font-bold text-slate-900">
              {t("supportHub.type")}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label>
                <FieldLabel>
                  {t("supportHub.ticketType")}
                </FieldLabel>
                <select
                  value={form.ticket_type}
                  onChange={(event) =>
                    update(
                      "ticket_type",
                      event.target.value as SupportTicketType,
                    )
                  }
                  className={axSelectClass}
                >
                  {SUPPORT_TYPE_OPTIONS.map((type) => (
                    <option key={type} value={type}>
                      {t(getTypeLabelKey(type))}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <FieldLabel>
                  {t("supportHub.priority")}
                </FieldLabel>
                <select
                  value={form.priority}
                  onChange={(event) =>
                    update(
                      "priority",
                      event.target.value as SupportTicketPriority,
                    )
                  }
                  className={axSelectClass}
                >
                  {SUPPORT_PRIORITY_OPTIONS.map(
                    (priority) => (
                      <option
                        key={priority}
                        value={priority}
                      >
                        {t(
                          getPriorityLabelKey(priority),
                        )}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label>
                <FieldLabel>
                  {t("supportHub.category")}
                </FieldLabel>
                <select
                  value={form.category}
                  onChange={(event) =>
                    update(
                      "category",
                      event.target.value,
                    )
                  }
                  className={axSelectClass}
                >
                  {tenantConfig.categories.map(
                    (category) => (
                      <option
                        key={category.value}
                        value={category.value}
                      >
                        {t(category.labelKey)}
                      </option>
                    ),
                  )}
                </select>
              </label>
            </div>
          </section>

          <section>
            <CruDocumentUploader
              documents={documents}
              onChange={setDocuments}
              disabled={saving}
              t={t}
            />
          </section>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="rounded-full px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            {t("common.cancel")}
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
          >
            {saving
              ? t("common.saving")
              : t("supportHub.createTicket")}
          </button>
        </div>
      </form>
    </div>
  );
}