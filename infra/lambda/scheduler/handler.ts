/* ======================================================================
   infra/lambda/scheduler/handler.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler master Lambda using the same gateway-first infra pattern as Claims.

   Supports:
   - GET /master
   - GET /workers
   - GET /locations
   - POST /workers
   - DELETE /workers/{workerId}

   Backward-compatible legacy aliases:
   - GET /scheduler/master
   - GET /scheduler/workers
   - GET /scheduler/locations
   - POST /scheduler/master/worker/upsert
   - POST /scheduler/master/worker/delete

   SINGLE-TABLE ASSUMPTION
   ----------------------------------------------------------------------
   PK = TENANT#{TENANT_ID}
   SK patterns:
   - LOCATION#{locationId}
   - WORKER#{workerId}
   - WORKER#{workerId}#LOCATION#{locationId}
   - WORKER#{workerId}#POSITION#{positionId}

   RESPONSE CONTRACT
   ----------------------------------------------------------------------
   GET /master
   {
     ok: true,
     tenant: "infinix",
     data: {
       locations: [],
       workers: [],
       workerLocations: [],
       workerPositions: []
     }
   }

   GET /workers
   {
     ok: true,
     tenant: "infinix",
     items: []
   }

   GET /locations
   {
     ok: true,
     tenant: "infinix",
     items: []
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-19
   - ✅ ADD: initial Scheduler Lambda aligned to Claims routing style
   - ✅ ADD: support both stripped and non-stripped /scheduler base path routing
   - ✅ ADD: support GET /master, /workers, /locations
   - ✅ ADD: support POST /workers and legacy /master/worker/upsert
   - ✅ ADD: support DELETE /workers/{workerId} and legacy /master/worker/delete
   - ✅ ADD: normalize single-table scheduler master records into gateway response
   - ✅ ADD: remove need for direct DynamoDB access from Next.js scheduler routes
   ====================================================================== */

import {
  DeleteCommand,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";

import { db } from "../common/db";

type EventHeaders = Record<string, string | undefined>;
type QueryParams = Record<string, string>;

type LambdaEvent = {
  body?: string | null;
  rawPath?: string;
  path?: string;
  resource?: string;
  httpMethod?: string;
  headers?: EventHeaders | null;
  queryStringParameters?: QueryParams | null;
  pathParameters?: Record<string, string | undefined> | null;
  requestContext?: {
    http?: {
      method?: string;
      path?: string;
    };
  };
};

type LambdaResponse = {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
};

type UnknownRecord = Record<string, unknown>;

type SchedulerLocation = {
  locationId: string;
  locationName: string;
  countryCode?: string;
  timeZone?: string;
  status?: string;
};

type SchedulerWorker = {
  workerId: string;
  name: string;
  label?: string;
  employmentType?: string;
  status?: string;
  active?: boolean;
  eligible?: boolean;
  preferredLocation?: string;
  phone?: string;
  workerCode?: string;
  employer?: string;
  permitType?: string;
  paymentType?: string;
  remark?: string;
};

type SchedulerWorkerLocation = {
  workerId: string;
  locationId: string;
  locationName?: string;
};

type SchedulerWorkerPosition = {
  workerId: string;
  positionId: string;
  positionName?: string;
};

type SchedulerMasterData = {
  locations: SchedulerLocation[];
  workers: SchedulerWorker[];
  workerLocations: SchedulerWorkerLocation[];
  workerPositions: SchedulerWorkerPosition[];
};

type WorkerUpsertBody = {
  tenant?: string;
  tenant_id?: string;
  workerId?: string;
  worker_id?: string;
  name?: string;
  label?: string;
  employmentType?: string;
  employment_type?: string;
  status?: string;
  active?: boolean | string;
  eligible?: boolean | string;
  preferredLocation?: string;
  preferred_location?: string;
  preferredLocations?: string[];
  preferred_locations?: string[];
  phone?: string;
  workerCode?: string;
  worker_code?: string;
  employer?: string;
  permitType?: string;
  permit_type?: string;
  paymentType?: string;
  payment_type?: string;
  remark?: string;
  skills?: string[];
};

function json(statusCode: number, body: unknown): LambdaResponse {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers":
        "Content-Type,authorization,x-requested-with,x-tenant-id",
      "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    },
    body: JSON.stringify(body),
  };
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const s = value.trim().toLowerCase();
    return (
      s === "true" ||
      s === "1" ||
      s === "yes" ||
      s === "y" ||
      s === "active" ||
      s === "eligible"
    );
  }
  return false;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => asString(v))
    .filter((v) => Boolean(v));
}

function uniqueStrings(items: string[]): string[] {
  return Array.from(new Set(items.map((v) => v.trim()).filter(Boolean)));
}

function parseBody<T>(event: LambdaEvent): T {
  if (!event.body) return {} as T;

  try {
    return JSON.parse(event.body) as T;
  } catch {
    return {} as T;
  }
}

function getPath(event: LambdaEvent): string {
  return event.rawPath || event.requestContext?.http?.path || event.path || "";
}

function getMethod(event: LambdaEvent): string {
  return event.requestContext?.http?.method || event.httpMethod || "GET";
}

function normalizePath(input: string): string {
  const p = (input || "").trim();
  if (!p) return "/";
  const withLeading = p.startsWith("/") ? p : `/${p}`;
  const collapsed = withLeading.replace(/\/{2,}/g, "/");
  if (collapsed.length > 1 && collapsed.endsWith("/")) {
    return collapsed.slice(0, -1);
  }
  return collapsed;
}

function stripSchedulerPrefix(path: string): string {
  const normalized = normalizePath(path);
  if (normalized === "/scheduler") return "/";
  if (normalized.startsWith("/scheduler/")) {
    return normalized.slice("/scheduler".length) || "/";
  }
  return normalized;
}

function isMasterPath(path: string): boolean {
  const normalized = stripSchedulerPrefix(path);
  return normalized === "/master" || normalized === "/";
}

function isWorkersPath(path: string): boolean {
  const normalized = stripSchedulerPrefix(path);
  return normalized === "/workers";
}

function isLocationsPath(path: string): boolean {
  const normalized = stripSchedulerPrefix(path);
  return normalized === "/locations";
}

function isLegacyWorkerUpsertPath(path: string): boolean {
  const normalized = stripSchedulerPrefix(path);
  return normalized === "/master/worker/upsert";
}

function isLegacyWorkerDeletePath(path: string): boolean {
  const normalized = stripSchedulerPrefix(path);
  return normalized === "/master/worker/delete";
}

function isWorkerDeletePath(path: string): boolean {
  const normalized = stripSchedulerPrefix(path);
  return /^\/workers\/[^/]+$/.test(normalized);
}

function extractWorkerIdFromPath(path: string): string {
  const normalized = stripSchedulerPrefix(path);
  const match = normalized.match(/^\/workers\/([^/]+)$/);
  return match ? decodeURIComponent(match[1]) : "";
}

function getSchedulerMasterTable(): string {
  return (
    process.env.SCHEDULER_MASTER_TABLE ||
    process.env.AX_SCHEDULER_MASTER_TABLE ||
    process.env.AX_SCHEDULER_MASTER_STAGING ||
    ""
  ).trim();
}

function getTenantId(event: LambdaEvent, body?: UnknownRecord): string {
  const query = event.queryStringParameters || {};
  const headers = event.headers || {};

  const raw =
    asString(query.tenant) ||
    asString(query.tenant_id) ||
    asString(headers["x-tenant-id"]) ||
    asString(body?.tenant) ||
    asString(body?.tenant_id);

  return raw.toLowerCase();
}

function tenantPk(tenantId: string): string {
  return `TENANT#${tenantId.toUpperCase()}`;
}

async function loadAllTenantItems(tenantId: string): Promise<UnknownRecord[]> {
  const table = getSchedulerMasterTable();

  if (!table) {
    throw new Error("SCHEDULER_MASTER_TABLE is not configured");
  }

  const items: UnknownRecord[] = [];
  let lastEvaluatedKey: UnknownRecord | undefined = undefined;

  do {
    const resp = await db.send(
      new QueryCommand({
        TableName: table,
        KeyConditionExpression: "pk = :pk",
        ExpressionAttributeValues: {
          ":pk": tenantPk(tenantId),
        },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    const pageItems = Array.isArray(resp.Items)
      ? (resp.Items as UnknownRecord[])
      : [];

    items.push(...pageItems);
    lastEvaluatedKey = resp.LastEvaluatedKey as UnknownRecord | undefined;
  } while (lastEvaluatedKey);

  return items;
}

function getSk(item: UnknownRecord): string {
  return asString(item.sk);
}

function inferEntityType(item: UnknownRecord): string {
  const explicit = asString(item.entity_type).toUpperCase();
  if (explicit) return explicit;

  const sk = getSk(item).toUpperCase();

  if (sk.startsWith("LOCATION#")) return "LOCATION";
  if (sk.includes("#LOCATION#")) return "WORKER_LOCATION";
  if (sk.includes("#POSITION#")) return "WORKER_POSITION";
  if (sk.startsWith("WORKER#")) return "WORKER";

  return "";
}

function parseWorkerIdFromSk(sk: string): string {
  const match = sk.match(/^WORKER#([^#]+)/i);
  return match ? match[1].trim() : "";
}

function parseLocationIdFromSk(sk: string): string {
  const match = sk.match(/#LOCATION#([^#]+)/i);
  return match ? match[1].trim() : "";
}

function parsePositionIdFromSk(sk: string): string {
  const match = sk.match(/#POSITION#([^#]+)/i);
  return match ? match[1].trim() : "";
}

function normalizeLocation(item: UnknownRecord): SchedulerLocation | null {
  const locationId =
    asString(item.locationId) ||
    asString(item.location_id) ||
    asString(item.id) ||
    (() => {
      const sk = getSk(item);
      const match = sk.match(/^LOCATION#(.+)$/i);
      return match ? match[1].trim() : "";
    })();

  if (!locationId) return null;

  return {
    locationId,
    locationName:
      asString(item.locationName) ||
      asString(item.location_name) ||
      asString(item.name) ||
      locationId,
    countryCode:
      asString(item.countryCode) || asString(item.country_code) || "",
    timeZone:
      asString(item.timeZone) || asString(item.time_zone) || "",
    status: asString(item.status) || asString(item.record_status) || "ACTIVE",
  };
}

function normalizeWorker(item: UnknownRecord): SchedulerWorker | null {
  const workerId =
    asString(item.workerId) ||
    asString(item.worker_id) ||
    asString(item.id) ||
    parseWorkerIdFromSk(getSk(item));

  if (!workerId) return null;

  return {
    workerId,
    name:
      asString(item.name) ||
      asString(item.worker_name) ||
      asString(item.worker_person_name) ||
      asString(item.worker_name_cleaned) ||
      workerId,
    label: asString(item.label) || asString(item.worker_display_label) || "",
    employmentType:
      asString(item.employmentType) ||
      asString(item.employment_type) ||
      asString(item.worker_type) ||
      "",
    status: asString(item.status) || asString(item.record_status) || "ACTIVE",
    active:
      typeof item.active !== "undefined"
        ? asBoolean(item.active)
        : asBoolean(item.scheduler_eligible) || true,
    eligible:
      typeof item.eligible !== "undefined"
        ? asBoolean(item.eligible)
        : asBoolean(item.scheduler_eligible) || true,
    preferredLocation:
      asString(item.preferredLocation) || asString(item.preferred_location) || "",
    phone: asString(item.phone),
    workerCode: asString(item.workerCode) || asString(item.worker_code) || "",
    employer: asString(item.employer),
    permitType: asString(item.permitType) || asString(item.permit_type) || "",
    paymentType:
      asString(item.paymentType) || asString(item.payment_type) || "",
    remark: asString(item.remark),
  };
}

function normalizeWorkerLocation(
  item: UnknownRecord
): SchedulerWorkerLocation | null {
  const sk = getSk(item);
  const workerId =
    asString(item.workerId) ||
    asString(item.worker_id) ||
    parseWorkerIdFromSk(sk);
  const locationId =
    asString(item.locationId) ||
    asString(item.location_id) ||
    parseLocationIdFromSk(sk);

  if (!workerId || !locationId) return null;

  return {
    workerId,
    locationId,
    locationName:
      asString(item.locationName) || asString(item.location_name) || "",
  };
}

function normalizeWorkerPosition(
  item: UnknownRecord
): SchedulerWorkerPosition | null {
  const sk = getSk(item);
  const workerId =
    asString(item.workerId) ||
    asString(item.worker_id) ||
    parseWorkerIdFromSk(sk);
  const positionId =
    asString(item.positionId) ||
    asString(item.position_id) ||
    parsePositionIdFromSk(sk);

  if (!workerId || !positionId) return null;

  return {
    workerId,
    positionId,
    positionName:
      asString(item.positionName) || asString(item.position_name) || "",
  };
}

function normalizeMasterItems(items: UnknownRecord[]): SchedulerMasterData {
  const locations: SchedulerLocation[] = [];
  const workers: SchedulerWorker[] = [];
  const workerLocations: SchedulerWorkerLocation[] = [];
  const workerPositions: SchedulerWorkerPosition[] = [];

  for (const item of items) {
    const entityType = inferEntityType(item);

    if (entityType === "LOCATION") {
      const normalized = normalizeLocation(item);
      if (normalized) locations.push(normalized);
      continue;
    }

    if (entityType === "WORKER") {
      const normalized = normalizeWorker(item);
      if (normalized) workers.push(normalized);
      continue;
    }

    if (entityType === "WORKER_LOCATION") {
      const normalized = normalizeWorkerLocation(item);
      if (normalized) workerLocations.push(normalized);
      continue;
    }

    if (entityType === "WORKER_POSITION") {
      const normalized = normalizeWorkerPosition(item);
      if (normalized) workerPositions.push(normalized);
    }
  }

  locations.sort((a, b) => a.locationId.localeCompare(b.locationId));
  workers.sort((a, b) => a.workerId.localeCompare(b.workerId));
  workerLocations.sort((a, b) =>
    `${a.workerId}|${a.locationId}`.localeCompare(`${b.workerId}|${b.locationId}`)
  );
  workerPositions.sort((a, b) =>
    `${a.workerId}|${a.positionId}`.localeCompare(`${b.workerId}|${b.positionId}`)
  );

  return {
    locations,
    workers,
    workerLocations,
    workerPositions,
  };
}

async function getMaster(event: LambdaEvent): Promise<LambdaResponse> {
  const tenantId = getTenantId(event);

  if (!tenantId) {
    return json(400, { ok: false, reason: "tenant or tenant_id is required" });
  }

  const items = await loadAllTenantItems(tenantId);
  const data = normalizeMasterItems(items);

  return json(200, {
    ok: true,
    tenant: tenantId,
    data,
  });
}

async function getWorkers(event: LambdaEvent): Promise<LambdaResponse> {
  const tenantId = getTenantId(event);

  if (!tenantId) {
    return json(400, { ok: false, reason: "tenant or tenant_id is required" });
  }

  const items = await loadAllTenantItems(tenantId);
  const data = normalizeMasterItems(items);

  return json(200, {
    ok: true,
    tenant: tenantId,
    items: data.workers,
  });
}

async function getLocations(event: LambdaEvent): Promise<LambdaResponse> {
  const tenantId = getTenantId(event);

  if (!tenantId) {
    return json(400, { ok: false, reason: "tenant or tenant_id is required" });
  }

  const items = await loadAllTenantItems(tenantId);
  const data = normalizeMasterItems(items);

  return json(200, {
    ok: true,
    tenant: tenantId,
    items: data.locations,
  });
}

async function deleteExistingWorkerRelations(
  tenantId: string,
  workerId: string
): Promise<void> {
  const table = getSchedulerMasterTable();

  if (!table) {
    throw new Error("SCHEDULER_MASTER_TABLE is not configured");
  }

  const pk = tenantPk(tenantId);
  const prefix = `WORKER#${workerId}#`;

  const resp = await db.send(
    new QueryCommand({
      TableName: table,
      KeyConditionExpression: "pk = :pk AND begins_with(sk, :sk)",
      ExpressionAttributeValues: {
        ":pk": pk,
        ":sk": prefix,
      },
    })
  );

  const items = Array.isArray(resp.Items) ? resp.Items : [];

  for (const item of items) {
    const sk = asString((item as UnknownRecord).sk);
    if (!sk) continue;

    await db.send(
      new DeleteCommand({
        TableName: table,
        Key: { pk, sk },
      })
    );
  }
}

async function upsertWorker(event: LambdaEvent): Promise<LambdaResponse> {
  const body = parseBody<WorkerUpsertBody>(event);
  const tenantId = getTenantId(event, body as unknown as UnknownRecord);

  if (!tenantId) {
    return json(400, { ok: false, reason: "tenant or tenant_id is required" });
  }

  const table = getSchedulerMasterTable();

  if (!table) {
    return json(500, { ok: false, reason: "SCHEDULER_MASTER_TABLE is not configured" });
  }

  const workerId = asString(body.workerId) || asString(body.worker_id);

  if (!workerId) {
    return json(400, { ok: false, reason: "workerId or worker_id is required" });
  }

  const name = asString(body.name);

  if (!name) {
    return json(400, { ok: false, reason: "name is required" });
  }

  const preferredLocations = uniqueStrings([
    ...asStringArray(body.preferredLocations),
    ...asStringArray(body.preferred_locations),
    asString(body.preferredLocation),
    asString(body.preferred_location),
  ]);

  const skills = uniqueStrings(asStringArray(body.skills));

  const pk = tenantPk(tenantId);
  const workerSk = `WORKER#${workerId}`;

  const item: UnknownRecord = {
    pk,
    sk: workerSk,
    entity_type: "WORKER",
    tenant_id: tenantId,
    workerId,
    worker_id: workerId,
    id: workerId,
    name,
    label: asString(body.label) || name,
    employmentType:
      asString(body.employmentType) || asString(body.employment_type) || "",
    status: asString(body.status) || "ACTIVE",
    active:
      typeof body.active !== "undefined" ? asBoolean(body.active) : true,
    eligible:
      typeof body.eligible !== "undefined" ? asBoolean(body.eligible) : true,
    preferredLocation: preferredLocations[0] || "",
    preferred_locations: preferredLocations,
    phone: asString(body.phone),
    workerCode: asString(body.workerCode) || asString(body.worker_code) || "",
    employer: asString(body.employer),
    permitType: asString(body.permitType) || asString(body.permit_type) || "",
    paymentType:
      asString(body.paymentType) || asString(body.payment_type) || "",
    remark: asString(body.remark),
    updatedAt: Date.now(),
  };

  await db.send(
    new PutCommand({
      TableName: table,
      Item: item,
    })
  );

  await deleteExistingWorkerRelations(tenantId, workerId);

  for (const locationId of preferredLocations) {
    await db.send(
      new PutCommand({
        TableName: table,
        Item: {
          pk,
          sk: `WORKER#${workerId}#LOCATION#${locationId}`,
          entity_type: "WORKER_LOCATION",
          tenant_id: tenantId,
          workerId,
          worker_id: workerId,
          locationId,
          location_id: locationId,
          updatedAt: Date.now(),
        },
      })
    );
  }

  for (const skill of skills) {
    await db.send(
      new PutCommand({
        TableName: table,
        Item: {
          pk,
          sk: `WORKER#${workerId}#POSITION#${skill}`,
          entity_type: "WORKER_POSITION",
          tenant_id: tenantId,
          workerId,
          worker_id: workerId,
          positionId: skill,
          position_id: skill,
          positionName: skill,
          position_name: skill,
          updatedAt: Date.now(),
        },
      })
    );
  }

  return json(200, {
    ok: true,
    tenant: tenantId,
    item: normalizeWorker(item) ?? {
      workerId,
      name,
    },
  });
}

async function deleteWorker(event: LambdaEvent): Promise<LambdaResponse> {
  const body = parseBody<UnknownRecord>(event);
  const tenantId = getTenantId(event, body);

  if (!tenantId) {
    return json(400, { ok: false, reason: "tenant or tenant_id is required" });
  }

  const table = getSchedulerMasterTable();

  if (!table) {
    return json(500, { ok: false, reason: "SCHEDULER_MASTER_TABLE is not configured" });
  }

  const workerId =
    extractWorkerIdFromPath(getPath(event)) ||
    asString(event.queryStringParameters?.workerId) ||
    asString(event.queryStringParameters?.worker_id) ||
    asString(body.workerId) ||
    asString(body.worker_id);

  if (!workerId) {
    return json(400, { ok: false, reason: "workerId or worker_id is required" });
  }

  const pk = tenantPk(tenantId);

  await db.send(
    new DeleteCommand({
      TableName: table,
      Key: {
        pk,
        sk: `WORKER#${workerId}`,
      },
    })
  );

  await deleteExistingWorkerRelations(tenantId, workerId);

  return json(200, {
    ok: true,
    tenant: tenantId,
    workerId,
  });
}

export const handler = async (
  event: LambdaEvent
): Promise<LambdaResponse> => {
  try {
    const method = getMethod(event);
    const originalPath = getPath(event);
    const normalizedPath = normalizePath(originalPath);
    const strippedPath = stripSchedulerPrefix(normalizedPath);

    console.log(
      "scheduler event",
      JSON.stringify({
        method,
        originalPath,
        normalizedPath,
        strippedPath,
        query: event.queryStringParameters || {},
        rawPath: event.rawPath,
        path: event.path,
        requestPath: event.requestContext?.http?.path,
        resource: event.resource,
      })
    );

    if (method === "OPTIONS") {
      return json(200, { ok: true });
    }

    if (method === "GET" && isMasterPath(normalizedPath)) {
      return getMaster(event);
    }

    if (method === "GET" && isWorkersPath(normalizedPath)) {
      return getWorkers(event);
    }

    if (method === "GET" && isLocationsPath(normalizedPath)) {
      return getLocations(event);
    }

    if (
      method === "POST" &&
      (isWorkersPath(normalizedPath) || isLegacyWorkerUpsertPath(normalizedPath))
    ) {
      return upsertWorker(event);
    }

    if (method === "DELETE" && isWorkerDeletePath(normalizedPath)) {
      return deleteWorker(event);
    }

    if (method === "POST" && isLegacyWorkerDeletePath(normalizedPath)) {
      return deleteWorker(event);
    }

    return json(404, {
      ok: false,
      reason: "Route not found",
      method,
      originalPath,
      normalizedPath,
      strippedPath,
    });
  } catch (error) {
    console.error("Scheduler Lambda error", error);

    return json(500, {
      ok: false,
      reason: "Internal server error",
    });
  }
};