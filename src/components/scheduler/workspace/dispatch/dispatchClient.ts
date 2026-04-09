/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/dispatch/dispatchClient.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralized API client for scheduler dispatch actions.

   Phase 1 rule:
   - keep current backend contract unchanged
   - thin SchedulerWorkspaceView
   - move fetch details here
   - DO NOT introduce new API contract in frontend

   This file owns:
   - calling existing /api/scheduler/notify contract
   - calling existing /api/scheduler/respond legacy contract
   - calling existing /api/messaging/dispatch/send preview/send contract
   - response normalization
   - safe error handling

   This file does NOT own:
   - UI state
   - modal control
   - candidate building
   - backend business logic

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

   2026-04-09 — Phase 3 (Production Hardening)
   - ADD: structured dispatch logging with request_id / tenant_id / slot_ids context
   - ADD: normalized operation result metadata (sent / failed / skipped / retryable / partial)
   - CHANGE: make notify/respond normalization partial-failure aware
   - CHANGE: preserve existing backend contracts while improving frontend error clarity
   - IMPROVE: support retry-safe UI orchestration with richer normalized outcomes
   ====================================================================== */

import type {
  DispatchIntent,
  DispatchPreviewRequest,
  DispatchSendRequest,
  NotifyApiResponse,
  NotifyRequest,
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

function buildSlotIdsFromLegacyRequests(
  requests: Array<{ slotId?: string }>
): string[] {
  return requests
    .map((item) => String(item.slotId ?? "").trim())
    .filter(Boolean);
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

export type DispatchOperationResult = {
  ok: boolean;
  reason?: string;
  sent: number;
  failed: number;
  skipped: number;
  retryable: boolean;
  partial: boolean;
  request_id: string;
  skip_reason?: string;
};

function toErrorResult(input: {
  requestId: string;
  reason: string;
  sent?: number;
  failed?: number;
  skipped?: number;
  retryable?: boolean;
  partial?: boolean;
  skipReason?: string;
}): DispatchOperationResult {
  return {
    ok: false,
    reason: input.reason,
    sent: Number(input.sent ?? 0),
    failed: Number(input.failed ?? 0),
    skipped: Number(input.skipped ?? 0),
    retryable: Boolean(input.retryable ?? true),
    partial: Boolean(input.partial ?? false),
    request_id: input.requestId,
    skip_reason: input.skipReason,
  };
}

function toSuccessResult(input: {
  requestId: string;
  sent?: number;
  failed?: number;
  skipped?: number;
  partial?: boolean;
  skipReason?: string;
}): DispatchOperationResult {
  return {
    ok: true,
    sent: Number(input.sent ?? 0),
    failed: Number(input.failed ?? 0),
    skipped: Number(input.skipped ?? 0),
    retryable: false,
    partial: Boolean(input.partial ?? false),
    request_id: input.requestId,
    skip_reason: input.skipReason,
  };
}

function validateTenantId(tenantId: string): string | null {
  if (!tenantId || !tenantId.trim()) {
    return "Missing tenant_id";
  }
  return null;
}

type NotifyRequestCompat = NotifyRequest & {
  week_label?: string;
};

type LegacyRespondRequestItem = {
  slotId?: string;
  source_pk: string;
  source_sk: string;
  dispatch_status: "accepted" | "rejected";
};

export type LegacyRespondApiResponse =
  | {
      ok: true;
      updated?: number;
      failed?: number;
      reason?: undefined;
    }
  | {
      ok: false;
      updated?: number;
      failed?: number;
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
): Promise<DispatchOperationResult> {
  const requestId = buildRequestId("notify");
  const slotIds = Array.isArray(request.candidates)
    ? request.candidates
        .map((candidate) =>
          typeof candidate === "object" && candidate
            ? String(
                (candidate as Record<string, unknown>)["slot_id"] ??
                  (candidate as Record<string, unknown>)["slotId"] ??
                  ""
              ).trim()
            : ""
        )
        .filter(Boolean)
    : [];

  logDispatchEvent("notify:start", {
    request_id: requestId,
    tenant_id: request.tenant_id,
    week_label: request.week_label ?? "",
    slot_ids: slotIds,
    candidate_count: request.candidates?.length ?? 0,
  });

  const tenantError = validateTenantId(request.tenant_id);
  if (tenantError) {
    const result = toErrorResult({
      requestId,
      reason: tenantError,
      retryable: false,
    });

    logDispatchEvent("notify:finish", {
      request_id: requestId,
      tenant_id: request.tenant_id,
      slot_ids: slotIds,
      result,
    });

    return result;
  }

  if (!Array.isArray(request.candidates) || request.candidates.length === 0) {
    const result = toErrorResult({
      requestId,
      reason: "No notification candidates provided",
      retryable: false,
      skipped: 0,
      failed: 0,
      sent: 0,
      skipReason: "empty_candidates",
    });

    logDispatchEvent("notify:finish", {
      request_id: requestId,
      tenant_id: request.tenant_id,
      slot_ids: slotIds,
      result,
    });

    return result;
  }

  const raw = await notifySchedulerAssignments(request);

  const sent = Number(raw.sent ?? 0);
  const failed = Number(raw.failed ?? 0);
  const skipped = Number(raw.skipped ?? 0);

  let result: DispatchOperationResult;

  if (!raw.ok) {
    result = toErrorResult({
      requestId,
      reason: raw.reason || "Failed to notify assignments",
      sent,
      failed,
      skipped,
      retryable: true,
      partial: sent > 0,
    });
  } else if (sent > 0 && failed === 0) {
    result = toSuccessResult({
      requestId,
      sent,
      failed,
      skipped,
      partial: skipped > 0,
      skipReason: skipped > 0 ? "partially_skipped" : undefined,
    });
  } else if (sent > 0 && failed > 0) {
    result = toErrorResult({
      requestId,
      reason: `${failed} assignment(s) failed during notify`,
      sent,
      failed,
      skipped,
      retryable: true,
      partial: true,
      skipReason: skipped > 0 ? "partial_failure_with_skips" : "partial_failure",
    });
  } else if (sent === 0 && skipped > 0 && failed === 0) {
    result = toErrorResult({
      requestId,
      reason: "Notification skipped",
      sent,
      failed,
      skipped,
      retryable: false,
      partial: false,
      skipReason: "all_skipped",
    });
  } else {
    result = toErrorResult({
      requestId,
      reason: raw.reason || "Notification was not sent",
      sent,
      failed,
      skipped,
      retryable: true,
      partial: false,
      skipReason: failed > 0 ? "all_failed" : undefined,
    });
  }

  logDispatchEvent("notify:finish", {
    request_id: requestId,
    tenant_id: request.tenant_id,
    slot_ids: slotIds,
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
      reason,
    };
  }

  return {
    ok: true,
    updated,
    failed: 0,
  };
}

export async function respondLegacyAndNormalize(
  requests: LegacyRespondRequestItem[]
): Promise<DispatchOperationResult> {
  const requestId = buildRequestId("respond");
  const slotIds = buildSlotIdsFromLegacyRequests(requests);

  logDispatchEvent("respond:start", {
    request_id: requestId,
    slot_ids: slotIds,
    request_count: requests.length,
    actions: Array.from(
      new Set(requests.map((item) => String(item.dispatch_status)))
    ),
  });

  if (!Array.isArray(requests) || requests.length === 0) {
    const result = toErrorResult({
      requestId,
      reason: "No respond requests provided",
      retryable: false,
      skipReason: "empty_requests",
    });

    logDispatchEvent("respond:finish", {
      request_id: requestId,
      slot_ids: slotIds,
      result,
    });

    return result;
  }

  const raw = await respondSchedulerAssignmentsLegacy(requests);
  const sent = Number(raw.updated ?? 0);
  const failed = Number(raw.failed ?? 0);

  let result: DispatchOperationResult;

  if (!raw.ok) {
    result = toErrorResult({
      requestId,
      reason: raw.reason || "Failed to update response",
      sent,
      failed,
      skipped: 0,
      retryable: true,
      partial: sent > 0,
      skipReason: sent > 0 ? "partial_failure" : "all_failed",
    });
  } else {
    result = toSuccessResult({
      requestId,
      sent,
      failed: 0,
      skipped: 0,
      partial: false,
    });
  }

  logDispatchEvent("respond:finish", {
    request_id: requestId,
    slot_ids: slotIds,
    result,
  });

  return result;
}

export async function previewDispatchAssignments(
  request: DispatchPreviewRequest
): Promise<WhatsAppDispatchPreviewResponse> {
  const requestId = buildRequestId("preview");

  logDispatchEvent("preview:start", {
    request_id: requestId,
    tenant_id: request.tenant_id,
    start_date: request.start_date,
    end_date: request.end_date,
    mode: request.mode,
  });

  const tenantError = validateTenantId(request.tenant_id);
  if (tenantError) {
    const result: WhatsAppDispatchPreviewResponse = {
      ok: false,
      mode: "preview",
      total_assignments: 0,
      ready_to_send: 0,
      skipped: 0,
      preview_items: [],
      skipped_items: [],
      error: tenantError,
    };

    logDispatchEvent("preview:finish", {
      request_id: requestId,
      tenant_id: request.tenant_id,
      result,
    });

    return result;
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

    if (!response.ok) {
      const result: WhatsAppDispatchPreviewResponse = {
        ok: false,
        mode: "preview",
        total_assignments: 0,
        ready_to_send: 0,
        skipped: 0,
        preview_items: [],
        skipped_items: [],
        error:
          data?.error ||
          `Preview request failed with status ${response.status}`,
      };

      logDispatchEvent("preview:finish", {
        request_id: requestId,
        tenant_id: request.tenant_id,
        result,
      });

      return result;
    }

    if (!data) {
      const result: WhatsAppDispatchPreviewResponse = {
        ok: false,
        mode: "preview",
        total_assignments: 0,
        ready_to_send: 0,
        skipped: 0,
        preview_items: [],
        skipped_items: [],
        error: "Empty preview response",
      };

      logDispatchEvent("preview:finish", {
        request_id: requestId,
        tenant_id: request.tenant_id,
        result,
      });

      return result;
    }

    logDispatchEvent("preview:finish", {
      request_id: requestId,
      tenant_id: request.tenant_id,
      result: {
        ok: data.ok,
        total_assignments: data.total_assignments,
        ready_to_send: data.ready_to_send,
        skipped: data.skipped,
      },
    });

    return data;
  } catch (error) {
    const result: WhatsAppDispatchPreviewResponse = {
      ok: false,
      mode: "preview",
      total_assignments: 0,
      ready_to_send: 0,
      skipped: 0,
      preview_items: [],
      skipped_items: [],
      error:
        error instanceof Error ? error.message : "Unknown preview error",
    };

    logDispatchEvent("preview:finish", {
      request_id: requestId,
      tenant_id: request.tenant_id,
      result,
    });

    return result;
  }
}

export async function sendDispatchAssignments(
  request: DispatchSendRequest
): Promise<WhatsAppDispatchSendResponse> {
  const requestId = buildRequestId("send");

  logDispatchEvent("send:start", {
    request_id: requestId,
    tenant_id: request.tenant_id,
    start_date: request.start_date,
    end_date: request.end_date,
    mode: request.mode,
  });

  const tenantError = validateTenantId(request.tenant_id);
  if (tenantError) {
    const result: WhatsAppDispatchSendResponse = {
      ok: false,
      mode: "send",
      error: tenantError,
    };

    logDispatchEvent("send:finish", {
      request_id: requestId,
      tenant_id: request.tenant_id,
      result,
    });

    return result;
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

    if (!response.ok) {
      const result: WhatsAppDispatchSendResponse = {
        ok: false,
        mode: "send",
        error:
          data?.error ||
          data?.reason ||
          `Send request failed with status ${response.status}`,
      };

      logDispatchEvent("send:finish", {
        request_id: requestId,
        tenant_id: request.tenant_id,
        result,
      });

      return result;
    }

    if (!data) {
      const result: WhatsAppDispatchSendResponse = {
        ok: false,
        mode: "send",
        error: "Empty send response",
      };

      logDispatchEvent("send:finish", {
        request_id: requestId,
        tenant_id: request.tenant_id,
        result,
      });

      return result;
    }

    logDispatchEvent("send:finish", {
      request_id: requestId,
      tenant_id: request.tenant_id,
      result: {
        ok: data.ok,
        sent: data.sent ?? 0,
        failed: data.failed ?? 0,
        skipped: data.skipped ?? 0,
        reason: data.reason,
        error: data.error,
      },
    });

    return data;
  } catch (error) {
    const result: WhatsAppDispatchSendResponse = {
      ok: false,
      mode: "send",
      error: error instanceof Error ? error.message : "Unknown send error",
    };

    logDispatchEvent("send:finish", {
      request_id: requestId,
      tenant_id: request.tenant_id,
      result,
    });

    return result;
  }
}

export async function previewDispatchFromIntent(
  intent: DispatchIntent
): Promise<WhatsAppDispatchPreviewResponse> {
  const startDate = intent.options?.start_date?.trim();
  const endDate = intent.options?.end_date?.trim();

  if (!startDate || !endDate) {
    return {
      ok: false,
      mode: "preview",
      total_assignments: 0,
      ready_to_send: 0,
      skipped: 0,
      preview_items: [],
      skipped_items: [],
      error: "Missing start_date/end_date",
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
): Promise<WhatsAppDispatchSendResponse> {
  const startDate = intent.options?.start_date?.trim();
  const endDate = intent.options?.end_date?.trim();

  if (!startDate || !endDate) {
    return {
      ok: false,
      mode: "send",
      error: "Missing start_date/end_date",
    };
  }

  return sendDispatchAssignments({
    tenant_id: intent.tenant_id,
    start_date: startDate,
    end_date: endDate,
    mode: "send",
  });
}