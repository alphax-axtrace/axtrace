// src/app/api/scheduler/send-notifications/route.ts

import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth/authorizeRequest";
import type { SchedulerNotificationCandidate } from "@/lib/scheduler/publishSchedule";
import {
  sendSchedulerNotifications,
  type SchedulerSendNotificationsResult,
} from "@/lib/scheduler/sendSchedulerNotifications";

type SendNotificationsReq = {
  appKey?: string;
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

    const result = await sendSchedulerNotifications({
      notificationCandidates: body.notificationCandidates,
    });

    console.log("[/api/scheduler/send-notifications] SEND_REQUEST", {
      tenantId: auth.resolvedTenantId,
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
        tenantId: auth.resolvedTenantId,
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