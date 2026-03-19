/* ======================================================================
   src/app/api/scheduler/master/worker/delete/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Worker Master Data DELETE endpoint for Scheduler Admin.

   This route supports:
   - deletion of worker from master data table

   Key design rules:
   - DO NOT modify other entities
   - DO NOT cascade delete (availability / assignments untouched)
   - ALWAYS tenant-scoped (TENANT#<tenant>)
   - SAFE for MVP (no destructive cross-entity operations)

   Request:
   {
     tenant_id: string,
     worker_id: string
   }

   Behavior:
   - Deletes worker record using:
       pk = TENANT#<TENANT_ID>
       sk = WORKER#<WORKER_ID>
   - No validation on downstream usage (scheduler remains unaffected)

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-18
   - ✅ ADD: /api/scheduler/master/workers/delete endpoint
   - ✅ ADD: tenant-scoped worker deletion using DynamoDB DeleteCommand
   - ✅ KEEP: safe MVP behavior (no cascading delete)
   - ✅ KEEP: backward compatibility with existing scheduler logic
   ====================================================================== */
   
import { NextResponse } from "next/server";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, DeleteCommand } from "@aws-sdk/lib-dynamodb";

function getDdbClient() {
  return DynamoDBDocumentClient.from(new DynamoDBClient({}));
}

type DeleteWorkerRequest = {
  tenant_id: string;
  worker_id: string;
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
    const body = (await req.json()) as DeleteWorkerRequest;

    const tenantId = (body.tenant_id || "").trim().toLowerCase();
    const workerId = (body.worker_id || "").trim();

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
      return NextResponse.json({
        ok: true,
        tenant_id: tenantId,
        worker_id: workerId,
        mocked: true,
      });
    }

    const ddb = getDdbClient();
    const tableName = getMasterTableByTenant(tenantId);

    await ddb.send(
      new DeleteCommand({
        TableName: tableName,
        Key: {
          pk: `TENANT#${tenantId.toUpperCase()}`,
          sk: `WORKER#${workerId}`,
        },
      })
    );

    return NextResponse.json({
      ok: true,
      tenant_id: tenantId,
      worker_id: workerId,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to delete worker.";
    return NextResponse.json({ ok: false, reason: message }, { status: 500 });
  }
}