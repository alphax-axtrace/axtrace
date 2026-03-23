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
   ====================================================================== */

import { NextRequest, NextResponse } from "next/server";

/**
 * Resolve API base from environment.
 * Priority:
 * 1. NEXT_PUBLIC_AXTRACE_API_BASE
 * 2. AXTRACE_API_BASE
 */
function resolveApiBase(): string {
  return (
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
    process.env.AXTRACE_API_BASE ||
    ""
  );
}

/**
 * POST /api/scheduler/respond
 *
 * Proxy request to API Gateway:
 *   POST {AXTRACE_API_BASE}/scheduler/respond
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

    const response = await fetch(`${apiBase}/scheduler/respond`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    return NextResponse.json(
      data ?? {
        ok: response.ok,
      },
      {
        status: response.status,
      }
    );
  } catch (error) {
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