import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

type AvailabilityMode =
  | "ALL_DAY"
  | "AFTER"
  | "BEFORE"
  | "BETWEEN"
  | "OFF"
  | "NEED_HELP";

type AvailabilityEntry = {
  date: string;
  availability_mode: AvailabilityMode;
  start_time?: string;
  end_time?: string;
  note?: string;
};

type SaveBody = {
  token?: string;
  entries?: AvailabilityEntry[];
};

type CruResult = {
  ok?: boolean;
  saved?: boolean;
  status?: number;
  error?: unknown;
  [key: string]: unknown;
};

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as SaveBody;

    const token = body.token?.trim();
    const entries = Array.isArray(body.entries)
      ? body.entries
      : [];

    console.log("[availability/save] incoming", {
      hasToken: Boolean(token),
      entriesCount: entries.length,
      modes: entries.map((entry) => entry.availability_mode),
    });

    console.log("[availability/save] gateway env", {
      AXTRACE_API_BASE: process.env.AXTRACE_API_BASE,
      NEXT_PUBLIC_AXTRACE_API_BASE:
        process.env.NEXT_PUBLIC_AXTRACE_API_BASE,
      AUTH_GATEWAY_BASE_URL:
        process.env.AUTH_GATEWAY_BASE_URL,
    });

    if (!token) {
      return NextResponse.json(
        {
          ok: false,
          saved: false,
          error: "token is required",
        },
        { status: 400 },
      );
    }

    const cruBody = {
      agent: "scheduler",
      entity: "workforce_availability",
      action: "upsert",
      payload: {
        input: {
          token,
          entries,
        },
      },
    };

    console.log(
      "[availability/save] outgoing cru body",
      JSON.stringify(cruBody, null, 2),
    );

    console.log("[availability/save] before cru");

    const result = (await runAxCruAction({
      tenant: "infinix",
      actor: "worker_magic_link",
      body: cruBody,
    })) as CruResult;

    console.log("[availability/save] after cru", result);

    return NextResponse.json(result, {
      status: result.ok ? 200 : result.status ?? 500,
    });
  } catch (error) {
    console.error("[availability/save] error", error);

    return NextResponse.json(
      {
        ok: false,
        saved: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to save availability",
      },
      { status: 500 },
    );
  }
}