import { NextResponse } from "next/server";
import { resolveTenant } from "@/tenants/resolveTenant";

/**
 * Debug endpoint to prove:
 * - which host Next received
 * - what middleware injected (x-ax-tenant / x-ax-env)
 * - what resolveTenant(host) returns
 *
 * Safe for staging; remove/guard for production later.
 */
export function GET(req: Request) {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";

  const url = new URL(req.url);
  const qpTenant = (url.searchParams.get("tenant") || "").trim().toLowerCase();

  return NextResponse.json({
    url: req.url,
    host,
    qpTenant,
    resolvedFromHost: resolveTenant(host),
    headers: {
      host: req.headers.get("host"),
      "x-forwarded-host": req.headers.get("x-forwarded-host"),
      "x-ax-tenant": req.headers.get("x-ax-tenant"),
      "x-ax-env": req.headers.get("x-ax-env"),
    },
  });
}