// src/app/api/claims/list/route.ts

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { listClaims } from "@/lib/claims/listClaims";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const workspaceRaw = searchParams.get("workspace");
    const workspace = workspaceRaw ? workspaceRaw.trim() || undefined : undefined;

    const limitRaw = searchParams.get("limit");
    const limit =
      limitRaw && Number.isFinite(Number(limitRaw))
        ? Number(limitRaw)
        : undefined;

    const nextTokenRaw = searchParams.get("nextToken");
    const nextToken = nextTokenRaw ? nextTokenRaw.trim() || undefined : undefined;

    const result = await listClaims({
      workspace,
      limit,
      nextToken,
    });

    return NextResponse.json({
      ok: true,
      items: result.items,
      nextToken: result.nextToken,
    });
  } catch (e: unknown) {
    const reason =
      e instanceof Error ? e.message : "Failed to list claims";

    return NextResponse.json(
      {
        ok: false,
        items: [],
        nextToken: "",
        reason,
      },
      { status: 500 }
    );
  }
}