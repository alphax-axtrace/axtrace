import {
  compareDateAsc,
  compareDateDesc,
  compareRankAsc,
} from "@/lib/utils/sort";

import type { SupportTicketCompact } from "../types";

export type SupportTicketSortMode =
  | "newest"
  | "oldest"
  | "recently_updated"
  | "priority"
  | "status";

export const SUPPORT_TICKET_SORT_OPTIONS: {
  value: SupportTicketSortMode;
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
    value: "priority",
    labelKey: "common.sortPriority",
  },
  {
    value: "status",
    labelKey: "common.sortStatus",
  },
];

const SUPPORT_PRIORITY_RANK: Record<string, number> = {
  critical: 1,
  high: 2,
  medium: 3,
  low: 4,
};

const SUPPORT_STATUS_RANK: Record<string, number> = {
  new: 1,
  in_progress: 2,
  waiting_requester: 3,
  resolved: 4,
  closed: 5,
};

function getRank(
  value: string | undefined,
  rankMap: Record<string, number>,
): number {
  if (!value) return Number.MAX_SAFE_INTEGER;

  return rankMap[value] ?? Number.MAX_SAFE_INTEGER;
}

export function sortSupportTickets(
  tickets: SupportTicketCompact[],
  sortMode: SupportTicketSortMode,
): SupportTicketCompact[] {
  return [...tickets].sort((left, right) => {
    switch (sortMode) {
      case "oldest":
        return compareDateAsc(left.created_at, right.created_at);

      case "recently_updated":
        return compareDateDesc(left.updated_at, right.updated_at);

      case "priority":
        return compareRankAsc(
          getRank(left.priority, SUPPORT_PRIORITY_RANK),
          getRank(right.priority, SUPPORT_PRIORITY_RANK),
        );

      case "status":
        return compareRankAsc(
          getRank(left.status, SUPPORT_STATUS_RANK),
          getRank(right.status, SUPPORT_STATUS_RANK),
        );

      case "newest":
      default:
        return compareDateDesc(left.created_at, right.created_at);
    }
  });
}
