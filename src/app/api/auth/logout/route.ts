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

   Result
   ------
   Example:

     /?dev_host=staging-app.axtrace.ai&tenant=infinix&app=scheduler

   after logout redirects to:

     /login?dev_host=staging-app.axtrace.ai&tenant=infinix&next=...

   so the login page can render the correct tenant context.

   2026-03-17
   - ✅ FIX: when dev_host is provided, logout redirects to the real target domain login page
   - ✅ FIX: localhost tenant simulation can now logout to staging/app hosted login correctly
   - ✅ KEEP: preserve dev_host + tenant + next across logout redirect
   - ✅ KEEP: clear ax_session cookie before redirect
   - ✅ ADD: safe next parsing with fallback when next is relative
   - ✅ FALLBACK: localhost is only used when dev_host is absent

   Result
   ------
   Example:

     http://localhost:3000/?dev_host=staging-alphaxtec.axtrace.ai&tenant=alphaxtec&mode=operational&app=scheduler

   after logout redirects to:

     https://staging-alphaxtec.axtrace.ai/login?dev_host=staging-alphaxtec.axtrace.ai&tenant=alphaxtec&next=...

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
  const normalizedDevHost = devHost.trim().toLowerCase();

  // Highest priority: explicit simulated target host
  if (normalizedDevHost) {
    return `https://${normalizedDevHost}`;
  }

  // Hosted environments keep same origin
  if (!isLocalhost(url.host)) {
    return url.origin;
  }

  // Local fallback only when no dev_host exists
  return `http://${url.host}`;
}

function buildRedirectUrl(req: Request): URL {
  const url = new URL(req.url);

  const next = (url.searchParams.get("next") || "/").trim();
  const devHost = (url.searchParams.get("dev_host") || "").trim();

  let tenant = (url.searchParams.get("tenant") || "").trim();

  const redirectBase = resolveRedirectBase(url, devHost);

  // If tenant is not explicitly passed to logout, derive it from next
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

  if (devHost) {
    redirectUrl.searchParams.set("dev_host", devHost);
  }

  if (tenant) {
    redirectUrl.searchParams.set("tenant", tenant);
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