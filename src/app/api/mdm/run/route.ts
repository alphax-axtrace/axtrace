import { NextRequest, NextResponse } from "next/server";
import { runMdmAction } from "@/lib/mdm/runMdmAction";
import type { MdmRunInput } from "@/lib/mdm/mdmTypes";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as MdmRunInput;
    const result = await runMdmAction(body);

    return NextResponse.json(result, {
      status: result.ok ? 200 : 400,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "MDM request failed",
      },
      { status: 500 }
    );
  }
}