/* ======================================================================
   src/app/api/scheduler/notify/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for Scheduler notify proxy.

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - no Twilio logic
   - no scheduling logic
   - no gateway/env normalization logic in route
   - all notify proxy behavior lives in lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-22
   - ADD: scheduler notify proxy route
   - ADD: gateway forwarding for notify execution
   - FIX: align request contract to snake_case payload
   - FIX: normalize response shape to sent / failed / skipped

   2026-04-07
   - REFACTOR: align Scheduler notify route to thin-route pattern
   - MOVE: gateway/env normalization and upstream proxy logic into lib/scheduler/notifyScheduler
   - KEEP: route responsibility limited to request delegation and error response
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { notifyScheduler } from "@/lib/scheduler/notifyScheduler";

export async function POST(req: Request) {
  try {
    const result = await notifyScheduler(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (e: unknown) {
    const reason = e instanceof Error ? e.message : "Notify failed";

    return NextResponse.json(
      {
        ok: false,
        reason,
      },
      { status: 500 }
    );
  }
}