import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json();

  const provider = String(body?.provider || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const tenantId = String(body?.tenantId || "alphaxtec").trim();

  if (!provider) {
    return NextResponse.json(
      { ok: false, reason: "Missing provider" },
      { status: 400 }
    );
  }

  if (provider === "microsoft") {
    const sessionPayload = {
      userId: email,
      email,
      tenantId,
      role: "admin",
      status: "active",
    };

    const res = NextResponse.json({
      ok: true,
      user: {
        userId: email,
        tenantId,
        role: "TENANT_ADMIN",
      },
    });

    res.cookies.set({
      name: "ax_session",
      value: JSON.stringify(sessionPayload),
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return res;
  }

  return NextResponse.json(
    { ok: false, reason: "Unsupported provider" },
    { status: 400 }
  );
}