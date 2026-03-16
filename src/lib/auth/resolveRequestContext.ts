/* ======================================================================
   src/lib/auth/resolveRequestContext.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-16
   FIX: await async host policy resolution correctly

   Problem
   -------
   `resolveHostPolicy()` is async and returns `Promise<HostPolicy>`.
   During staging gateway-auth migration, callers that accessed fields like
   `useGatewayAuth` without awaiting the resolver caused TypeScript errors:

       Property 'useGatewayAuth' does not exist on type 'Promise<HostPolicy>'

   Solution
   --------
   This resolver now:
   - awaits `resolveHostPolicy(host)`
   - exposes additive gateway-auth fields in the resolved request context
   - preserves the original return fields to avoid breaking existing callers

   ----------------------------------------------------------------------

   ADD: gateway-auth aware resolved request context

   Added optional / additive fields:

   - useGatewayAuth
   - loginEnabled
   - loginPath

   These support staging login migration for:

   - staging-app.axtrace.ai
   - staging-alphaxtec.axtrace.ai

   without changing existing consumers of the original context contract.

   ----------------------------------------------------------------------

   No behavioral change for:
   - existing host resolution order
   - existing tenant resolution precedence
   - existing sessionUser resolution
   - existing env / sharedPortal / requireLogin / authProvider fields

   ====================================================================== */

import { headers } from "next/headers";
import { getSessionUser, type SessionUser } from "./getSessionUser";
import { resolveHostPolicy, type AuthProvider } from "./resolveHostPolicy";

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

  /* additive / non-breaking */
  useGatewayAuth: boolean;
  loginEnabled: boolean;
  loginPath: string;
};

function normalizeHost(host: string): string {
  const s = (host || "").toLowerCase().trim();
  return s.split(":")[0];
}

function normalizeLoginPath(path?: string): string {
  const value = String(path || "").trim();
  if (!value) return "/login";
  return value.startsWith("/") ? value : `/${value}`;
}

export async function resolveRequestContext(
  req?: Request
): Promise<ResolvedRequestContext> {
  const h = await headers();

  const url = req ? new URL(req.url) : null;
  const devHost =
    process.env.NODE_ENV !== "production"
      ? (url?.searchParams.get("dev_host") || "").trim().toLowerCase()
      : "";

  const axHost = h.get("x-ax-host") || "";
  const forwardedHost = h.get("x-forwarded-host") || "";
  const rawHost = devHost || axHost || forwardedHost || h.get("host") || "";
  const host = normalizeHost(rawHost);

  const hostPolicy = await resolveHostPolicy(host);
  const sessionUser = await getSessionUser();

  const hostTenantHeader = (h.get("x-ax-tenant") || "").trim().toLowerCase();
  const uiTenantHint = hostTenantHeader || null;

  const hostTenantId = hostPolicy.tenantId ?? null;

  let resolvedTenantId: string | null = null;

  if (hostTenantId) {
    resolvedTenantId = hostTenantId;
  } else if (sessionUser?.tenantId) {
    resolvedTenantId = sessionUser.tenantId;
  } else {
    resolvedTenantId = null;
  }

  return {
    host,
    env: hostPolicy.env,
    hostTenantId,
    uiTenantHint,
    resolvedTenantId,
    sharedPortal: hostPolicy.sharedPortal,
    requireLogin: hostPolicy.requireLogin,
    authProvider: hostPolicy.authProvider,
    sessionUser,

    /* additive / non-breaking */
    useGatewayAuth: hostPolicy.useGatewayAuth === true,
    loginEnabled:
      typeof hostPolicy.loginEnabled === "boolean"
        ? hostPolicy.loginEnabled
        : hostPolicy.requireLogin,
    loginPath: normalizeLoginPath(hostPolicy.loginPath),
  };
}