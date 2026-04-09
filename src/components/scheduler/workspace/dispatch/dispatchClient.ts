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
   ====================================================================== */

import type {
  DispatchClientResult,
  NotifyApiResponse,
  NotifyRequest,
} from "./dispatchTypes";

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function toErrorResult(reason: string): DispatchClientResult {
  return {
    ok: false,
    reason,
  };
}

function toSuccessResult(): DispatchClientResult {
  return {
    ok: true,
  };
}

function validateTenantId(tenantId: string): DispatchClientResult | null {
  if (!tenantId || !tenantId.trim()) {
    return toErrorResult("Missing tenant_id");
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
      reason: tenantError.reason || "Missing tenant_id",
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
): Promise<DispatchClientResult> {
  const result = await notifySchedulerAssignments(request);

  if (!result.ok) {
    return toErrorResult(result.reason || "Failed to notify assignments");
  }

  if (Number(result.sent ?? 0) <= 0) {
    const reason =
      Number(result.skipped ?? 0) > 0
        ? "Notification skipped"
        : "Notification was not sent";

    return toErrorResult(reason);
  }

  return toSuccessResult();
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

      const data = (await parseJsonSafe<{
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
): Promise<DispatchClientResult> {
  const result = await respondSchedulerAssignmentsLegacy(requests);

  if (!result.ok) {
    return toErrorResult(result.reason || "Failed to update response");
  }

  return toSuccessResult();
}