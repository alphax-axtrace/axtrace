/* ======================================================================
   src/app/api/scheduler/publish/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler publish endpoint.

   This route:
   - validates scheduler publish request
   - computes publish summary / notification candidates
   - persists published assignments into DynamoDB for later reload
   - removes stale assignment rows when a slot is unassigned and republished
   - keeps AX_SCHEDULES aligned with the latest workspace publish state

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
   ====================================================================== */

import { NextResponse } from "next/server";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  DeleteCommand,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import { authorizeRequest } from "@/lib/auth/authorizeRequest";
import {
  publishSchedule,
  type SchedulerPublishInput,
  type SchedulerPublishSummary,
  type SchedulerNotificationCandidate,
} from "@/lib/scheduler/publishSchedule";

/* =========================================================
   Types
========================================================= */

type PublishReq = {
  appKey?: string;
  tenantId?: string;
  outputJson?: SchedulerPublishInput["outputJson"];
};

type PublishResponse = {
  ok: boolean;
  published: boolean;
  tenantId?: string | null;
  weekLabel?: string;
  summary?: SchedulerPublishSummary;
  notificationCandidates?: SchedulerNotificationCandidate[];
  reason?: string;
};

type PublishableSlot = {
  id?: string;
  date?: string;
  outlet_id?: string;
  outlet_name?: string;
  shift?: string;
  start?: string;
  end?: string;
  status?: string;
  assigned_worker_id?: string;
  assigned_worker_label?: string;
};

type PublishableWorker = {
  id?: string;
  name?: string;
  phone?: string;
};


const SCHEDULES_TABLE =
  process.env.SCHEDULES_TABLE ||
  process.env.AX_SCHEDULES_TABLE ||
  "AX_SCHEDULES";

function getDdbClient() {
  return DynamoDBDocumentClient.from(new DynamoDBClient({}));
}

/* =========================================================
   Safe helpers
========================================================= */

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function normalizeSlotStatus(v: unknown): string {
  return asString(v).toUpperCase();
}

function encodeKeyPart(v: string): string {
  return encodeURIComponent(v.trim());
}

function buildLegacyAssignmentSk(slot: PublishableSlot): string {
  const date = asString(slot.date);
  const outletId = asString(slot.outlet_id);
  const shift = asString(slot.shift);
  const start = asString(slot.start);
  const end = asString(slot.end);

  return [
    "ASSIGNMENT",
    encodeKeyPart(date),
    encodeKeyPart(outletId),
    encodeKeyPart(shift),
    encodeKeyPart(start),
    encodeKeyPart(end),
  ].join("#");
}

function buildAssignmentSk(slot: PublishableSlot): string {
  const legacy = buildLegacyAssignmentSk(slot);
  const slotId = asString(slot.id);

  if (!slotId) {
    return legacy;
  }

  return `${legacy}#${encodeKeyPart(slotId)}`;
}

function buildWorkerLookup(
  outputJson: SchedulerPublishInput["outputJson"]
): Map<string, PublishableWorker> {
  const workers = Array.isArray(outputJson?.state?.workers)
    ? (outputJson.state.workers as PublishableWorker[])
    : [];

  const map = new Map<string, PublishableWorker>();
  for (const worker of workers) {
    const workerId = asString(worker.id);
    if (workerId) {
      map.set(workerId, worker);
    }
  }
  return map;
}

function buildAssignmentItem(args: {
  tenantId: string;
  weekLabel: string;
  slot: PublishableSlot;
  worker?: PublishableWorker | null;
}): Record<string, unknown> {
  const { tenantId, weekLabel, slot, worker } = args;

  const date = asString(slot.date);
  const outletId = asString(slot.outlet_id);
  const outletName = asString(slot.outlet_name);
  const shift = asString(slot.shift);
  const start = asString(slot.start);
  const end = asString(slot.end);
  const workerId = asString(slot.assigned_worker_id);
  const workerLabel = asString(slot.assigned_worker_label);

  const workerName =
    asString(worker?.name) ||
    workerLabel.replace(/^[^-]+—\s*/, "").trim() ||
    workerLabel ||
    workerId;

  const workerPhone = asString(worker?.phone);

  return {
    pk: `TENANT#${tenantId}#DATE#${date}`,
    sk: [
      "RESTAURANT",
      encodeKeyPart(outletId),
      "SHIFT",
      encodeKeyPart(shift),
      "WORKER",
      encodeKeyPart(workerId),
      "SLOT",
      encodeKeyPart(asString(slot.id) || buildAssignmentSk(slot)),
    ].join("#"),

    tenant_id: tenantId,
    entity_type: "ASSIGNMENT",

    week_label: weekLabel,
    date,
    slot_id: asString(slot.id),

    outlet_id: outletId,
    outlet_name: outletName,
    restaurant_id: outletId,
    restaurant_name: outletName,

    shift,
    start,
    end,

    worker_id: workerId,
    worker_label: workerLabel,
    worker_name: workerName,
    worker_phone: workerPhone,

    status: "assigned",
    published_at: new Date().toISOString(),

    assignment_sk_legacy: buildLegacyAssignmentSk(slot),
    assignment_sk_v2: buildAssignmentSk(slot),
  };
}

async function deleteExistingRowsForSlot(args: {
  tenantId: string;
  slot: PublishableSlot;
}): Promise<void> {
  const ddb = getDdbClient();
  const { tenantId, slot } = args;

  const date = asString(slot.date);
  const outletId = asString(slot.outlet_id);
  const shift = asString(slot.shift);
  const start = asString(slot.start);
  const end = asString(slot.end);

  if (!date || !outletId || !shift || !start || !end) {
    return;
  }

  const pk = `TENANT#${tenantId}#DATE#${date}`;
  const slotToken = encodeKeyPart(asString(slot.id) || buildAssignmentSk(slot));
  const prefix = [
    "RESTAURANT",
    encodeKeyPart(outletId),
    "SHIFT",
    encodeKeyPart(shift),
  ].join("#");

  let lastEvaluatedKey: Record<string, unknown> | undefined = undefined;

  do {
    const resp = await ddb.send(
      new QueryCommand({
        TableName: SCHEDULES_TABLE,
        KeyConditionExpression: "pk = :pk AND begins_with(sk, :prefix)",
        ExpressionAttributeValues: {
          ":pk": pk,
          ":prefix": prefix,
        },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    const items = Array.isArray(resp.Items)
      ? (resp.Items as Array<Record<string, unknown>>)
      : [];

    for (const item of items) {
      const sk = asString(item.sk);
      if (!sk || !sk.includes(`#SLOT#${slotToken}`)) {
        continue;
      }

      await ddb.send(
        new DeleteCommand({
          TableName: SCHEDULES_TABLE,
          Key: { pk, sk },
        })
      );
    }

    lastEvaluatedKey = resp.LastEvaluatedKey as
      | Record<string, unknown>
      | undefined;
  } while (lastEvaluatedKey);
}

async function persistPublishedAssignments(args: {
  tenantId: string;
  weekLabel: string;
  outputJson: SchedulerPublishInput["outputJson"];
}): Promise<void> {
  const ddb = getDdbClient();
  const { tenantId, weekLabel, outputJson } = args;

  const rawSlots = Array.isArray(outputJson?.state?.slots)
    ? (outputJson.state.slots as PublishableSlot[])
    : [];

  const workerLookup = buildWorkerLookup(outputJson);

  const assignedSlots = rawSlots.filter((slot) => {
    const date = asString(slot.date);
    const outletId = asString(slot.outlet_id);
    const shift = asString(slot.shift);
    const start = asString(slot.start);
    const end = asString(slot.end);
    const workerId = asString(slot.assigned_worker_id);
    const status = normalizeSlotStatus(slot.status);

    return (
      Boolean(date) &&
      Boolean(outletId) &&
      Boolean(shift) &&
      Boolean(start) &&
      Boolean(end) &&
      status === "ASSIGNED" &&
      Boolean(workerId)
    );
  });

  for (const slot of assignedSlots) {
    const workerId = asString(slot.assigned_worker_id);

    await ddb.send(
      new PutCommand({
        TableName: SCHEDULES_TABLE,
        Item: buildAssignmentItem({
          tenantId,
          weekLabel,
          slot,
          worker: workerLookup.get(workerId) ?? null,
        }),
      })
    );
  }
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

    const result = publishSchedule({
      outputJson: body.outputJson,
    });

    if (tenantId === "demo") {
      return NextResponse.json(
        {
          ok: true,
          published: true,
          tenantId,
          weekLabel: result.weekLabel,
          summary: result.summary,
          notificationCandidates: result.notificationCandidates,
        } satisfies PublishResponse,
        { status: 200 }
      );
    }

    await persistPublishedAssignments({
      tenantId,
      weekLabel: result.weekLabel,
      outputJson: body.outputJson,
    });

    console.log("[/api/scheduler/publish] PUBLISH_REQUEST", {
      tenantId,
      weekLabel: result.weekLabel,
      totalSlots: result.summary.totalSlots,
      assignedSlots: result.summary.assignedSlots,
      unassignedSlots: result.summary.unassignedSlots,
      notificationCount: result.notificationCandidates.length,
      user: auth.context.sessionUser?.email || "(anonymous)",
    });

    return NextResponse.json(
      {
        ok: true,
        published: true,
        tenantId,
        weekLabel: result.weekLabel,
        summary: result.summary,
        notificationCandidates: result.notificationCandidates,
      } satisfies PublishResponse,
      { status: 200 }
    );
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