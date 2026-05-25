/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/dispatch/dispatchClient.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralized API client for scheduler dispatch actions.

   HARDENED (2026-04-13)
   ----------------------------------------------------------------------
   - ENFORCE: display_state derived ONLY from (status + dispatch_status)
   - REMOVE: rejected as a display_state (rejected is NOT a slot state)
   - FIX: eliminate worker_response influence on UI state
   - FIX: prevent stale lifecycle leakage after reassignment
   - GUARANTEE: UI reflects backend single source of truth only

   2026-04-17 — Phase 2 preview-contract alignment
  - FIX: preserve backend preview_items and skipped_items in previewDispatchAssignments response mapping
  - KEEP: existing normalized items[] mapping for backward compatibility
  - ALIGN: stop dropping backend preview truth fields before workspace/modal consumption

  2026-05-24
    - FIX: map NOT_SENT and ASSIGNED dispatch states to sendable instead of unknown/blocked
    - FIX: prevent fallback to incorrect display state (e.g. blocked for not_sent)
    - KEEP: accepted, pending, manual_review, rejected mappings unchanged
    - ALIGN: normalizeItemDisplayState with runtime overlay contract
    - RESULT: correct UI color mapping (Ready / Pending / Confirmed / Review)
  2026-05-25
    - CHANGE: normalizeItemDisplayState aligned strictly with backend dispatch_status (accepted/pending/rejected/manual_review/not_sent)
    - CHANGE: add explicit rejected display_state support (no longer fallback to manual_review/unknown)
    - FIX: unify status extraction using rawStatus (remove repeated (raw as any).status usage)
    - FIX: ensure blocked_reason uses consistent rawStatus instead of unsafe casting
    - CLEANUP: remove implicit fallback logic and enforce deterministic state mapping
    - CHANGE: remove all explicit `any` usage in dispatchClient.ts to comply with strict typing
    - CHANGE: introduce `rawRecord` typed extension for safe access to optional fields (status, attempt_count, latest_attempt_no)
    - CHANGE: refactor previewDispatchAssignments to eliminate `(data as any)` access pattern
    - CHANGE: align preview_items and skipped_items handling with backend response typing (WhatsAppPreviewItem[])
    - KEEP: existing dispatch logic, API contract, and frontend mapping behavior unchanged
    - RESULT: improved type safety on dispatch path without affecting runtime behavior or backend integration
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
  FrontendDispatchDisplayState,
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

/* =========================
   UTIL
   ========================= */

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

/* =========================
   CORE STATE MAPPING (FINAL)
   ========================= */

export function normalizeItemDisplayState(
  rawDispatchStatus: unknown,
  _workerResponse?: unknown,
  rawAssignmentStatus?: unknown
): FrontendDispatchDisplayState {

  const dispatchStatus = normalizeText(rawDispatchStatus).toUpperCase();

  if (dispatchStatus === "ACCEPTED") return "accepted";
  if (dispatchStatus === "PENDING") return "pending";
  if (dispatchStatus === "REJECTED") return "rejected";
  if (dispatchStatus === "MANUAL_REVIEW") return "manual_review";
  if (dispatchStatus === "NOT_SENT") return "sendable";

  return "unknown";
}

/* =========================
   ACTIONS
   ========================= */

export function buildAllowedActions(
  displayState: FrontendDispatchItem["display_state"],
  rawAssignmentStatus?: unknown,
  rawDispatchStatus?: unknown
): FrontendDispatchAction[] {
  const assignment = normalizeText(rawAssignmentStatus).toUpperCase();
  const dispatch = normalizeText(rawDispatchStatus).toUpperCase();

  // ✅ OPEN SLOT → NO ACTION
  if (assignment === "OPEN" || assignment === "UNASSIGNED") {
    return [];
  }

  if (
    assignment === "MANUAL_REVIEW" ||
    dispatch === "MANUAL_REVIEW"
  ) {
    return ["preview", "send", "notify"];
  }

  if (assignment === "ASSIGNED") {
    if (!dispatch || dispatch === "NOT_SENT") {
      return ["preview", "send", "notify"];
    }

    if (dispatch === "PENDING") {
      return ["accept", "reject"];
    }

    return [];
  }

  return [];
}

export function buildBlockedReason(
  displayState: FrontendDispatchItem["display_state"],
  rawAssignmentStatus?: unknown,
  rawDispatchStatus?: unknown
): string | undefined {
  const assignment = normalizeText(rawAssignmentStatus).toUpperCase();
  const dispatch = normalizeText(rawDispatchStatus).toUpperCase();

  if (assignment === "OPEN" || assignment === "UNASSIGNED") {
    return "This slot is not assigned yet.";
  }

  if (
    assignment === "MANUAL_REVIEW" ||
    dispatch === "MANUAL_REVIEW"
  ) {
    return "Supervisor follow-up required.";
  }

  if (assignment === "ASSIGNED") {
    if (!dispatch || dispatch === "NOT_SENT") {
      return undefined; // sendable
    }

    if (dispatch === "PENDING") {
      return undefined; // waiting response
    }

    if (dispatch === "ACCEPTED") {
      return "Worker already confirmed this assignment.";
    }

    if (dispatch === "REJECTED") {
      return "Worker rejected this assignment.";
    }

    return "This assignment is not actionable.";
  }

  return "Unknown dispatch state.";
}

/* =========================
   RESPOND STATE
   ========================= */

function normalizeRespondDisplayState(
  rawStatus: unknown
): FrontendDispatchRespondResult["display_state"] {
  const status = normalizeText(rawStatus).toUpperCase();

  switch (status) {
    case "ACCEPTED":
      return "accepted";

    case "MANUAL_REVIEW":
      return "manual_review";

    case "REJECTED":
      return "rejected";

    default:
      return "unknown";
  }
}

/* =========================
   MAPPER
   ========================= */

function toFrontendDispatchItem(raw: RawDispatchItem): FrontendDispatchItem {
  const rawRecord = raw as RawDispatchItem & {
    status?: unknown;
    attempt_count?: unknown;
    latest_attempt_no?: unknown;
  };

  const rawStatus = rawRecord.status;

  const displayState = normalizeItemDisplayState(
    raw.dispatch_status,
    raw.worker_response ?? raw.response_status,
    rawStatus
  );

  const computedAllowedActions = buildAllowedActions(
    displayState,
    rawStatus,
    raw.dispatch_status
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

    attempt_count:
      typeof rawRecord.attempt_count === "number"
        ? rawRecord.attempt_count
        : undefined,

    latest_attempt_no:
      typeof rawRecord.latest_attempt_no === "number"
        ? rawRecord.latest_attempt_no
        : undefined,

    blocked_reason: buildBlockedReason(
      displayState,
      rawStatus,
      raw.dispatch_status
    ),

    allowed_actions: computedAllowedActions,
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
    const response = await fetch("/api/scheduler/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: request.tenant_id,
        notificationCandidates: request.candidates,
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
) {
  const results: RawDispatchRespondResult[] = [];

  try {
    for (const request of requests) {
      const response = await fetch("/api/scheduler/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      const data = await parseJsonSafe<{
        ok?: boolean;
        results?: RawDispatchRespondResult[];
        reason?: string;
      }>(response);

      if (!response.ok || !data?.ok) {
        return { ok: false, reason: data?.reason || "Respond failed" };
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
   PREVIEW / SEND (UNCHANGED)
   ========================= */

export async function previewDispatchAssignments(
  request: DispatchPreviewRequest
): Promise<FrontendDispatchPreview> {
  const response = await fetch("/api/messaging/dispatch/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  const data = await parseJsonSafe<
    WhatsAppDispatchPreviewResponse & {
      preview_items?: unknown;
      skipped_items?: unknown;
    }
  >(response);

  return {
    ok: Boolean(data?.ok),
    mode: "preview",
    tenant_id: request.tenant_id,
    start_date: request.start_date,
    end_date: request.end_date,
    total_assignments: Number(data?.total_assignments ?? 0),
    ready_to_send: Number(data?.ready_to_send ?? 0),
    skipped: Number(data?.skipped ?? 0),

    // ✅ preserve backend preview truth
    preview_items: Array.isArray(data?.preview_items)
      ? data.preview_items
      : [],

    skipped_items: Array.isArray(data?.skipped_items)
      ? data.skipped_items
      : [],

    // ✅ keep legacy normalized items
    items: toFrontendDispatchItems(
      (data?.items as RawDispatchItem[]) ?? []
    ),

    reason: data?.error,
  };
}

export async function sendDispatchAssignments(
  request: DispatchSendRequest
): Promise<FrontendDispatchSend> {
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
      (data?.items as RawDispatchItem[]) ?? []
    ),
    reason: data?.error,
  };
}