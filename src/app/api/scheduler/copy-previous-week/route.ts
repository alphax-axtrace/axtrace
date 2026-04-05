/* ======================================================================
   src/app/api/scheduler/copy-previous-week/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for Scheduler copy previous week.

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - no direct DynamoDB access
   - no AWS SDK usage
   - all copy previous week proxy logic lives in lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-05
   - ADD: thin copy previous week scheduler route
   - KEEP: gateway-first design
   - KEEP: no direct DynamoDB reads in Next.js route
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { copyPreviousWeekScheduler } from "@/lib/scheduler/copyPreviousWeekScheduler";

export async function POST(req: Request) {
  try {
    const result = await copyPreviousWeekScheduler(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Scheduler copy previous week failed";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      },
      { status: 500 }
    );
  }
}