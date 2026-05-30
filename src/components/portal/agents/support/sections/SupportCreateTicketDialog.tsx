"use client";

/* ======================================================================
   src/components/portal/agents/support/sections/SupportCreateTicketDialog.tsx
   ====================================================================== */

import { useState } from "react";

import CruDocumentUploader from "@/components/shared/cruDocuments/CruDocumentUploader";
import type { CruSelectedDocument } from "@/components/shared/cruDocuments/types";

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
  onClose: () => void;
  onSubmit: (
    input: SupportTicketCreateInput,
    files: File[],
  ) => void;
  t: (key: string) => string;
};

type FormState = {
  requester_name: string;
  requester_email: string;
  location: string;
  title: string;
  description: string;
  ticket_type: SupportTicketType;
  priority: SupportTicketPriority;
  category: string;
  support_level: string;
  assigned_group: string;
  service_coordinator_group: string;
  watcher_group: string;
};

function buildDefaultForm(
  tenantConfig: SupportTenantConfig,
): FormState {
  return {
    requester_name: "",
    requester_email: "",
    location: "",
    title: "",
    description: "",
    ticket_type: "issue",
    priority: "medium",
    category: tenantConfig.defaultCategory,
    support_level: "l1",
    assigned_group: "l1_support",
    service_coordinator_group: "service_delivery",
    watcher_group: "service_manager",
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
}: {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <input
      value={value}
      required={required}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-400"
    />
  );
}

export default function SupportCreateTicketDialog({
  open,
  saving,
  tenantConfig,
  onClose,
  onSubmit,
  t,
}: Props) {
  const [form, setForm] = useState<FormState>(() =>
    buildDefaultForm(tenantConfig),
  );
  const [documents, setDocuments] =
    useState<CruSelectedDocument[]>([]);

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

    onSubmit(
      {
        ticket_type: form.ticket_type,
        priority: form.priority,
        location: form.location.trim(),
        category: form.category.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        requester_name: form.requester_name.trim(),
        requester_email: form.requester_email.trim(),
        support_level: form.support_level.trim(),
        assigned_group: form.assigned_group.trim(),
        service_coordinator_group:
          form.service_coordinator_group.trim(),
        watcher_group: form.watcher_group.trim(),
      },
      documents.map((doc) => doc.file),
    );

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
                <FieldLabel>{t("supportHub.requesterName")}</FieldLabel>
                <TextInput
                  required
                  value={form.requester_name}
                  onChange={(value) => update("requester_name", value)}
                />
              </label>

              <label>
                <FieldLabel>{t("supportHub.requesterEmail")}</FieldLabel>
                <TextInput
                  required
                  value={form.requester_email}
                  onChange={(value) => update("requester_email", value)}
                />
              </label>

              <label className="sm:col-span-2">
                <FieldLabel>{t("supportHub.location")}</FieldLabel>
                <TextInput
                  value={form.location}
                  onChange={(value) => update("location", value)}
                />
              </label>
            </div>
          </section>

          <section>
            <div className="mb-3 text-sm font-bold text-slate-900">
              {t("supportHub.ticket")}
            </div>

            <div className="grid gap-3">
              <label>
                <FieldLabel>{t("supportHub.ticketTitle")}</FieldLabel>
                <TextInput
                  required
                  value={form.title}
                  onChange={(value) => update("title", value)}
                />
              </label>

              <label>
                <FieldLabel>{t("supportHub.description")}</FieldLabel>
                <textarea
                  required
                  value={form.description}
                  onChange={(event) =>
                    update("description", event.target.value)
                  }
                  className="min-h-[120px] w-full resize-none rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-400"
                />
              </label>
            </div>
          </section>

          <section>
            <div className="mb-3 text-sm font-bold text-slate-900">
              {t("supportHub.type")}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label>
                <FieldLabel>{t("supportHub.ticketType")}</FieldLabel>
                <select
                  value={form.ticket_type}
                  onChange={(event) =>
                    update(
                      "ticket_type",
                      event.target.value as SupportTicketType,
                    )
                  }
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {SUPPORT_TYPE_OPTIONS.map((type) => (
                    <option key={type} value={type}>
                      {t(getTypeLabelKey(type))}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <FieldLabel>{t("supportHub.priority")}</FieldLabel>
                <select
                  value={form.priority}
                  onChange={(event) =>
                    update(
                      "priority",
                      event.target.value as SupportTicketPriority,
                    )
                  }
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {SUPPORT_PRIORITY_OPTIONS.map((priority) => (
                    <option key={priority} value={priority}>
                      {t(getPriorityLabelKey(priority))}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <FieldLabel>{t("supportHub.category")}</FieldLabel>
                <select
                  value={form.category}
                  onChange={(event) =>
                    update("category", event.target.value)
                  }
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {tenantConfig.categories.map((category) => (
                    <option
                      key={category.value}
                      value={category.value}
                    >
                      {t(category.labelKey)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section>
            <div className="mb-3 text-sm font-bold text-slate-900">
              {t("supportHub.assignment")}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <FieldLabel>{t("supportHub.supportLevel")}</FieldLabel>
                <select
                  value={form.support_level}
                  onChange={(event) =>
                    update("support_level", event.target.value)
                  }
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="l1">{t("supportHub.levelL1")}</option>
                  <option value="l2">{t("supportHub.levelL2")}</option>
                  <option value="l3">{t("supportHub.levelL3")}</option>
                </select>
              </label>

              <label>
                <FieldLabel>{t("supportHub.assignedGroup")}</FieldLabel>
                <select
                  value={form.assigned_group}
                  onChange={(event) =>
                    update("assigned_group", event.target.value)
                  }
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="l1_support">
                    {t("supportHub.groupL1Support")}
                  </option>
                  <option value="l2_support">
                    {t("supportHub.groupL2Support")}
                  </option>
                  <option value="application_support">
                    {t("supportHub.groupApplicationSupport")}
                  </option>
                  <option value="mes_support">
                    {t("supportHub.groupMesSupport")}
                  </option>
                  <option value="integration_support">
                    {t("supportHub.groupIntegrationSupport")}
                  </option>
                </select>
              </label>

              <label>
                <FieldLabel>{t("supportHub.coordinatorGroup")}</FieldLabel>
                <select
                  value={form.service_coordinator_group}
                  onChange={(event) =>
                    update(
                      "service_coordinator_group",
                      event.target.value,
                    )
                  }
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="service_delivery">
                    {t("supportHub.groupServiceDelivery")}
                  </option>
                </select>
              </label>

              <label>
                <FieldLabel>{t("supportHub.watcherGroup")}</FieldLabel>
                <select
                  value={form.watcher_group}
                  onChange={(event) =>
                    update("watcher_group", event.target.value)
                  }
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="service_manager">
                    {t("supportHub.groupServiceManager")}
                  </option>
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