import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

type AvailabilityEntry = {
  date: string;
  availability_mode:
    | "ALL_DAY"
    | "AFTER"
    | "BEFORE"
    | "BETWEEN";
  start_time?: string;
  end_time?: string;
  note?: string;
};

type SaveBody = {
  token: string;
  entries: AvailabilityEntry[];
};

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as SaveBody;

    if (!body.token?.trim()) {
      return NextResponse.json(
        {
          ok: false,
          error: "token is required",
        },
        { status: 400 },
      );
    }

    const result = await runAxCruAction({
      tenant: "infinix",
      actor: "worker_magic_link",
      body: {
        agent: "scheduler",
        entity: "workforce_availability",
        action:
          "upsert",
        payload: {
          input: {
            token: body.token,
            entries: body.entries ?? [],
          },
        },
      },
    });

    return NextResponse.json(result, {
      status: result.ok
        ? 200
        : result.status ?? 500,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to save availability",
      },
      { status: 500 },
    );
  }
}