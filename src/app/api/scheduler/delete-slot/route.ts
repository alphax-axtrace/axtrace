/* ======================================================================
   src/app/api/scheduler/delete-slot/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for Scheduler soft delete slot.

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - no direct DynamoDB access
   - no AWS SDK usage
   - all delete slot proxy logic lives in lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-05
   - ADD: thin delete slot scheduler route
   - KEEP: gateway-first design
   - KEEP: no direct DynamoDB reads in Next.js route
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { deleteSlotScheduler } from "@/lib/scheduler/deleteSlotScheduler";

export async function POST(req: Request) {
  try {
    const requestBody = await req.clone().json();

    console.log("[delete-slot/route][request]", requestBody);

    const result = await deleteSlotScheduler(req);

    console.log("[delete-slot/route][response]", {
      status: result.status,
      body: result.body,
    });

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Scheduler delete slot failed";

    console.log("[delete-slot/route][error]", {
      reason: message,
    });

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      },
      { status: 500 }
    );
  }
}