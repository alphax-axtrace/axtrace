// src/components/claims/engine/status.ts

export function normalizeClaimStatus(v?: string | null): string {
  return String(v ?? "").trim().toUpperCase();
}

export function canEditClaim(status?: string | null): boolean {
  const s = normalizeClaimStatus(status);
  return (
    s === "SUBMITTED" ||
    s === "PENDING" ||
    s === "PENDING_HOD" ||
    s === "PENDING_CEO"
  );
}

export function canApproveClaim(status?: string | null): boolean {
  const s = normalizeClaimStatus(status);
  return (
    s === "SUBMITTED" ||
    s === "PENDING" ||
    s === "PENDING_HOD" ||
    s === "PENDING_CEO"
  );
}

export function canRejectClaim(status?: string | null): boolean {
  const s = normalizeClaimStatus(status);
  return (
    s === "SUBMITTED" ||
    s === "PENDING" ||
    s === "PENDING_HOD" ||
    s === "PENDING_CEO"
  );
}

export function canMarkClaimPaid(status?: string | null): boolean {
  const s = normalizeClaimStatus(status);
  return s === "APPROVED";
}

export function isTerminalClaimStatus(status?: string | null): boolean {
  const s = normalizeClaimStatus(status);
  return s === "PAID" || s === "REJECTED";
}