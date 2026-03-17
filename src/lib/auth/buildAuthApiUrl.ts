/* ======================================================================
   src/lib/auth/buildAuthApiUrl.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-16
   IMPROVE: support both server and browser environments

   ----------------------------------------------------------------------

   2026-03-17
   FIX: prevent double "/auth" path issue

   ----------------------------------------------------------------------

   2026-03-17
   FIX: enforce single source of truth for gateway base URL

   Problem
   -------
   Mixing request host (dev_host / localhost / tenant domain)
   with API Gateway base URL caused invalid URLs and 404 errors.

   Solution
   --------
   - Always use AUTH_GATEWAY_BASE_URL as the ONLY base
   - Never derive API URL from request host
   - Keep path normalization logic

   ====================================================================== */

function resolveBaseUrl(): string {
  const serverBase = process.env.AUTH_GATEWAY_BASE_URL?.trim();
  const publicBase = process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL?.trim();

  const base = serverBase || publicBase;

  if (!base) {
    throw new Error(
      "Missing AUTH_GATEWAY_BASE_URL or NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL"
    );
  }

  return base.endsWith("/") ? base.slice(0, -1) : base;
}

function normalizePath(base: string, path: string): string {
  let normalizedPath = path.startsWith("/") ? path : `/${path}`;

  // Prevent double /auth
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