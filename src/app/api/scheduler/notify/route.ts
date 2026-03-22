/* ======================================================================
   src/app/api/scheduler/notify/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler notify endpoint proxy.

   This route:
   - receives notificationCandidates from UI
   - forwards request to AxTrace API Gateway
   - returns normalized notify response

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - NO business logic
   - NO Twilio logic
   - NO scheduling logic
   - transport-only (proxy)

   ARCHITECTURE ROLE
   ----------------------------------------------------------------------
   UI → this route → API Gateway → notify Lambda

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-22
   - ADD: scheduler notify proxy route
   - ADD: gateway forwarding for notify execution
   - FIX: align request contract to snake_case payload
   - FIX: normalize response shape to sent / failed / skipped
   ====================================================================== */

import { NextRequest, NextResponse } from "next/server";

function getGatewayBase(): string {
  const base = process.env.AXTRACE_API_BASE || "";
  if (!base) {
    throw new Error("AXTRACE_API_BASE is not configured");
  }
  return base.replace(/\/$/, "");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      tenant_id,
      week_label,
      notificationCandidates,
    } = body || {};

    if (!tenant_id || !Array.isArray(notificationCandidates)) {
      return NextResponse.json(
        {
          ok: false,
          reason: "tenant_id and notificationCandidates are required",
        },
        { status: 400 }
      );
    }

    const gatewayBase = getGatewayBase();
    const upstreamUrl = `${gatewayBase}/scheduler/notify`;

    const resp = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenant_id,
        week_label,
        notificationCandidates,
      }),
    });

    const data = await resp.json();

    if (!resp.ok || !data?.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: data?.reason || "Notify failed",
        },
        { status: resp.status }
      );
    }

    return NextResponse.json({
      ok: true,
      sent: Number(data?.sent ?? 0),
      failed: Number(data?.failed ?? 0),
      skipped: Number(data?.skipped ?? 0),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Notify failed";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      },
      { status: 500 }
    );
  }
}