// src/app/api/claims/detail/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getClaimDetail } from "@/lib/claims/getClaimDetail";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          ok: false,
          data: null,
          message: "Missing claim id",
        },
        { status: 400 }
      );
    }

    const data = await getClaimDetail(id);

    return NextResponse.json({
      ok: true,
      data,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to get claim detail";
    return NextResponse.json(
      {
        ok: false,
        data: null,
        message,
      },
      { status: 500 }
    );
  }
}