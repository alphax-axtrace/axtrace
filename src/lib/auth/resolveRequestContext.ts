/* ======================================================================
   src/lib/auth/resolveRequestContext.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-20
   FIX: shared portal host should not force microsoft login when no tenant
   context exists

   Problem
   -------
   For generic hosts like:
     - staging-app.axtrace.ai
     - app.axtrace.ai

   host policy may resolve:
     - sharedPortal = true
     - authProvider = "microsoft"

   But local password login does not need a tenant up front because tenantId
   is retrieved from the user profile in DynamoDB after email lookup.

   When downstream login code reused this resolved authProvider directly,
   generic shared hosts incorrectly behaved as Microsoft-only / tenant-bound
   login contexts and blocked local login.

   Solution
   --------
   This resolver now adds additive fields:
   - effectiveAuthProvider
   - allowLocalPasswordLogin
   - loginTenantRequired

   And for shared portals with no tenant context:
   - effectiveAuthProvider becomes "local"
   - allowLocalPasswordLogin = true
   - loginTenantRequired = false

   Existing authProvider field is preserved for backward compatibility, but
   callers handling login should prefer effectiveAuthProvider.

   ----------------------------------------------------------------------

   2026-03-16
   FIX: await async host policy resolution correctly

   Problem
   -------
   `resolveHostPolicy()` is async and returns `Promise<HostPolicy>`.
   During staging gateway-auth migration, callers that accessed fields like
   `useGatewayAuth` without awaiting the resolver caused TypeScript errors.

   Solution
   --------
   This resolver now:
   - awaits `resolveHostPolicy(host)`
   - exposes additive gateway-auth fields in the resolved request context
   - preserves the original return fields to avoid breaking existing callers

   ----------------------------------------------------------------------

   2026-03-16
   ADD: gateway-auth aware resolved request context

   Added optional / additive fields:
   - useGatewayAuth
   - loginEnabled
   - loginPath

   ----------------------------------------------------------------------

   2026-03-17
   FIX: support dev_host simulation regardless of NODE_ENV

   Problem
   -------
   Local simulation URLs such as:

       /?dev_host=staging-alphaxtec.axtrace.ai

   should resolve host policy from `dev_host`, not from the actual browser
   host (`localhost`). Restricting dev_host handling to non-production
   environments caused incorrect host resolution in some local runs.

   Solution
   --------
   - always honor `dev_host` when present in the request URL
   - keep fallback to x-ax-host / x-forwarded-host / host headers
   - preserve tenant resolution precedence

   Result
   ------
   Example:
       dev_host=staging-alphaxtec.axtrace.ai
       -> hostTenantId = alphaxtec
       -> requireLogin = true
       -> authProvider = microsoft

   ----------------------------------------------------------------------

   2026-03-17
   FIX: support App Router page searchParams without requiring Request

   Problem
   -------
   In Next.js App Router server pages/components, `resolveRequestContext()`
   may be called without a `Request` object. In that case, reading dev_host
   only from `req.url` causes it to be lost entirely, even when present in
   the page URL.

   Solution
   --------
   - accept `searchParams` as additive input
   - resolve dev_host and tenant from:
       explicit searchParams -> request URL -> headers fallback
   - preserve existing return shape and caller compatibility

   ----------------------------------------------------------------------

   2026-03-20
   DEV: support AUTH_BYPASS_ENABLED for local development
   - preserves real host / env / tenant resolution
   - forces request context into authenticated mode
   - disables login requirement only in non-production when enabled

   2026-03-21
   - ✅ gateway-auth support
   - ✅ dev_host simulation
   - ✅ searchParams support
   - ✅ AUTH_BYPASS (dev)
   - ✅ shared portal login fix (effectiveAuthProvider)
   - ✅ additive-only (no breaking change)

   2026-04-01
   - FIX: use existing ui tenant hint/header in resolved tenant precedence
   - FIX: prevent shared session tenant from overriding explicit UI tenant
   - FIX: prefer plain localhost demo only when no simulation context exists
   - ADD: read middleware-persisted dev simulation cookies for SSR reliability
   - KEEP: layout contract unchanged
   - KEEP: resolver signature unchanged
   ====================================================================== */
import "server-only";
import { headers, cookies } from "next/headers";
import { getSessionUser, type SessionUser } from "./getSessionUser";
import { resolveHostPolicy } from "./resolveHostPolicy";
import type { AuthProvider } from "./tenantAuthProviders";

export type ResolvedRequestContext = {
  host: string;
  env: "staging" | "prod";
  hostTenantId: string | null;
  uiTenantHint: string | null;
  resolvedTenantId: string | null;
  sharedPortal: boolean;
  requireLogin: boolean;
  authProvider: AuthProvider;
  sessionUser: SessionUser | null;
  useGatewayAuth: boolean;
  loginEnabled: boolean;
  loginPath: string;

  effectiveAuthProvider: AuthProvider;
  allowLocalPasswordLogin: boolean;
  loginTenantRequired: boolean;
};

export type ResolveRequestContextInput = {
  req?: Request;
  searchParams?:
    | Record<string, string | string[] | undefined>
    | URLSearchParams
    | null;
};

const AUTH_BYPASS_ENABLED =
  process.env.NODE_ENV !== "production" &&
  process.env.AUTH_BYPASS_ENABLED === "true";

function normalizeHost(host: string): string {
  const s = String(host || "").toLowerCase().trim();
  return s
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .split("?")[0]
    .split("#")[0]
    .split(":")[0];
}

function normalizeTenant(value?: string | null): string | null {
  const normalized = String(value || "").trim().toLowerCase();
  return normalized || null;
}

function normalizeLoginPath(path?: string): string {
  const value = String(path || "").trim();
  if (!value) return "/login";
  return value.startsWith("/") ? value : `/${value}`;
}

function getSearchParamValue(
  searchParams:
    | Record<string, string | string[] | undefined>
    | URLSearchParams
    | null
    | undefined,
  key: string
): string | null {
  if (!searchParams) return null;

  if (searchParams instanceof URLSearchParams) {
    return searchParams.get(key);
  }

  const raw = searchParams[key];

  if (Array.isArray(raw)) {
    return raw[0] ?? null;
  }

  return raw ?? null;
}

function buildDevBypassSessionUser(
  resolvedTenantId: string | null
): SessionUser {
  return {
    userId: process.env.AUTH_BYPASS_USER_ID?.trim() || "dev-bypass-user",
    email:
      process.env.AUTH_BYPASS_USER_EMAIL?.trim() ||
      "dev-bypass@local.axtrace.ai",
    tenantId: resolvedTenantId ?? "",
    role: process.env.AUTH_BYPASS_USER_ROLE?.trim() || "admin",
    status: "active",
    provider: "local",
  };
}

export async function resolveRequestContext(
  input?: Request | ResolveRequestContextInput
): Promise<ResolvedRequestContext> {
  const h = await headers();
  const cookieStore = await cookies();

  const req =
    input instanceof Request
      ? input
      : input && "req" in input
      ? input.req
      : undefined;

  const explicitSearchParams =
    input && !(input instanceof Request) && "searchParams" in input
      ? input.searchParams
      : undefined;

  const url = req ? new URL(req.url) : null;
  const urlSearchParams = url?.searchParams ?? null;

  const explicitDevHost =
    normalizeHost(
      getSearchParamValue(explicitSearchParams, "dev_host") ||
        getSearchParamValue(urlSearchParams, "dev_host") ||
        ""
    ) || "";

  const axHost = normalizeHost(h.get("x-ax-host") || "");
  const forwardedHost = normalizeHost(h.get("x-forwarded-host") || "");
  const headerHost = normalizeHost(h.get("host") || "");

  const requestedHost = axHost || forwardedHost || headerHost || "localhost";

  const LOCAL_MACHINE_IP =
    process.env.NEXT_PUBLIC_AX_LOCAL_MACHINE_IP?.trim().toLowerCase() || "";

  const effectiveRequestedHost =
    LOCAL_MACHINE_IP && requestedHost === LOCAL_MACHINE_IP
      ? "demo.axtrace.ai"
      : requestedHost;

  const isRequestedPlainLocalhost =
    requestedHost === "localhost" ||
    requestedHost === "127.0.0.1" ||
    requestedHost === "0.0.0.0";

  const cookieDevHost =
    isRequestedPlainLocalhost && !explicitDevHost
      ? ""
      : normalizeHost(cookieStore.get("ax_dev_host")?.value || "");

  const cookieDevTenant =
    isRequestedPlainLocalhost && !explicitDevHost
      ? null
      : normalizeTenant(cookieStore.get("ax_dev_tenant")?.value || null);

  const devHost = explicitDevHost || cookieDevHost || "";

  const explicitQueryTenantId = normalizeTenant(
    getSearchParamValue(explicitSearchParams, "tenant") ||
      getSearchParamValue(explicitSearchParams, "tenantId") ||
      getSearchParamValue(urlSearchParams, "tenant") ||
      getSearchParamValue(urlSearchParams, "tenantId")
  );

const shouldUseCookieDevTenant =
  Boolean(cookieDevTenant) &&
  Boolean(cookieDevHost) &&
  !explicitQueryTenantId &&
  !explicitDevHost;

const queryTenantId = shouldUseCookieDevTenant
  ? cookieDevTenant
  : explicitQueryTenantId;

  const hostTenantHeader = normalizeTenant(h.get("x-ax-tenant"));
  const uiTenantHint = hostTenantHeader;

  const hostPolicy = await resolveHostPolicy(effectiveRequestedHost, {
    devHost: devHost || null,
  });

  const realSessionUser = await getSessionUser();

  const hostTenantId = normalizeTenant(hostPolicy.tenantId);
  const sessionTenantId = normalizeTenant(realSessionUser?.tenantId);

  const isPlainLocalhost = isRequestedPlainLocalhost && !explicitDevHost;

  const hasExplicitSimulationContext =
    Boolean(uiTenantHint) ||
    Boolean(explicitQueryTenantId) ||
    Boolean(explicitDevHost);

  let resolvedTenantId: string | null = null;

  /**
   * PRECEDENCE
   * 1. host tenant
   * 2. explicit ui tenant hint/header
   * 3. explicit query tenant (includes cookieDevTenant fallback)
   * 4. plain localhost with NO simulation context -> demo
   * 5. shared portal session tenant
   * 6. null
   */
  if (hostTenantId) {
    resolvedTenantId = hostTenantId;
  } else if (uiTenantHint) {
    resolvedTenantId = uiTenantHint;
  } else if (queryTenantId) {
    resolvedTenantId = queryTenantId;
  } else if (isPlainLocalhost && !hasExplicitSimulationContext) {
    resolvedTenantId = "demo";
  } else if (hostPolicy.sharedPortal && sessionTenantId) {
    resolvedTenantId = sessionTenantId;
  } else {
    resolvedTenantId = null;
  }

const rawSessionUser = AUTH_BYPASS_ENABLED
  ? buildDevBypassSessionUser(resolvedTenantId)
  : realSessionUser;

const rawSessionTenantId = normalizeTenant(rawSessionUser?.tenantId);

const isSessionTenantMismatch =
  Boolean(rawSessionTenantId) &&
  Boolean(resolvedTenantId) &&
  rawSessionTenantId !== resolvedTenantId;

const isPublicDemoContext =
  resolvedTenantId === "demo" &&
  hostPolicy.requireLogin === false;

const hasExplicitTenantContext =
  Boolean(explicitQueryTenantId) ||
  Boolean(hostTenantId) ||
  Boolean(uiTenantHint);

const shouldInvalidateSession =
  isSessionTenantMismatch &&
  (
    isPublicDemoContext ||
    hasExplicitTenantContext ||
    !hostPolicy.sharedPortal
  );

const sessionUser = shouldInvalidateSession ? null : rawSessionUser;

  const isGenericSharedPortalWithoutTenant =
    hostPolicy.sharedPortal === true &&
    !hostTenantId &&
    !sessionTenantId &&
    !queryTenantId &&
    !uiTenantHint;

  const effectiveAuthProvider: AuthProvider = AUTH_BYPASS_ENABLED
    ? "none"
    : isGenericSharedPortalWithoutTenant
    ? "local"
    : hostPolicy.authProvider;

  const allowLocalPasswordLogin =
    AUTH_BYPASS_ENABLED ||
    isGenericSharedPortalWithoutTenant ||
    effectiveAuthProvider === "local";

  const loginTenantRequired =
    AUTH_BYPASS_ENABLED ? false : !allowLocalPasswordLogin;

  const context: ResolvedRequestContext = {
    host: hostPolicy.host,
    env: hostPolicy.env,
    hostTenantId,
    uiTenantHint,
    resolvedTenantId,
    sharedPortal: hostPolicy.sharedPortal,
    requireLogin: AUTH_BYPASS_ENABLED ? false : hostPolicy.requireLogin,
    authProvider: AUTH_BYPASS_ENABLED ? "none" : hostPolicy.authProvider,
    sessionUser,
    useGatewayAuth: AUTH_BYPASS_ENABLED
      ? false
      : hostPolicy.useGatewayAuth === true,
    loginEnabled: AUTH_BYPASS_ENABLED
      ? false
      : typeof hostPolicy.loginEnabled === "boolean"
      ? hostPolicy.loginEnabled
      : hostPolicy.requireLogin,
    loginPath: normalizeLoginPath(hostPolicy.loginPath),

    effectiveAuthProvider,
    allowLocalPasswordLogin,
    loginTenantRequired,
  };

  console.log("[resolveRequestContext] resolving", {
    requestedHost,
    devHost: devHost || null,
    cookieDevHost: cookieDevHost || null,
    cookieDevTenant: cookieDevTenant || null,
    effectiveHost: hostPolicy.host,
    headerHost: headerHost || null,
    forwardedHost: forwardedHost || null,
    axHost: axHost || null,
    queryTenantId,
    shouldUseCookieDevTenant,
    hostTenantHeader,
    authBypassEnabled: AUTH_BYPASS_ENABLED,
    isPlainLocalhost,
    hasExplicitSimulationContext,
  });

  console.log("[resolveRequestContext] resolved", {
    host: context.host,
    env: context.env,
    hostTenantId: context.hostTenantId,
    uiTenantHint: context.uiTenantHint,
    queryTenantId,
    sessionTenantId,
    rawSessionTenantId,
    isSessionTenantMismatch,
    isPublicDemoContext,
    shouldInvalidateSession,
    resolvedTenantId: context.resolvedTenantId,
    sharedPortal: context.sharedPortal,
    requireLogin: context.requireLogin,
    authProvider: context.authProvider,
    effectiveAuthProvider: context.effectiveAuthProvider,
    allowLocalPasswordLogin: context.allowLocalPasswordLogin,
    loginTenantRequired: context.loginTenantRequired,
    useGatewayAuth: context.useGatewayAuth,
    loginEnabled: context.loginEnabled,
    loginPath: context.loginPath,
    hasSessionUser: Boolean(context.sessionUser),
    sessionEmail: context.sessionUser?.email ?? null,
    authBypassEnabled: AUTH_BYPASS_ENABLED,
    isGenericSharedPortalWithoutTenant,
  });

  return context;
}