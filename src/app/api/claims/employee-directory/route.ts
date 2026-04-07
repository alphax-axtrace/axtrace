export const runtime = "nodejs";

import { NextResponse } from "next/server";
import {
  listEmployeeDirectory,
  upsertEmployeeDirectory,
} from "@/lib/claims/employeeDirectoryRepo";

export async function GET(req: Request) {
  try {
    const result = await listEmployeeDirectory(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to list employee directory";

    return NextResponse.json(
      {
        ok: false,
        items: [],
        reason: message,
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const result = await upsertEmployeeDirectory(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to upsert employee directory";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      },
      { status: 500 }
    );
  }
}