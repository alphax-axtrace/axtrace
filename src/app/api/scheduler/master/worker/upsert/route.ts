/* ======================================================================
   src/app/api/scheduler/master/worker/upsert/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Worker Master Data UPSERT endpoint for Scheduler Admin.

   This route supports:
   - create new worker
   - update existing worker
   - additive-safe extension of worker master data

   Key design rules:
   - DO NOT modify existing worker_id usage (scheduler dependency)
   - ALWAYS tenant-scoped (TENANT#<tenant>)
   - ALWAYS entity_type = WORKER
   - SAFE for MVP (no schema-breaking changes)

   Request:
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

   Behavior:
   - If worker exists → overwrite (PutItem)
   - If not → create new worker
   - Always preserve PK/SK pattern:
       pk = TENANT#<TENANT_ID>
       sk = WORKER#<WORKER_ID>

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-18
   - ✅ ADD: /api/scheduler/master/workers/upsert endpoint
   - ✅ ADD: tenant-scoped worker upsert using DynamoDB PutCommand
   - ✅ ADD: support extended worker attributes (worker_code, employer, permit_type, etc.)
   - ✅ ADD: safe defaults for optional fields (empty string / empty array)
   - ✅ ADD: worker_display_label support for UI rendering
   - ✅ KEEP: backward compatibility with existing scheduler worker_id usage
   ====================================================================== */

import { NextResponse } from "next/server";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

function getDdbClient() {
  return DynamoDBDocumentClient.from(new DynamoDBClient({}));
}

type UpsertWorkerRequest = {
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

function getMasterTableByTenant(tenantId: string): string {
  const normalizedTenantId = tenantId.trim().toLowerCase();

  if (normalizedTenantId === "infinix") {
    return "AX_SCHEDULER_MASTER_STAGING";
  }

  return process.env.AX_SCHEDULER_MASTER_TABLE || "AX_SCHEDULER_MASTER";
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as UpsertWorkerRequest;

    const tenantId = (body.tenant_id || "").trim().toLowerCase();
    const worker = body.worker;

    if (!tenantId) {
      return NextResponse.json(
        { ok: false, reason: "tenant_id is required" },
        { status: 400 }
      );
    }

    if (!worker?.worker_id?.trim()) {
      return NextResponse.json(
        { ok: false, reason: "worker.worker_id is required" },
        { status: 400 }
      );
    }

    if (!worker?.name?.trim()) {
      return NextResponse.json(
        { ok: false, reason: "worker.name is required" },
        { status: 400 }
      );
    }

    if (tenantId === "demo") {
      return NextResponse.json({
        ok: true,
        tenant_id: tenantId,
        worker_id: worker.worker_id,
        mocked: true,
      });
    }

    const ddb = getDdbClient();
    const tableName = getMasterTableByTenant(tenantId);
    const pk = `TENANT#${tenantId.toUpperCase()}`;
    const sk = `WORKER#${worker.worker_id}`;

    await ddb.send(
      new PutCommand({
        TableName: tableName,
        Item: {
          pk,
          sk,
          entity_type: "WORKER",

          worker_id: worker.worker_id.trim(),
          worker_code: (worker.worker_code || "").trim(),
          name: worker.name.trim(),
          worker_person_name: worker.name.trim(),
          worker_type: (worker.worker_type || "").trim(),
          phone: (worker.phone || "").trim(),

          employer: (worker.employer || "").trim(),
          permit_type: (worker.permit_type || "").trim(),
          payment_type: (worker.payment_type || "").trim(),
          preferred_locations: Array.isArray(worker.preferred_locations)
            ? worker.preferred_locations.map((x) => x.trim()).filter(Boolean)
            : [],
          preferred_location:
            Array.isArray(worker.preferred_locations) &&
            worker.preferred_locations.length > 0
              ? worker.preferred_locations[0].trim()
              : "",
          remark: (worker.remark || "").trim(),
          worker_display_label: (worker.worker_display_label || "").trim(),

          active: worker.active ?? true,
          scheduler_eligible: worker.active ?? true,
          skills: Array.isArray(worker.skills) ? worker.skills : [],
          updated_at: new Date().toISOString(),
        },
      })
    );

    return NextResponse.json({
      ok: true,
      tenant_id: tenantId,
      worker_id: worker.worker_id,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to upsert worker.";
    return NextResponse.json({ ok: false, reason: message }, { status: 500 });
  }
}