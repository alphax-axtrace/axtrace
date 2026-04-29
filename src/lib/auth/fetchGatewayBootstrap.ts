/* ======================================================================
   src/lib/auth/fetchGatewayBootstrap.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-17
   ADD: bootstrap request/response debug logging

   Added:
   - request URL logging
   - token preview logging
   - response status/body logging

   Purpose
   -------
   Helps diagnose gateway routing, authorization, and response issues during
   staging login MVP rollout.

   ----------------------------------------------------------------------

   2026-03-17
   FIX: support shared portal bootstrap by sending email and host

   Problem
   -------
   Current staging login MVP does not use real Entra token validation yet.
   The bootstrap Lambda resolves the user from AXTRACE_USERS_TABLE and must
   receive enough context to do so deterministically.

   Required behavior
   -----------------
   - shared portal login should resolve user by email
   - gateway should query AXTRACE_USERS_TABLE
   - if user exists, gateway returns tenantId and profile
   - shared portal host context should be passed through

   Solution
   --------
   Added optional bootstrap request options:

     fetchGatewayBootstrap(accessToken, {
       email,
       host,
     })

   These values are sent in:
   - headers
   - JSON request body

   Compatibility
   -------------
   - Existing callers using fetchGatewayBootstrap(accessToken) still work
   - New callers can pass email and host for shared portal tenant resolution

   ----------------------------------------------------------------------

   2026-03-17
   IMPROVE: make bootstrap path configurable for gateway base-path mapping

   Problem
   -------
   Depending on API Gateway custom-domain base-path mapping and internal route
   structure, the correct public bootstrap path may be one of:

     /auth/login/bootstrap
     /auth/auth/login/bootstrap

   Hardcoding one path causes repeated 404 confusion during staging rollout.

   Solution
   --------
   Added optional environment override:

     AUTH_GATEWAY_BOOTSTRAP_PATH
     NEXT_PUBLIC_AUTH_GATEWAY_BOOTSTRAP_PATH

   Default remains:
     /auth/login/bootstrap

   This allows fast verification without code rewrites.

   ----------------------------------------------------------------------

   2026-03-17
   FIX: align default bootstrap path with cleaned staging gateway route

   Current gateway shape
   ---------------------
   - custom domain mapping path: auth
   - API route path: /login/bootstrap

   Therefore the correct external public path is:

     /auth/login/bootstrap

   Solution
   --------
   - keep default bootstrap path as /auth/login/bootstrap
   - retain env override only for temporary troubleshooting
   - preserve email/host passthrough for shared portal login

   ====================================================================== */

import { buildAuthApiUrl } from "./buildAuthApiUrl";
import type { GatewayBootstrapResponse } from "./authTypes";

export type FetchGatewayBootstrapOptions = {
  email?: string | null;
  host?: string | null;
  provider?: "local" | "cognito" | "entra"; // ✅ ADD THIS LINE
};

function parseJsonSafe(text: string): unknown {
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function previewToken(token: string): string | null {
  const value = String(token || "").trim();
  if (!value) return null;
  if (value.length <= 24) return `${value.slice(0, 8)}...`;
  return `${value.slice(0, 20)}...`;
}

function normalizePath(path?: string | null): string {
  const value = String(path || "").trim();
  if (!value) return "/auth/login/bootstrap";
  return value.startsWith("/") ? value : `/${value}`;
}

function resolveBootstrapPath(): string {
  return normalizePath(
    process.env.AUTH_GATEWAY_BOOTSTRAP_PATH ||
      process.env.NEXT_PUBLIC_AUTH_GATEWAY_BOOTSTRAP_PATH ||
      "/auth/login/bootstrap"
  );
}

export async function fetchGatewayBootstrap(
  accessToken: string,
  options?: FetchGatewayBootstrapOptions
): Promise<GatewayBootstrapResponse> {
  const bootstrapPath = resolveBootstrapPath();
  const url = buildAuthApiUrl(bootstrapPath);

  console.log("[fetchGatewayBootstrap] request", {
    url,
    bootstrapPath,
    hasToken: Boolean(accessToken),
    tokenPreview: previewToken(accessToken),
    email: options?.email ?? null,
    host: options?.host ?? null,
  });

const provider = options?.provider ?? "local"; // ✅ THIS LINE

const res = await fetch(url, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
    "X-Auth-Provider": provider, // ✅ ADD
    ...(options?.email ? { "X-User-Email": options.email } : {}),
    ...(options?.host ? { "X-Portal-Host": options.host } : {}),
  },
  cache: "no-store",
  body: JSON.stringify({
    provider, // ✅ ADD
    email: options?.email ?? null,
    host: options?.host ?? null,
    portalHost: options?.host ?? null,
  }),
});

  const text = await res.text();

  console.log("[fetchGatewayBootstrap] response", {
    url,
    bootstrapPath,
    status: res.status,
    statusText: res.statusText,
    body: text,
  });

  const data = parseJsonSafe(text) as Record<string, unknown> | null;

  if (!res.ok) {
    throw new Error(
      (typeof data?.reason === "string" && data.reason) ||
        (typeof data?.message === "string" && data.message) ||
        `Failed to fetch gateway login bootstrap (status ${res.status})`
    );
  }

  return (data || {}) as GatewayBootstrapResponse;
}