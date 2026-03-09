/* ======================================================================
   src/app/api/scheduler/run/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler Admin run endpoint.

   This route is used by SchedulerAdminPage to generate schedules.

   For MVP:
   - returns local scheduler demo
   - prepares clean integration point for backend Lambda

   ======================================================================

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ADD: /api/scheduler/run endpoint
   - MVP: returns runSchedulerDemo output
   - PREP: future integration with ax_scheduler_run Lambda

   ====================================================================== */

import { NextResponse } from "next/server";
import { runSchedulerDemo } from "@/components/scheduler/demo/runSchedulerDemo";

type SchedulerRunRequest = {
  tenant_id?: string;
  schedule_date?: string;
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as SchedulerRunRequest;

    const tenantId =
      typeof body.tenant_id === "string" ? body.tenant_id : "infinix";

    const scheduleDate =
      typeof body.schedule_date === "string" ? body.schedule_date : "";

    const demo = runSchedulerDemo("init");

    return NextResponse.json({
      ok: true,
      source: "demo",
      tenant_id: tenantId,
      schedule_date: scheduleDate,
      output_json: demo.outputs.output_json,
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