"use client";

import { useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import { DEFAULT_FINANCE_DEPARTMENTS } from "../financeMasterDataConfig";

import {
  DEFAULT_FINANCE_ACCOUNTS,
  getFinanceEntities,
  getFinanceCurrencies,
} from "../financeAccountConfig";
import type {
  ApInvoiceItem,
  ApInvoiceItemisationMode,
} from "@/lib/finance/types";
import { getFinanceTaxRatesForEntity } from "../financeTaxConfig";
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

type Props = {
  form: FormState;
  saving: boolean;
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
};

export default function FinanceInvoiceCreateForm({
  form,
  saving,
  onChange,
}: Props) {
  const { t } = useI18n();

  const [sections, setSections] = useState({
    basics: true,
    dates: true,
    accounting: true,
  });

  const allExpanded = sections.basics && sections.dates && sections.accounting;

  function toAmount(value: string): number {
    const amount = Number(value || 0);

    return Number.isFinite(amount) ? amount : 0;
  }

  function toMoney(value: number): string {
    return value.toFixed(2);
  }

  function calculateTaxAmount(subtotal: string, taxRate: string): string {
    const subtotalAmount = toAmount(subtotal);
    const rate = toAmount(taxRate);

    return toMoney(subtotalAmount * (rate / 100));
  }

  function calculateTotalAmount(subtotal: string, tax: string): string {
    return toMoney(toAmount(subtotal) + toAmount(tax));
  }

  function calculateLineSubtotal(items: ApInvoiceItem[]): string {
    return toMoney(
      items.reduce((sum, item) => {
        return sum + toAmount(item.amount);
      }, 0),
    );
  }

  function getDefaultTaxOption(entity: string) {
    return getFinanceTaxRatesForEntity(entity)[0] ?? null;
  }
  function updateItems(nextItems: ApInvoiceItem[]): void {
    onChange("items", nextItems);

    if (form.itemisation_mode !== "MULTI_LINE") {
      return;
    }

    const subtotal = calculateLineSubtotal(nextItems);

    const tax = calculateTaxAmount(subtotal, form.tax_rate);

    onChange("subtotal", subtotal);
    onChange("tax", tax);
    onChange("total_amount", calculateTotalAmount(subtotal, tax));
  }
  function toggleSection(key: keyof typeof sections): void {
    setSections((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  const accountCategories = Array.from(
    new Set(DEFAULT_FINANCE_ACCOUNTS.map((item) => item.accountCategory)),
  );

  const accountCodes = DEFAULT_FINANCE_ACCOUNTS.filter(
    (item) => item.accountCategory === form.account_category,
  );

  const taxRateOptions = getFinanceTaxRatesForEntity(form.entity);
  const entityOptions = getFinanceEntities();

  const currencyOptions = getFinanceCurrencies();

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-bold text-slate-900">
          {t("finance.sections.createFields")}
        </div>

        <button
          type="button"
          onClick={() =>
            setSections({
              basics: !allExpanded,
              dates: !allExpanded,
              accounting: !allExpanded,
            })
          }
          className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700"
        >
          <span>{allExpanded ? "⌃" : "⌄"}</span>
          <span>
            {allExpanded ? t("common.collapseAll") : t("common.expandAll")}
          </span>
        </button>
      </div>

      <div className="mt-4 space-y-3">
        <Section
          title={t("finance.sections.invoiceBasics")}
          open={sections.basics}
          onToggle={() => toggleSection("basics")}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label={t("finance.fields.entity")}
              required
              value={form.entity}
              disabled={saving}
              options={entityOptions.map((entity) => entity.value)}
              placeholder={t("common.select")}
              onChange={(value) => {
                const selectedEntity = entityOptions.find(
                  (entity) => entity.value === value,
                );

                const defaultTax = getDefaultTaxOption(value);

                const taxRate = String(defaultTax?.taxRate ?? 0);

                const taxAmount = calculateTaxAmount(form.subtotal, taxRate);

                onChange("entity", value);

                if (selectedEntity?.currency) {
                  onChange("invoice_currency", selectedEntity.currency);
                }

                onChange("tax_code", defaultTax?.taxCode ?? "");
                onChange("tax_display_name", defaultTax?.displayName ?? "");
                onChange("tax_rate", taxRate);
                onChange("tax", taxAmount);
                onChange(
                  "total_amount",
                  calculateTotalAmount(form.subtotal, taxAmount),
                );
              }}
            />

            <label>
              <div className="text-xs font-semibold text-slate-600">
                {t("finance.fields.department")}
                <span className="text-red-500"> *</span>
              </div>

              <select
                value={form.department}
                disabled={saving}
                onChange={(event) => {
                  const selected = DEFAULT_FINANCE_DEPARTMENTS.find(
                    (item) => item.department === event.target.value,
                  );

                  onChange("department", event.target.value);

                  onChange("group", selected?.group ?? "");
                }}
                className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {DEFAULT_FINANCE_DEPARTMENTS.map((item) => (
                  <option key={item.department} value={item.department}>
                    {item.department}
                  </option>
                ))}
              </select>
            </label>
            <Field
              label={t("finance.fields.project")}
              value={form.project_code}
              disabled={saving}
              onChange={(value) => onChange("project_code", value)}
            />
            <label>
              <div className="text-xs font-semibold text-slate-600">
                {t("finance.fields.itemisationMode")}
              </div>

              <select
                value={form.itemisation_mode}
                disabled={saving}
                onChange={(event) =>
                  onChange(
                    "itemisation_mode",
                    event.target.value as ApInvoiceItemisationMode,
                  )
                }
                className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="SIMPLE">
                  {t("finance.itemisation.simple")}
                </option>

                <option value="MULTI_LINE">
                  {t("finance.itemisation.multiLine")}
                </option>
              </select>
            </label>
            {form.itemisation_mode === "MULTI_LINE" ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-sm font-semibold text-slate-900">
                    {t("finance.itemisation.lineItems")}
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      updateItems([
                        ...form.items,
                        {
                          line_id: crypto.randomUUID(),
                          description: "",
                          amount: "",
                          category: form.account_category,
                          department: form.department,
                          project_code: form.project_code,
                          cost_center: "",
                          gl_code: "",
                        },
                      ])
                    }
                    className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
                  >
                    {t("common.add")}
                  </button>
                </div>

                <div className="space-y-2">
                  {form.items.map((item, index) => (
                    <div
                      key={item.line_id}
                      className="grid items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 md:grid-cols-[minmax(0,1fr)_160px_160px_96px_40px]"
                    >
                      <input
                        value={item.description ?? ""}
                        onChange={(event) => {
                          const next = [...form.items];

                          next[index] = {
                            ...next[index],
                            description: event.target.value,
                          };

                          updateItems(next);
                        }}
                        placeholder={t("finance.itemisation.description")}
                        className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                      />

                      <select
                        value={item.category ?? ""}
                        disabled={saving}
                        onChange={(event) => {
                          const next = [...form.items];

                          next[index] = {
                            ...next[index],
                            category: event.target.value,
                          };

                          updateItems(next);
                        }}
                        className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        <option value="">{t("common.select")}</option>

                        {accountCategories.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>

                      <select
                        value={item.department ?? ""}
                        disabled={saving}
                        onChange={(event) => {
                          const next = [...form.items];

                          next[index] = {
                            ...next[index],
                            department: event.target.value,
                          };

                          updateItems(next);
                        }}
                        className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                      >
                        <option value="">{t("common.select")}</option>

                        {DEFAULT_FINANCE_DEPARTMENTS.map((department) => (
                          <option
                            key={department.department}
                            value={department.department}
                          >
                            {department.department}
                          </option>
                        ))}
                      </select>

                      <input
                        type="number"
                        value={item.amount ?? ""}
                        onChange={(event) => {
                          const next = [...form.items];

                          next[index] = {
                            ...next[index],
                            amount: event.target.value,
                          };

                          updateItems(next);
                        }}
                        placeholder={t("finance.itemisation.amount")}
                        className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          updateItems(
                            form.items.filter(
                              (_, rowIndex) => rowIndex !== index,
                            ),
                          );
                        }}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                        title={t("common.delete")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            <Field
              label={t("finance.fields.group")}
              value={form.group}
              disabled
              onChange={() => undefined}
            />

            <Field
              label={t("finance.fields.payee")}
              required
              value={form.payee}
              disabled={saving}
              onChange={(value) => onChange("payee", value)}
            />

            <Field
              label={t("finance.fields.invoiceNumber")}
              required
              value={form.invoice_number}
              disabled={saving}
              onChange={(value) => onChange("invoice_number", value)}
            />
          </div>
          <label className="sm:col-span-2">
            <div className="text-xs font-semibold text-slate-600">
              {t("finance.fields.description")}
            </div>

            <textarea
              value={form.description}
              disabled={saving}
              rows={4}
              onChange={(event) => onChange("description", event.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
          </label>
        </Section>
        <Section
          title={t("finance.sections.accounting")}
          open={sections.accounting}
          onToggle={() => toggleSection("accounting")}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label={t("finance.fields.accountCategory")}
              value={form.account_category}
              disabled={saving}
              options={accountCategories}
              placeholder={t("common.select")}
              onChange={(value) => {
                onChange("account_category", value);
                onChange("account_code", "");
              }}
            />

            <SelectField
              label={t("finance.fields.accountCode")}
              value={form.account_code}
              disabled={saving || !form.account_category}
              options={accountCodes.map((item) => item.accountCode)}
              placeholder={t("common.select")}
              onChange={(value) => onChange("account_code", value)}
            />
          </div>
        </Section>
        <Section
          title={t("finance.sections.datesAndAmounts")}
          open={sections.dates}
          onToggle={() => toggleSection("dates")}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label={t("finance.fields.billingDate")}
              required
              type="date"
              value={form.billing_date}
              disabled={saving}
              onChange={(value) => onChange("billing_date", value)}
            />

            <Field
              label={t("finance.fields.dueDate")}
              type="date"
              value={form.due_date}
              disabled={saving}
              onChange={(value) => onChange("due_date", value)}
            />

            <Field
              label={t("finance.fields.plannedPaymentDate")}
              type="date"
              value={form.planned_payment_date}
              disabled={saving}
              onChange={(value) => onChange("planned_payment_date", value)}
            />

            <SelectField
              label={t("finance.fields.currency")}
              required
              value={form.invoice_currency}
              disabled={saving}
              options={currencyOptions.map((currency) => currency.value)}
              placeholder={t("common.select")}
              onChange={(value) => onChange("invoice_currency", value)}
            />

            <Field
              label={t("finance.fields.subtotal")}
              required
              value={form.subtotal}
              disabled={saving || form.itemisation_mode === "MULTI_LINE"}
              onChange={(value) => {
                const taxAmount = calculateTaxAmount(value, form.tax_rate);

                onChange("subtotal", value);
                onChange("tax", taxAmount);
                onChange(
                  "total_amount",
                  calculateTotalAmount(value, taxAmount),
                );
              }}
            />

            <label>
              <div className="text-xs font-semibold text-slate-600">
                {t("finance.fields.tax")}
              </div>

              <select
                value={form.tax_code}
                disabled={saving}
                onChange={(event) => {
                  const selected = taxRateOptions.find(
                    (item) => item.taxCode === event.target.value,
                  );

                  const taxRate = String(selected?.taxRate ?? 0);

                  const taxAmount = calculateTaxAmount(form.subtotal, taxRate);

                  onChange("tax_code", selected?.taxCode ?? "");
                  onChange("tax_display_name", selected?.displayName ?? "");
                  onChange("tax_rate", taxRate);
                  onChange("tax", taxAmount);
                  onChange(
                    "total_amount",
                    calculateTotalAmount(form.subtotal, taxAmount),
                  );
                }}
                className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">{t("common.select")}</option>

                {taxRateOptions.map((item) => (
                  <option key={item.taxCode} value={item.taxCode}>
                    {item.displayName} ({item.taxRate}%)
                  </option>
                ))}
              </select>

              {form.tax_rate ? (
                <div className="mt-1 text-xs text-slate-500">
                  {form.tax_display_name}
                  {" · "}
                  {form.tax_rate}%
                </div>
              ) : null}
            </label>

            <div>
              <Field
                label={t("finance.fields.taxAmount")}
                value={form.tax}
                disabled={saving}
                onChange={(value) => {
                  onChange("tax", value);
                  onChange(
                    "total_amount",
                    calculateTotalAmount(form.subtotal, value),
                  );
                }}
              />
            </div>

            <Field
              label={t("finance.fields.totalAmount")}
              required
              value={form.total_amount}
              disabled={saving || form.itemisation_mode === "MULTI_LINE"}
              onChange={(value) => onChange("total_amount", value)}
            />

            <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={form.gst_claimable}
                disabled={saving}
                onChange={(event) =>
                  onChange("gst_claimable", event.target.checked)
                }
              />
              {t("finance.fields.gstClaimable")}
            </label>
          </div>
        </Section>
      </div>
    </div>
  );
}
type SectionProps = {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

function Section({ title, open, onToggle, children }: SectionProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left"
      >
        <span className="text-sm font-bold text-slate-900">{title}</span>

        <span className="text-sm font-bold text-slate-500">
          {open ? "−" : "+"}
        </span>
      </button>

      {open ? (
        <div className="border-t border-slate-100 p-3">{children}</div>
      ) : null}
    </section>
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
        {required && <span className="text-red-500"> *</span>}
      </div>

      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm"
      />
    </label>
  );
}
type SelectFieldProps = {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
};

function SelectField({
  label,
  value,
  options,
  onChange,
  required,
  disabled,
  placeholder,
  className,
}: SelectFieldProps) {
  return (
    <label className={className}>
      <div className="text-xs font-semibold text-slate-600">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
      </div>

      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
      >
        {placeholder ? <option value="">{placeholder}</option> : null}

        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
