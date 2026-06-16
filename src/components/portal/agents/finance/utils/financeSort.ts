import {
  compareDateAsc,
  compareDateDesc,
  compareRankAsc,
} from "@/lib/utils/sort";

import type { ApInvoiceCompact } from "@/lib/finance/types";

export type FinanceSortMode =
  | "newest"
  | "oldest"
  | "recently_updated"
  | "due_date"
  | "amount"
  | "status"
  | "stage";

export const FINANCE_SORT_OPTIONS: {
  value: FinanceSortMode;
  labelKey: string;
}[] = [
  {
    value: "newest",
    labelKey: "common.sortNewest",
  },
  {
    value: "oldest",
    labelKey: "common.sortOldest",
  },
  {
    value: "recently_updated",
    labelKey: "common.sortRecentlyUpdated",
  },
  {
    value: "due_date",
    labelKey: "common.sortDueDate",
  },
  {
    value: "amount",
    labelKey: "common.sortAmount",
  },
  {
    value: "status",
    labelKey: "common.sortStatus",
  },
  {
    value: "stage",
    labelKey: "common.sortStage",
  },
];

const FINANCE_STATUS_RANK: Record<string, number> = {
  DRAFT: 1,
  PENDING_HOD: 2,
  PENDING_EXECUTIVE: 3,
  PENDING_COMMITTEE_CALL: 4,
  PENDING_FINANCE_REVIEW: 5,
  PENDING_FINANCE_AUTHORISATION: 6,
  APPROVED: 7,
  PAID: 8,
  CLARIFICATION_REQUIRED: 9,
  REJECTED: 10,
};

function normalizeRankValue(value?: string | null): string {
  return String(value || "")
    .trim()
    .toUpperCase();
}

function getRank(
  value: string | undefined | null,
  rankMap: Record<string, number>,
): number {
  const normalized = normalizeRankValue(value);

  if (!normalized) {
    return Number.MAX_SAFE_INTEGER;
  }

  return rankMap[normalized] ?? Number.MAX_SAFE_INTEGER;
}

function parseAmount(value?: string | null): number {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

function compareAmountDesc(
  left: string | undefined | null,
  right: string | undefined | null,
): number {
  return parseAmount(right) - parseAmount(left);
}

export function sortFinanceInvoices(
  invoices: ApInvoiceCompact[],
  sortMode: FinanceSortMode,
): ApInvoiceCompact[] {
  return [...invoices].sort((left, right) => {
    switch (sortMode) {
      case "oldest":
        return compareDateAsc(left.created_at, right.created_at);

      case "recently_updated":
        return compareDateDesc(left.updated_at, right.updated_at);

      case "due_date":
        return compareDateAsc(left.due_date, right.due_date);

      case "amount":
        return compareAmountDesc(left.total_amount, right.total_amount);

      case "status":
        return compareRankAsc(
          getRank(left.status, FINANCE_STATUS_RANK),
          getRank(right.status, FINANCE_STATUS_RANK),
        );

      case "stage":
        return compareRankAsc(
          getRank(left.current_stage, FINANCE_STATUS_RANK),
          getRank(right.current_stage, FINANCE_STATUS_RANK),
        );

      case "newest":
      default:
        return compareDateDesc(left.created_at, right.created_at);
    }
  });
}
