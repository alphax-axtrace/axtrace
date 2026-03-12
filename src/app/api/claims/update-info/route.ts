// src/app/api/claims/update-info/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { updateClaimInfo } from "@/lib/claims/updateClaimInfo";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const id = String(body?.id ?? "").trim();
    if (!id) {
      return NextResponse.json(
        {
          ok: false,
          id: "",
          reason: "id is required",
        },
        { status: 400 }
      );
    }

    const result = await updateClaimInfo(body);

    return NextResponse.json(result);
  } catch (e: unknown) {
    const message =
      e instanceof Error ? e.message : "Failed to update claim info";

    return NextResponse.json(
      {
        ok: false,
        id: "",
        reason: message,
      },
      { status: 500 }
    );
  }
}