/* ======================================================================
   src/lib/auth/buildAuthApiUrl.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-16
   IMPROVE: support both server and browser environments

   Problem
   -------
   Next.js exposes environment variables differently:

   Server-side:
     AUTH_GATEWAY_BASE_URL

   Client-side:
     NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL

   The previous implementation only checked AUTH_GATEWAY_BASE_URL,
   which can cause failures when called from client components.

   Solution
   --------
   Resolve base URL from either environment variable and normalize
   the final path safely.

   ----------------------------------------------------------------------

   No behavioral change for existing callers.

   ====================================================================== */

function resolveBaseUrl(): string {
  const serverBase = process.env.AUTH_GATEWAY_BASE_URL?.trim();
  const publicBase = process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL?.trim();

  const base = serverBase || publicBase || "";

  if (!base) {
    throw new Error("Missing AUTH_GATEWAY_BASE_URL or NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL");
  }

  return base.endsWith("/") ? base.slice(0, -1) : base;
}

export function buildAuthApiUrl(path: string): string {
  const base = resolveBaseUrl();

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${base}${normalizedPath}`;
}