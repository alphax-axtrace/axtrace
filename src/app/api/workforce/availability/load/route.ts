import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

type CruResult = {
  ok?: boolean;
  status?: number;
  entries?: unknown;
  error?: unknown;
  [key: string]: unknown;
};

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim();

  if (!token) {
    return NextResponse.json(
      {
        ok: false,
        error: "token is required",
      },
      { status: 400 },
    );
  }

  try {
    console.log("[availability/load] incoming", {
      hasToken: Boolean(token),
    });

    const result = (await runAxCruAction({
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
    })) as CruResult;

    console.log("[availability/load] result", result);

    return NextResponse.json(result, {
      status: result.ok === false ? result.status ?? 500 : 200,
    });
  } catch (error) {
    console.error("[availability/load] error", error);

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