export const runtime = "nodejs";

import { NextResponse } from "next/server";
import {
  listEmployeeDirectory,
  upsertEmployeeDirectory,
} from "@/lib/claims/employeeDirectoryRepo";

export async function GET() {
  try {
    const items = await listEmployeeDirectory();

    return NextResponse.json({
      ok: true,
      items,
    });
  } catch (e: unknown) {
    console.error("employee-directory GET failed:", e);

    const reason =
      e instanceof Error ? e.message : "Failed to list employee directory";

    return NextResponse.json(
      {
        ok: false,
        items: [],
        reason,
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const phone = String(body?.phone ?? "").trim().toLowerCase();
    const employeeId = String(body?.employeeId ?? "").trim();
    const employeeName = String(body?.employeeName ?? "").trim();
    const active = typeof body?.active === "boolean" ? body.active : true;

    if (!phone) {
      return NextResponse.json(
        { ok: false, reason: "phone is required" },
        { status: 400 }
      );
    }

    if (!employeeId) {
      return NextResponse.json(
        { ok: false, reason: "employeeId is required" },
        { status: 400 }
      );
    }

    if (!employeeName) {
      return NextResponse.json(
        { ok: false, reason: "employeeName is required" },
        { status: 400 }
      );
    }

    const item = await upsertEmployeeDirectory({
      phone,
      employeeId,
      employeeName,
      active,
    });

    return NextResponse.json({
      ok: true,
      item,
    });
  } catch (e: unknown) {
    console.error("employee-directory POST failed:", e);

    const reason =
      e instanceof Error ? e.message : "Failed to upsert employee directory";

    return NextResponse.json(
      {
        ok: false,
        reason,
      },
      { status: 500 }
    );
  }
}