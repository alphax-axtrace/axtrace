/* ======================================================================
   src/app/api/scheduler/recommendations/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for Scheduler recommendations.

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - no direct DynamoDB access
   - no AWS SDK usage
   - all recommendations proxy logic lives in lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-06
   - ADD: thin scheduler recommendations route
   - KEEP: gateway-first design
   - KEEP: no direct DynamoDB reads in Next.js route
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getSchedulerRecommendations } from "@/lib/scheduler/getSchedulerRecommendations";

export async function GET(req: Request) {
  try {
    const result = await getSchedulerRecommendations(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Scheduler recommendations failed";

    return NextResponse.json(
      {
        ok: false,
        items: [],
        reason: message,
      },
      { status: 500 }
    );
  }
}