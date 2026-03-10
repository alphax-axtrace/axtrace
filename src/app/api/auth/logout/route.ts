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

   ====================================================================== */

const SESSION_COOKIE_NAME = "ax_session";

function buildRedirectUrl(req: Request): URL {
  const url = new URL(req.url);

  const next = (url.searchParams.get("next") || "/").trim();
  const devHost = (url.searchParams.get("dev_host") || "").trim();

  let tenant = (url.searchParams.get("tenant") || "").trim();

  // If tenant is not explicitly passed to logout, derive it from next
  if (!tenant) {
    try {
      const nextUrl = new URL(next, url.origin);
      tenant = (nextUrl.searchParams.get("tenant") || "").trim();
    } catch {
      tenant = "";
    }
  }

  const redirectUrl = new URL("/login", url.origin);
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
    secure: false,
    path: "/",
    expires: new Date(0),
  });

  return res;
}

export async function POST(req: Request) {
  return GET(req);
}