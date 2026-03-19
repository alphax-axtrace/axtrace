/* ======================================================================
   src/app/api/scheduler/results/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler results endpoint for Scheduler Admin.

   This route supports:
   - demo tenant → demo scheduler results derived from SchedulerDemoOutputJson
   - real tenant → real scheduler results read directly from AX_SCHEDULES

   MVP response shape:
   {
     ok: true,
     source: "demo_results" | "dynamodb_results",
     tenant_id: "demo" | "infinix",
     schedule_date: "2026-03-10",
     start_date: "2026-03-10",
     end_date: "2026-03-16",
     schedule_rows: [...]
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ ADD: /api/scheduler/results endpoint
   - ✅ ADD: direct DynamoDB read from AX_SCHEDULES for real tenants
   - ✅ ADD: tenant=demo path using SchedulerDemoOutputJson
   - ✅ UPDATE: results route is now tenant-aware for demo and real data
   - ✅ KEEP: tenant_id + schedule_date driven filtering for MVP
   - ✅ KEEP: flat schedule_rows response for Scheduler Admin results table

   2026-03-11
   - ✅ ADD: compatible support for date-range query using start_date + end_date
   - ✅ KEEP: backward compatibility with schedule_date single-day query
   - ✅ ADD: demo results path now supports inclusive date range filtering
   - ✅ ADD: DynamoDB results path now supports inclusive date range filtering
   - ✅ ADD: response now includes start_date + end_date when resolved
   ====================================================================== */

import { NextResponse } from "next/server";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import {
  runSchedulerDemo,
  type SchedulerDemoOutputJson,
} from "@/components/scheduler/demo/runSchedulerDemo";


type SchedulerResultsRow = {
  tenant_id: string;
  restaurant_id: string;
  restaurant_name: string;
  date: string;
  shift: string;
  worker_id: string;
  worker_name: string;
  worker_phone: string;
  status: string;
};

type SchedulerResultsApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  start_date?: string;
  end_date?: string;
  schedule_rows?: SchedulerResultsRow[];
  reason?: string;
};


const SCHEDULES_TABLE =
  process.env.SCHEDULES_TABLE ||
  process.env.AX_SCHEDULES_TABLE ||
  "AX_SCHEDULES";

function getDdbClient() {
  return DynamoDBDocumentClient.from(new DynamoDBClient({}));
}

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function normalizeScheduleRow(item: Record<string, unknown>): SchedulerResultsRow {
  return {
    tenant_id: asString(item.tenant_id),
    restaurant_id: asString(item.restaurant_id),
    restaurant_name: asString(item.restaurant_name),
    date: asString(item.date),
    shift: asString(item.shift),
    worker_id: asString(item.worker_id),
    worker_name: asString(item.worker_name),
    worker_phone: asString(item.worker_phone),
    status: asString(item.status) || "assigned",
  };
}

function normalizeDemoShift(shift: string): string {
  const s = shift.trim().toUpperCase();

  if (s === "MORNING") return "MORNING";
  if (s === "NIGHT") return "NIGHT";

  return shift.trim();
}

function isIsoDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function normalizeDateRange(args: {
  scheduleDate?: string;
  startDate?: string;
  endDate?: string;
}): { startDate: string; endDate: string; scheduleDate: string } | null {
  const scheduleDate = (args.scheduleDate || "").trim();
  const rawStart = (args.startDate || "").trim();
  const rawEnd = (args.endDate || "").trim();

  if (scheduleDate) {
    if (!isIsoDateString(scheduleDate)) return null;
    return {
      startDate: scheduleDate,
      endDate: scheduleDate,
      scheduleDate,
    };
  }

  if (!rawStart || !rawEnd) {
    return null;
  }

  if (!isIsoDateString(rawStart) || !isIsoDateString(rawEnd)) {
    return null;
  }

  const startDate = rawStart <= rawEnd ? rawStart : rawEnd;
  const endDate = rawStart <= rawEnd ? rawEnd : rawStart;

  return {
    startDate,
    endDate,
    scheduleDate: startDate,
  };
}

function isDateWithinInclusiveRange(
  value: string,
  startDate: string,
  endDate: string
): boolean {
  if (!value) return false;
  return value >= startDate && value <= endDate;
}

function buildDemoScheduleRows(
  tenantId: string,
  scheduleDate: string,
  startDate: string,
  endDate: string
): SchedulerResultsRow[] {
  const demoOutput: SchedulerDemoOutputJson =
    runSchedulerDemo("init", scheduleDate).outputs.output_json;

  const state = demoOutput.state;
  const slots = Array.isArray(state?.slots) ? state.slots : [];
  const workers = Array.isArray(state?.workers) ? state.workers : [];
  const outlets = Array.isArray(state?.outlets) ? state.outlets : [];

  const workerNameById = new Map<string, string>();
  for (const worker of workers as Array<Record<string, unknown>>) {
    const workerId = asString(worker.id);
    const workerName = asString(worker.name);
    if (workerId) {
      workerNameById.set(workerId, workerName);
    }
  }

  const outletNameById = new Map<string, string>();
  for (const outlet of outlets as Array<Record<string, unknown>>) {
    const outletId = asString(outlet.id);
    const outletName = asString(outlet.name);
    if (outletId) {
      outletNameById.set(outletId, outletName);
    }
  }

  const rows: SchedulerResultsRow[] = [];

  for (const slot of slots as Array<Record<string, unknown>>) {
    const slotDate = asString(slot.date);
    if (!isDateWithinInclusiveRange(slotDate, startDate, endDate)) continue;

    const restaurantId = asString(slot.outlet_id);
    const workerId = asString(slot.assigned_worker_id);
    const slotStatus = asString(slot.status).toUpperCase();

    rows.push({
      tenant_id: tenantId,
      restaurant_id: restaurantId,
      restaurant_name: outletNameById.get(restaurantId) || restaurantId,
      date: slotDate,
      shift: normalizeDemoShift(asString(slot.shift)),
      worker_id: workerId,
      worker_name:
        workerNameById.get(workerId) || asString(slot.assigned_worker_label),
      worker_phone: "",
      status: slotStatus ? slotStatus.toLowerCase() : "unassigned",
    });
  }

  rows.sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;

    const restaurantCompare = a.restaurant_name.localeCompare(b.restaurant_name);
    if (restaurantCompare !== 0) return restaurantCompare;

    const shiftCompare = a.shift.localeCompare(b.shift);
    if (shiftCompare !== 0) return shiftCompare;

    return a.worker_name.localeCompare(b.worker_name);
  });

  return rows;
}

async function loadScheduleRows(
  tenantId: string,
  startDate: string,
  endDate: string
): Promise<SchedulerResultsRow[]> {
  const ddb = getDdbClient();
  const rows: SchedulerResultsRow[] = [];
  let lastEvaluatedKey: Record<string, unknown> | undefined = undefined;

  do {
    const resp = await ddb.send(
      new ScanCommand({
        TableName: SCHEDULES_TABLE,
        FilterExpression:
          "tenant_id = :tenant_id AND #date BETWEEN :start_date AND :end_date",
        ExpressionAttributeNames: {
          "#date": "date",
        },
        ExpressionAttributeValues: {
          ":tenant_id": tenantId,
          ":start_date": startDate,
          ":end_date": endDate,
        },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    const items = Array.isArray(resp.Items)
      ? (resp.Items as Record<string, unknown>[])
      : [];

    for (const item of items) {
      rows.push(normalizeScheduleRow(item));
    }

    lastEvaluatedKey = resp.LastEvaluatedKey as
      | Record<string, unknown>
      | undefined;
  } while (lastEvaluatedKey);

  rows.sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;

    const restaurantCompare = a.restaurant_name.localeCompare(b.restaurant_name);
    if (restaurantCompare !== 0) return restaurantCompare;

    const shiftCompare = a.shift.localeCompare(b.shift);
    if (shiftCompare !== 0) return shiftCompare;

    return a.worker_name.localeCompare(b.worker_name);
  });

  return rows;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);

    const tenantId = (url.searchParams.get("tenant_id") || "")
      .trim()
      .toLowerCase();

    const scheduleDate = (url.searchParams.get("schedule_date") || "").trim();
    const startDate = (url.searchParams.get("start_date") || "").trim();
    const endDate = (url.searchParams.get("end_date") || "").trim();

    if (!tenantId) {
      return NextResponse.json(
        {
          ok: false,
          reason: "tenant_id is required",
        } satisfies SchedulerResultsApiResponse,
        { status: 400 }
      );
    }

    const resolvedRange = normalizeDateRange({
      scheduleDate,
      startDate,
      endDate,
    });

    if (!resolvedRange) {
      return NextResponse.json(
        {
          ok: false,
          reason:
            "Either schedule_date or both start_date and end_date are required in YYYY-MM-DD format",
        } satisfies SchedulerResultsApiResponse,
        { status: 400 }
      );
    }

    if (tenantId === "demo") {
      return NextResponse.json({
        ok: true,
        source: "demo_results",
        tenant_id: tenantId,
        schedule_date: resolvedRange.scheduleDate,
        start_date: resolvedRange.startDate,
        end_date: resolvedRange.endDate,
        schedule_rows: buildDemoScheduleRows(
          tenantId,
          resolvedRange.scheduleDate,
          resolvedRange.startDate,
          resolvedRange.endDate
        ),
      } satisfies SchedulerResultsApiResponse);
    }

    const scheduleRows = await loadScheduleRows(
      tenantId,
      resolvedRange.startDate,
      resolvedRange.endDate
    );

    return NextResponse.json({
      ok: true,
      source: "dynamodb_results",
      tenant_id: tenantId,
      schedule_date: resolvedRange.scheduleDate,
      start_date: resolvedRange.startDate,
      end_date: resolvedRange.endDate,
      schedule_rows: scheduleRows,
    } satisfies SchedulerResultsApiResponse);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to load scheduler results.";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      } satisfies SchedulerResultsApiResponse,
      { status: 500 }
    );
  }
}