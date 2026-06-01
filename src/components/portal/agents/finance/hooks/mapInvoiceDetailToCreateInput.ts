import type { ApInvoiceDetail } from "@/lib/finance/types";
import type { ApInvoiceCreateInput } from "@/lib/finance/types";

export function mapInvoiceDetailToCreateInput(
  inv: ApInvoiceDetail
): ApInvoiceCreateInput & { invoice_id?: string } {
  return {
    invoice_id: inv.invoice_id,

    entity: inv.entity ?? "",
    payee: inv.payee ?? "",
    invoice_number: inv.invoice_number ?? "",
    billing_date: inv.billing_date ?? "",
    due_date: inv.due_date ?? "",
    planned_payment_date: inv.planned_payment_date ?? "",

    // ✅ FIXED FIELD (THIS IS THE ERROR YOU GOT)
    invoice_currency: inv.currency ?? "SGD",
    currency: inv.currency ?? "SGD",

    subtotal: inv.subtotal ?? "",
    tax: inv.tax ?? "",
    total_amount: inv.total_amount ?? "",

    department: inv.department ?? "",
    group: inv.group ?? "",
    account_code: inv.account_code ?? "",
    account_category: inv.account_category ?? "",
    cost_category: inv.cost_category ?? "",

    description: inv.description ?? "",
    gst_claimable: inv.gst_claimable ?? true,
  };
}