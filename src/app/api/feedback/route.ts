import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json();
  console.log("AXTRACE_FEEDBACK", body);
  return NextResponse.json({ ok: true });
}
