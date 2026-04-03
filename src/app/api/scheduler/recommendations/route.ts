/* ======================================================================
   src/app/api/scheduler/recommendations/route.ts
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