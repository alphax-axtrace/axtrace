// src/app/api/scheduler/publish/route.ts

import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth/authorizeRequest";
import {
  publishSchedule,
  type SchedulerPublishInput,
  type SchedulerPublishSummary,
  type SchedulerNotificationCandidate,
} from "@/lib/scheduler/publishSchedule";

/* =========================================================
   Types
========================================================= */

type PublishReq = {
  appKey?: string;
  outputJson?: SchedulerPublishInput["outputJson"];
};

type PublishResponse = {
  ok: boolean;
  published: boolean;
  tenantId?: string | null;
  weekLabel?: string;
  summary?: SchedulerPublishSummary;
  notificationCandidates?: SchedulerNotificationCandidate[];
  reason?: string;
};

/* =========================================================
   Handler
========================================================= */

export async function POST(req: Request) {
  try {
    // 1) auth gate
    const auth = await authorizeRequest(req);

    if (!auth.ok) {
      const status = auth.reason === "login_required" ? 401 : 403;

      return NextResponse.json(
        {
          ok: false,
          published: false,
          tenantId: auth.resolvedTenantId,
          reason: auth.reason,
        } satisfies PublishResponse,
        { status }
      );
    }

    // 2) parse body
    const body = (await req.json()) as PublishReq;

    if (body.appKey !== "scheduler") {
      return NextResponse.json(
        {
          ok: false,
          published: false,
          tenantId: auth.resolvedTenantId,
          reason: "Invalid appKey. Expected 'scheduler'.",
        } satisfies PublishResponse,
        { status: 400 }
      );
    }

    const result = publishSchedule({
      outputJson: body.outputJson,
    });

    console.log("[/api/scheduler/publish] PUBLISH_REQUEST", {
      tenantId: auth.resolvedTenantId,
      weekLabel: result.weekLabel,
      totalSlots: result.summary.totalSlots,
      assignedSlots: result.summary.assignedSlots,
      unassignedSlots: result.summary.unassignedSlots,
      notificationCount: result.notificationCandidates.length,
      user: auth.context.sessionUser?.email || "(anonymous)",
    });

    // ======================================================
    // MVP v2:
    // - no DB write yet
    // - no WhatsApp send yet
    // - returns publish summary + notification candidates
    // ======================================================

    return NextResponse.json(
      {
        ok: true,
        published: true,
        tenantId: auth.resolvedTenantId,
        weekLabel: result.weekLabel,
        summary: result.summary,
        notificationCandidates: result.notificationCandidates,
      } satisfies PublishResponse,
      { status: 200 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);

    return NextResponse.json(
      {
        ok: false,
        published: false,
        reason: message,
      } satisfies PublishResponse,
      { status: 500 }
    );
  }
}