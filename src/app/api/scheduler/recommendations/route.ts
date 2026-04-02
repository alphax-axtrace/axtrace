import { NextRequest, NextResponse } from "next/server";

const API_BASE =
  process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
  process.env.AXTRACE_API_BASE ||
  "";

export async function GET(request: NextRequest) {
  try {
    if (!API_BASE) {
      return NextResponse.json(
        {
          ok: false,
          items: [],
          reason: "Missing scheduler API base configuration",
        },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenant_id") ?? "";
    const workerId = searchParams.get("worker_id") ?? "";

    const upstreamUrl = new URL(`${API_BASE}/scheduler/recommendations`);
    upstreamUrl.searchParams.set("tenant_id", tenantId);
    upstreamUrl.searchParams.set("worker_id", workerId);

    const response = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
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
        items: [],
        reason:
          error instanceof Error ? error.message : "Recommendations failed",
      },
      { status: 500 }
    );
  }
}