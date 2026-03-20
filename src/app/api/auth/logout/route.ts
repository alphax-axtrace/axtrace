import { NextRequest, NextResponse } from "next/server";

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
   - ✅ FIX: hosted shared portal and tenant subdomain logout return to same current domain login page
   - ✅ FIX: localhost logout now stays on localhost login page for dev_host simulation
   - ✅ KEEP: dev_host + tenant + next remain preserved
   - ✅ FIX: localhost no longer auto-jumps to hosted dev_host on logout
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

function getRequestHost(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    new URL(req.url).host ||
    ""
  ).trim();
}

function getRequestProto(req: NextRequest): string {
  const forwardedProto = (req.headers.get("x-forwarded-proto") || "").trim();
  if (forwardedProto) return forwardedProto;
  return new URL(req.url).protocol.replace(":", "") || "https";
}

function resolveRedirectBase(req: NextRequest): string {
  const requestHost = getRequestHost(req);
  const requestProto = getRequestProto(req);

  // Hosted portals stay on same hosted origin
  if (!isLocalhost(requestHost)) {
    return `${requestProto}://${requestHost}`;
  }

  // Localhost stays localhost
  return `http://${requestHost}`;
}

function buildRedirectUrl(req: NextRequest): URL {
  const url = new URL(req.url);

  const next = (url.searchParams.get("next") || "/").trim();
  const devHost = (url.searchParams.get("dev_host") || "").trim();
  let tenant = (url.searchParams.get("tenant") || "").trim();

  const redirectBase = resolveRedirectBase(req);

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

export async function GET(req: NextRequest) {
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

export async function POST(req: NextRequest) {
  return GET(req);
}