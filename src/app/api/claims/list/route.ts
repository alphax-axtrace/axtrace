export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { listClaims } from "@/lib/claims/listClaims";

export async function GET(req: Request) {
  try {
    const result = await listClaims(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to list claims";

    return NextResponse.json(
      {
        ok: false,
        items: [],
        nextToken: "",
        reason: message,
      },
      { status: 500 }
    );
  }
}