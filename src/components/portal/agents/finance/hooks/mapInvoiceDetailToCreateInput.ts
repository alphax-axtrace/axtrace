import type { ApInvoiceDetail } from "@/lib/finance/types";
import type { ApInvoiceCreateInput } from "@/lib/finance/types";

export function mapInvoiceDetailToCreateInput(
  inv: ApInvoiceDetail
): ApInvoiceCreateInput & { invoice_id?: string } {

return {
  invoice_id: inv.invoice_id,

  entity: inv.entity ?? "",
  payee: inv.payee ?? "",
  vendor_name: inv.vendor_name ?? inv.payee ?? "",

  invoice_number: inv.invoice_number ?? "",

  billing_date: inv.billing_date ?? "",
  due_date: inv.due_date ?? "",
  planned_payment_date:
    inv.planned_payment_date ?? "",

  invoice_currency:
    inv.invoice_currency ??
    inv.currency ??
    "SGD",

  currency:
    inv.currency ??
    inv.invoice_currency ??
    "SGD",

  subtotal: inv.subtotal ?? "",
  tax: inv.tax ?? "",
  total_amount: inv.total_amount ?? "",
tax_code: inv.tax_code ?? "",
tax_display_name: inv.tax_display_name ?? "",
tax_rate: inv.tax_rate ?? "",
  department: inv.department ?? "",
  group: inv.group ?? "",

  project_code: inv.project_code ?? "",

  account_code: inv.account_code ?? "",
  account_category: inv.account_category ?? "",
  cost_category: inv.cost_category ?? "",

  itemisation_mode:
    inv.itemisation_mode ?? "SIMPLE",

  line_count:
    inv.line_count ?? 0,

  items:
    inv.items ?? [],

  description: inv.description ?? "",

  gst_claimable:
    inv.gst_claimable ?? true,
};
}