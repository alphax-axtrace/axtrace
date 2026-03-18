/* ======================================================================
   src/app/api/scheduler/publish/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler publish endpoint proxy.

   This route NO LONGER reads or writes DynamoDB directly.
   It forwards the request to the shared AxTrace API Gateway:

     POST {AXTRACE_API_BASE}/scheduler/publish

   This keeps scheduler aligned with the claims gateway-first architecture
   and removes direct DynamoDB dependency from Next.js server routes.

   Returned payload shape is preserved for backward compatibility:
   {
     ok: true,
     published: true,
     tenantId: "infinix",
     weekLabel: "...",
     summary: {...},
     notificationCandidates: [...]
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-11
   - ✅ ADD: persist published scheduler assignments into AX_SCHEDULER_MASTER
   - ✅ ADD: deterministic ASSIGNMENT entity key based on slot signature
   - ✅ ADD: delete stale assignment record when slot is unassigned before publish
   - ✅ KEEP: existing publish summary + notification candidate behavior

   2026-03-11
   - ✅ FIX: allow explicit tenantId fallback from request body for MVP publish flow
   - ✅ KEEP: auth gate remains enabled
   - ✅ FIX: publish no longer fails when resolvedTenantId is empty in local/shared MVP flow

   2026-03-11 (Assignment Key Stability)
   - ✅ FIX: persist ASSIGNMENT using slot-id-aware key to prevent sibling slot collisions
   - ✅ ADD: legacy key cleanup during publish for backward compatibility
   - ✅ FIX: assigned slot is no longer deleted by later unassigned sibling with same date/outlet/shift/time

   2026-03-11 (Schedules Table Migration)
   - ✅ FIX: published scheduler assignments now persist into AX_SCHEDULES instead of AX_SCHEDULER_MASTER
   - ✅ KEEP: existing publish response contract unchanged
   - ✅ ADD: write schedule result fields required by Scheduler Results table

   2026-03-12
   - ✅ FIX: unassign + republish now removes stale worker assignment rows from AX_SCHEDULES
   - ✅ FIX: publish delete step now removes all rows for the same slot token, regardless of worker id
   - ✅ KEEP: assigned publish behavior unchanged

   2026-03-17
   - ✅ UPDATE: optimize publish persistence for MVP performance
   - ✅ CHANGE: persist only assigned slots during publish
   - ✅ REMOVE: full-slot stale cleanup from publish hot path
   - ✅ KEEP: publish response contract unchanged

   2026-03-18
   - ✅ BREAKING CHANGE: remove direct DynamoDB read/write from Next.js route
   - ✅ BREAKING CHANGE: remove local publish persistence logic from this route
   - ✅ ADD: gateway-first proxy to shared /scheduler/publish API
   - ✅ KEEP: local auth gate in Next.js for backward compatibility
   - ✅ ADD: preserve legacy PublishResponse contract for UI compatibility
   - ✅ ADD: fail-fast behavior if gateway base URL is missing
   ====================================================================== */

import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth/authorizeRequest";

/* =========================================================
   Types
========================================================= */

type PublishReq = {
  appKey?: string;
  tenantId?: string;
  outputJson?: unknown;
};

type PublishSummary = {
  totalSlots?: number;
  assignedSlots?: number;
  unassignedSlots?: number;
};

type NotificationCandidate = {
  workerId?: string;
  workerName?: string;
  phone?: string;
  shifts?: number;
};

type PublishResponse = {
  ok: boolean;
  published: boolean;
  tenantId?: string | null;
  weekLabel?: string;
  summary?: PublishSummary;
  notificationCandidates?: NotificationCandidate[];
  reason?: string;
};

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function getGatewayBase(): string {
  const base =
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
    process.env.AXTRACE_API_BASE ||
    "";

  return trimTrailingSlash(base);
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();

  if (!text) return null;

  try {
    const parsed = JSON.parse(text);

    if (
      parsed &&
      typeof parsed === "object" &&
      "body" in parsed &&
      typeof (parsed as { body?: unknown }).body === "string"
    ) {
      try {
        return JSON.parse((parsed as { body: string }).body);
      } catch {
        return parsed;
      }
    }

    return parsed;
  } catch {
    return null;
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;

  const obj = payload as Record<string, unknown>;

  if (typeof obj.reason === "string" && obj.reason.trim()) return obj.reason;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error;

  return fallback;
}

/* =========================================================
   Handler
========================================================= */

export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(req);

    if (!auth.ok) {
      const status = auth.reason === "login_required" ? 401 : 403;

      return NextResponse.json(
        {
          ok: false,
          published: false,
          tenantId: auth.resolvedTenantId,
          reason: auth.reason,
        } satisfies PublishResponse,
        { status }
      );
    }

    const body = (await req.json()) as PublishReq;

    if (body.appKey !== "scheduler") {
      return NextResponse.json(
        {
          ok: false,
          published: false,
          tenantId: auth.resolvedTenantId,
          reason: "Invalid appKey. Expected 'scheduler'.",
        } satisfies PublishResponse,
        { status: 400 }
      );
    }

    if (!body.outputJson) {
      return NextResponse.json(
        {
          ok: false,
          published: false,
          tenantId: auth.resolvedTenantId,
          reason: "outputJson is required.",
        } satisfies PublishResponse,
        { status: 400 }
      );
    }

    const tenantId =
      asString(auth.resolvedTenantId) || asString(body.tenantId) || null;

    if (!tenantId) {
      return NextResponse.json(
        {
          ok: false,
          published: false,
          tenantId: null,
          reason:
            "Resolved tenant is required for publish. Pass tenantId in request body for MVP flow.",
        } satisfies PublishResponse,
        { status: 400 }
      );
    }

    const gatewayBase = getGatewayBase();

    if (!gatewayBase) {
      return NextResponse.json(
        {
          ok: false,
          published: false,
          tenantId,
          reason: "AXTRACE API base is not configured",
        } satisfies PublishResponse,
        { status: 500 }
      );
    }

    const upstreamUrl = `${gatewayBase}/scheduler/publish`;

    const upstreamBody = {
      ...body,
      tenantId,
      tenant_id: tenantId,
    };

    console.log("[/api/scheduler/publish proxy] REQUEST", {
      tenantId,
      upstreamUrl,
      user: auth.context.sessionUser?.email || "(anonymous)",
    });

    const res = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(upstreamBody),
      cache: "no-store",
    });

    const data = await parseJsonSafe(res);

    if (!res.ok) {
      return NextResponse.json(
        {
          ok: false,
          published: false,
          tenantId,
          reason: extractErrorMessage(data, "Scheduler publish failed"),
        } satisfies PublishResponse,
        { status: res.status }
      );
    }

    return NextResponse.json(data as PublishResponse, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);

    return NextResponse.json(
      {
        ok: false,
        published: false,
        reason: message,
      } satisfies PublishResponse,
      { status: 500 }
    );
  }
}