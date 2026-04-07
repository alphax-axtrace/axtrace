export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getClaimDetail } from "@/lib/claims/getClaimDetail";

export async function GET(req: Request) {
  try {
    const result = await getClaimDetail(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to get claim detail";

    return NextResponse.json(
      {
        ok: false,
        data: null,
        reason: message,
      },
      { status: 500 }
    );
  }
}