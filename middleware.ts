import { NextRequest, NextResponse } from "next/server";

function normalizeHost(req: NextRequest) {
  // Prefer x-forwarded-host when behind proxies/CDN
  const xfHost = req.headers.get("x-forwarded-host");
  const host = (xfHost || req.headers.get("host") || "").toLowerCase();
  return host.split(":")[0]; // strip port
}

function extractTenant(hostname: string) {
  // demo.localhost -> demo
  if (hostname.endsWith(".localhost")) return hostname.split(".")[0];

  // demo.axtrace.ai -> demo
  if (hostname.endsWith(".axtrace.ai")) return hostname.split(".")[0];

  // axtrace.ai (no tenant) -> treat as demo (or return null)
  if (hostname === "axtrace.ai") return "demo";

  // localhost (no subdomain) -> demo for convenience
  if (hostname === "localhost") return "demo";

  // fallback: first label
  return hostname.split(".")[0];
}

const allowedTenants = (process.env.ALLOWED_TENANTS || "demo,alphaxtec")
  .split(",")
  .map((t) => t.trim().toLowerCase())
  .filter(Boolean);

export function middleware(req: NextRequest) {
  const hostname = normalizeHost(req);
  const tenant = extractTenant(hostname).toLowerCase();

  // Block unknown tenants (works for wildcard in prod too)
  if (!allowedTenants.includes(tenant)) {
    return new NextResponse("Tenant not found", { status: 404 });
  }

  const res = NextResponse.next();
  res.headers.set("x-tenant", tenant);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
