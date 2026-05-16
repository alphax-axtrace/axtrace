export type RuntimeStatus =
  | "SENDABLE"
  | "PENDING"
  | "ACCEPTED"
  | "MANUAL_REVIEW"
  | "REJECTED"
  | "NON_SENDABLE";

export type RuntimeStatusTheme = {
  shortLabel: string;
  fullLabel: string;

  /*
    Compact mobile footer strip
  */
  footerClass: string;

  /*
    Optional stronger border for critical states
  */
  borderClass?: string;

  /*
    Matches desktop semantic family
  */
  accentClass: string;
};

export const RUNTIME_STATUS_CONFIG: Record<
  RuntimeStatus,
  RuntimeStatusTheme
> = {
  SENDABLE: {
    shortLabel: "SEND",
    fullLabel: "Ready",

    footerClass:
      "bg-blue-100 text-blue-700",

    accentClass:
      "bg-blue-500",
  },

  PENDING: {
    shortLabel: "WAIT",
    fullLabel: "Pending",

    footerClass:
      "bg-yellow-100 text-yellow-800",

    accentClass:
      "bg-yellow-400",
  },

  ACCEPTED: {
    shortLabel: "OK",
    fullLabel: "Confirmed",

    footerClass:
      "bg-emerald-100 text-emerald-700",

    borderClass:
      "border border-emerald-300",

    accentClass:
      "bg-emerald-500",
  },

  MANUAL_REVIEW: {
    shortLabel: "CHANGE",
    fullLabel: "Needs Review",

    footerClass:
      "bg-orange-100 text-orange-700",

    borderClass:
      "border border-orange-300",

    accentClass:
      "bg-orange-500",
  },

  REJECTED: {
    shortLabel: "NO",
    fullLabel: "Rejected",

    footerClass:
      "bg-red-100 text-red-700",

    borderClass:
      "border border-red-300",

    accentClass:
      "bg-red-500",
  },

  NON_SENDABLE: {
    shortLabel: "BLOCK",
    fullLabel: "Blocked",

    footerClass:
      "bg-orange-100 text-orange-700",

    borderClass:
      "border border-orange-300",

    accentClass:
      "bg-orange-500",
  },
};

export function normalizeRuntimeStatus(
  value: unknown
): RuntimeStatus | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value
    .trim()
    .toUpperCase();

  switch (normalized) {
    case "SENDABLE":
    case "READY":
      return "SENDABLE";

    case "PENDING":
    case "WAITING_REPLY":
      return "PENDING";

    case "ACCEPTED":
    case "CONFIRMED":
      return "ACCEPTED";

    case "MANUAL_REVIEW":
    case "REQUESTED_CHANGES":
    case "CHANGE_REQUESTED":
      return "MANUAL_REVIEW";

    case "REJECTED":
      return "REJECTED";

    case "NON_SENDABLE":
    case "BLOCKED":
      return "NON_SENDABLE";

    default:
      return null;
  }
}