/* ======================================================================
   src/app/api/scheduler/respond/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler respond endpoint proxy.

   This route:
   - receives planner / worker responses (accept / reject / confirm)
   - forwards request to AxTrace API Gateway
   - returns normalized response to UI

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - NO business logic
   - NO scheduling logic
   - NO decision logic
   - transport-only (proxy)
   - gateway-first architecture

   ARCHITECTURE ROLE
   ----------------------------------------------------------------------
   UI → this route → API Gateway → respond Lambda

   This ensures:
   - UI is decoupled from backend implementation
   - consistent entrypoint across environments
   - no direct dependency on DynamoDB / services

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ✅ INIT: scheduler respond proxy route
   - ✅ ADD: gateway forwarding
   - ✅ ADD: error normalization
   - ✅ ADD: env-based API base resolution
   
   2026-04-08
   - FIX: align scheduler respond proxy API base resolution with shared gateway env priority
   - ADD: debug logging for resolved API base, upstream URL, and upstream status
   - KEEP: existing respond payload contract unchanged
   - IMPROVE: make proxy-layer Forbidden errors diagnosable without changing workspace flow
   ====================================================================== */

import { NextRequest, NextResponse } from "next/server";

/**
 * Resolve API base from environment.
 * Priority:
 * 1. AXTRACE_API_BASE
 * 2. AUTH_GATEWAY_BASE_URL
 * 3. NEXT_PUBLIC_AXTRACE_API_BASE
 * 4. NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL
 */
function resolveApiBase(): string {
  return (
    process.env.AXTRACE_API_BASE ||
    process.env.AUTH_GATEWAY_BASE_URL ||
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
    process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL ||
    ""
  );
}

/**
 * POST /api/scheduler/respond
 *
 * Proxy request to API Gateway:
 *   POST {AXTRACE_API_BASE}/scheduler/dispatch/respond
 */
export async function POST(req: NextRequest) {
  try {
    const apiBase = resolveApiBase();

    if (!apiBase) {
      return NextResponse.json(
        {
          ok: false,
          error: "Missing AXTRACE_API_BASE",
        },
        { status: 500 }
      );
    }

    const body = await req.json();
    const upstreamUrl = `${apiBase}/scheduler/dispatch/respond`;

    console.log("[scheduler/respond proxy] apiBase =", apiBase);
    console.log("[scheduler/respond proxy] upstreamUrl =", upstreamUrl);
    console.log("[scheduler/respond proxy] body keys =", Object.keys(body || {}));

    const response = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    console.log("[scheduler/respond proxy] upstream status =", response.status);
    console.log(
      "[scheduler/respond proxy] upstream keys =",
      data && typeof data === "object" ? Object.keys(data) : "(non-object)"
    );

    return NextResponse.json(
      data ?? {
        ok: response.ok,
      },
      {
        status: response.status,
      }
    );
  } catch (error) {
    console.error("[scheduler/respond proxy] request failed", error);

    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Unknown scheduler respond error",
      },
      { status: 500 }
    );
  }
}