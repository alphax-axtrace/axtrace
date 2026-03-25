/* ======================================================================
   src/app/api/scheduler/master/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for Scheduler master data.

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - no direct DynamoDB access
   - no AWS SDK usage
   - all scheduler master proxy logic lives in lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-25
   - REFACTOR: align Scheduler master route to Claims thin-route pattern
   - KEEP: gateway-first design
   - KEEP: no direct DynamoDB reads in Next.js route
   - KEEP: response handled by lib/scheduler/getSchedulerMaster

   2026-03-25 (append)
   - ALIGN: route structure with Claims API route.ts
   - KEEP: no logic in route besides request-to-lib and error response
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getSchedulerMaster } from "@/lib/scheduler/getSchedulerMaster";

export async function GET(req: Request) {
  try {
    const result = await getSchedulerMaster(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (e: unknown) {
    const reason =
      e instanceof Error ? e.message : "Failed to load scheduler master data";

    return NextResponse.json(
      {
        ok: false,
        reason,
      },
      { status: 500 }
    );
  }
}