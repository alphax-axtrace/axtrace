/* ======================================================================
   src/app/api/scheduler/results/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for Scheduler results data.

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - no direct DynamoDB access
   - no AWS SDK usage
   - all scheduler results proxy logic lives in lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-08
   - REFACTOR: align Scheduler results route to Scheduler master thin-route pattern
   - KEEP: gateway-first design
   - KEEP: no direct DynamoDB reads in Next.js route
   - KEEP: response handled by lib/scheduler/getSchedulerResults
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getSchedulerResults } from "@/lib/scheduler/getSchedulerResults";

export async function GET(req: Request) {
  try {
    const result = await getSchedulerResults(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (e: unknown) {
    const reason =
      e instanceof Error ? e.message : "Failed to load scheduler results";

    return NextResponse.json(
      {
        ok: false,
        reason,
      },
      { status: 500 }
    );
  }
}