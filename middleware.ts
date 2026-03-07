import { NextRequest, NextResponse } from "next/server";
import { resolveHostPolicy } from "@/lib/auth/resolveHostPolicy";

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

function normalizeHost(req: NextRequest): string {
  const devHost = req.nextUrl.searchParams.get("dev_host");

  // 仅本地开发允许用 ?dev_host=xxx 来模拟域名
  if (process.env.NODE_ENV !== "production" && devHost) {
    return devHost.toLowerCase().trim().split(":")[0];
  }

  const xfHost = req.headers.get("x-forwarded-host");
  const host = (xfHost || req.headers.get("host") || "").toLowerCase().trim();
  return host.split(":")[0];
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

const RESERVED_SLUGS: readonly string[] = ["www", "admin", "api", "docs", "status"] as const;

function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.includes(slug as (typeof RESERVED_SLUGS)[number]);
}

function inferEnvFromHost(hostname: string): AxEnv {
  return hostname.startsWith("staging-") ? "staging" : "prod";
}

function tenantFromHost(hostname: string): string | null {
  if (hostname === "demo.axtrace.ai") return "demo";
  if (hostname === "staging-demo.axtrace.ai") return "demo";

  if (hostname.startsWith("staging-") && hostname.endsWith(".axtrace.ai")) {
    const firstLabel = hostname.split(".")[0];
    const slug = firstLabel.replace("staging-", "").trim();
    return slug.length > 0 ? slug : null;
  }

  if (hostname.endsWith(".axtrace.ai")) {
    const firstLabel = hostname.split(".")[0].trim();
    return firstLabel.length > 0 ? firstLabel : null;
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
    pathname.startsWith("/api/auth/login") ||
    pathname.startsWith("/api/auth/logout") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico")
  );
}

/* =========================================================
   Allowlist
========================================================= */

const allowedTenants: readonly string[] = (process.env.ALLOWED_TENANTS || "demo,alphaxtec")
  .split(",")
  .map((t) => t.trim().toLowerCase())
  .filter((t) => t.length > 0);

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

  if (isEntryPortalHost(hostname)) {
    const qp = (req.nextUrl.searchParams.get("tenant") || "").trim().toLowerCase();
    if (qp) return { tenant: qp, env };

    if (DEFAULT_TENANT) return { tenant: DEFAULT_TENANT, env };

    return { tenant: null, env };
  }

  const hostTenant = tenantFromHost(hostname);
  return { tenant: hostTenant, env };
}

/* =========================================================
   Middleware
========================================================= */

export async function middleware(req: NextRequest): Promise<NextResponse> {
  const hostname = normalizeHost(req);

  if (hostname.endsWith(".amplifyapp.com")) {
    return NextResponse.next();
  }

  const ctx = resolveContext(req);
  const hostPolicy = await resolveHostPolicy(hostname);
  const pathname = req.nextUrl.pathname;
  const session = req.cookies.get("ax_session")?.value;

  console.log("[middleware]", {
    host: hostname,
    pathname,
    tenant: ctx.tenant,
    requireLogin: hostPolicy.requireLogin,
    hasSession: Boolean(session),
  });

  if (ctx.tenant && isReservedSlug(ctx.tenant)) {
    return new NextResponse("Tenant not found", { status: 404 });
  }

  if (ctx.tenant && !isAllowedTenant(ctx.tenant)) {
    return new NextResponse("Tenant not found", { status: 404 });
  }

  // ======================================================
  // Login enforcement
  // ======================================================

  // Public paths
  if (isPublicPath(pathname)) {
    // Public hosts should not stay on /login
    if (pathname === "/login" && !hostPolicy.requireLogin) {
      const homeUrl = withDevHost(req, new URL("/", req.url));
      return NextResponse.redirect(homeUrl);
    }

    // Already logged in -> no need to stay on /login
    if (pathname === "/login" && session) {
      const next = req.nextUrl.searchParams.get("next") || "/";
      const nextUrl = withDevHost(req, new URL(next, req.url));
      return NextResponse.redirect(nextUrl);
    }

    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-ax-env", ctx.env);
    requestHeaders.set("x-ax-host", hostname);

    if (ctx.tenant) requestHeaders.set("x-ax-tenant", ctx.tenant);
    else requestHeaders.delete("x-ax-tenant");

    const res = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

    res.headers.set("x-ax-env", ctx.env);
    res.headers.set("x-ax-host", hostname);
    if (ctx.tenant) res.headers.set("x-ax-tenant", ctx.tenant);
    else res.headers.delete("x-ax-tenant");

    return res;
  }

  // Private tenant host must login
  if (hostPolicy.requireLogin && !session) {
    const loginUrl = withDevHost(req, new URL("/login", req.url));
    loginUrl.searchParams.set("next", pathname + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  // ======================================================
  // Forward tenant/env headers
  // ======================================================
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

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};