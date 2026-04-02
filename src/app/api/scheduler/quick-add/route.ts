import { NextRequest, NextResponse } from "next/server";

const API_BASE =
  process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
  process.env.AXTRACE_API_BASE ||
  "";

export async function POST(request: NextRequest) {
  try {
    if (!API_BASE) {
      return NextResponse.json(
        {
          ok: false,
          reason: "Missing scheduler API base configuration",
        },
        { status: 500 }
      );
    }

    const body = (await request.json()) as unknown;

    const response = await fetch(`${API_BASE}/scheduler/quick-add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = (await response.json()) as unknown;

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        reason: error instanceof Error ? error.message : "Quick add failed",
      },
      { status: 500 }
    );
  }
}