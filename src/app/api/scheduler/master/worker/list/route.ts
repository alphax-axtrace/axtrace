/* ======================================================================
   src/app/api/scheduler/master/worker/list/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for Scheduler worker list.

   DESIGN
   ----------------------------------------------------------------------
   Gateway/lib-first:
   - route stays thin
   - no direct DynamoDB access in route
   - worker list logic lives in lib
   - response shape stays compatible with SchedulerWorkersTab

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-05
   - REFACTOR: align worker/list route to Scheduler master thin-route pattern
   - KEEP: worker list response contract unchanged
   - KEEP: route logic limited to request -> lib -> JSON response
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getSchedulerWorkerList } from "@/lib/scheduler/getSchedulerWorkerList";

export async function GET(req: Request) {
  try {
    const result = await getSchedulerWorkerList(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (e: unknown) {
    const reason =
      e instanceof Error ? e.message : "Failed to load worker list";

    return NextResponse.json(
      {
        ok: false,
        reason,
      },
      { status: 500 }
    );
  }
}