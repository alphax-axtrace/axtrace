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
};

function normalizeHost(host: string): string {
  const s = (host || "").toLowerCase().trim();
  return s.split(":")[0];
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
  };
}