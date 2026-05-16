import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");

  if (!token?.trim()) {
    return NextResponse.json(
      {
        ok: false,
        error: "token is required",
      },
      { status: 400 },
    );
  }

  try {
    const result = await runAxCruAction({
      tenant: "infinix",
      actor: "worker_magic_link",
      body: {
        agent: "scheduler",
        entity: "workforce_availability",
        action: "view",
        payload: {
          input: {
            token,
          },
        },
      },
    });

    return NextResponse.json(result, {
      status: result.ok ? 200 : result.status ?? 500,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load availability",
      },
      { status: 500 },
    );
  }
}