/* ======================================================================
   src/components/portal/agents/support/engine/status.ts
   ====================================================================== */

export type NormalizedSupportStatus =
  | "new"
  | "in_progress"
  | "waiting_requester"
  | "resolved"
  | "closed"
  | "";

export function normalizeSupportStatus(
  value?: string | null,
): NormalizedSupportStatus {
  const status = String(value ?? "")
    .trim()
    .toLowerCase();

  if (status === "new") return "new";
  if (status === "in_progress") return "in_progress";
  if (status === "waiting_requester") return "waiting_requester";
  if (status === "resolved") return "resolved";
  if (status === "closed") return "closed";

  return "";
}

export function canEditTicket(
  status?: string | null,
): boolean {
  const normalized = normalizeSupportStatus(status);

  return (
    normalized === "new" ||
    normalized === "in_progress" ||
    normalized === "waiting_requester"
  );
}

export function canStartWork(
  status?: string | null,
): boolean {
  return normalizeSupportStatus(status) === "new";
}

export function canWaitRequester(
  status?: string | null,
): boolean {
  const normalized = normalizeSupportStatus(status);

  return (
    normalized === "new" ||
    normalized === "in_progress"
  );
}

export function canResumeWork(
  status?: string | null,
): boolean {
  return (
    normalizeSupportStatus(status) ===
    "waiting_requester"
  );
}

export function canResolveTicket(
  status?: string | null,
): boolean {
  const normalized = normalizeSupportStatus(status);

  return (
    normalized === "in_progress" ||
    normalized === "waiting_requester"
  );
}

export function canCloseTicket(
  status?: string | null,
): boolean {
  return normalizeSupportStatus(status) === "resolved";
}

export function isTerminalTicketStatus(
  status?: string | null,
): boolean {
  return normalizeSupportStatus(status) === "closed";
}

export function getNextTicketStatus(
  status?: string | null,
): NormalizedSupportStatus {
  const normalized = normalizeSupportStatus(status);

  if (normalized === "new") return "in_progress";
  if (normalized === "in_progress") return "waiting_requester";
  if (normalized === "waiting_requester") return "resolved";
  if (normalized === "resolved") return "closed";

  return normalized;
}