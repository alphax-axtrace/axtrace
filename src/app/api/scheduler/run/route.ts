/* ======================================================================
   src/app/api/scheduler/run/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for Scheduler run.

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - no direct DynamoDB access
   - no AWS SDK usage
   - all scheduler run proxy logic lives in lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-25
   - REFACTOR: align Scheduler run route to Claims thin-route pattern
   - KEEP: gateway-first design
   - KEEP: no direct DynamoDB reads in Next.js route
   - KEEP: response handled by lib/scheduler/runScheduler

   2026-03-25 (append)
   - FIX: keep demo hosts on demo data path
   - KEEP: no UI query-param logic in route
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { runScheduler } from "@/lib/scheduler/runScheduler";

export async function POST(req: Request) {
  try {
    const result = await runScheduler(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Scheduler run failed";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      },
      { status: 500 }
    );
  }
}