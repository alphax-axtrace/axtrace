export const FINANCE_STATUS_OPTIONS = [
  "DRAFT",
  "PENDING_HOD",
  "PENDING_EXECUTIVE",
  "PENDING_COMMITTEE_CALL",
  "PENDING_FINANCE_REVIEW",
  "PENDING_FINANCE_AUTHORISATION",
  "APPROVED",
  "PAID",
  "REJECTED",
  "CLARIFICATION_REQUIRED",
] as const;

export function getFinanceStatusClass(
  status?: string | null,
): string {
  const value = String(status || "").toUpperCase();

  if (value === "PAID") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  }

  if (value === "APPROVED") {
    return "bg-blue-50 text-blue-700 ring-blue-100";
  }

  if (value === "REJECTED") {
    return "bg-red-50 text-red-700 ring-red-100";
  }

  if (value === "CLARIFICATION_REQUIRED") {
    return "bg-purple-50 text-purple-700 ring-purple-100";
  }

  if (value.startsWith("PENDING_")) {
    return "bg-amber-50 text-amber-700 ring-amber-100";
  }

  if (value === "DRAFT") {
    return "bg-slate-50 text-slate-700 ring-slate-100";
  }

  return "bg-slate-50 text-slate-700 ring-slate-100";
}

export function getFinanceStatusLabelKey(
  status?: string | null,
): string {
  const value = String(status || "unknown").toUpperCase();

  return `finance.status.${value}`;
}

export function formatFinanceRaw(
  value?: string | null,
): string {
  const raw = String(value || "").trim();

  if (!raw) {
    return "-";
  }

  return raw
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatFinanceDate(
  value?: string | null,
): string {
  if (!value) {
    return "-";
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleString();
}

export function formatFinanceAmount(
  amount?: string | null,
  currency?: string | null,
): string {
  const numeric = Number(amount);

  if (!Number.isFinite(numeric)) {
    return amount || "-";
  }

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency || "SGD",
    }).format(numeric);
  } catch {
    return `${currency || ""} ${amount}`.trim();
  }
}