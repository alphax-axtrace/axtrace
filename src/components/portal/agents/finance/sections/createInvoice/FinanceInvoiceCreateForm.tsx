"use client";

import {
  useState,
  type ReactNode,
} from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  DEFAULT_FINANCE_DEPARTMENTS,
} from "../financeMasterDataConfig";

import {
  DEFAULT_FINANCE_ACCOUNTS,
} from "../financeAccountConfig";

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
  department: string;
  group: string;
  account_code: string;
  account_category: string;
  cost_category: string;
  description: string;
  gst_claimable: boolean;
};

type Props = {
  form: FormState;
  saving: boolean;
  onChange: <K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) => void;
};

export default function FinanceInvoiceCreateForm({
  form,
  saving,
  onChange,
}: Props) {

    const { t } = useI18n();

const [sections, setSections] =
  useState({
    basics: true,
    dates: true,
    accounting: true,
  });

const allExpanded =
  sections.basics &&
  sections.dates &&
  sections.accounting;

function toggleSection(
  key: keyof typeof sections,
): void {
  setSections((current) => ({
    ...current,
    [key]: !current[key],
  }));
}

  const accountCodes =
    DEFAULT_FINANCE_ACCOUNTS.filter(
      (item) =>
        item.accountCategory ===
        form.account_category,
    );
    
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
      {allExpanded
        ? t("common.collapseAll")
        : t("common.expandAll")}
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
      <Field
        label={t("finance.fields.entity")}
        required
        value={form.entity}
        disabled={saving}
        onChange={(value) =>
          onChange("entity", value)
        }
      />

      <label>
        <div className="text-xs font-semibold text-slate-600">
          {t("finance.fields.department")}
          <span className="text-red-500">
            {" "}
            *
          </span>
        </div>

        <select
          value={form.department}
          disabled={saving}
          onChange={(event) => {
            const selected =
              DEFAULT_FINANCE_DEPARTMENTS.find(
                (item) =>
                  item.department ===
                  event.target.value,
              );

            onChange(
              "department",
              event.target.value,
            );

            onChange(
              "group",
              selected?.group ?? "",
            );
          }}
          className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          {DEFAULT_FINANCE_DEPARTMENTS.map(
            (item) => (
              <option
                key={item.department}
                value={item.department}
              >
                {item.department}
              </option>
            ),
          )}
        </select>
      </label>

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
        onChange={(value) =>
          onChange("payee", value)
        }
      />

      <Field
        label={t("finance.fields.invoiceNumber")}
        required
        value={form.invoice_number}
        disabled={saving}
        onChange={(value) =>
          onChange(
            "invoice_number",
            value,
          )
        }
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
    onChange={(event) =>
      onChange(
        "description",
        event.target.value,
      )
    }
    className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm"
  />
</label>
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
        onChange={(value) =>
          onChange(
            "billing_date",
            value,
          )
        }
      />

      <Field
        label={t("finance.fields.dueDate")}
        type="date"
        value={form.due_date}
        disabled={saving}
        onChange={(value) =>
          onChange("due_date", value)
        }
      />

      <Field
        label={t("finance.fields.plannedPaymentDate")}
        type="date"
        value={form.planned_payment_date}
        disabled={saving}
        onChange={(value) =>
          onChange(
            "planned_payment_date",
            value,
          )
        }
      />

      <Field
        label={t("finance.fields.currency")}
        required
        value={form.invoice_currency}
        disabled={saving}
        onChange={(value) =>
          onChange(
            "invoice_currency",
            value.toUpperCase(),
          )
        }
      />

      <Field
        label={t("finance.fields.subtotal")}
        required
        value={form.subtotal}
        disabled={saving}
        onChange={(value) =>
          onChange("subtotal", value)
        }
      />

      <Field
        label={t("finance.fields.tax")}
        required
        value={form.tax}
        disabled={saving}
        onChange={(value) =>
          onChange("tax", value)
        }
      />

      <Field
        label={t("finance.fields.totalAmount")}
        required
        value={form.total_amount}
        disabled={saving}
        onChange={(value) =>
          onChange(
            "total_amount",
            value,
          )
        }
      />

      <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm sm:col-span-2">
        <input
          type="checkbox"
          checked={form.gst_claimable}
          disabled={saving}
          onChange={(event) =>
            onChange(
              "gst_claimable",
              event.target.checked,
            )
          }
        />
        {t("finance.fields.gstClaimable")}
      </label>
    </div>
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
        options={Array.from(
          new Set(
            DEFAULT_FINANCE_ACCOUNTS.map(
              (item) => item.accountCategory,
            ),
          ),
        )}
        placeholder={t("common.select")}
        onChange={(value) => {
          onChange("account_category", value);
          onChange("account_code", "");
        }}
      />

      <SelectField
        label={t("finance.fields.accountCode")}
        value={form.account_code}
        disabled={
          saving ||
          !form.account_category
        }
        options={accountCodes.map(
          (item) => item.accountCode,
        )}
        placeholder={t("common.select")}
        onChange={(value) =>
          onChange("account_code", value)
        }
      />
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

function Section({
  title,
  open,
  onToggle,
  children,
}: SectionProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left"
      >
        <span className="text-sm font-bold text-slate-900">
          {title}
        </span>

        <span className="text-sm font-bold text-slate-500">
          {open ? "−" : "+"}
        </span>
      </button>

      {open ? (
        <div className="border-t border-slate-100 p-3">
          {children}
        </div>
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
        {required && (
          <span className="text-red-500">
            {" "}
            *
          </span>
        )}
      </div>

      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(event) =>
          onChange(event.target.value)
        }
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
        {required ? (
          <span className="text-red-500">
            {" "}
            *
          </span>
        ) : null}
      </div>

      <select
        value={value}
        disabled={disabled}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
      >
        {placeholder ? (
          <option value="">
            {placeholder}
          </option>
        ) : null}

        {options.map((option) => (
          <option
            key={option}
            value={option}
          >
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}