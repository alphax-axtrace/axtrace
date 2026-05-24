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
  - FIX: preserve backend preview_items in previewDispatchAssignments response mapping
  - FIX: preserve backend skipped_items in previewDispatchAssignments response mapping
  - KEEP: existing normalized items[] mapping for backward compatibility
  - ALIGN: stop dropping backend preview truth fields before workspace/modal consumption

  2026-05-24
    - FIX: map NOT_SENT and ASSIGNED dispatch states to sendable instead of unknown/blocked
    - FIX: prevent fallback to incorrect display state (e.g. blocked for not_sent)
    - KEEP: accepted, pending, manual_review, rejected mappings unchanged
    - ALIGN: normalizeItemDisplayState with runtime overlay contract
    - RESULT: correct UI color mapping (Ready / Pending / Confirmed / Review)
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
  _rawWorkerResponse?: unknown,
  rawAssignmentStatus?: unknown
): FrontendDispatchItem["display_state"] {
  const dispatchStatus = normalizeText(rawDispatchStatus).toUpperCase();
  const assignmentStatus = normalizeText(rawAssignmentStatus).toUpperCase();

  // === ACCEPTED ===
  if (assignmentStatus === "ACCEPTED" || dispatchStatus === "ACCEPTED") {
    return "accepted";
  }

  // === MANUAL REVIEW ===
  if (
    assignmentStatus === "MANUAL_REVIEW" ||
    assignmentStatus === "NEED_REVIEW" ||
    assignmentStatus === "REQUEST_CHANGES" ||
    assignmentStatus === "CHANGES_REQUESTED" ||
    dispatchStatus === "MANUAL_REVIEW" ||
    dispatchStatus === "NEED_REVIEW" ||
    dispatchStatus === "REQUEST_CHANGES" ||
    dispatchStatus === "CHANGES_REQUESTED"
  ) {
    return "manual_review";
  }

  // === OPEN SLOT ===
  if (assignmentStatus === "OPEN" || assignmentStatus === "UNASSIGNED") {
    return "sendable";
  }

  // === PENDING ===
  if (dispatchStatus === "PENDING") {
    return "pending";
  }

  // === NOT SENT / READY ===
  if (
    dispatchStatus === "" ||
    dispatchStatus === "NOT_SENT" ||
    assignmentStatus === "" ||
    assignmentStatus === "ASSIGNED" ||
    assignmentStatus === "NOT_SENT"
  ) {
    return "sendable";
  }

  return "sendable";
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

  // ✅ MANUAL REVIEW
  //
  // ADDITIVE:
  // Supervisor intervention required.
  if (
    assignment === "MANUAL_REVIEW" ||
    dispatch === "MANUAL_REVIEW"
  ) {
    return ["preview", "send", "notify"];
  }

  // ✅ ASSIGNED SLOT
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

  // OPEN slot
  if (assignment === "OPEN" || assignment === "UNASSIGNED") {
    return "This slot is not assigned yet.";
  }

  // MANUAL REVIEW
  //
  // ADDITIVE:
  // Supervisor follow-up required.
  if (
    assignment === "MANUAL_REVIEW" ||
    dispatch === "MANUAL_REVIEW"
  ) {
    return "Supervisor follow-up required.";
  }

  // ASSIGNED slot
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

    // ADDITIVE:
    // Runtime supervisor review state.
    case "MANUAL_REVIEW":
      return "manual_review";

    /**
     * 🔥 CRITICAL:
     * REJECTED must NOT exist in UI state.
       * Backend converts rejected → OPEN + RESET lifecycle.
       */
    case "REJECTED":
      return "unknown";

    default:
      return "unknown";
  }
}

/* =========================
   MAPPER
   ========================= */

function toFrontendDispatchItem(raw: RawDispatchItem): FrontendDispatchItem {
  const displayState = normalizeItemDisplayState(
    raw.dispatch_status,
    raw.worker_response ?? raw.response_status,
    (raw as RawDispatchItem & { status?: unknown }).status
  );

  const computedAllowedActions = buildAllowedActions(
    displayState,
    (raw as any).status,
    raw.dispatch_status
  );

  console.log(
    "[dispatch][allowed_actions]",
    {
      slot_id: raw.slot_id,
      worker_name: raw.worker_name,
      display_state: displayState,
      assignment_status: (raw as any).status,
      dispatch_status: raw.dispatch_status,
      allowed_actions: computedAllowedActions,
    }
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
      typeof (raw as any).attempt_count === "number"
        ? (raw as any).attempt_count
        : undefined,

    latest_attempt_no:
      typeof (raw as any).latest_attempt_no === "number"
        ? (raw as any).latest_attempt_no
        : undefined,

    blocked_reason: buildBlockedReason(
      displayState,
      (raw as any).status,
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

  console.log("[notify][raw_response]", raw);
  console.log("[notify][raw_items]", raw.items);
  console.log("[notify][raw_preview_items]", (raw as any).preview_items);
  console.log("[notify][raw_skipped_items]", (raw as any).skipped_items);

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

    // ✅ preserve backend preview truth
    preview_items: Array.isArray((data as any)?.preview_items)
      ? ((data as any).preview_items as Array<Record<string, unknown>>)
      : [],

    skipped_items: Array.isArray((data as any)?.skipped_items)
      ? ((data as any).skipped_items as Array<Record<string, unknown>>)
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