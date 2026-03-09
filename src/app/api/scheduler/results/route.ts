/* ======================================================================
   src/app/api/scheduler/results/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler results endpoint for Scheduler Admin.

   MVP behavior for this step:
   - returns local scheduler demo output
   - keeps route structure aligned with:
       /api/scheduler/run
       /api/scheduler/results
       /api/scheduler/publish
       /api/scheduler/send-notifications

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ ADD: /api/scheduler/results endpoint
   - ✅ MVP: returns local scheduler demo output
   - ✅ PREP: ready for future AX_SCHEDULES-backed results retrieval
   ====================================================================== */

import { NextResponse } from "next/server";
import { runSchedulerDemo } from "@/components/scheduler/demo/runSchedulerDemo";

type SchedulerResultsResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  output_json?: unknown;
  reason?: string;
};

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);

    const tenantId =
      (url.searchParams.get("tenant_id") || "").trim() || "infinix";

    const scheduleDate =
      (url.searchParams.get("schedule_date") || "").trim() || "";

    const demo = runSchedulerDemo("init");

    const response: SchedulerResultsResponse = {
      ok: true,
      source: "demo_results",
      tenant_id: tenantId,
      schedule_date: scheduleDate,
      output_json: demo.outputs.output_json,
    };

    return NextResponse.json(response);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to load scheduler results.";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      } satisfies SchedulerResultsResponse,
      { status: 500 }
    );
  }
}