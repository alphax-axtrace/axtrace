import type { ClaimCase } from "@/components/claims/types";

function safeTrim(value?: string | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export function getClaimDescription(claim?: ClaimCase | null): string {
  if (!claim) return "—";

  return safeTrim(claim.description) || safeTrim(claim.categoryRemark) || "—";
}

export function getEmployeeDisplay(claim?: ClaimCase | null): string {
  if (!claim) return "—";

  return safeTrim(claim.employeeName) || safeTrim(claim.submittedBy) || "—";
}

export function getAmountDisplay(claim?: ClaimCase | null): string {
  if (!claim) return "—";

  if (typeof claim.amount !== "number" || Number.isNaN(claim.amount)) {
    return "—";
  }

  const currency = safeTrim(claim.currency) || "SGD";
  return `${currency} ${claim.amount.toFixed(2)}`;
}

export function getClaimStatus(claim?: ClaimCase | null): string {
  return safeTrim(claim?.status) || "—";
}