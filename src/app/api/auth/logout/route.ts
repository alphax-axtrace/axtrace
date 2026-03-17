import { NextResponse } from "next/server";

/* ======================================================================
   src/app/api/auth/logout/route.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-09
   - ✅ FIX: preserve tenant context when redirecting to /login after logout
   - ✅ FIX: shared portal logout now returns to tenant-aware AxTrace Login
   - ✅ KEEP: preserve dev_host for local simulation
   - ✅ KEEP: clear ax_session cookie before redirect

   2026-03-17
   - ✅ FIX: hosted shared portal and tenant subdomain logout now return to same current domain login page
   - ✅ FIX: localhost simulation only uses dev_host when request origin is localhost
   - ✅ KEEP: preserve tenant + next across logout redirect
   - ✅ KEEP: preserve dev_host when present
   - ✅ ADD: same-origin rule for staging-app/app and tenant subdomains
   - ✅ ADD: localhost fallback only for local development simulation

   Result
   ------
   Examples:

     https://staging-app.axtrace.ai/... 
       -> https://staging-app.axtrace.ai/login?...

     https://staging-alphaxtec.axtrace.ai/...
       -> https://staging-alphaxtec.axtrace.ai/login?...

     https://app.axtrace.ai/...
       -> https://app.axtrace.ai/login?...

     https://alphaxtec.axtrace.ai/...
       -> https://alphaxtec.axtrace.ai/login?...

     http://localhost:3000/?dev_host=staging-alphaxtec.axtrace.ai...
       -> https://staging-alphaxtec.axtrace.ai/login?...

   ====================================================================== */

const SESSION_COOKIE_NAME = "ax_session";

function isLocalhost(hostname: string): boolean {
  const normalized = (hostname || "").trim().toLowerCase();

  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "0.0.0.0" ||
    normalized.startsWith("localhost:") ||
    normalized.startsWith("127.0.0.1:") ||
    normalized.startsWith("0.0.0.0:")
  );
}

function resolveRedirectBase(url: URL, devHost: string): string {
  const requestHost = (url.host || "").trim();

  // Hosted domain: always stay on same current origin
  if (!isLocalhost(requestHost)) {
    return url.origin;
  }

  // Local simulation: jump to simulated hosted domain when provided
  const normalizedDevHost = devHost.trim().toLowerCase();
  if (normalizedDevHost) {
    return `https://${normalizedDevHost}`;
  }

  // Pure localhost fallback
  return `http://${requestHost}`;
}

function buildRedirectUrl(req: Request): URL {
  const url = new URL(req.url);

  const next = (url.searchParams.get("next") || "/").trim();
  const devHost = (url.searchParams.get("dev_host") || "").trim();

  let tenant = (url.searchParams.get("tenant") || "").trim();

  const redirectBase = resolveRedirectBase(url, devHost);

  if (!tenant) {
    try {
      const nextUrl = new URL(next, redirectBase);
      tenant = (nextUrl.searchParams.get("tenant") || "").trim();
    } catch {
      tenant = "";
    }
  }

  const redirectUrl = new URL("/login", redirectBase);
  redirectUrl.searchParams.set("next", next);

  if (tenant) {
    redirectUrl.searchParams.set("tenant", tenant);
  }

  if (devHost) {
    redirectUrl.searchParams.set("dev_host", devHost);
  }

  return redirectUrl;
}

export async function GET(req: Request) {
  const redirectUrl = buildRedirectUrl(req);
  const res = NextResponse.redirect(redirectUrl);

  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: redirectUrl.protocol === "https:",
    path: "/",
    expires: new Date(0),
  });

  return res;
}

export async function POST(req: Request) {
  return GET(req);
}