/* ======================================================================
   src/app/api/scheduler/quick-add/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for Scheduler quick add.

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - no direct DynamoDB access
   - no AWS SDK usage
   - all quick add proxy logic lives in lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-02
   - ADD: thin quick add scheduler route
   - KEEP: gateway-first design
   - KEEP: no direct DynamoDB reads in Next.js route
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { quickAddScheduler } from "@/lib/scheduler/quickAddScheduler";

export async function POST(req: Request) {
  try {
    const result = await quickAddScheduler(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Scheduler quick add failed";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      },
      { status: 500 }
    );
  }
}