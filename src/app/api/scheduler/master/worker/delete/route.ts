/* ======================================================================
   src/app/api/scheduler/master/worker/delete/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Worker Master Data SOFT DELETE endpoint for Scheduler Admin.

   This route is now PROXY-ONLY.
   It no longer deletes DynamoDB records directly from the Next.js app layer.

   It preserves the legacy UI request contract:

   {
     tenant_id: string,
     worker_id: string
   }

   And maps it to the scheduler gateway soft delete contract:

   PATCH {AXTRACE_API_BASE}/scheduler/workers/{workerId}

   {
     tenant: string,
     active: false
   }

   Key design rules:
   - DO NOT hard delete worker master data
   - ALWAYS tenant-scoped
   - ALWAYS use soft delete via active=false
   - SAFE for MVP and audit/history preservation
   - KEEP backward compatibility with existing scheduler admin calls

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-18
   - ✅ ADD: /api/scheduler/master/workers/delete endpoint
   - ✅ ADD: tenant-scoped worker deletion using DynamoDB DeleteCommand
   - ✅ KEEP: safe MVP behavior (no cascading delete)
   - ✅ KEEP: backward compatibility with existing scheduler logic

   2026-03-19
   - ✅ BREAKING CHANGE: replace hard delete with soft delete (active=false)
   - ✅ REFACTOR: remove direct DynamoDB delete from Next.js route
   - ✅ REFACTOR: convert route to gateway-first proxy
   - ✅ FIX: standardize worker deactivation path to PATCH /scheduler/workers/{workerId}
   - ✅ KEEP: backward compatibility with legacy Scheduler Admin request shape

   2026-03-19
   - ✅ FIX: clean route formatting after merge edits
   - ✅ ADD: safer gateway JSON parsing with lambda body unwrapping
   - ✅ KEEP: demo tenant returns mocked success without calling gateway
   ====================================================================== */

import { NextResponse } from "next/server";

type DeleteWorkerRequest = {
  tenant_id: string;
  worker_id: string;
};

type GatewaySoftDeleteRequest = {
  tenant: string;
  active: false;
};

type UnknownRecord = Record<string, unknown>;

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function getGatewayBase(): string {
  const base =
    process.env.AXTRACE_API_BASE ||
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
    "";

  return trimTrailingSlash(base);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;

  const obj = payload as UnknownRecord;

  if (typeof obj.reason === "string" && obj.reason.trim()) return obj.reason;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error;

  return fallback;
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

function mapLegacyToGatewayBody(
  input: DeleteWorkerRequest
): GatewaySoftDeleteRequest {
  return {
    tenant: asString(input.tenant_id),
    active: false,
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as DeleteWorkerRequest;

    const tenantId = asString(body?.tenant_id).toLowerCase();
    const workerId = asString(body?.worker_id);

    if (!tenantId) {
      return NextResponse.json(
        { ok: false, reason: "tenant_id is required" },
        { status: 400 }
      );
    }

    if (!workerId) {
      return NextResponse.json(
        { ok: false, reason: "worker_id is required" },
        { status: 400 }
      );
    }

    if (tenantId === "demo") {
      return NextResponse.json(
        {
          ok: true,
          tenant_id: tenantId,
          worker_id: workerId,
          mocked: true,
        },
        { status: 200 }
      );
    }

    const gatewayBase = getGatewayBase();

    if (!gatewayBase) {
      return NextResponse.json(
        { ok: false, reason: "AXTRACE_API_BASE is not configured" },
        { status: 500 }
      );
    }

    const upstreamUrl = `${gatewayBase}/scheduler/workers/${encodeURIComponent(
      workerId
    )}`;
    const upstreamBody = mapLegacyToGatewayBody(body);

    console.log(
      "[scheduler worker soft delete proxy] upstreamUrl =",
      upstreamUrl
    );
    console.log(
      "[scheduler worker soft delete proxy] tenantId =",
      tenantId,
      "workerId =",
      workerId
    );
    console.log(
      "[scheduler worker soft delete proxy] upstreamBody =",
      JSON.stringify(upstreamBody)
    );

    const upstream = await fetch(upstreamUrl, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      cache: "no-store",
      body: JSON.stringify(upstreamBody),
    });

    const payload = await parseJsonSafe(upstream);

    if (!upstream.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: extractErrorMessage(payload, "Failed to deactivate worker."),
          upstream_payload: payload,
        },
        { status: upstream.status }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        tenant_id: tenantId,
        worker_id: workerId,
        upstream_payload: payload,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to deactivate worker.";

    return NextResponse.json(
      { ok: false, reason: message },
      { status: 500 }
    );
  }
}