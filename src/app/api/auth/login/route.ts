/* ======================================================================
   src/app/api/auth/login/route.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-09
   FIX: remove hardcoded tenantId default ("alphaxtec")

   Problem
   -------
   Previous implementation defaulted tenantId to "alphaxtec".

   This caused incorrect session context when logging in via:

       staging-app.axtrace.ai?tenant=infinix

   The session would incorrectly bind to alphaxtec.

   Solution
   --------
   tenantId must now be explicitly provided by the client.
   If missing, request will be rejected.

   ----------------------------------------------------------------------

   IMPROVEMENT: stricter input validation
   - provider must exist
   - email must exist
   - tenantId must exist

   ----------------------------------------------------------------------

   Behavior
   --------
   On successful login:

       - Sets httpOnly cookie: ax_session
       - Returns user payload
       - No redirect (frontend handles navigation)

   ====================================================================== */
import { NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "ax_session";

export async function POST(req: Request) {
  const body = await req.json();

  const provider = String(body?.provider || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const tenantId = String(body?.tenantId || "").trim().toLowerCase();

  /* =========================================================
     Validation
  ========================================================= */

  if (!provider) {
    return NextResponse.json(
      { ok: false, reason: "Missing provider" },
      { status: 400 }
    );
  }

  if (!email) {
    return NextResponse.json(
      { ok: false, reason: "Missing email" },
      { status: 400 }
    );
  }

  if (!tenantId) {
    return NextResponse.json(
      { ok: false, reason: "Missing tenantId" },
      { status: 400 }
    );
  }

  /* =========================================================
     Microsoft login simulation
  ========================================================= */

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
      name: SESSION_COOKIE_NAME,
      value: JSON.stringify(sessionPayload),
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 60 * 60 * 8, // 8 hours
    });

    return res;
  }

  return NextResponse.json(
    { ok: false, reason: "Unsupported provider" },
    { status: 400 }
  );
}