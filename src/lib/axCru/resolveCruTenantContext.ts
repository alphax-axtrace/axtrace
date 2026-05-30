/* ======================================================================
   src/lib/axCru/resolveCruTenantContext.ts
   ====================================================================== */

import { NextRequest } from "next/server";
import {
  resolveRequestContext,
  type ResolvedRequestContext,
} from "@/lib/auth/resolveRequestContext";

export type CruTenantSource =
  | "url_tenant"
  | "referer_tenant"
  | "request_context"
  | "cookie_dev_simulation"
  | "localhost_demo"
  | "cookie_ax_tenant"
  | "safe_fallback";

export type CruTenantContext = {
  tenant: string;
  source: CruTenantSource;
  requestContext: ResolvedRequestContext;
  debug: {
    host: string;
    queryTenant: string;
    queryDevHost: string;
    refererTenant: string;
    refererDevHost: string;
    refererUrl: string;
    contextTenant: string;
    cookieAxTenant: string;
    cookieDevTenant: string;
    cookieDevHost: string;
    hasActiveDevSimulation: boolean;
  };
};

function normalize(value?: string | null): string {
  return String(value || "").trim().toLowerCase();
}

function isLocalhost(hostname?: string | null): boolean {
  const host = normalize(hostname);
  return host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0";
}

function readTenantFromUrl(value?: string | null): string {
  const raw = String(value || "").trim();
  if (!raw) return "";

  try {
    const url = new URL(raw);
    return (
      normalize(url.searchParams.get("tenant")) ||
      normalize(url.searchParams.get("tenantId"))
    );
  } catch {
    return "";
  }
}

function readDevHostFromUrl(value?: string | null): string {
  const raw = String(value || "").trim();
  if (!raw) return "";

  try {
    const url = new URL(raw);
    return normalize(url.searchParams.get("dev_host"));
  } catch {
    return "";
  }
}

function readRefererContext(req: NextRequest): {
  tenant: string;
  devHost: string;
  refererUrl: string;
} {
  const refererUrl =
    req.headers.get("referer") ||
    req.headers.get("referrer") ||
    "";

  return {
    tenant: readTenantFromUrl(refererUrl),
    devHost: readDevHostFromUrl(refererUrl),
    refererUrl,
  };
}

export async function resolveCruTenantContext(
  req: NextRequest
): Promise<CruTenantContext> {
  const requestContext = await resolveRequestContext({ req });

  const host = normalize(req.nextUrl.hostname);

  const queryTenant =
    normalize(req.nextUrl.searchParams.get("tenant")) ||
    normalize(req.nextUrl.searchParams.get("tenantId"));

  const queryDevHost = normalize(req.nextUrl.searchParams.get("dev_host"));

  const referer = readRefererContext(req);

  const contextTenant = normalize(requestContext.resolvedTenantId);

  const cookieAxTenant = normalize(req.cookies.get("ax_tenant")?.value);
  const cookieDevTenant = normalize(req.cookies.get("ax_dev_tenant")?.value);
  const cookieDevHost = normalize(req.cookies.get("ax_dev_host")?.value);

  const hasActiveDevSimulation =
    Boolean(queryDevHost) || Boolean(referer.devHost);

  const debug = {
    host,
    queryTenant,
    queryDevHost,
    refererTenant: referer.tenant,
    refererDevHost: referer.devHost,
    refererUrl: referer.refererUrl,
    contextTenant,
    cookieAxTenant,
    cookieDevTenant,
    cookieDevHost,
    hasActiveDevSimulation,
  };

  /*
   * 1. Explicit API URL tenant wins.
   * Example:
   * /api/ax-cru/run?tenant=infinix&dev_host=staging-app.axtrace.ai
   */
  if (queryTenant) {
    return {
      tenant: queryTenant,
      source: "url_tenant",
      requestContext,
      debug,
    };
  }

  /*
   * 2. Same-origin page URL tenant wins for browser POSTs.
   * This preserves the CRU rule: frontend does not send tenant in payload.
   */
  if (referer.tenant) {
    return {
      tenant: referer.tenant,
      source: "referer_tenant",
      requestContext,
      debug,
    };
  }

  /*
   * 3. Dev simulation cookies are valid only when the current request
   * is actively in dev simulation mode via URL/referer dev_host.
   *
   * This prevents stale ax_dev_tenant / ax_dev_host cookies from making:
   *   localhost/?app=support_hub
   * resolve to an old simulated tenant.
   */
  if (
    process.env.NODE_ENV !== "production" &&
    isLocalhost(host) &&
    hasActiveDevSimulation &&
    cookieDevTenant &&
    cookieDevHost
  ) {
    return {
      tenant: cookieDevTenant,
      source: "cookie_dev_simulation",
      requestContext,
      debug,
    };
  }

  /*
   * 4. Canonical resolved request context.
   */
  if (contextTenant) {
    return {
      tenant: contextTenant,
      source: "request_context",
      requestContext,
      debug,
    };
  }

  /*
   * 5. Plain localhost defaults to demo.
   */
  if (isLocalhost(host)) {
    return {
      tenant: "demo",
      source: "localhost_demo",
      requestContext,
      debug,
    };
  }

  /*
   * 6. Legacy ax_tenant fallback.
   */
  if (cookieAxTenant) {
    return {
      tenant: cookieAxTenant,
      source: "cookie_ax_tenant",
      requestContext,
      debug,
    };
  }

  /*
   * 7. Safe fallback.
   */
  return {
    tenant: "app",
    source: "safe_fallback",
    requestContext,
    debug,
  };
}