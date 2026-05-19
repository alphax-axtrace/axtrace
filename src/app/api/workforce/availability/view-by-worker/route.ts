import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const tenantId = request.nextUrl.searchParams.get("tenant_id")?.trim();
  const workerId = request.nextUrl.searchParams.get("worker_id")?.trim();
  const weekStart = request.nextUrl.searchParams.get("week_start")?.trim();

  if (!tenantId || !workerId || !weekStart) {
    return NextResponse.json(
      {
        ok: false,
        error: "Missing tenant_id, worker_id, or week_start",
      },
      { status: 400 }
    );
  }

  try {
    const result = await runAxCruAction({
      tenant: tenantId,
      actor: "scheduler_mdm",
      body: {
        agent: "scheduler",
        entity: "workforce_availability",
        action: "view_by_worker",
        payload: {
          input: {
            tenant: tenantId,
            worker_id: workerId,
            week_start: weekStart,
          },
        },
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[view-by-worker] Failed", error);

    return NextResponse.json(
      {
        ok: false,
        error: "Failed to load workforce availability",
      },
      { status: 500 }
    );
  }
}