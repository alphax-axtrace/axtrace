/* ======================================================================
   src/app/api/auth/login/route.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-20
   CHANGE: allow local password login on all private hosts by default

   Problem
   -------
   Microsoft Entra is not enabled yet, but local password login was only
   allowed on shared portal and staging hosts by default.

   This caused:
   - prod tenant hosts to reject local password login
   - inconsistent login behavior across hosts
   - mismatch with the current rollout goal of local-password-first auth

   Solution
   --------
   - keep env flag override support:
       ALLOW_LOCAL_PASSWORD_LOGIN=true  -> always allow
       ALLOW_LOCAL_PASSWORD_LOGIN=false -> always deny
   - otherwise default local password login to allowed on all hosts

   Result
   ------
   - app.axtrace.ai -> local login allowed
   - alphaxtec.axtrace.ai -> local login allowed
   - staging-app.axtrace.ai -> local login allowed
   - staging-alphaxtec.axtrace.ai -> local login allowed

   ----------------------------------------------------------------------

   2026-03-20
   FIX: allow shared portal local login without requested tenantId

   Problem
   -------
   On shared hosts such as:
   - staging-app.axtrace.ai
   - app.axtrace.ai

   local password login should resolve tenantId from the gateway/bootstrap
   user profile, not require tenantId from the incoming request.

   Previous logic incorrectly:
   - rejected missing tenantId before gateway bootstrap
   - always sent x-ax-login-tenant even when empty/generic
   - always enforced requestedTenantId === provisionedTenantId

   This blocked shared-host local login despite tenant being available in
   DynamoDB and returned from the gateway bootstrap response.

   Solution
   --------
   - allow provider="local" without requested tenantId
   - sanitize generic tenant values like "shared"
   - only send tenant headers/body when explicit real tenant is present
   - still enforce tenant mismatch when caller explicitly asserted tenant
   - keep microsoft flow behavior unchanged for tenant-aware requests

   ----------------------------------------------------------------------

   2026-03-09
   FIX: remove hardcoded tenantId default ("alphaxtec")

   2026-03-17
   FIX: allow shared portal login without tenantId

   2026-03-20
   - ✅ SECURITY: resolve effective host for logging and environment selection
   - ✅ SECURITY: simulated phase-1 login is localhost-only by default
   - ✅ SECURITY: login authorization is delegated to auth gateway bootstrap
   - ✅ SECURITY: session tenantId is always sourced from gateway response
   - ✅ FIX: support actual gateway bootstrap response shape
     - reads tenantId from sessionUser or userProfile
     - reads role/status from userProfile
   - ✅ SECURITY: secure cookie in production

   2026-03-20
   - ✅ ADD: support provider="local" for password fallback login
   - ✅ KEEP: gateway-first login architecture
   - ✅ REMOVE: direct DynamoDB access from Next.js app layer
   - ✅ REMOVE: local bcrypt verification from portal route
   - ✅ KEEP: session cookie contract remains ax_session
   - ✅ SAFETY: local and microsoft login both delegate authorization to auth gateway

   2026-04-01
   - ADD: persist dev simulation cookies on successful login response
   - KEEP: existing login validation and gateway bootstrap logic unchanged
   ====================================================================== */

import { NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "ax_session";

type LoginRequestBody = {
  provider?: unknown;
  email?: unknown;
  password?: unknown;
  tenantId?: unknown;
  tenant?: unknown;
  host?: unknown;
  env?: unknown;
};

type SessionPayload = {
  userId: string;
  email: string;
  tenantId: string;
  role: string;
  status: string;
  provider: "local" | "cognito" | "entra";
};

type GatewaySessionUser = {
  userId?: string;
  email?: string;
  tenantId?: string | null;
};

type GatewayUserProfile = {
  userId?: string;
  displayName?: string;
  email?: string;
  tenantId?: string | null;
  role?: string;
  status?: string;
};

type GatewayBootstrapResponse = {
  ok?: boolean;
  reason?: string;
  message?: string;
  tenantId?: string | null;
  role?: string;
  status?: string;
  user?: {
    userId?: string;
    email?: string;
    tenantId?: string | null;
    role?: string;
    status?: string;
  };
  sessionUser?: GatewaySessionUser;
  userProfile?: GatewayUserProfile;
};

function normalizeText(value: unknown): string {
  return String(value || "").trim().toLowerCase();
}

function normalizeOptionalText(value: unknown): string | null {
  const v = String(value || "").trim().toLowerCase();
  return v.length > 0 ? v : null;
}

function normalizeHostValue(host: string): string {
  return (host || "").toLowerCase().trim().split(":")[0];
}

function parseCookieHeader(cookieHeader: string): Record<string, string> {
  if (!cookieHeader.trim()) {
    return {};
  }

  return Object.fromEntries(
    cookieHeader
      .split(";")
      .map((chunk) => chunk.trim())
      .filter((chunk) => chunk.length > 0)
      .map((chunk) => {
        const [key, ...rest] = chunk.split("=");
        return [key, decodeURIComponent(rest.join("="))];
      })
  );
}

function isGenericTenantValue(value: string | null | undefined): boolean {
  const normalized = normalizeText(value || "");
  return (
    normalized === "" ||
    normalized === "shared" ||
    normalized === "public" ||
    normalized === "common" ||
    normalized === "default" ||
    normalized === "root"
  );
}

function resolveEffectiveHost(req: Request): string {
  const url = new URL(req.url);

  const devHost = normalizeText(url.searchParams.get("dev_host"));
  if (process.env.NODE_ENV !== "production" && devHost) {
    return normalizeHostValue(devHost);
  }

  const cookieHeader = req.headers.get("cookie") || "";
  const parsedCookies = parseCookieHeader(cookieHeader);
  const cookieDevHost = normalizeText(parsedCookies["ax_dev_host"] || "");
  if (process.env.NODE_ENV !== "production" && cookieDevHost) {
    return normalizeHostValue(cookieDevHost);
  }

  const forwardedHost = req.headers.get("x-forwarded-host") || "";
  const host = forwardedHost || req.headers.get("host") || url.host || "";
  return normalizeHostValue(host);
}

function inferEnvFromHost(hostname: string): "prod" | "staging" {
  return hostname.startsWith("staging-") ? "staging" : "prod";
}

function isTrueLocalRequest(req: Request): boolean {
  const url = new URL(req.url);
  const requestHost = normalizeHostValue(url.host);
  return requestHost === "localhost" || requestHost === "127.0.0.1";
}

function isSharedPortalHost(portalHost: string): boolean {
  return (
    portalHost === "localhost" ||
    portalHost === "127.0.0.1" ||
    portalHost === "app.axtrace.ai" ||
    portalHost === "staging-app.axtrace.ai"
  );
}

function shouldAllowSimulatedMicrosoftLogin(req: Request): boolean {
  const explicitFlag = normalizeText(process.env.ALLOW_SIMULATED_LOGIN);

  if (explicitFlag === "true") return true;
  if (explicitFlag === "false") return false;

  return process.env.NODE_ENV !== "production" && isTrueLocalRequest(req);
}

function shouldAllowLocalPasswordLogin(): boolean {
  const explicitFlag = normalizeText(process.env.ALLOW_LOCAL_PASSWORD_LOGIN);

  if (explicitFlag === "true") return true;
  if (explicitFlag === "false") return false;

  return true;
}

const allowedTenants: readonly string[] = (
  process.env.ALLOWED_TENANTS || "demo,alphaxtec,infinix,armstrong"
)
  .split(",")
  .map((t) => t.trim().toLowerCase())
  .filter((t) => t.length > 0);

function isAllowedTenant(slug: string): boolean {
  return allowedTenants.includes(slug.toLowerCase());
}

function sanitizeRequestedTenantId(args: {
  requestedTenantId: string | null;
  provider: string;
  portalHost: string;
}): string | null {
  const requestedTenantId = normalizeOptionalText(args.requestedTenantId);
  const provider = normalizeText(args.provider);
  const portalHost = normalizeHostValue(args.portalHost);

  if (!requestedTenantId) return null;

  if (isSharedPortalHost(portalHost) && provider === "local") {
    if (isGenericTenantValue(requestedTenantId)) {
      return null;
    }
  }

  if (isGenericTenantValue(requestedTenantId)) {
    return null;
  }

  return requestedTenantId;
}

function resolveGatewayBase(portalHost: string): string {
  const env = inferEnvFromHost(portalHost);

  if (env === "staging") {
    return (
      process.env.AUTH_GATEWAY_BASE_URL ||
      process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL ||
      "https://staging-api.axtrace.ai"
    ).replace(/\/+$/, "");
  }

  return (
    process.env.AUTH_GATEWAY_BASE_URL ||
    process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL ||
    "https://api.axtrace.ai"
  ).replace(/\/+$/, "");
}

function resolveGatewayBootstrapPath(): string {
  return (
    process.env.AUTH_GATEWAY_BOOTSTRAP_PATH || "/auth/login/bootstrap"
  ).trim();
}

async function callGatewayBootstrap(args: {
  gatewayBase: string;
  bootstrapPath: string;
  portalHost: string;
  provider: string;
  email: string;
  tenantId?: string | null;
  password?: string;
}): Promise<
  | { ok: true; data: GatewayBootstrapResponse }
  | { ok: false; status: number; reason: string; detail?: unknown }
> {
  const url = new URL(args.bootstrapPath, `${args.gatewayBase}/`);

  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-portal-host": args.portalHost,
    "x-ax-portal-host": args.portalHost,
    "x-user-email": args.email,
    "x-ax-login-email": args.email,
  };

  if (args.tenantId) {
    headers["x-ax-login-tenant"] = args.tenantId;
  }

  const payload: Record<string, unknown> = {
    provider: args.provider,
    email: args.email,
    password: args.password || "",
    portalHost: args.portalHost,
  };

  if (args.tenantId) {
    payload.tenantId = args.tenantId;
  }

  const res = await fetch(url.toString(), {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      reason: "Gateway bootstrap failed",
      detail: data,
    };
  }

  return {
    ok: true,
    data: (data || {}) as GatewayBootstrapResponse,
  };
}

function buildSessionResponse(
  sessionPayload: SessionPayload,
  portalHost: string,
  req: Request
) {
  const res = NextResponse.json({
    ok: true,
    portalHost,
    tenantId: sessionPayload.tenantId,
    user: {
      userId: sessionPayload.userId,
      email: sessionPayload.email,
      tenantId: sessionPayload.tenantId,
      role: sessionPayload.role.toUpperCase(),
      status: sessionPayload.status,
    },
  });

  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: JSON.stringify(sessionPayload),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  /**
   * ADDITIVE ONLY:
   * Persist dev simulation context so subsequent SSR/root i18n resolution
   * can reuse the same simulated host + tenant on localhost flows.
   */
if (process.env.NODE_ENV !== "production") {
  const requestUrl = new URL(req.url);
  const requestHost = normalizeHostValue(requestUrl.host);

  const isLocalRequest =
    requestHost === "localhost" || requestHost === "127.0.0.1";

  const normalizedPortalHost = normalizeHostValue(portalHost);

  const shouldPersistDevSimulation =
    isLocalRequest &&
    normalizedPortalHost !== "" &&
    normalizedPortalHost !== "localhost" &&
    normalizedPortalHost !== "127.0.0.1";

  if (shouldPersistDevSimulation) {
    res.cookies.set("ax_dev_host", normalizedPortalHost, {
      path: "/",
      sameSite: "lax",
      secure: false,
    });

    res.cookies.set("ax_dev_tenant", sessionPayload.tenantId, {
      path: "/",
      sameSite: "lax",
      secure: false,
    });

    console.log("[auth/login] persisted dev simulation", {
      requestHost,
      portalHost: normalizedPortalHost,
      tenantId: sessionPayload.tenantId,
    });
  }
}

  return res;
}

export async function POST(req: Request) {
  const body = (await req.json()) as LoginRequestBody;

  const provider = normalizeText(body?.provider);
  const email = normalizeText(body?.email);
  const password = String(body?.password || "");

  const rawRequestedTenantId = normalizeOptionalText(
    body?.tenantId ?? body?.tenant
  );

  const portalHost = resolveEffectiveHost(req);
  const allowSimulatedMicrosoftLogin = shouldAllowSimulatedMicrosoftLogin(req);
  const allowLocalPasswordLogin = shouldAllowLocalPasswordLogin();
  const gatewayBase = resolveGatewayBase(portalHost);
  const bootstrapPath = resolveGatewayBootstrapPath();

  const requestedTenantId = sanitizeRequestedTenantId({
    requestedTenantId: rawRequestedTenantId,
    provider,
    portalHost,
  });

  console.log("[auth/login] request", {
    portalHost,
    provider,
    email,
    rawRequestedTenantId,
    requestedTenantId,
    allowSimulatedMicrosoftLogin,
    allowLocalPasswordLogin,
    gatewayBase,
    bootstrapPath,
    isLocalRequest: isTrueLocalRequest(req),
    isSharedPortalHost: isSharedPortalHost(portalHost),
  });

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

  if (provider === "microsoft") {
    if (!allowSimulatedMicrosoftLogin) {
      return NextResponse.json(
        {
          ok: false,
          reason: "Simulated microsoft login is disabled for this host",
        },
        { status: 403 }
      );
    }

    if (!requestedTenantId) {
      return NextResponse.json(
        { ok: false, reason: "Missing tenantId" },
        { status: 400 }
      );
    }

    if (!isAllowedTenant(requestedTenantId)) {
      return NextResponse.json(
        {
          ok: false,
          reason: "Tenant not allowed",
          tenantId: requestedTenantId,
        },
        { status: 403 }
      );
    }
  } else if (provider === "local") {
    if (!allowLocalPasswordLogin) {
      return NextResponse.json(
        {
          ok: false,
          reason: "Local password login is disabled for this host",
        },
        { status: 403 }
      );
    }

    if (!password.trim()) {
      return NextResponse.json(
        {
          ok: false,
          reason: "Missing password",
        },
        { status: 400 }
      );
    }

    if (requestedTenantId && !isAllowedTenant(requestedTenantId)) {
      return NextResponse.json(
        {
          ok: false,
          reason: "Tenant not allowed",
          tenantId: requestedTenantId,
        },
        { status: 403 }
      );
    }
  } else {
    return NextResponse.json(
      { ok: false, reason: "Unsupported provider" },
      { status: 400 }
    );
  }

  const upstream = await callGatewayBootstrap({
    gatewayBase,
    bootstrapPath,
    portalHost,
    provider,
    email,
    password: provider === "local" ? password : undefined,
    tenantId: requestedTenantId,
  });

  if (!upstream.ok) {
    console.error("[auth/login] gateway bootstrap failed", {
      provider,
      email,
      rawRequestedTenantId,
      requestedTenantId,
      status: upstream.status,
      detail: upstream.detail,
    });

    return NextResponse.json(
      {
        ok: false,
        reason: upstream.reason,
        detail: upstream.detail,
      },
      { status: upstream.status }
    );
  }

  const data = upstream.data;
  const sessionUser = data.sessionUser || {};
  const userProfile = data.userProfile || {};
  const genericUser = data.user || {};

  const provisionedEmail = normalizeText(
    userProfile.email ||
      sessionUser.email ||
      genericUser.email ||
      genericUser.userId ||
      email
  );

  const provisionedTenantId = normalizeOptionalText(
    userProfile.tenantId ||
      sessionUser.tenantId ||
      genericUser.tenantId ||
      data.tenantId
  );

  const provisionedRole = normalizeText(
    userProfile.role || genericUser.role || data.role || "user"
  );

  const provisionedStatus = normalizeText(
    userProfile.status || genericUser.status || data.status || "inactive"
  );

  console.log("[auth/login] authz-check", {
    provider,
    email,
    rawRequestedTenantId,
    requestedTenantId,
    provisionedEmail,
    provisionedTenantId,
    provisionedRole,
    provisionedStatus,
    upstreamKeys: Object.keys(data || {}),
  });

  if (!provisionedTenantId) {
    return NextResponse.json(
      {
        ok: false,
        reason: "Provisioned tenant is missing for user",
      },
      { status: 403 }
    );
  }

  if (provisionedStatus !== "active") {
    return NextResponse.json(
      {
        ok: false,
        reason: "User is not active",
      },
      { status: 403 }
    );
  }

  if (requestedTenantId && requestedTenantId !== provisionedTenantId) {
    return NextResponse.json(
      {
        ok: false,
        reason: "Tenant mismatch",
        requestedTenantId,
        provisionedTenantId,
      },
      { status: 403 }
    );
  }

const sessionPayload: SessionPayload = {
  userId: provisionedEmail || email,
  email: provisionedEmail || email,
  tenantId: provisionedTenantId,
  role: provisionedRole || "user",
  status: provisionedStatus,
  provider: "local",
};

  return buildSessionResponse(sessionPayload, portalHost, req);
}