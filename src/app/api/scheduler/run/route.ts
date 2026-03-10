/* ======================================================================
   src/app/api/scheduler/run/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler Admin run endpoint.

   This route is used by SchedulerAdminPage to generate schedules.

   Tenant-aware MVP behavior:
   - demo tenant  → local demo scheduler output
   - real tenant  → real master-data-driven scheduler output_json for workspace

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
   ====================================================================== */

import { NextResponse } from "next/server";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import {
  runSchedulerDemo,
  type SchedulerDemoOutputJson,
} from "@/components/scheduler/demo/runSchedulerDemo";
import {
  hydrateSchedulerWeekFromMasterData,
  deriveDayOfWeekFromDate,
  type SchedulerMasterPayload,
  type SchedulerMasterRestaurant,
  type SchedulerMasterWorker,
  type SchedulerMasterAvailability,
  type SchedulerMasterShiftRequirement,
} from "@/components/scheduler/demo/hydrdateSchedulerWeek";
import { generateJobSlots } from "@/components/scheduler/engine/generateJobSlots";
import type {
  ContractRequirement,
  JobSlot,
  Skill,
  SchedulerInsights,
} from "@/components/scheduler/types";

type SchedulerRunRequest = {
  tenant_id?: string;
  schedule_date?: string;
};

type SchedulerRunApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  output_json?: SchedulerDemoOutputJson;
  reason?: string;
};

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const MASTER_TABLE =
  process.env.MASTER_TABLE ||
  process.env.AX_SCHEDULER_MASTER_TABLE ||
  "AX_SCHEDULER_MASTER";

function useMockMode(): boolean {
  const v = (process.env.SCHEDULER_ADMIN_USE_LOCAL_DEMO || "true")
    .trim()
    .toLowerCase();

  return ["1", "true", "yes", "y", "on"].includes(v);
}

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function asBoolean(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "true" || s === "1" || s === "yes" || s === "y";
  }
  return false;
}

function asNumber(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function asStringArray(v: unknown): string[] {
  if (Array.isArray(v)) {
    return v
      .map((x) => (typeof x === "string" ? x.trim() : ""))
      .filter(Boolean);
  }

  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return [];

    try {
      const parsed = JSON.parse(s) as unknown;
      if (Array.isArray(parsed)) {
        return parsed
          .map((x) => (typeof x === "string" ? x.trim() : ""))
          .filter(Boolean);
      }
    } catch {
      // ignore
    }

    try {
      const parsed = JSON.parse(s) as Array<Record<string, unknown>>;
      if (Array.isArray(parsed)) {
        return parsed
          .map((x) => {
            if (x && typeof x === "object" && typeof x.S === "string") {
              return x.S.trim();
            }
            return "";
          })
          .filter(Boolean);
      }
    } catch {
      // ignore
    }

    return s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }

  return [];
}

async function loadAllTenantItems(
  tenantId: string
): Promise<Record<string, unknown>[]> {
  const pk = `TENANT#${tenantId}`;
  const items: Record<string, unknown>[] = [];
  let lastEvaluatedKey: Record<string, unknown> | undefined = undefined;

  do {
    const resp = await ddb.send(
      new QueryCommand({
        TableName: MASTER_TABLE,
        KeyConditionExpression: "pk = :pk",
        ExpressionAttributeValues: {
          ":pk": pk,
        },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    const pageItems = Array.isArray(resp.Items)
      ? (resp.Items as Record<string, unknown>[])
      : [];

    items.push(...pageItems);
    lastEvaluatedKey = resp.LastEvaluatedKey as
      | Record<string, unknown>
      | undefined;
  } while (lastEvaluatedKey);

  return items;
}

function normalizeMasterItems(items: Record<string, unknown>[]): SchedulerMasterPayload {
  const restaurants: SchedulerMasterRestaurant[] = [];
  const workers: SchedulerMasterWorker[] = [];
  const availability: SchedulerMasterAvailability[] = [];
  const shift_requirements: SchedulerMasterShiftRequirement[] = [];

  for (const item of items) {
    const entityType = asString(item.entity_type);

    if (entityType === "RESTAURANT") {
      restaurants.push({
        restaurant_id: asString(item.restaurant_id),
        name: asString(item.name),
        location: asString(item.location),
        priority: asString(item.priority),
        active: asBoolean(item.active),
      });
      continue;
    }

    if (entityType === "WORKER") {
      workers.push({
        worker_id: asString(item.worker_id),
        name: asString(item.name),
        worker_type: asString(item.worker_type),
        skills: asStringArray(item.skills),
        preferred_locations: asStringArray(item.preferred_locations),
        phone: asString(item.phone),
        active: asBoolean(item.active),
      });
      continue;
    }

    if (entityType === "AVAILABILITY") {
      availability.push({
        worker_id: asString(item.worker_id),
        date: asString(item.date),
        available: asBoolean(item.available),
        preferred_shift: asString(item.preferred_shift),
      });
      continue;
    }

    if (entityType === "SHIFT_REQUIREMENT") {
      shift_requirements.push({
        restaurant_id: asString(item.restaurant_id),
        date: asString(item.date),
        shift: asString(item.shift),
        required_workers: asNumber(item.required_workers),
        required_skill: asString(item.required_skill),
      });
    }
  }

  return {
    restaurants,
    workers,
    availability,
    shift_requirements,
  };
}

function splitShiftRange(shift: string): { start: string; end: string } {
  const trimmed = shift.trim();
  if (!trimmed) {
    return { start: "", end: "" };
  }

  const parts = trimmed.split("-");
  if (parts.length >= 2) {
    return {
      start: parts[0]?.trim() || "",
      end: parts[1]?.trim() || "",
    };
  }

  return {
    start: trimmed,
    end: "",
  };
}

function buildContractRequirements(
  master: SchedulerMasterPayload,
  scheduleDate: string
): Array<ContractRequirement & { date?: string }> {
  const requirements = Array.isArray(master.shift_requirements)
    ? master.shift_requirements
    : [];

  return requirements
    .filter((item) => {
      const itemDate = asString(item.date);
      return !scheduleDate || itemDate === scheduleDate;
    })
    .map((item) => {
      const { start, end } = splitShiftRange(item.shift);
      const itemDate = asString(item.date);

      return {
        outlet_id: item.restaurant_id,
        dow: deriveDayOfWeekFromDate(itemDate),
        date: itemDate,
        shift: item.shift,
        start,
        end,
        required_headcount: item.required_workers,
        required_skills: item.required_skill
          ? ([item.required_skill] as Skill[])
          : [],
      };
    });
}

function buildOpenShiftSlots(rawSlots: JobSlot[]): JobSlot[] {
  return rawSlots.map((slot) => ({
    ...slot,
    status: "UNASSIGNED" as const,
    assigned_worker_id: undefined,
    assigned_worker_label: undefined,
    flags: Array.isArray(slot.flags) ? slot.flags : [],
  }));
}

function buildInitialAssignedHoursByWorker(
  workers: SchedulerMasterPayload["workers"]
): Record<string, number> {
  const result: Record<string, number> = {};

  for (const worker of workers) {
    const workerId = asString(worker.worker_id);
    if (workerId) {
      result[workerId] = 0;
    }
  }

  return result;
}

function buildInitialInsights(args: {
  weekLabel: string;
  workers: SchedulerMasterPayload["workers"];
  unassignedSlots: number;
}): SchedulerInsights {
  const { weekLabel, workers, unassignedSlots } = args;

  const ftCount = workers.filter(
    (w) => asString(w.worker_type).toLowerCase() === "full_time"
  ).length;

  const ptCount = workers.filter(
    (w) => asString(w.worker_type).toLowerCase() === "part_time"
  ).length;

  const totalWorkers = workers.length;

  return {
    week_label: weekLabel,
    ft_count: ftCount,
    pt_count: ptCount,
    submissions: {
      received: totalWorkers,
      total: totalWorkers,
    },
    rules_label: "Initial weekly open shifts generated. No auto-assignment applied yet.",
    confidence: 0,
    gaps: [],
    conflicts: [],
    fairness: {
      avg_pt_hours: 0,
      top: [],
      bottom: [],
    },
    recommendations: [
      {
        text: "Run Auto Assign to generate the first proposed schedule.",
        impact: `Current open shifts: ${unassignedSlots}`,
      },
    ],
  };
}

function buildRealOutputJson(args: {
  tenantId: string;
  scheduleDate: string;
  master: SchedulerMasterPayload;
}): SchedulerDemoOutputJson {
  const { scheduleDate, master } = args;

  const hydrated = hydrateSchedulerWeekFromMasterData(master, scheduleDate);

  const requirements = buildContractRequirements(master, scheduleDate);

  const generatedSlots = generateJobSlots({
    weekStart: scheduleDate,
    outlets: hydrated.outlets,
    requirements,
  });

  const openShiftSlots = buildOpenShiftSlots(generatedSlots);
  const unassignedSlots = openShiftSlots.length;

  const initialInsights = buildInitialInsights({
    weekLabel: hydrated.week.label,
    workers: master.workers,
    unassignedSlots,
  });

  return {
    kind: "scheduler_demo_v1",
    state: {
      ...hydrated,
      slots: openShiftSlots,
      insights: initialInsights,
      assignedHoursByWorker: buildInitialAssignedHoursByWorker(master.workers),
    },
    policy: hydrated.policy,
    insights: initialInsights,
    meta: {
      weekLabel: hydrated.week.label,
      confidencePct: 0,
      unassignedSlots,
    },
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as SchedulerRunRequest;

    const tenantId =
      typeof body.tenant_id === "string" && body.tenant_id.trim()
        ? body.tenant_id.trim().toLowerCase()
        : "infinix";

    const scheduleDate =
      typeof body.schedule_date === "string" && body.schedule_date.trim()
        ? body.schedule_date.trim()
        : "";

    if (!scheduleDate) {
      return NextResponse.json(
        {
          ok: false,
          reason: "schedule_date is required",
        } satisfies SchedulerRunApiResponse,
        { status: 400 }
      );
    }

    // =========================================================
    // DEMO TENANT
    // =========================================================
    if (tenantId === "demo" || useMockMode()) {
      const demo = runSchedulerDemo("init");

      return NextResponse.json({
        ok: true,
        source: "demo",
        tenant_id: tenantId,
        schedule_date: scheduleDate,
        output_json: demo.outputs.output_json,
      } satisfies SchedulerRunApiResponse);
    }

    // =========================================================
    // REAL TENANT
    // =========================================================
    const items = await loadAllTenantItems(tenantId);
    const master = normalizeMasterItems(items);
    const outputJson = buildRealOutputJson({
      tenantId,
      scheduleDate,
      master,
    });

    return NextResponse.json({
      ok: true,
      source: "real_master_run",
      tenant_id: tenantId,
      schedule_date: scheduleDate,
      output_json: outputJson,
    } satisfies SchedulerRunApiResponse);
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