/* ======================================================================
   src/app/api/scheduler/run/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler run endpoint proxy.

   This route NO LONGER reads DynamoDB directly.
   It forwards the request to the shared AxTrace API Gateway:

     POST {AXTRACE_API_BASE}/scheduler/run

   This keeps scheduler aligned with the claims gateway-first architecture
   and removes direct DynamoDB dependency from Next.js server routes.

   Returned payload shape is preserved for backward compatibility:
   {
     ok: true,
     source: "gateway_run",
     tenant_id: "demo" | "infinix",
     schedule_date: "2026-03-16",
     output_json: {...}
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ ADD: /api/scheduler/run endpoint
   - ✅ ADD: local demo fallback mode for safe MVP iteration
   - ✅ ADD: backend proxy structure for real scheduler run API
   - ✅ ADD: backend payload.schedule → SchedulerDemoOutputJson mapper
   - ✅ FIX: explicit JobSlot typing to avoid TS assignment error on
            assigned_worker_id / assigned_worker_label
   - ✅ FIX: match backend restaurant_name to frontend outlet_name
            for MVP slot assignment mapping
   - ✅ KEEP: stable frontend response contract

   2026-03-10
   - ✅ UPDATE: run route is now tenant-aware
   - ✅ ADD: demo tenant path keeps existing runSchedulerDemo behavior
   - ✅ ADD: real tenant path builds workspace output_json from real master data
   - ✅ ADD: direct DynamoDB read from AX_SCHEDULER_MASTER for real tenant run
   - ✅ ADD: real master payload → SchedulerState/slots/insights/output_json mapping
   - ✅ REMOVE: real tenant dependency on demo clone output path

   2026-03-11
   - ✅ FIX: real tenant /run no longer auto-assigns during initialization
   - ✅ ADD: real tenant /run now returns raw weekly open shifts only
   - ✅ ADD: complete default SchedulerInsights object to satisfy strict types
   - ✅ KEEP: Auto Assign responsibility in workspace frontend action
   - ✅ ADD: merge persisted published ASSIGNMENT entities back into generated slots
   - ✅ FIX: refresh / rerun now preserves published worker assignment placement

   2026-03-11 (Weekly Generation)
   - ✅ FIX: scheduler run now treats schedule_date as anchor date, not single-day only
   - ✅ ADD: derive full Mon-Sun week range from schedule_date
   - ✅ FIX: SHIFT_REQUIREMENT filtering now includes the full selected week
   - ✅ FIX: persisted ASSIGNMENT loading now includes the full selected week
   - ✅ KEEP: existing output_json contract and slot merge behavior unchanged

   2026-03-11 (Assignment Key Stability)
   - ✅ FIX: merge now supports both legacy ASSIGNMENT key and slot-id-aware key
   - ✅ FIX: prevents same-signature sibling slots from collapsing into one persisted key
   - ✅ FIX: real tenant run no longer defaults into mock mode unless explicitly enabled

   2026-03-11 (Schedules Table Migration)
   - ✅ FIX: published assignments are now loaded from AX_SCHEDULES instead of AX_SCHEDULER_MASTER
   - ✅ KEEP: AX_SCHEDULER_MASTER is now used for master data only
   - ✅ KEEP: existing output_json response contract unchanged

   2026-03-11 (Assignment Merge Hardening)
   - ✅ FIX: published assignment merge now matches by slot_id only
   - ✅ REMOVE: legacy signature fallback during run merge to prevent duplicate restored slots
   - ✅ FIX: publish + rerun no longer duplicates same worker/day/time cards on weekly board

   2026-03-16
   - ✅ UPDATE: keep demo tenant on local demo flow
   - ✅ ADD: infinix tenant reads master data from AX_SCHEDULER_MASTER_STAGING
   - ✅ KEEP: other real tenants default to AX_SCHEDULER_MASTER
   - ✅ ADD: LOCATION entity support in normalizeMasterItems
   - ✅ ADD: DynamoDB typed-attribute support for S / N / BOOL / L parsing
   - ✅ FIX: real tenant master-data query now uses uppercase TENANT#<ID> pk
   - ✅ ADD: richer debug logs for worker/location sample inspection
   - ✅ ADD: FT / Full Time fallback availability generation when no AVAILABILITY rows exist in master data
   - ✅ ADD: default shift requirement fallback generation when no SHIFT_REQUIREMENT rows exist
   - ✅ ADD: fallback creates 3 standard daily shifts per outlet across selected week
   - ✅ FIX: fallback shift requirement headcount updated from 1 to 2 workers per shift
   - ✅ ADD: duplicate SHIFT_REQUIREMENT rows are now merged by outlet + date + shift + skill
   - ✅ FIX: real tenant /run now restores FT fallback availability before hydration

   2026-03-18
   - ✅ BREAKING CHANGE: remove direct DynamoDB read from Next.js route
   - ✅ BREAKING CHANGE: remove local run-generation logic from this route
   - ✅ ADD: gateway-first proxy to shared /scheduler/run API
   - ✅ ADD: preserve legacy SchedulerRunApiResponse contract for UI compatibility
   - ✅ ADD: fail-fast behavior if gateway base URL is missing
   - ✅ FIX: remove fake hook naming pattern by eliminating local useMockMode helper
   ====================================================================== */

import { NextResponse } from "next/server";

type SchedulerRunRequest = {
  tenant_id?: string;
  schedule_date?: string;
  workspace?: string;
  start_date?: string;
  end_date?: string;
};

type SchedulerRunApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  output_json?: unknown;
  reason?: string;
};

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

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as SchedulerRunRequest;

    const tenantId =
      typeof body.tenant_id === "string" && body.tenant_id.trim()
        ? body.tenant_id.trim().toLowerCase()
        : "infinix";

    const scheduleDate =
      typeof body.schedule_date === "string" ? body.schedule_date.trim() : "";

    if (!scheduleDate) {
      return NextResponse.json(
        {
          ok: false,
          reason: "schedule_date is required",
        } satisfies SchedulerRunApiResponse,
        { status: 400 }
      );
    }

    const gatewayBase = getGatewayBase();

    if (!gatewayBase) {
      return NextResponse.json(
        {
          ok: false,
          reason: "AXTRACE API base is not configured",
        } satisfies SchedulerRunApiResponse,
        { status: 500 }
      );
    }

    const upstreamUrl = `${gatewayBase}/scheduler/run`;

    const upstreamBody = {
      ...body,
      tenant_id: tenantId,
      schedule_date: scheduleDate,
      tenant: tenantId,
      date: scheduleDate,
    };

    console.log("[scheduler/run proxy] tenantId =", tenantId);
    console.log("[scheduler/run proxy] upstreamUrl =", upstreamUrl);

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
          reason: extractErrorMessage(data, "Scheduler run failed"),
        } satisfies SchedulerRunApiResponse,
        { status: res.status }
      );
    }

    return NextResponse.json(data as SchedulerRunApiResponse, {
      status: 200,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Scheduler run failed";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      } satisfies SchedulerRunApiResponse,
      { status: 500 }
    );
  }
}