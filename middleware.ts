/* ======================================================================
   middleware.ts
   --------------------------------------------------------------
   PURPOSE
   ----------------------------------------------------------------------
   Resolve tenant context at the edge and expose it consistently to:
   - server components
   - api routes (via forwarded request headers)
   - client (via response headers for debugging only)

   This middleware:
   1) normalizes hostname (prefers x-forwarded-host behind CDN/proxy)
   2) resolves env (prod|staging) + tenant
      - vanity domains: <tenant>.axtrace.ai / staging-<tenant>.axtrace.ai
      - entry portal: app.axtrace.ai / staging-app.axtrace.ai
        -> tenant comes from ?tenant=<slug> (optional)
   3) validates tenant against an allowlist (ALLOWED_TENANTS env var)
   4) sets context headers:
        x-ax-tenant
        x-ax-env
        x-ax-host

   IMPORTANT
   ----------------------------------------------------------------------
   - Entry portal host DOES NOT imply a tenant.
     It is designed to serve many tenants and requires either:
       • ?tenant=<slug> (MVP)
       • or a tenant chooser UI (future)
   - Vanity domains DO imply a tenant.

   LOCAL DEV
   ----------------------------------------------------------------------
   To test host-based tenants locally:
   - Add hosts entries mapping desired domains to 127.0.0.1
   - Use http://staging-app.axtrace.ai:3000/?tenant=infinix
   - Use http://staging-alphaxtec.axtrace.ai:3000/ (vanity host)

   ======================================================================

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-04
   - ✅ Strict typing: removed implicit anys and strengthened helpers
   - ✅ Safer host normalization: handles missing headers and ports
   - ✅ Enterprise staging vanity domains:
        staging-<tenant>.axtrace.ai → tenant=<tenant> (not "staging-<tenant>")
   - ✅ Debug headers renamed to x-ax-tenant / x-ax-host (consistent)

   2026-03-04 (Tenant selection MVP)
   - ✅ Added env resolution: x-ax-env = "prod" | "staging"
   - ✅ Entry portal tenant selection:
        app.axtrace.ai / staging-app.axtrace.ai
        -> tenant from query param ?tenant=<slug> (optional)
        -> if missing, tenant remains null (not pinned)
   - ✅ Injected request headers via NextResponse.next({ request: { headers } })
        so /api/* routes can read x-ax-tenant / x-ax-env immediately
   - ✅ Response headers also set for debugging (safe)
   ====================================================================== */

import { NextRequest, NextResponse } from "next/server";

/* =========================================================
   Types
   ========================================================= */

type AxEnv = "prod" | "staging";

type TenantContext = {
  tenant: string | null;
  env: AxEnv;
};

/* =========================================================
   Helpers
   ========================================================= */

/**
 * Normalize host for edge routing:
 * - prefer x-forwarded-host when behind CDN/proxy
 * - fallback to host header
 * - lowercase
 * - strip port if present
 */
function normalizeHost(req: NextRequest): string {
  const xfHost = req.headers.get("x-forwarded-host");
  const host = (xfHost || req.headers.get("host") || "").toLowerCase().trim();
  return host.split(":")[0]; // strip port
}

const RESERVED_SLUGS: readonly string[] = ["www", "admin", "api", "docs", "status"] as const;

function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.includes(slug as (typeof RESERVED_SLUGS)[number]);
}

/**
 * Infer env from hostname.
 * - staging-* prefix => staging
 * - otherwise => prod
 */
function inferEnvFromHost(hostname: string): AxEnv {
  return hostname.startsWith("staging-") ? "staging" : "prod";
}

/**
 * Extract tenant from hostname (vanity domains only).
 *
 * Supported patterns:
 * - <tenant>.axtrace.ai           -> <tenant>
 * - staging-<tenant>.axtrace.ai   -> <tenant>
 * - demo.axtrace.ai               -> demo
 * - staging-demo.axtrace.ai       -> demo
 *
 * Returns null if hostname is not a vanity tenant host.
 */
function tenantFromHost(hostname: string): string | null {
  // explicit demo domains
  if (hostname === "demo.axtrace.ai") return "demo";
  if (hostname === "staging-demo.axtrace.ai") return "demo";

  // enterprise vanity staging: staging-<tenant>.axtrace.ai -> <tenant>
  if (hostname.startsWith("staging-") && hostname.endsWith(".axtrace.ai")) {
    const firstLabel = hostname.split(".")[0]; // "staging-alphaxtec"
    const slug = firstLabel.replace("staging-", "").trim();
    return slug.length > 0 ? slug : null;
  }

  // normal tenant: <tenant>.axtrace.ai -> <tenant>
  if (hostname.endsWith(".axtrace.ai")) {
    const firstLabel = hostname.split(".")[0].trim();
    return firstLabel.length > 0 ? firstLabel : null;
  }

  return null;
}

/**
 * Entry portals are shared and do NOT imply a tenant.
 * Tenant must come from query param ?tenant=<slug>.
 */
function isEntryPortalHost(hostname: string): boolean {
  return (
    hostname === "app.axtrace.ai" ||
    hostname === "staging-app.axtrace.ai" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  );
}

/* =========================================================
   Allowlist
   ========================================================= */

/**
 * Comma-separated allowlist of tenants. Example:
 *   ALLOWED_TENANTS="demo,alphaxtec,armstrong,infinix"
 */
const allowedTenants: readonly string[] = (process.env.ALLOWED_TENANTS || "demo,alphaxtec")
  .split(",")
  .map((t) => t.trim().toLowerCase())
  .filter((t) => t.length > 0);

/**
 * Optional default tenant for entry portal if you want a safe fallback.
 * For TRUE multi-tenant entry portal, keep this empty and require ?tenant=.
 */
const DEFAULT_TENANT: string = (process.env.DEFAULT_TENANT || "").trim().toLowerCase();

function isAllowedTenant(slug: string): boolean {
  return allowedTenants.includes(slug.toLowerCase());
}

/* =========================================================
   Resolver
   ========================================================= */

function resolveContext(req: NextRequest): TenantContext {
  const hostname = normalizeHost(req);
  const env: AxEnv = inferEnvFromHost(hostname);

  // Entry portal: tenant comes from ?tenant=
  if (isEntryPortalHost(hostname)) {
    const qp = (req.nextUrl.searchParams.get("tenant") || "").trim().toLowerCase();
    if (qp) return { tenant: qp, env };

    // Optional fallback for MVP
    if (DEFAULT_TENANT) return { tenant: DEFAULT_TENANT, env };

    // No tenant selected yet (UI can show tenant picker)
    return { tenant: null, env };
  }

  // Vanity host: tenant comes from hostname
  const hostTenant = tenantFromHost(hostname);
  return { tenant: hostTenant, env };
}

/* =========================================================
   Middleware
   ========================================================= */

export function middleware(req: NextRequest): NextResponse {
  const hostname = normalizeHost(req);

  // ✅ Allow Amplify preview domains (e.g., main.<id>.amplifyapp.com)
  // These are not tenant domains; let the app run without tenant gating.
  if (hostname.endsWith(".amplifyapp.com")) {
    return NextResponse.next();
  }

  const ctx = resolveContext(req);

  // Guard reserved slugs from being treated as tenants
  if (ctx.tenant && isReservedSlug(ctx.tenant)) {
    return new NextResponse("Tenant not found", { status: 404 });
  }

  // Block unknown tenants ONLY when a tenant is present
  // (Entry portal with no tenant selected should still load)
  if (ctx.tenant && !isAllowedTenant(ctx.tenant)) {
    return new NextResponse("Tenant not found", { status: 404 });
  }

  /**
   * Inject headers into the forwarded request so:
   * - /api/run (and any server route) can read x-ax-tenant immediately
   */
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

  // Also set response headers for debugging (safe, no secrets)
  res.headers.set("x-ax-env", ctx.env);
  res.headers.set("x-ax-host", hostname);

  if (ctx.tenant) {
    res.headers.set("x-ax-tenant", ctx.tenant);
  } else {
    res.headers.delete("x-ax-tenant");
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};