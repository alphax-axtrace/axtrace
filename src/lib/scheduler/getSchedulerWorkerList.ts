/* ======================================================================
   src/lib/scheduler/getSchedulerWorkerList.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler worker list loader for Master Data Workers tab.

   This module:
   - resolves tenant from query
   - returns demo worker list for demo tenant
   - reads worker list from DynamoDB for live tenants
   - normalizes response into SchedulerWorkersTab contract

   This module does NOT:
   - contain NextResponse logic
   - depend on route-layer objects
   - change the existing frontend API contract

   DESIGN
   ----------------------------------------------------------------------
   Thin-route compatible:
   - route delegates all logic here
   - response shape stays stable
   - demo tenant is supported explicitly
   - additive-only change

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-05
   - ADD: extract worker list logic from route into lib
   - ADD: demo fallback for demo tenant
   - KEEP: DynamoDB-backed live tenant reads
   - KEEP: normalized worker list response contract
   ====================================================================== */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";

type RawWorkerItem = {
  pk?: string;
  sk?: string;
  entity_type?: string;

  worker_id?: string;
  worker_code?: string;
  name?: string;
  worker_person_name?: string;
  worker_type?: string;
  employment_type?: string;

  preferred_location?: string;
  preferred_locations?: string[];
  skills?: string[];

  phone?: string;
  active?: boolean;
  employer?: string;
  permit_type?: string;
  payment_type?: string;
  remark?: string;
  school?: string;

  planning_label?: string;
  worker_display_label?: string;

  workerId?: string;
  workerCode?: string;
  workerName?: string;
  employmentType?: string;
  preferredLocation?: string;
  preferredLocations?: string[];
  workerDisplayLabel?: string;
};

export type WorkerListResponseItem = {
  worker_id: string;
  worker_code: string;
  name: string;
  worker_type: string;
  preferred_location: string;
  preferred_locations: string[];
  skills: string[];
  phone: string;
  active: boolean;
  employer: string;
  permit_type: string;
  payment_type: string;
  remark: string;
  school: string;
  planning_label: string;
  worker_display_label: string;
  workerId: string;
  workerCode: string;
  workerName: string;
  employmentType: string;
  preferredLocation: string;
  preferredLocations: string[];
  workerDisplayLabel: string;
};

export type WorkerListApiResponse = {
  ok: boolean;
  tenant_id?: string;
  count?: number;
  items?: WorkerListResponseItem[];
  reason?: string;
};

const dynamoClient = new DynamoDBClient({
  region:
    process.env.AWS_REGION ||
    process.env.NEXT_AWS_REGION ||
    process.env.AWS_DEFAULT_REGION ||
    "ap-southeast-1",
});

const docClient = DynamoDBDocumentClient.from(dynamoClient, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

function resolveMasterTableName(tenantId: string): string {
  const normalizedTenant = tenantId.trim().toLowerCase();

  if (normalizedTenant === "infinix") {
    return (
      process.env.AX_SCHEDULER_MASTER_STAGING ||
      "AX_SCHEDULER_MASTER_STAGING"
    );
  }

  return process.env.AX_SCHEDULER_MASTER || "AX_SCHEDULER_MASTER";
}

function normalizeWorkerTypeForUi(value?: string): string {
  const normalized = (value ?? "").trim().toLowerCase();

  if (normalized === "full_time" || normalized === "ft") return "FT";
  if (normalized === "part_time" || normalized === "pt") return "PT";

  return value?.trim() || "";
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function normalizeWorkerItem(item: RawWorkerItem): WorkerListResponseItem | null {
  const workerId = (item.worker_id || item.workerId || "").trim();
  const workerCode = (item.worker_code || item.workerCode || "").trim();
  const workerName = (
    item.workerName ||
    item.name ||
    item.worker_person_name ||
    ""
  ).trim();

  const workerType = (
    item.worker_type ||
    item.employmentType ||
    item.employment_type ||
    ""
  ).trim();

  if (!workerId) return null;

  const preferredLocation = (
    item.preferred_location ||
    item.preferredLocation ||
    ""
  ).trim();

  const preferredLocations = toStringArray(
    item.preferred_locations || item.preferredLocations || []
  );

  const skills = toStringArray(item.skills || []);

  const active = typeof item.active === "boolean" ? item.active : true;

  const employer = (item.employer || "").trim();
  const permitType = (item.permit_type || "").trim();
  const paymentType = (item.payment_type || "").trim();
  const remark = (item.remark || "").trim();
  const school = (item.school || "").trim();
  const planningLabel = (item.planning_label || "").trim();
  const workerDisplayLabel = (
    item.worker_display_label ||
    item.workerDisplayLabel ||
    item.planning_label ||
    ""
  ).trim();

  const phone = (item.phone || "").trim();

  const resolvedPreferredLocations =
    preferredLocations.length > 0
      ? preferredLocations
      : preferredLocation
        ? [preferredLocation]
        : [];

  return {
    worker_id: workerId,
    worker_code: workerCode,
    name: workerName || workerId,
    worker_type: workerType,
    preferred_location: preferredLocation,
    preferred_locations: resolvedPreferredLocations,
    skills,
    phone,
    active,
    employer,
    permit_type: permitType,
    payment_type: paymentType,
    remark,
    school,
    planning_label: planningLabel,
    worker_display_label: workerDisplayLabel,

    workerId,
    workerCode: workerCode,
    workerName: workerName || workerId,
    employmentType: normalizeWorkerTypeForUi(workerType),
    preferredLocation: preferredLocation,
    preferredLocations: resolvedPreferredLocations,
    workerDisplayLabel: workerDisplayLabel,
  };
}

function scoreWorkerCompleteness(item: WorkerListResponseItem): number {
  return [
    item.phone,
    item.employer,
    item.permit_type,
    item.payment_type,
    item.school,
    item.preferred_location,
    item.remark,
  ].filter(Boolean).length;
}

function buildDemoWorkerItems(): WorkerListResponseItem[] {
  return [
    {
      worker_id: "w001",
      worker_code: "W001",
      name: "John Demo",
      worker_type: "full_time",
      preferred_location: "TAMPINES",
      preferred_locations: ["TAMPINES"],
      skills: ["Cashier", "Service"],
      phone: "90000001",
      active: true,
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Monthly",
      remark: "",
      school: "",
      planning_label: "",
      worker_display_label: "John Demo",
      workerId: "w001",
      workerCode: "W001",
      workerName: "John Demo",
      employmentType: "FT",
      preferredLocation: "TAMPINES",
      preferredLocations: ["TAMPINES"],
      workerDisplayLabel: "John Demo",
    },
    {
      worker_id: "w002",
      worker_code: "W002",
      name: "Mary Demo",
      worker_type: "part_time",
      preferred_location: "PASIR RIS",
      preferred_locations: ["PASIR RIS"],
      skills: ["Kitchen", "Service"],
      phone: "90000002",
      active: true,
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Hourly",
      remark: "",
      school: "",
      planning_label: "",
      worker_display_label: "Mary Demo",
      workerId: "w002",
      workerCode: "W002",
      workerName: "Mary Demo",
      employmentType: "PT",
      preferredLocation: "PASIR RIS",
      preferredLocations: ["PASIR RIS"],
      workerDisplayLabel: "Mary Demo",
    },
    {
      worker_id: "w003",
      worker_code: "W003",
      name: "Ali Demo",
      worker_type: "part_time",
      preferred_location: "TAMPINES",
      preferred_locations: ["TAMPINES"],
      skills: ["Kitchen"],
      phone: "90000003",
      active: true,
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Hourly",
      remark: "",
      school: "",
      planning_label: "",
      worker_display_label: "Ali Demo",
      workerId: "w003",
      workerCode: "W003",
      workerName: "Ali Demo",
      employmentType: "PT",
      preferredLocation: "TAMPINES",
      preferredLocations: ["TAMPINES"],
      workerDisplayLabel: "Ali Demo",
    },
    {
      worker_id: "w004",
      worker_code: "W004",
      name: "Siti Demo",
      worker_type: "full_time",
      preferred_location: "TAMPINES",
      preferred_locations: ["TAMPINES", "PASIR RIS"],
      skills: ["Service", "Supervisor"],
      phone: "90000004",
      active: true,
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Monthly",
      remark: "",
      school: "",
      planning_label: "",
      worker_display_label: "Siti Demo",
      workerId: "w004",
      workerCode: "W004",
      workerName: "Siti Demo",
      employmentType: "FT",
      preferredLocation: "TAMPINES",
      preferredLocations: ["TAMPINES", "PASIR RIS"],
      workerDisplayLabel: "Siti Demo",
    },
  ].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getSchedulerWorkerList(
  req: Request
): Promise<{ status: number; body: WorkerListApiResponse }> {
  const url = new URL(req.url);
  const tenantId = (url.searchParams.get("tenant_id") || "").trim();

  if (!tenantId) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "tenant_id is required.",
      },
    };
  }

  if (tenantId.toLowerCase() === "demo") {
    const items = buildDemoWorkerItems();

    return {
      status: 200,
      body: {
        ok: true,
        tenant_id: tenantId,
        count: items.length,
        items,
      },
    };
  }

  const tableName = resolveMasterTableName(tenantId);
  const pk = `TENANT#${tenantId.trim().toUpperCase()}`;

  const result = await docClient.send(
    new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: "pk = :pk AND begins_with(sk, :skPrefix)",
      ExpressionAttributeValues: {
        ":pk": pk,
        ":skPrefix": "WORKER#",
      },
    })
  );

  const rawItems = Array.isArray(result.Items)
    ? (result.Items as RawWorkerItem[])
    : [];

  const dedupedMap = new Map<string, WorkerListResponseItem>();

  for (const raw of rawItems) {
    const normalized = normalizeWorkerItem(raw);
    if (!normalized) continue;

    const existing = dedupedMap.get(normalized.worker_id);

    if (!existing) {
      dedupedMap.set(normalized.worker_id, normalized);
      continue;
    }

    if (scoreWorkerCompleteness(normalized) >= scoreWorkerCompleteness(existing)) {
      dedupedMap.set(normalized.worker_id, normalized);
    }
  }

  const items = Array.from(dedupedMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  return {
    status: 200,
    body: {
      ok: true,
      tenant_id: tenantId,
      count: items.length,
      items,
    },
  };
}