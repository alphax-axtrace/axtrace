import { NextRequest, NextResponse } from "next/server";
import { runControlTowerAction } from "@/lib/controlTower/runControlTowerAction";
import type { ControlTowerRunInput } from "@/lib/controlTower/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ControlTowerRunInput;
    const result = await runControlTowerAction(body);

    return NextResponse.json(result, {
      status: result.ok ? 200 : 400,
    });
  } catch (error) {
    console.error("[control-tower/run] failed", error);

    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Control Tower request failed",
        stack:
          process.env.NODE_ENV !== "production" &&
          error instanceof Error
            ? error.stack
            : undefined,
      },
      { status: 500 }
    );
  }
}