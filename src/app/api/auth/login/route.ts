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

   ----------------------------------------------------------------------

   2026-03-20
   - ✅ SECURITY: disallow empty tenantId for simulated login
     - prevents shared portal session from being created with blank tenant scope
     - avoids ambiguous post-login authorization context

   2026-03-20
   - ✅ SECURITY: validate tenantId against lightweight allowlist
     - rejects unknown / blocked tenants before session issuance
     - aligns login route with middleware tenant guard

   2026-03-20
   - ✅ SECURITY: resolve effective host for logging and enforcement
     - supports local dev_host simulation in non-production
     - records the actual portal host used during login

   2026-03-20
   - ✅ SECURITY: require explicit env flag for simulated microsoft login
     - prevents accidental use of mock login in production
     - simulated login is now opt-in via ALLOW_SIMULATED_LOGIN=true

   2026-03-20
   - ✅ SECURITY: set secure cookie in production
     - prevents insecure session cookie behavior on HTTPS hosts

   ====================================================================== */

import { NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "ax_session";

type LoginRequestBody = {
  provider?: unknown;
  email?: unknown;
  tenantId?: unknown;
};

type AxEnv = "prod" | "staging";

type SessionPayload = {
  userId: string;
  email: string;
  tenantId: string;
  role: string;
  status: string;
};

function normalizeText(value: unknown): string {
  return String(value || "").trim().toLowerCase();
}

function normalizeHostValue(host: string): string {
  return (host || "").toLowerCase().trim().split(":")[0];
}

function inferEnvFromHost(hostname: string): AxEnv {
  return hostname.startsWith("staging-") ? "staging" : "prod";
}

function resolveEffectiveHost(req: Request): string {
  const url = new URL(req.url);
  const devHost = normalizeText(url.searchParams.get("dev_host"));

  if (process.env.NODE_ENV !== "production" && devHost) {
    return normalizeHostValue(devHost);
  }

  const forwardedHost = req.headers.get("x-forwarded-host") || "";
  const host = forwardedHost || req.headers.get("host") || "";
  return normalizeHostValue(host);
}

function isSharedPortalHost(host: string): boolean {
  return (
    host === "app.axtrace.ai" ||
    host === "staging-app.axtrace.ai" ||
    host === "localhost" ||
    host === "127.0.0.1"
  );
}

const allowedTenants: readonly string[] = (
  process.env.ALLOWED_TENANTS || "demo,alphaxtec,infinix"
)
  .split(",")
  .map((t) => t.trim().toLowerCase())
  .filter((t) => t.length > 0);

function isAllowedTenant(slug: string): boolean {
  return allowedTenants.includes(slug.toLowerCase());
}

function shouldAllowSimulatedLogin(env: AxEnv): boolean {
  const explicitFlag = normalizeText(process.env.ALLOW_SIMULATED_LOGIN);

  if (explicitFlag === "true") return true;
  if (explicitFlag === "false") return false;

  // Safe default:
  // allow in non-production local/dev usage only if NODE_ENV !== production.
  // block by default for deployed environments unless explicitly enabled.
  return process.env.NODE_ENV !== "production" && env !== "prod";
}

export async function POST(req: Request) {
  const body = (await req.json()) as LoginRequestBody;

  const provider = normalizeText(body?.provider);
  const email = normalizeText(body?.email);
  const tenantId = normalizeText(body?.tenantId);

  const portalHost = resolveEffectiveHost(req);
  const env = inferEnvFromHost(portalHost || "app.axtrace.ai");
  const sharedPortal = isSharedPortalHost(portalHost);
  const allowSimulatedLogin = shouldAllowSimulatedLogin(env);

  console.log("[auth/login] request", {
    env,
    portalHost,
    sharedPortal,
    provider,
    email,
    tenantId,
    allowSimulatedLogin,
  });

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

  /* =========================================================
     Microsoft login simulation
     ---------------------------------------------------------
     IMPORTANT:
     This route is only for simulated / lightweight login flow.
     Real Microsoft / Entra bootstrap must perform authoritative
     authz checks against user provisioning and portal scope.
  ========================================================= */

  if (provider === "microsoft") {
    if (!allowSimulatedLogin) {
      return NextResponse.json(
        {
          ok: false,
          reason:
            "Simulated microsoft login is disabled for this environment",
        },
        { status: 403 }
      );
    }

    /*
      SECURITY:
      Simulated login must never mint an empty-tenant session.
      Shared portal frontend should pass tenantId explicitly when using this route.
      If tenant is not yet known, use the real bootstrap flow instead of mock login.
    */
    if (!tenantId) {
      return NextResponse.json(
        {
          ok: false,
          reason: "Missing tenantId",
          detail:
            "Simulated login requires explicit tenantId. Use bootstrap flow if tenant must be resolved after auth.",
        },
        { status: 400 }
      );
    }

    if (!isAllowedTenant(tenantId)) {
      return NextResponse.json(
        {
          ok: false,
          reason: "Tenant not allowed",
          tenantId,
        },
        { status: 403 }
      );
    }

    const sessionPayload: SessionPayload = {
      userId: email,
      email,
      tenantId,
      role: "admin",
      status: "active",
    };

    const res = NextResponse.json({
      ok: true,
      env,
      portalHost,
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
      secure: process.env.NODE_ENV === "production",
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