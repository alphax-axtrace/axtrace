/* ======================================================================
   src/lib/auth/buildAuthApiUrl.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-16
   IMPROVE: support both server and browser environments

   - Supports AUTH_GATEWAY_BASE_URL (server)
   - Supports NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL (client)

   ----------------------------------------------------------------------

   2026-03-17
   FIX: prevent double "/auth" path issue with API Gateway base path mapping

   Problem
   -------
   When API Gateway custom domain already maps "/auth" as base path:

       base = https://staging-api.axtrace.ai/auth
       path = /auth/login/bootstrap

   Final URL becomes:

       /auth/auth/login/bootstrap ❌ (404 Not Found)

   Solution
   --------
   - Normalize base URL
   - Detect duplicate "/auth" prefix
   - Strip redundant prefix safely

   This allows flexible usage:
   - base with /auth OR without
   - path with /auth OR without

   ----------------------------------------------------------------------

   No breaking changes to existing callers.

   ====================================================================== */

function resolveBaseUrl(): string {
  const serverBase = process.env.AUTH_GATEWAY_BASE_URL?.trim();
  const publicBase = process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL?.trim();

  const base = serverBase || publicBase || "";

  if (!base) {
    throw new Error(
      "Missing AUTH_GATEWAY_BASE_URL or NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL"
    );
  }

  return base.endsWith("/") ? base.slice(0, -1) : base;
}

function normalizePath(base: string, path: string): string {
  let normalizedPath = path.startsWith("/") ? path : `/${path}`;

  // 🚨 Prevent double /auth
  if (base.endsWith("/auth") && normalizedPath.startsWith("/auth")) {
    normalizedPath = normalizedPath.replace(/^\/auth/, "");
  }

  return normalizedPath;
}

export function buildAuthApiUrl(path: string): string {
  const base = resolveBaseUrl();
  const finalPath = normalizePath(base, path);

  return `${base}${finalPath}`;
}