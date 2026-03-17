/* ======================================================================
   src/app/api/scheduler/send-notifications/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler notification dispatch endpoint (Confirm step).

   This route is responsible for:
   - validating request (appKey + payload shape)
   - resolving tenant context (request → auth fallback)
   - delegating notification sending to scheduler notification service
   - returning aggregated notification delivery result

   This endpoint represents the final step of scheduling workflow:
   Generate → Fix → Publish → Confirm

   NOTE
   ----------------------------------------------------------------------
   - This endpoint does NOT guarantee actual delivery
   - Delivery depends on:
       • worker mobile mapping availability
       • notification channel (mock / twilio)
   - Missing mobile mapping will result in "skipped" items (MVP-safe behavior)

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-17
   - ✅ ADD: support tenantId in request payload
       • Enables tenant-scoped worker mobile lookup
       • Prevents notification skips caused by missing tenant context
   - ✅ ADD: effectiveTenantId resolution
       • Priority: request tenantId → auth resolvedTenantId
       • Ensures consistent tenant context across environments (dev / shared portal)
   - ✅ UPDATE: pass tenantId into sendSchedulerNotifications
       • Allows downstream notification service to resolve worker contact data correctly
   - ✅ UPDATE: enhanced request logging for debugging delivery issues
       • Logs requestTenantId, resolvedTenantId, effectiveTenantId
   - ✅ KEEP: backward compatibility
       • tenantId is optional (fallback to auth context)
       • no breaking change to existing API contract

   ====================================================================== */

import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth/authorizeRequest";
import type { SchedulerNotificationCandidate } from "@/lib/scheduler/publishSchedule";
import {
  sendSchedulerNotifications,
  type SchedulerSendNotificationsResult,
} from "@/lib/scheduler/sendSchedulerNotifications";

type SendNotificationsReq = {
  appKey?: string;
  tenantId?: string;
  weekLabel?: string;
  notificationCandidates?: SchedulerNotificationCandidate[];
};

type SendNotificationsResponse = {
  ok: boolean;
  sent: boolean;
  tenantId?: string | null;
  weekLabel?: string;
  result?: SchedulerSendNotificationsResult;
  reason?: string;
};

export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(req);

    if (!auth.ok) {
      const status = auth.reason === "login_required" ? 401 : 403;

      return NextResponse.json(
        {
          ok: false,
          sent: false,
          tenantId: auth.resolvedTenantId,
          reason: auth.reason,
        } satisfies SendNotificationsResponse,
        { status }
      );
    }

    const body = (await req.json()) as SendNotificationsReq;

    if (body.appKey !== "scheduler") {
      return NextResponse.json(
        {
          ok: false,
          sent: false,
          tenantId: auth.resolvedTenantId,
          reason: "Invalid appKey. Expected 'scheduler'.",
        } satisfies SendNotificationsResponse,
        { status: 400 }
      );
    }

    if (!Array.isArray(body.notificationCandidates)) {
      return NextResponse.json(
        {
          ok: false,
          sent: false,
          tenantId: auth.resolvedTenantId,
          reason: "Missing notificationCandidates.",
        } satisfies SendNotificationsResponse,
        { status: 400 }
      );
    }

    const requestTenantId = (body.tenantId || "").trim().toLowerCase();
    const effectiveTenantId =
      requestTenantId || (auth.resolvedTenantId || "").trim().toLowerCase() || null;

    const result = await sendSchedulerNotifications({
      tenantId: effectiveTenantId,
      notificationCandidates: body.notificationCandidates,
    });

    console.log("[/api/scheduler/send-notifications] SEND_REQUEST", {
      requestTenantId,
      resolvedTenantId: auth.resolvedTenantId,
      effectiveTenantId,
      weekLabel: body.weekLabel || "",
      total: result.total,
      queued: result.queued,
      failed: result.failed,
      user: auth.context.sessionUser?.email || "(anonymous)",
    });

    return NextResponse.json(
      {
        ok: true,
        sent: true,
        tenantId: effectiveTenantId,
        weekLabel: body.weekLabel || "",
        result,
      } satisfies SendNotificationsResponse,
      { status: 200 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);

    return NextResponse.json(
      {
        ok: false,
        sent: false,
        reason: message,
      } satisfies SendNotificationsResponse,
      { status: 500 }
    );
  }
}