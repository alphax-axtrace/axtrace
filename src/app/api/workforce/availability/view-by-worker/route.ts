import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

type CruResult = {
  ok?: boolean;
  status?: number;
  item?: unknown;
  data?: unknown;
  error?: unknown;
  [key: string]: unknown;
};

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const tenantId = request.nextUrl.searchParams.get("tenant_id")?.trim();
  const workerId = request.nextUrl.searchParams.get("worker_id")?.trim();
  const weekStart = request.nextUrl.searchParams.get("week_start")?.trim();

  if (!tenantId || !workerId || !weekStart) {
    return NextResponse.json(
      {
        ok: false,
        error: "tenant_id, worker_id, and week_start are required",
      },
      { status: 400 },
    );
  }

  try {
    const result = (await runAxCruAction({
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
    })) as CruResult;

    return NextResponse.json(result, {
      status: result.ok === false ? result.status ?? 500 : 200,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load worker availability",
      },
      { status: 500 },
    );
  }
}