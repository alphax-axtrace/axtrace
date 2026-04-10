/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/dispatch/dispatchClient.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralized API client for scheduler dispatch actions.

   This file now owns:
   - calling existing backend dispatch routes
   - adapting raw backend contracts into a unified frontend contract
   - transport-safe error handling
   - keeping legacy payload compatibility inside the client boundary only

   This file does NOT own:
   - UI guard decisions
   - workspace state inference
   - frontend business-state authority

   CHANGELOG
   ----------------------------------------------------------------------
   - FIX: restore notify payload to existing backend contract
     (tenant_id + week_label + notificationCandidates)
   - FIX: restore respond flow to existing legacy contract
     (/api/scheduler/respond + source_pk/source_sk/dispatch_status)
   - KEEP: normalized client result helpers
   - KEEP: no backend contract changes introduced in Phase 1

   2026-04-09 — Phase 2 (Dispatch Client Unification)
   - ADD: preview/send dispatch client helpers for /api/messaging/dispatch/send
   - ADD: intent-based preview/send entry points for workflow orchestration
   - CHANGE: make dispatchClient the unified frontend dispatch entry for notify, respond, preview, and send
   - CHANGE: reuse WhatsApp preview/send raw response types from schedulerWorkspaceApi
   - REMOVE: local dependency on duplicated dispatch-layer preview/send response shapes
   - KEEP: existing backend contracts unchanged for /api/scheduler/notify, /api/scheduler/respond, and /api/messaging/dispatch/send
   - IMPROVE: centralize dispatch-side error handling and request normalization

   2026-04-10 — Phase 4 (Contract-Driven Dispatch Primary)
   - CHANGE: make frontend consume unified dispatch items/results contract
   - ADD: slot-level actionability derivation from backend-driven contract semantics
   - REMOVE: client-owned business retry/partial inference as primary contract
   - KEEP: legacy request payload compatibility for respond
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
  FrontendSlotDispatchView,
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
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${randomPart}`;
}

function logDispatchEvent(
  event: string,
  payload: Record<string, unknown>
): void {
  console.log("[scheduler][dispatch]", {
    event,
    timestamp: new Date().toISOString(),
    ...payload,
  });
}

function validateTenantId(tenantId: string): string | null {
  if (!tenantId || !tenantId.trim()) {
    return "Missing tenant_id";
  }
  return null;
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeDispatchItemStatus(
  rawStatus: string
): FrontendDispatchItem["display_state"] {
  const status = rawStatus.trim().toUpperCase();

  switch (status) {
    case "SENDABLE":
      return "sendable";
    case "ALREADY_DISPATCHED":
      return "already_dispatched";
    case "SKIPPED":
      return "skipped";
    case "PENDING":
      return "pending";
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

function normalizeSkipReason(reason?: string): string {
  return normalizeText(reason).toUpperCase();
}

function buildBlockedReason(
  displayState: FrontendDispatchItem["display_state"],
  rawSkipReason?: string
): string | undefined {
  const skipReason = normalizeSkipReason(rawSkipReason);

  if (displayState === "already_dispatched") {
    return "Already dispatched";
  }

  if (displayState === "pending") {
    return "Pending worker response";
  }

  if (displayState === "accepted") {
    return "Worker already confirmed";
  }

  if (displayState === "rejected") {
    return "Worker already rejected";
  }

  if (displayState === "ignored") {
    return "No state change required";
  }

  if (displayState === "skipped") {
    if (skipReason === "MISSING_PHONE") {
      return "Missing phone";
    }
    if (skipReason === "INVALID_STATE") {
      return "Invalid dispatch state";
    }
    if (skipReason === "ALREADY_DISPATCHED") {
      return "Already dispatched";
    }
    return "Skipped";
  }

  return undefined;
}

function buildAllowedActions(
  displayState: FrontendDispatchItem["display_state"],
  rawSkipReason?: string
): FrontendDispatchAction[] {
  const skipReason = normalizeSkipReason(rawSkipReason);

  switch (displayState) {
    case "sendable":
      return ["notify"];
    case "pending":
      return ["accept", "reject"];
    case "already_dispatched":
      return [];
    case "accepted":
      return [];
    case "rejected":
      return [];
    case "ignored":
      return [];
    case "skipped":
      if (skipReason === "MISSING_PHONE") {
        return [];
      }
      return [];
    case "unknown":
    default:
      return [];
  }
}

function toFrontendDispatchItem(raw: RawDispatchItem): FrontendDispatchItem {
  const rawDispatchStatus =
    normalizeText(raw.dispatch_status) || normalizeText(raw.skip_reason);

  const displayState = normalizeDispatchItemStatus(rawDispatchStatus);
  const rawSkipReason = normalizeText(raw.skip_reason) || undefined;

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
    raw_skip_reason: rawSkipReason,
    display_state: displayState,
    blocked_reason: buildBlockedReason(displayState, rawSkipReason),
    allowed_actions: buildAllowedActions(displayState, rawSkipReason),
  };
}

function toFrontendDispatchItems(rawItems: RawDispatchItem[]): FrontendDispatchItem[] {
  return rawItems.map((item) => toFrontendDispatchItem(item));
}

function toPreviewItems(
  response: WhatsAppDispatchPreviewResponse
): FrontendDispatchItem[] {
  const previewItems = Array.isArray(response.preview_items)
    ? response.preview_items
    : [];
  const skippedItems = Array.isArray(response.skipped_items)
    ? response.skipped_items
    : [];

  const mappedPreview = previewItems.map<FrontendDispatchItem>((item) =>
    toFrontendDispatchItem({
      ...item,
      dispatch_status: "SENDABLE",
      skip_reason: "",
      is_off: normalizeText(item.shift).toUpperCase() === "OFF",
    })
  );

  const mappedSkipped = skippedItems.map<FrontendDispatchItem>((item) =>
    toFrontendDispatchItem({
      ...item,
      dispatch_status:
        normalizeText(item.skip_reason).toUpperCase() === "ALREADY_NOTIFIED"
          ? "ALREADY_DISPATCHED"
          : "SKIPPED",
      skip_reason: normalizeText(item.skip_reason) || "ALREADY_NOTIFIED",
      is_off: normalizeText(item.shift).toUpperCase() === "OFF",
    })
  );

  return [...mappedPreview, ...mappedSkipped];
}

type NotifyRequestCompat = NotifyRequest & {
  week_label?: string;
};

export type LegacyRespondApiResponse =
  | {
    ok: true;
    updated?: number;
    failed?: number;
    results?: RawDispatchRespondResult[];
    reason?: undefined;
  }
  | {
    ok: false;
    updated?: number;
    failed?: number;
    results?: RawDispatchRespondResult[];
    reason: string;
  };

export async function notifySchedulerAssignments(
  request: NotifyRequestCompat
): Promise<NotifyApiResponse> {
  const tenantError = validateTenantId(request.tenant_id);
  if (tenantError) {
    return {
      ok: false,
      reason: tenantError,
    };
  }

  if (!Array.isArray(request.candidates) || request.candidates.length === 0) {
    return {
      ok: false,
      reason: "No notification candidates provided",
    };
  }

  try {
    const response = await fetch("/api/scheduler/notify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenant_id: request.tenant_id,
        week_label: request.week_label ?? "",
        notificationCandidates: request.candidates,
      }),
    });

    const data = await parseJsonSafe<NotifyApiResponse>(response);

    if (!response.ok) {
      return {
        ok: false,
        reason:
          data?.reason ||
          `Notify request failed with status ${response.status}`,
        items: data?.items,
      };
    }

    if (!data) {
      return {
        ok: false,
        reason: "Empty notify response",
      };
    }

    return data;
  } catch (error) {
    return {
      ok: false,
      reason:
        error instanceof Error ? error.message : "Unknown notify error",
    };
  }
}

export async function notifyAndNormalize(
  request: NotifyRequestCompat
): Promise<FrontendDispatchOperationResult> {
  const requestId = buildRequestId("notify");

  logDispatchEvent("notify:start", {
    request_id: requestId,
    tenant_id: request.tenant_id,
    candidate_count: request.candidates?.length ?? 0,
  });

  const raw = await notifySchedulerAssignments(request);
  const items = toFrontendDispatchItems(Array.isArray(raw.items) ? raw.items : []);

  const result: FrontendDispatchOperationResult = {
    ok: Boolean(raw.ok),
    request_id: requestId,
    sent: Number(raw.sent ?? 0),
    failed: Number(raw.failed ?? 0),
    skipped: Number(raw.skipped ?? 0),
    reason: raw.ok ? undefined : raw.reason || "Notify failed",
    items,
  };

  logDispatchEvent("notify:finish", {
    request_id: requestId,
    tenant_id: request.tenant_id,
    result,
  });

  return result;
}

export async function respondSchedulerAssignmentsLegacy(
  requests: LegacyRespondRequestItem[]
): Promise<LegacyRespondApiResponse> {
  if (!Array.isArray(requests) || requests.length === 0) {
    return {
      ok: false,
      reason: "No respond requests provided",
    };
  }

  const failedItems: Array<{ slotId?: string; reason: string }> = [];
  const results: RawDispatchRespondResult[] = [];
  let updated = 0;

  for (const request of requests) {
    const sourcePk = request.source_pk?.trim();
    const sourceSk = request.source_sk?.trim();
    const dispatchStatus = request.dispatch_status;

    if (!sourcePk || !sourceSk) {
      failedItems.push({
        slotId: request.slotId,
        reason: "Missing source_pk/source_sk",
      });
      continue;
    }

    try {
      const response = await fetch("/api/scheduler/respond", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source_pk: sourcePk,
          source_sk: sourceSk,
          dispatch_status: dispatchStatus,
        }),
      });

      const data =
        (await parseJsonSafe<{
          ok?: boolean;
          reason?: string;
          message?: string;
          results?: RawDispatchRespondResult[];
        }>(response)) ?? { ok: false };

      if (!response.ok || !data.ok) {
        failedItems.push({
          slotId: request.slotId,
          reason:
            data.reason?.trim() ||
            data.message?.trim() ||
            `Respond request failed with status ${response.status}`,
        });
        continue;
      }

      updated += 1;
      if (Array.isArray(data.results)) {
        results.push(...data.results);
      }
    } catch (error) {
      failedItems.push({
        slotId: request.slotId,
        reason:
          error instanceof Error ? error.message : "Unknown respond error",
      });
    }
  }

  if (failedItems.length > 0) {
    const reason =
      failedItems.length === requests.length
        ? failedItems[0]?.reason || "Failed to update worker response"
        : `${failedItems.length} of ${requests.length} assignment(s) failed`;

    return {
      ok: false,
      updated,
      failed: failedItems.length,
      results,
      reason,
    };
  }

  return {
    ok: true,
    updated,
    failed: 0,
    results,
  };
}

function toFrontendRespondResult(
  raw: RawDispatchRespondResult
): FrontendDispatchRespondResult {
  const rawStatus = normalizeText(raw.status).toUpperCase();
  return {
    slot_id: normalizeText(raw.slot_id),
    worker_id: normalizeText(raw.worker_id),
    raw_status: rawStatus,
    display_state:
      rawStatus === "ACCEPTED"
        ? "accepted"
        : rawStatus === "REJECTED"
          ? "rejected"
          : rawStatus === "IGNORED"
            ? "ignored"
            : "unknown",
  };
}

export async function respondLegacyAndNormalize(
  requests: LegacyRespondRequestItem[]
): Promise<FrontendDispatchRespond> {
  const requestId = buildRequestId("respond");

  logDispatchEvent("respond:start", {
    request_id: requestId,
    request_count: requests.length,
  });

  const raw = await respondSchedulerAssignmentsLegacy(requests);
  const results = Array.isArray(raw.results)
    ? raw.results.map((item) => toFrontendRespondResult(item))
    : [];

  const response: FrontendDispatchRespond = {
    ok: Boolean(raw.ok),
    results,
    reason: raw.ok ? undefined : raw.reason || "Respond failed",
  };

  logDispatchEvent("respond:finish", {
    request_id: requestId,
    result: response,
  });

  return response;
}

export async function previewDispatchAssignments(
  request: DispatchPreviewRequest
): Promise<FrontendDispatchPreview> {
  const requestId = buildRequestId("preview");

  logDispatchEvent("preview:start", {
    request_id: requestId,
    tenant_id: request.tenant_id,
    start_date: request.start_date,
    end_date: request.end_date,
  });

  const tenantError = validateTenantId(request.tenant_id);
  if (tenantError) {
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
      reason: tenantError,
    };
  }

  try {
    const response = await fetch("/api/messaging/dispatch/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    const data = await parseJsonSafe<WhatsAppDispatchPreviewResponse>(response);

    if (!response.ok || !data) {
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
        reason:
          data?.error || `Preview request failed with status ${response.status}`,
      };
    }

    return {
      ok: Boolean(data.ok),
      mode: "preview",
      tenant_id: data.tenant_id || request.tenant_id,
      start_date: data.start_date || request.start_date,
      end_date: data.end_date || request.end_date,
      total_assignments: Number(data.total_assignments ?? 0),
      ready_to_send: Number(data.ready_to_send ?? 0),
      skipped: Number(data.skipped ?? 0),
      items: toPreviewItems(data),
      reason: data.ok ? undefined : data.error || "Preview failed",
    };
  } catch (error) {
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
      reason:
        error instanceof Error ? error.message : "Unknown preview error",
    };
  }
}

export async function sendDispatchAssignments(
  request: DispatchSendRequest
): Promise<FrontendDispatchSend> {
  const requestId = buildRequestId("send");

  logDispatchEvent("send:start", {
    request_id: requestId,
    tenant_id: request.tenant_id,
    start_date: request.start_date,
    end_date: request.end_date,
  });

  const tenantError = validateTenantId(request.tenant_id);
  if (tenantError) {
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
      reason: tenantError,
    };
  }

  try {
    const response = await fetch("/api/messaging/dispatch/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    const data = await parseJsonSafe<WhatsAppDispatchSendResponse>(response);

    if (!response.ok || !data) {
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
        reason:
          data?.error ||
          data?.reason ||
          `Send request failed with status ${response.status}`,
      };
    }

    const items: FrontendDispatchItem[] = [
      ...(Array.isArray(data.sent_items)
        ? data.sent_items.map((item) =>
          toFrontendDispatchItem({
            ...item,
            dispatch_status: "SENDABLE",
            skip_reason: "",
          })
        )
        : []),
      ...(Array.isArray(data.skipped_items)
        ? data.skipped_items.map((item) =>
          toFrontendDispatchItem({
            ...item,
            dispatch_status:
              normalizeText(item.skip_reason).toUpperCase() === "ALREADY_NOTIFIED"
                ? "ALREADY_DISPATCHED"
                : "SKIPPED",
            skip_reason: normalizeText(item.skip_reason) || "SKIPPED",
          })
        )
        : []),
      ...(Array.isArray(data.failed_items)
        ? data.failed_items.map((item) =>
          toFrontendDispatchItem({
            ...item,
            dispatch_status: "SKIPPED",
            skip_reason: "INVALID_STATE",
          })
        )
        : []),
    ];

    return {
      ok: Boolean(data.ok),
      mode: "send",
      tenant_id: data.tenant_id || request.tenant_id,
      start_date: data.start_date || request.start_date,
      end_date: data.end_date || request.end_date,
      sent: Number(data.sent ?? 0),
      failed: Number(data.failed ?? 0),
      skipped: Number(data.skipped ?? 0),
      items,
      reason: data.ok ? undefined : data.error || data.reason || "Send failed",
    };
  } catch (error) {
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
      reason: error instanceof Error ? error.message : "Unknown send error",
    };
  }
}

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
  });
}

export function buildSlotDispatchView(input: {
  dispatch_status?: string | null;
  worker_response?: string | null;
}): FrontendSlotDispatchView {
  const dispatchStatus = normalizeText(input.dispatch_status).toLowerCase();
  const workerResponse = normalizeText(input.worker_response).toLowerCase();

  if (workerResponse === "accepted" || dispatchStatus === "accepted") {
    return {
      slot_id: "",
      display_state: "accepted",
      blocked_reason: "Worker already confirmed",
      can_notify: false,
      can_accept: false,
      can_reject: false,
    };
  }

  if (workerResponse === "rejected" || dispatchStatus === "rejected") {
    return {
      slot_id: "",
      display_state: "rejected",
      blocked_reason: "Worker already rejected",
      can_notify: false,
      can_accept: false,
      can_reject: false,
    };
  }

  if (dispatchStatus === "pending") {
    return {
      slot_id: "",
      display_state: "pending",
      blocked_reason: "Pending worker response",
      can_notify: false,
      can_accept: true,
      can_reject: true,
    };
  }

  if (workerResponse === "no_response") {
    return {
      slot_id: "",
      display_state: "pending",
      blocked_reason: undefined,
      can_notify: false,
      can_accept: true,
      can_reject: true,
    };
  }

  return {
    slot_id: "",
    display_state: "sendable",
    blocked_reason: undefined,
    can_notify: true,
    can_accept: false,
    can_reject: false,
  };
}