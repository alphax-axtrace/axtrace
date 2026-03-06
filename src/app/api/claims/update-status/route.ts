// src/app/api/claims/update-status/route.ts

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { updateClaimStatus } from "@/lib/claims/updateClaimStatus";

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

    const action = String(body?.action ?? "").trim().toUpperCase();
    if (!["APPROVE", "REJECT", "PAID"].includes(action)) {
      return NextResponse.json(
        {
          ok: false,
          id,
          reason: "Invalid action",
        },
        { status: 400 }
      );
    }

    const result = await updateClaimStatus({
      id,
      action: action as "APPROVE" | "REJECT" | "PAID",
      reason:
        body?.reason === null || body?.reason === undefined
          ? null
          : String(body.reason),
    });

    return NextResponse.json(result);
  } catch (e: unknown) {
    const reason =
      e instanceof Error ? e.message : "Failed to update claim status";

    return NextResponse.json(
      {
        ok: false,
        id: "",
        reason,
      },
      { status: 500 }
    );
  }
}