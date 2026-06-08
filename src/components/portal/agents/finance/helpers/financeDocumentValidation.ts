import type { ApInvoiceDetail } from "@/lib/finance/types";

export function getRequiredDocuments(
  invoice: ApInvoiceDetail,
): string[] {
  const configuredRequiredDocuments =
    invoice.required_documents ?? [];

  if (configuredRequiredDocuments.length > 0) {
    return configuredRequiredDocuments;
  }

  return ["invoice"];
}

export function getMissingRequiredDocuments(
  invoice: ApInvoiceDetail,
): string[] {
  const requiredDocuments =
    getRequiredDocuments(invoice);

  const documents = invoice.documents ?? [];

  if (
    requiredDocuments.includes("invoice") &&
    documents.length === 0
  ) {
    return ["invoice"];
  }

  return [];
}