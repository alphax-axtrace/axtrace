/* =========================================================
   AxTrace lightweight middleware
   ---------------------------------------------------------
   Purpose:
   - Safe for Amplify / production
   - No DynamoDB call in middleware
   - No heavy auth logic in middleware
   - Only:
     * normalize effective host
     * infer env / tenant from host
     * decide public vs private host
     * redirect /login or /
     * forward x-ax-* headers

   CHANGELOG

   2026-03-09
   - ✅ FIX: allow /login even when session exists
     - avoids redirect loop for unprovisioned users
     - supports "Return to login" flow from access denied page

   2026-03-09
   - ✅ ADD: infinix to default ALLOWED_TENANTS fallback
     - supports local/shared portal testing with tenant=infinix
     - prevents "Tenant not found" for infinix when env var is not set

   2026-03-09
   - ✅ CONFIRMED: demo / staging-demo remain public
     - requireLogin = false
     - authProvider = none
     - middleware does not redirect demo to /login

   2026-03-09
   - ✅ FIX: allow shared portal hosts to stay on /login
     - staging-app.axtrace.ai and app.axtrace.ai can render login page
     - prevents /login from being auto-redirected back to /
     - fixes Logout flow so shared portal users return to login instead of root

   2026-03-09
   - ✅ KEEP: demo / staging-demo do not stay on /login
     - public demo host still redirects /login back to home
     - preserves anonymous demo entry behavior

   2026-03-20
   - ✅ FIX: shared portal hosts now require login
     - app.axtrace.ai and staging-app.axtrace.ai are authenticated entry portals
     - prevents anonymous access from being treated as valid production app usage

   2026-03-20
   - ✅ FIX: resolve tenant from query param first, then session cookie, then default tenant
     - supports shared portal URL pattern like ?tenant=infinix
     - avoids relying only on host for shared portal tenant selection

   2026-03-20
   - ✅ FIX: safely parse ax_session cookie JSON
     - supports URL-encoded cookie values
     - ignores malformed cookie payloads without crashing middleware

   2026-03-20
   - ✅ FIX: normalize blank tenant values from session cookie
     - tenantId: "" is treated as null
     - prevents empty tenant from masquerading as a valid tenant context

   2026-03-20
   - ✅ FIX: session presence check now uses parsed session validity
     - avoids Boolean(rawCookie) false positives

   2026-03-20
   - ✅ SECURITY: clear ax_session and redirect to /login when tenant is invalid or not allowed
     - prevents stale authenticated session from continuing after tenant denial
     - replaces plain-text tenant denial with fail-closed redirect

   2026-03-20
   - ✅ SECURITY: block shared portal root when tenant context is missing
     - app.axtrace.ai/ and staging-app.axtrace.ai/ now require resolvable tenant context
     - prevents ambiguous authenticated access on shared portal without tenant

   2026-03-20
   - ✅ DEV: support AUTH_BYPASS_ENABLED for local development only
     - skips login redirect in middleware
     - keeps x-ax-* header forwarding
     - preserves tenant resolution from query/session/default tenant

   2026-04-01
   - ✅ FIX: persist dev simulation cookies on redirects and pass-through responses
   - ✅ ADD: applyDevSimulationCookies helper
   - ✅ KEEP: existing lightweight host policy and auth flow unchanged
========================================================= */

import { NextRequest, NextResponse } from "next/server";
import { isEnabledLanguage } from "@/i18n/languages";

type AxEnv = "prod" | "staging";

type LightweightHostPolicy = {
  host: string;
  env: AxEnv;
  tenantId: string | null;
  sharedPortal: boolean;
  requireLogin: boolean;
  authProvider: "none" | "microsoft" | "cognito";
};

type TenantContext = {
  tenant: string | null;
  env: AxEnv;
};

type AxSession = {
  userId?: string;
  email?: string;
  tenantId?: string | null;
  role?: string;
  status?: string;
};

/* =========================================================
   Dev auth bypass
========================================================= */

const AUTH_BYPASS_ENABLED =
  process.env.NODE_ENV !== "production" &&
  process.env.AUTH_BYPASS_ENABLED === "true";

/* =========================================================
   Helpers
========================================================= */

function normalizeText(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return v.length > 0 ? v : null;
}

function normalizeHostValue(host: string): string {
  return (host || "").toLowerCase().trim().split(":")[0];
}

function normalizeHost(req: NextRequest): string {
  const devHost = req.nextUrl.searchParams.get("dev_host");

  if (process.env.NODE_ENV !== "production" && devHost) {
    return normalizeHostValue(devHost);
  }

  const forwardedHost = req.headers.get("x-forwarded-host");
  const host = forwardedHost || req.headers.get("host") || "";
  return normalizeHostValue(host);
}

function currentDevHost(req: NextRequest): string {
  if (process.env.NODE_ENV === "production") return "";
  return (req.nextUrl.searchParams.get("dev_host") || "").trim();
}

function withDevHost(req: NextRequest, url: URL): URL {
  const devHost = currentDevHost(req);
  if (devHost) {
    url.searchParams.set("dev_host", devHost);
  }
  return url;
}
function resolveRequestedLocale(req: NextRequest): string | null {
  const requestedLocale = req.nextUrl.searchParams.get("locale");

  return isEnabledLanguage(requestedLocale) ? requestedLocale : null;
}

function inferEnvFromHost(hostname: string): AxEnv {
  return hostname.startsWith("staging-") ? "staging" : "prod";
}

const RESERVED_SLUGS: readonly string[] = [
  "www",
  "admin",
  "api",
  "docs",
  "status",
] as const;

function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.includes(slug as (typeof RESERVED_SLUGS)[number]);
}

function tenantFromHost(hostname: string): string | null {
  if (hostname === "demo.axtrace.ai") return "demo";
  if (hostname === "staging-demo.axtrace.ai") return "demo";

  if (hostname.startsWith("staging-") && hostname.endsWith(".axtrace.ai")) {
    const firstLabel = hostname.split(".")[0] || "";
    const slug = firstLabel.replace("staging-", "").trim().toLowerCase();
    return slug || null;
  }

  if (hostname.endsWith(".axtrace.ai")) {
    const firstLabel = hostname.split(".")[0] || "";
    return firstLabel.trim().toLowerCase() || null;
  }

  return null;
}

function isEntryPortalHost(hostname: string): boolean {
  return (
    hostname === "app.axtrace.ai" ||
    hostname === "staging-app.axtrace.ai" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  );
}

function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname === "/api/ax-cru/run" ||
    pathname.startsWith("/a/") ||
    pathname.startsWith("/api/workforce/availability/") ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico")
  );
}

function parseAxSessionCookie(raw: string | undefined): AxSession | null {
  if (!raw) return null;

  const candidates = [raw];

  try {
    const decoded = decodeURIComponent(raw);
    if (decoded !== raw) {
      candidates.push(decoded);
    }
  } catch {
    // ignore decode failure
  }

  for (const value of candidates) {
    try {
      const parsed = JSON.parse(value) as AxSession;
      if (!parsed || typeof parsed !== "object") continue;

      return {
        userId:
          typeof parsed.userId === "string" ? parsed.userId.trim() : undefined,
        email:
          typeof parsed.email === "string" ? parsed.email.trim() : undefined,
        tenantId:
          typeof parsed.tenantId === "string"
            ? parsed.tenantId.trim().toLowerCase()
            : parsed.tenantId ?? null,
        role: typeof parsed.role === "string" ? parsed.role.trim() : undefined,
        status:
          typeof parsed.status === "string" ? parsed.status.trim() : undefined,
      };
    } catch {
      // try next candidate
    }
  }

  return null;
}

function applyDevSimulationCookies(
  req: NextRequest,
  res: NextResponse,
  tenant: string | null
): NextResponse {
  if (process.env.NODE_ENV === "production") {
    return res;
  }

  const devHost = req.nextUrl.searchParams.get("dev_host");

  if (!devHost) {
    return res;
  }

  res.cookies.set("ax_dev_host", normalizeHostValue(devHost), {
    path: "/",
    sameSite: "lax",
  });

  if (tenant) {
    res.cookies.set("ax_dev_tenant", tenant, {
      path: "/",
      sameSite: "lax",
    });
  } else {
    res.cookies.set("ax_dev_tenant", "", {
      path: "/",
      sameSite: "lax",
      maxAge: 0,
    });
  }
console.log("[middleware/dev-sim] set cookies", {
  devHost: req.nextUrl.searchParams.get("dev_host"),
  tenant,
  path: req.nextUrl.pathname,
});
  return res;
}

function clearSessionAndRedirect(
  req: NextRequest,
  target: URL,
  tenant: string | null
): NextResponse {
  const res = NextResponse.redirect(target);

  res.cookies.set("ax_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });

  return applyDevSimulationCookies(req, res, tenant);
}

/* =========================================================
   Allowlist (lightweight guard only)
========================================================= */

const allowedTenants: readonly string[] = (
  process.env.ALLOWED_TENANTS || "demo,alphaxtec,infinix,armstrong"
)
  .split(",")
  .map((t) => t.trim().toLowerCase())
  .filter((t) => t.length > 0);

const DEFAULT_TENANT: string = (process.env.DEFAULT_TENANT || "")
  .trim()
  .toLowerCase();

function isAllowedTenant(slug: string): boolean {
  return allowedTenants.includes(slug.toLowerCase());
}

/* =========================================================
   Lightweight host policy
========================================================= */

function resolveLightweightHostPolicy(hostname: string): LightweightHostPolicy {
  const host = normalizeHostValue(hostname);

  if (host === "alphaxtec.axtrace.ai") {
    return {
      host,
      env: "prod",
      tenantId: "alphaxtec",
      sharedPortal: false,
      requireLogin: true,
      authProvider: "microsoft",
    };
  }

  if (host === "staging-alphaxtec.axtrace.ai") {
    return {
      host,
      env: "staging",
      tenantId: "alphaxtec",
      sharedPortal: false,
      requireLogin: true,
      authProvider: "microsoft",
    };
  }

  if (host === "demo.axtrace.ai") {
    return {
      host,
      env: "prod",
      tenantId: "demo",
      sharedPortal: false,
      requireLogin: false,
      authProvider: "none",
    };
  }

  if (host === "staging-demo.axtrace.ai") {
    return {
      host,
      env: "staging",
      tenantId: "demo",
      sharedPortal: false,
      requireLogin: false,
      authProvider: "none",
    };
  }

  if (host === "app.axtrace.ai") {
    return {
      host,
      env: "prod",
      tenantId: null,
      sharedPortal: true,
      requireLogin: true,
      authProvider: "microsoft",
    };
  }

  if (host === "staging-app.axtrace.ai") {
    return {
      host,
      env: "staging",
      tenantId: null,
      sharedPortal: true,
      requireLogin: true,
      authProvider: "microsoft",
    };
  }

  if (host === "localhost" || host === "127.0.0.1") {
    return {
      host,
      env: "prod",
      tenantId: null,
      sharedPortal: true,
      requireLogin: true,
      authProvider: "none",
    };
  }

if (host.endsWith(".axtrace.ai") && !isEntryPortalHost(host)) {
  const tenantId = tenantFromHost(host);

  return {
    host,
    env: inferEnvFromHost(host),
    tenantId,
    sharedPortal: false,
    requireLogin: true,
    authProvider:
      tenantId === "armstrong"
        ? "cognito"
        : "microsoft",
  };
}

  return {
    host,
    env: inferEnvFromHost(host),
    tenantId: null,
    sharedPortal: true,
    requireLogin: false,
    authProvider: "none",
  };
}

/* =========================================================
   Resolver
========================================================= */

function resolveContext(
  req: NextRequest,
  session: AxSession | null
): TenantContext {
  const hostname = normalizeHost(req);
  const env: AxEnv = inferEnvFromHost(hostname);

  if (isEntryPortalHost(hostname)) {
    const queryTenant = normalizeText(req.nextUrl.searchParams.get("tenant"));
    const sessionTenant = normalizeText(session?.tenantId ?? null);

    const resolvedTenant =
      queryTenant || sessionTenant || DEFAULT_TENANT || null;

    return { tenant: resolvedTenant, env };
  }

  const hostTenant = tenantFromHost(hostname);
  return { tenant: hostTenant, env };
}

/* =========================================================
   Header helper
========================================================= */

function applyAxHeaders(
  req: NextRequest,
  ctx: TenantContext,
  hostname: string
): NextResponse {
  const requestHeaders = new Headers(req.headers);

  requestHeaders.set("x-ax-env", ctx.env);
  requestHeaders.set("x-ax-host", hostname);

  if (ctx.tenant) {
    requestHeaders.set("x-ax-tenant", ctx.tenant);
  } else {
    requestHeaders.delete("x-ax-tenant");
  }

  const res = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  res.headers.set("x-ax-env", ctx.env);
  res.headers.set("x-ax-host", hostname);

  if (ctx.tenant) {
    res.headers.set("x-ax-tenant", ctx.tenant);
  } else {
    res.headers.delete("x-ax-tenant");
  }

  return applyDevSimulationCookies(req, res, ctx.tenant);
}

/* =========================================================
   Middleware
========================================================= */
function redirectDemoRootIfMissingParams(
  req: NextRequest,
  hostname: string,
  ctx: TenantContext,
  pathname: string
): NextResponse | null {
  const isDemoHost =
    hostname === "demo.axtrace.ai" ||
    hostname === "staging-demo.axtrace.ai" ||
    ctx.tenant === "demo";

  if (!isDemoHost || pathname !== "/") {
    return null;
  }

  const hasTenant = req.nextUrl.searchParams.get("tenant");
  const hasApp = req.nextUrl.searchParams.get("app");
  const hasMode = req.nextUrl.searchParams.get("mode");
  const hasUi = req.nextUrl.searchParams.get("ui");

  if (hasTenant && hasApp && hasMode && hasUi) {
    return null;
  }

  const demoUrl = new URL(req.url);

  demoUrl.pathname = "/";
  demoUrl.searchParams.set("tenant", "demo");
  demoUrl.searchParams.set("app", "control_tower");
  demoUrl.searchParams.set("mode", "operational");
  demoUrl.searchParams.set("ui", "workspace");

  return applyDevSimulationCookies(
    req,
    NextResponse.redirect(demoUrl),
    "demo"
  );
}
export function middleware(req: NextRequest): NextResponse {
  const hostname = normalizeHost(req);

  if (hostname.endsWith(".amplifyapp.com")) {
    return NextResponse.next();
  }

  const rawSession = req.cookies.get("ax_session")?.value;
  const session = parseAxSessionCookie(rawSession);
  const ctx = resolveContext(req, session);
  const pathname = req.nextUrl.pathname;

  const demoRootRedirect = redirectDemoRootIfMissingParams(
    req,
    hostname,
    ctx,
    pathname
  );

  if (demoRootRedirect) {
    return demoRootRedirect;
  }

  if (AUTH_BYPASS_ENABLED) {
    console.warn("[middleware/light] AUTH_BYPASS_ENABLED=true", {
      host: hostname,
      pathname,
      tenant: ctx.tenant,
    });

    return applyAxHeaders(req, ctx, hostname);
  }

  const hasSession =
    Boolean(session?.email || session?.userId) &&
    normalizeText(session?.status ?? "active") !== "disabled";

  const hostPolicy = resolveLightweightHostPolicy(hostname);

  console.log("[middleware/light]", {
    host: hostname,
    pathname,
    tenant: ctx.tenant,
    requireLogin: hostPolicy.requireLogin,
    sharedPortal: hostPolicy.sharedPortal,
    hasSession,
    sessionTenantId: normalizeText(session?.tenantId ?? null),
  });

  if (ctx.tenant && isReservedSlug(ctx.tenant)) {
    const loginUrl = withDevHost(req, new URL("/login", req.url));
    loginUrl.searchParams.set("error", "invalid_tenant");
    loginUrl.searchParams.set("next", "/");
    return clearSessionAndRedirect(req, loginUrl, ctx.tenant);
  }

  if (ctx.tenant && !isAllowedTenant(ctx.tenant)) {
    const loginUrl = withDevHost(req, new URL("/login", req.url));
    loginUrl.searchParams.set("error", "tenant_not_allowed");
    loginUrl.searchParams.set("next", "/");
    return clearSessionAndRedirect(req, loginUrl, ctx.tenant);
  }

  if (isPublicPath(pathname)) {
    if (
      pathname === "/login" &&
      !hostPolicy.requireLogin &&
      !hostPolicy.sharedPortal
    ) {
      const homeUrl = withDevHost(req, new URL("/", req.url));

      if (hostPolicy.tenantId) {
        homeUrl.searchParams.set("tenant", hostPolicy.tenantId);

        if (hostPolicy.tenantId === "demo") {
          homeUrl.searchParams.set("app", "control_tower");
          homeUrl.searchParams.set("mode", "operational");
          homeUrl.searchParams.set("ui", "workspace");
        }
      }

      return applyDevSimulationCookies(
        req,
        NextResponse.redirect(homeUrl),
        ctx.tenant
      );
    }

    return applyAxHeaders(req, ctx, hostname);
  }

if (hostPolicy.requireLogin && !hasSession) {
  const loginUrl = withDevHost(req, new URL("/login", req.url));
  loginUrl.searchParams.set("next", pathname + req.nextUrl.search);

  const locale = resolveRequestedLocale(req);

  if (locale) {
    loginUrl.searchParams.set("locale", locale);
  }

  return applyDevSimulationCookies(
    req,
    NextResponse.redirect(loginUrl),
    ctx.tenant
  );
}

  if (hostPolicy.sharedPortal && pathname === "/" && !ctx.tenant) {
    const loginUrl = withDevHost(req, new URL("/login", req.url));
    loginUrl.searchParams.set("error", "tenant_required");
    loginUrl.searchParams.set("next", "/");
    return clearSessionAndRedirect(req, loginUrl, ctx.tenant);
  }

  return applyAxHeaders(req, ctx, hostname);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};