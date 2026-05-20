import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

type CruResult = {
  ok?: boolean;
  status?: number;
  entries?: unknown;
  items?: unknown;
  error?: unknown;
  [key: string]: unknown;
};

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const tenantId =
    request.nextUrl.searchParams.get("tenant_id")?.trim() ||
    request.nextUrl.searchParams.get("tenant")?.trim();

  const weekStart =
    request.nextUrl.searchParams.get("week_start")?.trim() ||
    request.nextUrl.searchParams.get("week_start_date")?.trim();

  if (!tenantId || !weekStart) {
    return NextResponse.json(
      {
        ok: false,
        error: "Missing tenant_id or week_start",
      },
      { status: 400 },
    );
  }

  try {
    const result = (await runAxCruAction({
      tenant: tenantId,
      actor: "scheduler_runtime",
      body: {
        agent: "scheduler",
        entity: "workforce_availability",
        action: "list_by_week",
        payload: {
          input: {
            tenant: tenantId,
            tenant_id: tenantId,
            week_start: weekStart,
            week_start_date: weekStart,
          },
        },
      },
    })) as CruResult;

    return NextResponse.json(result, {
      status: result.ok === false ? result.status ?? 500 : 200,
    });
  } catch (error) {
    console.error("[availability/list] Failed", error);

    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to list workforce availability",
      },
      { status: 500 },
    );
  }
}