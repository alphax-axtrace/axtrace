/* ======================================================================
   src/components/portal/agents/support/selectors.ts
   ====================================================================== */

import type {
  SupportTicketCompact,
  SupportTicketPriority,
  SupportTicketStatus,
  SupportTicketType,
} from "./types";

export type SupportStats = {
  total: number;
  open: number;
  critical: number;
  waitingRequester: number;
  resolved: number;
  closed: number;
};

export function buildSupportStats(
  items: SupportTicketCompact[],
): SupportStats {
  return {
    total: items.length,
    open: items.filter(
      (item) =>
        item.status === "new" ||
        item.status === "in_progress",
    ).length,
    critical: items.filter(
      (item) => item.priority === "critical",
    ).length,
    waitingRequester: items.filter(
      (item) => item.status === "waiting_requester",
    ).length,
    resolved: items.filter(
      (item) => item.status === "resolved",
    ).length,
    closed: items.filter(
      (item) => item.status === "closed",
    ).length,
  };
}

export function getStatusLabelKey(
  status?: string,
): string {
  if (status === "new") {
    return "supportHub.statusNew";
  }

  if (status === "in_progress") {
    return "supportHub.statusInProgress";
  }

  if (status === "waiting_requester") {
    return "supportHub.statusWaitingRequester";
  }

  if (status === "resolved") {
    return "supportHub.statusResolved";
  }

  if (status === "closed") {
    return "supportHub.statusClosed";
  }

  return "supportHub.status";
}

export function getPriorityLabelKey(
  priority?: string,
): string {
  if (priority === "critical") {
    return "supportHub.priorityCritical";
  }

  if (priority === "high") {
    return "supportHub.priorityHigh";
  }

  if (priority === "medium") {
    return "supportHub.priorityMedium";
  }

  if (priority === "low") {
    return "supportHub.priorityLow";
  }

  return "supportHub.priority";
}

export function getTypeLabelKey(
  type?: string,
): string {
  if (type === "issue") {
    return "supportHub.typeIssue";
  }

  if (type === "enhancement") {
    return "supportHub.typeEnhancement";
  }

  if (type === "wishlist") {
    return "supportHub.typeWishlist";
  }

  if (type === "question") {
    return "supportHub.typeQuestion";
  }

  return "supportHub.type";
}

export function getSupportLevelLabelKey(
  level?: string,
): string {
  if (level === "l1") {
    return "supportHub.levelL1";
  }

  if (level === "l2") {
    return "supportHub.levelL2";
  }

  if (level === "l3") {
    return "supportHub.levelL3";
  }

  return "supportHub.supportLevel";
}

export function getStatusClass(
  status?: string,
): string {
  if (status === "new") {
    return "bg-blue-50 text-blue-700 ring-blue-100";
  }

  if (status === "in_progress") {
    return "bg-amber-50 text-amber-700 ring-amber-100";
  }

  if (status === "waiting_requester") {
    return "bg-purple-50 text-purple-700 ring-purple-100";
  }

  if (status === "resolved") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  }

  if (status === "closed") {
    return "bg-slate-100 text-slate-600 ring-slate-200";
  }

  return "bg-slate-50 text-slate-700 ring-slate-100";
}

export function getPriorityClass(
  priority?: string,
): string {
  if (priority === "critical") {
    return "bg-red-50 text-red-700 ring-red-100";
  }

  if (priority === "high") {
    return "bg-orange-50 text-orange-700 ring-orange-100";
  }

  if (priority === "medium") {
    return "bg-sky-50 text-sky-700 ring-sky-100";
  }

  if (priority === "low") {
    return "bg-slate-50 text-slate-700 ring-slate-100";
  }

  return "bg-slate-50 text-slate-700 ring-slate-100";
}

function getStatusPriority(
  status?: string,
): number {
  if (status === "new") return 0;
  if (status === "in_progress") return 1;
  if (status === "waiting_requester") return 2;
  if (status === "resolved") return 3;
  if (status === "closed") return 4;

  return 5;
}

function getPriorityWeight(
  priority?: string,
): number {
  if (priority === "critical") return 0;
  if (priority === "high") return 1;
  if (priority === "medium") return 2;
  if (priority === "low") return 3;

  return 4;
}

function dateMs(
  value?: string,
): number {
  if (!value) {
    return 0;
  }

  const parsed = new Date(value).getTime();

  return Number.isNaN(parsed)
    ? 0
    : parsed;
}

export function sortSupportTickets(
  items: SupportTicketCompact[],
): SupportTicketCompact[] {
  return [...items].sort((a, b) => {
    const statusDiff =
      getStatusPriority(a.status) -
      getStatusPriority(b.status);

    if (statusDiff !== 0) {
      return statusDiff;
    }

    const priorityDiff =
      getPriorityWeight(a.priority) -
      getPriorityWeight(b.priority);

    if (priorityDiff !== 0) {
      return priorityDiff;
    }

    const updatedDiff =
      dateMs(b.updated_at) -
      dateMs(a.updated_at);

    if (updatedDiff !== 0) {
      return updatedDiff;
    }

    return a.ticket_ref.localeCompare(
      b.ticket_ref,
    );
  });
}

export const SUPPORT_STATUS_OPTIONS: SupportTicketStatus[] = [
  "new",
  "in_progress",
  "waiting_requester",
  "resolved",
  "closed",
];

export const SUPPORT_PRIORITY_OPTIONS: SupportTicketPriority[] = [
  "critical",
  "high",
  "medium",
  "low",
];

export const SUPPORT_TYPE_OPTIONS: SupportTicketType[] = [
  "issue",
  "enhancement",
  "wishlist",
  "question",
];

export const SUPPORT_LEVEL_OPTIONS = [
  "l1",
  "l2",
  "l3",
] as const;

export function getGroupLabelKey(value?: string): string {
  if (value === "l1_support") return "supportHub.groupL1Support";
  if (value === "l2_support") return "supportHub.groupL2Support";
  if (value === "application_support") return "supportHub.groupApplicationSupport";
  if (value === "mes_support") return "supportHub.groupMesSupport";
  if (value === "integration_support") return "supportHub.groupIntegrationSupport";
  if (value === "service_delivery") return "supportHub.groupServiceDelivery";
  if (value === "service_manager") return "supportHub.groupServiceManager";

  return "";
}

export function formatSupportRawValue(value?: string): string {
  return String(value || "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}