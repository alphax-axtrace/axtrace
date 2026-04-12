/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/dispatch/dispatchClient.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralized API client for scheduler dispatch actions.

   This file owns:
   - calling existing backend dispatch routes
   - adapting raw backend contracts into a unified frontend contract
   - transport-safe error handling
   - keeping legacy payload compatibility inside the client boundary only

   This file does NOT own:
   - backend business-state authority
   - workflow decisions
   - UI guard decisions
   - business inference

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-10 — Final DoD Cleanup
   - ADD: safe display_state whitelist mapping for dispatch items
   - ADD: safe display_state whitelist mapping for respond results
   - KEEP: zero client-side business inference
   - KEEP: no API contract changes
   - KEEP: legacy preview/send raw transport adaptation for current backend compatibility

   2026-04-11
   - FIX: support backend dispatch_status "NOT_SENT"
     - map NOT_SENT → sendable in normalizeItemDisplayState
     - resolves UI mismatch where slots were incorrectly treated as non-sendable
   - EXPORT: expose dispatch state helpers for workspace consumption
     - normalizeItemDisplayState
     - buildAllowedActions
     - buildBlockedReason
     - enables single source of truth for dispatch state mapping
   - ALIGN: establish dispatchClient as the ONLY contract adapter
     - UI and workspace now consume unified display_state logic
     - removes dependency on duplicated mapping in dispatchMappers

   2026-04-12
   - FIX: preserve optional send overrides from workflow dispatch intent
   - KEEP: preview contract unchanged

   2026-04-12 (MVP HARDENING)
   - ADD: assignment-status fallback in normalizeItemDisplayState
   - FIX: map assigned + empty dispatch/response → sendable
   - KEEP: backend as source of truth
   - KEEP: no API contract changes
   ====================================================================== */

import type {
  DispatchIntent,
  DispatchPreviewRequest,
  DispatchSendRequest,
  FrontendDispatchAction,
  FrontendDispatchItem,
  FrontendDispatchOperationResult,
  FrontendDispatchPreview,
  FrontendDispatchRespond,
  FrontendDispatchRespondResult,
  FrontendDispatchSend,
  LegacyRespondRequestItem,
  NotifyApiResponse,
  NotifyRequest,
  RawDispatchItem,
  RawDispatchRespondResult,
} from "./dispatchTypes";

import type {
  WhatsAppDispatchPreviewResponse,
  WhatsAppDispatchSendResponse,
} from "../api/schedulerWorkspaceApi";

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function buildRequestId(prefix: string): string {
  return `${prefix}_${Date.now()}`;
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeOverrides(
  value: unknown
): Record<string, string> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const entries = Object.entries(value as Record<string, unknown>)
    .map(([key, raw]) => [key.trim(), normalizeText(raw)] as const)
    .filter(([key, phone]) => key.length > 0 && phone.length > 0);

  if (!entries.length) {
    return undefined;
  }

  return Object.fromEntries(entries);
}

export function normalizeItemDisplayState(
  rawStatus: unknown,
  rawWorkerResponse?: unknown,
  rawAssignmentStatus?: unknown
): FrontendDispatchItem["display_state"] {
  const status = normalizeText(rawStatus).toUpperCase();
  const workerResponse = normalizeText(rawWorkerResponse).toUpperCase();
  const assignmentStatus = normalizeText(rawAssignmentStatus).toUpperCase();

  if (workerResponse === "ACCEPTED" || status === "ACCEPTED") {
    return "accepted";
  }

  if (workerResponse === "REJECTED" || status === "REJECTED") {
    return "rejected";
  }

  switch (status) {
    case "SENDABLE":
    case "NOT_SENT":
      return "sendable";
    case "ALREADY_DISPATCHED":
      return "already_dispatched";
    case "SKIPPED":
      return "skipped";
    case "PENDING":
      return "pending";
    case "IGNORED":
      return "ignored";
    default:
      break;
  }

  /**
   * MVP hardening fallback:
   *
   * Results rows may return assignment.status=assigned while dispatch_status is
   * still empty/not yet normalized. These rows are operationally sendable and
   * must not degrade into "unknown", otherwise the UI will incorrectly disable
   * notify actions and show inconsistent state across board/drawer surfaces.
   */
  if (!status && !workerResponse && assignmentStatus === "ASSIGNED") {
    return "sendable";
  }

  return "unknown";
}

export function buildAllowedActions(
  displayState: FrontendDispatchItem["display_state"]
): FrontendDispatchAction[] {
  switch (displayState) {
    case "sendable":
      return ["preview", "send", "notify"];

    case "pending":
      return ["accept", "reject"];

    case "rejected":
      return ["send", "notify"];

    case "accepted":
    case "already_dispatched":
    case "skipped":
    case "ignored":
    default:
      return [];
  }
}

export function buildBlockedReason(
  displayState: FrontendDispatchItem["display_state"],
  rawSkipReason?: string
): string | undefined {
  if (rawSkipReason) {
    return rawSkipReason;
  }

  switch (displayState) {
    case "already_dispatched":
      return "ALREADY_DISPATCHED";
    case "skipped":
      return "SKIPPED";
    case "accepted":
      return "ACCEPTED";
    case "rejected":
      return "REJECTED";
    case "unknown":
      return "UNKNOWN";
    default:
      return undefined;
  }
}

function normalizeRespondDisplayState(
  rawStatus: unknown
): FrontendDispatchRespondResult["display_state"] {
  const status = normalizeText(rawStatus).toUpperCase();

  switch (status) {
    case "ACCEPTED":
      return "accepted";
    case "REJECTED":
      return "rejected";
    case "IGNORED":
      return "ignored";
    default:
      return "unknown";
  }
}

/* =========================
   STRICT CONTRACT MAPPER
   ========================= */

function toFrontendDispatchItem(raw: RawDispatchItem): FrontendDispatchItem {
  const displayState = normalizeItemDisplayState(
    raw.dispatch_status,
    raw.worker_response ?? raw.response_status,
    (raw as RawDispatchItem & { status?: unknown }).status
  );

  return {
    slot_id: normalizeText(raw.slot_id),
    worker_id: normalizeText(raw.worker_id),

    worker_name: normalizeText(raw.worker_name) || undefined,
    worker_phone: normalizeText(raw.worker_phone) || undefined,
    restaurant_id: normalizeText(raw.restaurant_id) || undefined,
    restaurant_name: normalizeText(raw.restaurant_name) || undefined,
    date: normalizeText(raw.date) || undefined,
    shift: normalizeText(raw.shift) || undefined,
    source_pk: normalizeText(raw.source_pk) || undefined,
    source_sk: normalizeText(raw.source_sk) || undefined,
    is_off: Boolean(raw.is_off),

    raw_dispatch_status: normalizeText(raw.dispatch_status),
    raw_worker_response: normalizeText(raw.worker_response) || undefined,
    raw_response_status: normalizeText(raw.response_status) || undefined,
    raw_skip_reason: normalizeText(raw.skip_reason) || undefined,

    display_state: displayState,

    blocked_reason: buildBlockedReason(
      displayState,
      normalizeText(raw.skip_reason) || undefined
    ),
    allowed_actions: buildAllowedActions(displayState),
  };
}

function toFrontendDispatchItems(
  rawItems: RawDispatchItem[]
): FrontendDispatchItem[] {
  return rawItems.map(toFrontendDispatchItem);
}

/* =========================
   NOTIFY
   ========================= */

export async function notifySchedulerAssignments(
  request: NotifyRequest
): Promise<NotifyApiResponse> {
  try {
    const normalizedCandidates = request.candidates.map((candidate) => ({
      ...candidate,
      phone:
        ("phone" in candidate && typeof candidate.phone === "string"
          ? candidate.phone
          : "") ||
        ("worker_phone" in candidate &&
        typeof candidate.worker_phone === "string"
          ? candidate.worker_phone
          : "") ||
        ("workerPhone" in candidate && typeof candidate.workerPhone === "string"
          ? candidate.workerPhone
          : "") ||
        "",
    }));

    console.log("[dispatch notify payload]", normalizedCandidates);

    const response = await fetch("/api/scheduler/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: request.tenant_id,
        notificationCandidates: normalizedCandidates,
      }),
    });

    const data = await parseJsonSafe<NotifyApiResponse>(response);

    if (!response.ok || !data) {
      return { ok: false, reason: "Notify failed" };
    }

    return data;
  } catch {
    return { ok: false, reason: "Notify error" };
  }
}

export async function notifyAndNormalize(
  request: NotifyRequest
): Promise<FrontendDispatchOperationResult> {
  const raw = await notifySchedulerAssignments(request);

  return {
    ok: Boolean(raw.ok),
    request_id: buildRequestId("notify"),
    sent: Number(raw.sent ?? 0),
    failed: Number(raw.failed ?? 0),
    skipped: Number(raw.skipped ?? 0),
    reason: raw.ok ? undefined : raw.reason,
    items: toFrontendDispatchItems(Array.isArray(raw.items) ? raw.items : []),
  };
}

/* =========================
   RESPOND
   ========================= */

export async function respondSchedulerAssignmentsLegacy(
  requests: LegacyRespondRequestItem[]
): Promise<{
  ok: boolean;
  results?: RawDispatchRespondResult[];
  reason?: string;
}> {
  const results: RawDispatchRespondResult[] = [];

  try {
    for (const request of requests) {
      const response = await fetch("/api/scheduler/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenant_id: request.tenant_id,
          source_pk: request.source_pk,
          source_sk: request.source_sk,
          dispatch_status: request.dispatch_status,
        }),
      });

      const data = await parseJsonSafe<{
        ok?: boolean;
        results?: RawDispatchRespondResult[];
        reason?: string;
        message?: string;
      }>(response);

      if (!response.ok || !data?.ok) {
        return {
          ok: false,
          reason:
            data?.reason ||
            data?.message ||
            `Respond failed with status ${response.status}`,
        };
      }

      if (Array.isArray(data.results)) {
        results.push(...data.results);
      }
    }

    return { ok: true, results };
  } catch {
    return { ok: false, reason: "Respond error" };
  }
}

function toFrontendRespondResult(
  raw: RawDispatchRespondResult
): FrontendDispatchRespondResult {
  return {
    slot_id: normalizeText(raw.slot_id),
    worker_id: normalizeText(raw.worker_id),
    raw_status: normalizeText(raw.status),
    display_state: normalizeRespondDisplayState(raw.status),
  };
}

export async function respondLegacyAndNormalize(
  requests: LegacyRespondRequestItem[]
): Promise<FrontendDispatchRespond> {
  const raw = await respondSchedulerAssignmentsLegacy(requests);

  return {
    ok: Boolean(raw.ok),
    results: Array.isArray(raw.results)
      ? raw.results.map(toFrontendRespondResult)
      : [],
    reason: raw.ok ? undefined : raw.reason,
  };
}

/* =========================
   PREVIEW
   ========================= */

export async function previewDispatchAssignments(
  request: DispatchPreviewRequest
): Promise<FrontendDispatchPreview> {
  try {
    const response = await fetch("/api/messaging/dispatch/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });

    const data = await parseJsonSafe<WhatsAppDispatchPreviewResponse>(response);

    return {
      ok: Boolean(data?.ok),
      mode: "preview",
      tenant_id: request.tenant_id,
      start_date: request.start_date,
      end_date: request.end_date,
      total_assignments: Number(data?.total_assignments ?? 0),
      ready_to_send: Number(data?.ready_to_send ?? 0),
      skipped: Number(data?.skipped ?? 0),

      items: toFrontendDispatchItems(
        Array.isArray(data?.items)
          ? (data.items as RawDispatchItem[])
          : [
              ...((data?.preview_items as RawDispatchItem[] | undefined) ?? []),
              ...((data?.skipped_items as RawDispatchItem[] | undefined) ?? []),
            ]
      ),

      reason: data?.error,
    };
  } catch {
    return {
      ok: false,
      mode: "preview",
      tenant_id: request.tenant_id,
      start_date: request.start_date,
      end_date: request.end_date,
      total_assignments: 0,
      ready_to_send: 0,
      skipped: 0,
      items: [],
      reason: "Preview error",
    };
  }
}

/* =========================
   SEND
   ========================= */

export async function sendDispatchAssignments(
  request: DispatchSendRequest & {
    overrides?: Record<string, string>;
  }
): Promise<FrontendDispatchSend> {
  try {
    const response = await fetch("/api/messaging/dispatch/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });

    const data = await parseJsonSafe<WhatsAppDispatchSendResponse>(response);

    return {
      ok: Boolean(data?.ok),
      mode: "send",
      tenant_id: request.tenant_id,
      start_date: request.start_date,
      end_date: request.end_date,
      sent: Number(data?.sent ?? 0),
      failed: Number(data?.failed ?? 0),
      skipped: Number(data?.skipped ?? 0),

      items: toFrontendDispatchItems(
        Array.isArray(data?.items)
          ? (data.items as RawDispatchItem[])
          : [
              ...((data?.sent_items as RawDispatchItem[] | undefined) ?? []),
              ...((data?.skipped_items as RawDispatchItem[] | undefined) ?? []),
              ...(
                ((data?.failed_items as Array<Record<string, unknown>> | undefined) ?? []).map(
                  (item) =>
                    ({
                      ...item,
                      dispatch_status:
                        normalizeText(item.dispatch_status) || "SKIPPED",
                      skip_reason:
                        normalizeText(item.skip_reason) ||
                        normalizeText(item.reason) ||
                        "INVALID_STATE",
                    }) as RawDispatchItem
                )
              ),
            ]
      ),

      reason: data?.error || data?.reason,
    };
  } catch {
    return {
      ok: false,
      mode: "send",
      tenant_id: request.tenant_id,
      start_date: request.start_date,
      end_date: request.end_date,
      sent: 0,
      failed: 0,
      skipped: 0,
      items: [],
      reason: "Send error",
    };
  }
}

/* =========================
   INTENT HELPERS
   ========================= */

export async function previewDispatchFromIntent(
  intent: DispatchIntent
): Promise<FrontendDispatchPreview> {
  const startDate = intent.options?.start_date?.trim();
  const endDate = intent.options?.end_date?.trim();

  if (!startDate || !endDate) {
    return {
      ok: false,
      mode: "preview",
      tenant_id: intent.tenant_id,
      start_date: startDate || "",
      end_date: endDate || "",
      total_assignments: 0,
      ready_to_send: 0,
      skipped: 0,
      items: [],
      reason: "Missing start_date/end_date",
    };
  }

  return previewDispatchAssignments({
    tenant_id: intent.tenant_id,
    start_date: startDate,
    end_date: endDate,
    mode: "preview",
  });
}

export async function sendDispatchFromIntent(
  intent: DispatchIntent
): Promise<FrontendDispatchSend> {
  const startDate = intent.options?.start_date?.trim();
  const endDate = intent.options?.end_date?.trim();
  const overrides = normalizeOverrides(
    (intent.options as Record<string, unknown> | undefined)?.["overrides"]
  );

  if (!startDate || !endDate) {
    return {
      ok: false,
      mode: "send",
      tenant_id: intent.tenant_id,
      start_date: startDate || "",
      end_date: endDate || "",
      sent: 0,
      failed: 0,
      skipped: 0,
      items: [],
      reason: "Missing start_date/end_date",
    };
  }

  return sendDispatchAssignments({
    tenant_id: intent.tenant_id,
    start_date: startDate,
    end_date: endDate,
    mode: "send",
    ...(overrides ? { overrides } : {}),
  });
}