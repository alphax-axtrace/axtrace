/* ======================================================================
   src/app/api/scheduler/master/workers/upsert/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Worker Master Data UPSERT endpoint for Scheduler Admin.

   This route is now PROXY-ONLY.
   It no longer writes DynamoDB directly from the Next.js app layer.

   It preserves the legacy UI request contract:

   {
     tenant_id: string,
     worker: {
       worker_id: string,
       worker_code?: string,
       name: string,
       worker_type: string,
       phone?: string,
       employer?: string,
       permit_type?: string,
       payment_type?: string,
       preferred_locations?: string[],
       remark?: string,
       worker_display_label?: string,
       active?: boolean,
       skills?: string[]
     }
   }

   And maps it to the scheduler gateway UPSERT contract:

   POST {AXTRACE_API_BASE}/scheduler/workers

   {
     tenant: string,
     workerId: string,
     workerCode?: string,
     name: string,
     employmentType?: string,
     phone?: string,
     employer?: string,
     permitType?: string,
     paymentType?: string,
     preferredLocations?: string[],
     remark?: string,
     label?: string,
     active?: boolean,
     skills?: string[]
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-18
   - ✅ ADD: /api/scheduler/master/workers/upsert endpoint
   - ✅ ADD: tenant-scoped worker upsert using DynamoDB PutCommand
   - ✅ ADD: support extended worker attributes (worker_code, employer, permit_type, etc.)
   - ✅ ADD: safe defaults for optional fields (empty string / empty array)
   - ✅ ADD: worker_display_label support for UI rendering
   - ✅ KEEP: backward compatibility with existing scheduler worker_id usage

   2026-03-19
   - ✅ REFACTOR: remove direct DynamoDB write from Next.js route
   - ✅ REFACTOR: convert route to gateway-first proxy
   - ✅ FIX: standardize worker save path to POST /scheduler/workers
   - ✅ KEEP: backward compatibility with legacy Scheduler Admin request shape
   ====================================================================== */

import { NextResponse } from "next/server";

type LegacyUpsertWorkerRequest = {
  tenant_id: string;
  worker: {
    worker_id: string;
    worker_code?: string;
    name: string;
    worker_type: string;
    phone?: string;
    employer?: string;
    permit_type?: string;
    payment_type?: string;
    preferred_locations?: string[];
    remark?: string;
    worker_display_label?: string;
    active?: boolean;
    skills?: string[];
  };
};

type GatewayUpsertWorkerRequest = {
  tenant: string;
  workerId: string;
  workerCode?: string;
  name: string;
  employmentType?: string;
  phone?: string;
  employer?: string;
  permitType?: string;
  paymentType?: string;
  preferredLocations?: string[];
  remark?: string;
  label?: string;
  active?: boolean;
  skills?: string[];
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

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item)).filter(Boolean);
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
  input: LegacyUpsertWorkerRequest
): GatewayUpsertWorkerRequest {
  const tenant = asString(input.tenant_id);
  const worker = input.worker ?? {
    worker_id: "",
    name: "",
    worker_type: "",
  };

  return {
    tenant,
    workerId: asString(worker.worker_id),
    workerCode: asString(worker.worker_code) || undefined,
    name: asString(worker.name),
    employmentType: asString(worker.worker_type) || undefined,
    phone: asString(worker.phone) || undefined,
    employer: asString(worker.employer) || undefined,
    permitType: asString(worker.permit_type) || undefined,
    paymentType: asString(worker.payment_type) || undefined,
    preferredLocations: asStringArray(worker.preferred_locations),
    remark: asString(worker.remark) || undefined,
    label: asString(worker.worker_display_label) || undefined,
    active: typeof worker.active === "boolean" ? worker.active : undefined,
    skills: asStringArray(worker.skills),
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as LegacyUpsertWorkerRequest;

    const tenantId = asString(body?.tenant_id).toLowerCase();
    const workerId = asString(body?.worker?.worker_id);
    const workerName = asString(body?.worker?.name);

    if (!tenantId) {
      return NextResponse.json(
        { ok: false, reason: "tenant_id is required" },
        { status: 400 }
      );
    }

    if (!workerId) {
      return NextResponse.json(
        { ok: false, reason: "worker.worker_id is required" },
        { status: 400 }
      );
    }

    if (!workerName) {
      return NextResponse.json(
        { ok: false, reason: "worker.name is required" },
        { status: 400 }
      );
    }

    const gatewayBase = getGatewayBase();

    if (!gatewayBase) {
      return NextResponse.json(
        { ok: false, reason: "AXTRACE_API_BASE is not configured" },
        { status: 500 }
      );
    }

    const upstreamUrl = `${gatewayBase}/scheduler/workers`;
    const upstreamBody = mapLegacyToGatewayBody(body);

    console.log("[scheduler worker upsert proxy] upstreamUrl =", upstreamUrl);
    console.log(
      "[scheduler worker upsert proxy] tenantId =",
      tenantId,
      "workerId =",
      workerId
    );

    const upstream = await fetch(upstreamUrl, {
      method: "POST",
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
          reason: extractErrorMessage(payload, "Failed to upsert worker."),
        },
        { status: upstream.status }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        tenant_id: tenantId,
        worker_id: workerId,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to upsert worker.";

    return NextResponse.json(
      { ok: false, reason: message },
      { status: 500 }
    );
  }
}