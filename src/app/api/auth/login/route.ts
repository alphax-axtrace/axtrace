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

   ----------------------------------------------------------------------

   2026-03-17
   FIX: allow shared portal login without tenantId

   Problem
   -------
   Shared portal hosts such as:

       app.axtrace.ai
       staging-app.axtrace.ai

   do not always know the tenant before login.

   Requiring tenantId at login time caused valid shared-host users to fail with:

       "Missing tenantId"

   even though tenant can be resolved later by auth bootstrap from the user profile.

   Solution
   --------
   - tenantId is now optional at login time
   - session cookie may carry an empty tenantId temporarily
   - frontend / bootstrap flow will resolve tenant after authentication
   - tenant-bound hosts remain backward compatible because they still send tenantId

   Compatibility
   -------------
   - existing microsoft provider simulation remains unchanged
   - existing cookie name remains unchanged
   - existing frontend redirect handling remains unchanged
   - existing tenant-bound login continues to work

   ====================================================================== */

import { NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "ax_session";

type LoginRequestBody = {
  provider?: unknown;
  email?: unknown;
  tenantId?: unknown;
};

export async function POST(req: Request) {
  const body = (await req.json()) as LoginRequestBody;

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

  /*
    IMPORTANT:
    tenantId is now optional for shared portal login.

    Tenant may be resolved later by:
    1) host tenant
    2) auth bootstrap response
    3) query tenant fallback
  */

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
      tenantId,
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