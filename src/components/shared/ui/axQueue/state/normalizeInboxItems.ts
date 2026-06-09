import type { AxQueueInboxItem } from "./types";

/**
 * Safely normalize raw backend / mock data into AxQueueInboxItem
 * Prevents "string is not assignable" TypeScript drift
 */
export function normalizeInboxItems(
  raw: Array<{
    id: string;
    title: string;
    type: string;
    status: string;
  }>,
): AxQueueInboxItem[] {
  return raw.map((item) => ({
    id: item.id,
    title: item.title,

    type: normalizeType(item.type),

    status: normalizeStatus(item.status),
  }));
}

/* =========================
   TYPE SAFETY GUARDS
========================= */

function normalizeType(
  type: string,
): AxQueueInboxItem["type"] {
  switch (type) {
    case "finance":
    case "ops":
    case "control":
    case "system":
      return type;

    default:
      return "system";
  }
}

function normalizeStatus(
  status: string,
): AxQueueInboxItem["status"] {
  switch (status) {
    case "open":
      return "open";

    case "pending":
      return "pending";

    case "resolved":
      return "resolved";

    default:
      return "open";
  }
}