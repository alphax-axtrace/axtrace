/* ======================================================================
   src/app/api/scheduler/master/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler master endpoint proxy.

   This route does NOT read DynamoDB directly.
   It forwards the request to the shared AxTrace API Gateway:

     GET {AXTRACE_API_BASE}/scheduler/master

   It maps the scheduler gateway response into the legacy UI contract:

   {
     ok: true,
     tenant_id: "infinix",
     week_label: "Schedule 2026-03-16",
     payload: {
       restaurants: [...],
       workers: [...],
       availability: [...],
       shift_requirements: [...]
     }
   }

   DESIGN NOTES
   ----------------------------------------------------------------------
   - route remains proxy-only
   - no AWS SDK usage
   - supports demo-host live-data blocking
   - supports gateway response in either `data` or `payload`
   - supports shift requirement normalization from multiple upstream field names
   ====================================================================== */

import { NextResponse } from "next/server";
import { schedulerMasterDemoData } from "@/components/scheduler/demo/schedulerMasterDemoData";

type MasterRestaurant = {
  restaurant_id: string;
  name: string;
  location: string;
  priority: string;
  active: boolean;
};

type MasterWorker = {
  worker_id: string;
  name: string;
  worker_type: string;
  skills: string[];
  preferred_locations: string[];
  phone: string;
  active: boolean;
  worker_code?: string;
  employer?: string;
  permit_type?: string;
  payment_type?: string;
  remark?: string;
  worker_display_label?: string;
};

type MasterAvailability = {
  worker_id: string;
  date: string;
  available: boolean;
  preferred_shift: string;
};

type MasterShiftRequirement = {
  restaurant_id: string;
  date: string;
  shift: string;
  required_workers: number;
  required_skill: string;
};

type MasterPayload = {
  restaurants: MasterRestaurant[];
  workers: MasterWorker[];
  availability: MasterAvailability[];
  shift_requirements: MasterShiftRequirement[];
};

type MasterApiResponse = {
  ok: boolean;
  tenant_id?: string;
  week_label?: string;
  payload?: MasterPayload;
  reason?: string;
};

type GatewayLocation = {
  locationId?: string;
  locationName?: string;
  countryCode?: string;
  timeZone?: string;
  status?: string;
};

type GatewayWorker = {
  workerId?: string;
  name?: string;
  label?: string;
  employmentType?: string;
  status?: string;
  active?: boolean | string;
  eligible?: boolean | string;
  preferredLocation?: string;
  phone?: string;
  workerCode?: string;
  employer?: string;
  permitType?: string;
  paymentType?: string;
  remark?: string;
};

type GatewayWorkerLocation = {
  workerId?: string;
  locationId?: string;
  locationName?: string;
  active?: boolean | string;
};

type GatewayWorkerPosition = {
  workerId?: string;
  positionId?: string;
  positionName?: string;
  active?: boolean | string;
};

type GatewayShiftRequirement = {
  restaurantId?: string;
  restaurant_id?: string;
  outletId?: string;
  outlet_id?: string;
  locationId?: string;
  location_id?: string;

  date?: string;
  shift?: string;
  start?: string;
  end?: string;

  requiredWorkers?: number | string;
  required_workers?: number | string;
  count?: number | string;
  slots?: number | string;

  requiredSkill?: string;
  required_skill?: string;
  skill?: string;
  positionName?: string;
  position_name?: string;
};

type GatewayMasterData = {
  locations?: GatewayLocation[];
  workers?: GatewayWorker[];
  workerLocations?: GatewayWorkerLocation[];
  workerPositions?: GatewayWorkerPosition[];

  shiftRequirements?: GatewayShiftRequirement[];
  shift_requirements?: GatewayShiftRequirement[];
  requirements?: GatewayShiftRequirement[];
  demands?: GatewayShiftRequirement[];
};

type GatewayMasterResponse = {
  ok?: boolean;
  tenant?: string;
  tenant_id?: string;
  data?: GatewayMasterData;
  payload?: GatewayMasterData;
  reason?: string;
  message?: string;
  error?: string;
};

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
type JsonObject = { [key: string]: JsonValue };

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function resolveGatewayBaseFromHost(req: Request): string {
  const requestHost = getRequestHost(req);
  const devHost = getDevHostFromRequest(req);

  const effectiveHost =
    isLocalHost(requestHost) && devHost ? devHost : requestHost;

  const host = normalizeHost(effectiveHost);

  switch (host) {
    case "staging-app.axtrace.ai":
      return "https://staging-api.axtrace.ai";

    case "app.axtrace.ai":
      return "https://api.axtrace.ai";

    case "staging-demo.axtrace.ai":
      return "https://staging-api.axtrace.ai";

    case "demo.axtrace.ai":
      return "https://api.axtrace.ai";

    default:
      throw new Error(
        `[scheduler/master] Unsupported host → API mapping: ${host}`
      );
  }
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

function asPositiveInt(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value > 0 ? Math.floor(value) : fallback;
  }

  if (typeof value === "string") {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.floor(parsed);
    }
  }

  return fallback;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;

  const obj = payload as Record<string, unknown>;

  if (typeof obj.reason === "string" && obj.reason.trim()) return obj.reason;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error;

  return fallback;
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJsonString(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();

  if (!text) return null;

  const parsed = parseJsonString(text);

  if (!isJsonObject(parsed)) {
    return parsed;
  }

  const bodyValue = parsed.body;

  if (typeof bodyValue === "string") {
    const parsedBody = parseJsonString(bodyValue);
    return parsedBody ?? parsed;
  }

  return parsed;
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function deriveWeekLabel(dateStr: string): string {
  if (!isIsoDate(dateStr)) return "";

  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  const utcDay = date.getUTCDay();
  const daysFromMonday = utcDay === 0 ? 6 : utcDay - 1;

  date.setUTCDate(date.getUTCDate() - daysFromMonday);

  const mondayIso = date.toISOString().slice(0, 10);
  return `Schedule ${mondayIso}`;
}

function normalizeHost(host: string): string {
  return host.trim().toLowerCase();
}

function getRequestHost(req: Request): string {
  const forwardedHost = asString(req.headers.get("x-forwarded-host"));
  const host = asString(req.headers.get("host"));
  return normalizeHost(forwardedHost || host);
}

function isLocalHost(host: string): boolean {
  const normalized = normalizeHost(host);
  return normalized === "localhost:3000" || normalized === "127.0.0.1:3000";
}

function isTenantStagingHost(host: string): boolean {
  return /^staging-[a-z0-9-]+\.axtrace\.ai$/.test(normalizeHost(host));
}

function getDevHostFromRequest(req: Request): string {
  const requestUrl = new URL(req.url);
  const directDevHost = normalizeHost(
    asString(requestUrl.searchParams.get("dev_host"))
  );

  if (directDevHost) {
    return directDevHost;
  }

  const referer = asString(req.headers.get("referer"));
  if (!referer) {
    return "";
  }

  try {
    const refererUrl = new URL(referer);
    return normalizeHost(asString(refererUrl.searchParams.get("dev_host")));
  } catch {
    return "";
  }
}

function getEffectiveHost(req: Request): string {
  const requestHost = getRequestHost(req);
  const devHost = getDevHostFromRequest(req);

  if (isLocalHost(requestHost) && devHost) {
    return devHost;
  }

  return requestHost;
}

function isDemoHost(host: string): boolean {
  const normalized = normalizeHost(host);

  return (
    normalized === "staging-demo.axtrace.ai" ||
    normalized === "demo.axtrace.ai"
  );
}

function shouldUseLocalMockMaster(req: Request): boolean {
  const requestHost = getRequestHost(req);
  const devHost = getDevHostFromRequest(req);
  const effectiveHost = getEffectiveHost(req);

  if (isDemoHost(effectiveHost)) {
    return true;
  }

  if (isLocalHost(requestHost) && devHost && isDemoHost(devHost)) {
    return true;
  }

  if (isLocalHost(requestHost) && !devHost) {
    return true;
  }

  if (isTenantStagingHost(effectiveHost)) {
    return false;
  }

  return false;
}

function buildLocalMockPayload(): MasterPayload {
  return {
    restaurants: schedulerMasterDemoData.restaurants.map((row) => ({
      ...row,
    })),
    workers: schedulerMasterDemoData.workers.map((row) => ({
      ...row,
    })),
    availability: schedulerMasterDemoData.availability.map((row) => ({
      ...row,
    })),
    shift_requirements: schedulerMasterDemoData.shift_requirements.map(
      (row) => ({
        ...row,
      })
    ),
  };
}

function collectWorkerLocationMap(
  rows: GatewayWorkerLocation[] | undefined
): Map<string, string[]> {
  const out = new Map<string, string[]>();

  if (!Array.isArray(rows)) return out;

  for (const row of rows) {
    const workerId = asString(row.workerId);
    const locationId = asString(row.locationId) || asString(row.locationName);
    const isActive =
      typeof row.active === "undefined" ? true : asBoolean(row.active);

    if (!workerId || !locationId || !isActive) continue;

    const existing = out.get(workerId) ?? [];
    if (!existing.includes(locationId)) {
      existing.push(locationId);
      out.set(workerId, existing);
    }
  }

  return out;
}

function collectWorkerSkillsMap(
  rows: GatewayWorkerPosition[] | undefined
): Map<string, string[]> {
  const out = new Map<string, string[]>();

  if (!Array.isArray(rows)) return out;

  for (const row of rows) {
    const workerId = asString(row.workerId);
    const skill = asString(row.positionName) || asString(row.positionId);
    const isActive =
      typeof row.active === "undefined" ? true : asBoolean(row.active);

    if (!workerId || !skill || !isActive) continue;

    const existing = out.get(workerId) ?? [];
    if (!existing.includes(skill)) {
      existing.push(skill);
      out.set(workerId, existing);
    }
  }

  return out;
}

function buildRestaurants(locations: GatewayLocation[]): MasterRestaurant[] {
  const restaurants: MasterRestaurant[] = [];

  for (const item of locations) {
    const restaurantId = asString(item.locationId);
    if (!restaurantId) continue;

    const status = asString(item.status);

    restaurants.push({
      restaurant_id: restaurantId,
      name: asString(item.locationName) || restaurantId,
      location: asString(item.countryCode) || asString(item.timeZone),
      priority: status,
      active: !status || status.toUpperCase() === "ACTIVE",
    });
  }

  return restaurants;
}

function buildWorkers(
  workers: GatewayWorker[],
  preferredLocationMap: Map<string, string[]>,
  workerSkillsMap: Map<string, string[]>
): MasterWorker[] {
  const mappedWorkers: MasterWorker[] = [];

  for (const item of workers) {
    const workerId = asString(item.workerId);
    if (!workerId) continue;

    const preferredLocations =
      preferredLocationMap.get(workerId) ??
      (asString(item.preferredLocation)
        ? [asString(item.preferredLocation)]
        : []);

    const resolvedName = asString(item.name) || asString(item.label);
    const resolvedWorkerType = asString(item.employmentType) || "part_time";
    const resolvedEmployer = asString(item.employer);
    const resolvedPermitType = asString(item.permitType);
    const resolvedPaymentType = asString(item.paymentType);
    const resolvedRemark = asString(item.remark);
    const resolvedWorkerCode = asString(item.workerCode);

    const resolvedDisplayLabel =
      asString(item.label) ||
      [
        resolvedWorkerType.trim().toUpperCase(),
        resolvedName.trim().toUpperCase(),
        resolvedEmployer.trim().toUpperCase(),
        resolvedPermitType.trim().toUpperCase(),
        (preferredLocations[0] || "").trim().toUpperCase(),
        resolvedRemark.trim().toUpperCase(),
      ]
        .filter(Boolean)
        .join(" - ");

    const mappedWorker: MasterWorker = {
      worker_id: workerId,
      name: resolvedName,
      worker_type: resolvedWorkerType,
      skills: workerSkillsMap.get(workerId) ?? [],
      preferred_locations: preferredLocations,
      phone: asString(item.phone),
      active:
        typeof item.active !== "undefined"
          ? asBoolean(item.active)
          : asBoolean(item.eligible) || asBoolean(item.status),
    };

    if (resolvedWorkerCode) {
      mappedWorker.worker_code = resolvedWorkerCode;
    }

    if (resolvedEmployer) {
      mappedWorker.employer = resolvedEmployer;
    }

    if (resolvedPermitType) {
      mappedWorker.permit_type = resolvedPermitType;
    }

    if (resolvedPaymentType) {
      mappedWorker.payment_type = resolvedPaymentType;
    }

    if (resolvedRemark) {
      mappedWorker.remark = resolvedRemark;
    }

    if (resolvedDisplayLabel) {
      mappedWorker.worker_display_label = resolvedDisplayLabel;
    }

    mappedWorkers.push(mappedWorker);
  }

  return mappedWorkers;
}

function collectShiftRequirementRows(
  data: GatewayMasterData | undefined
): GatewayShiftRequirement[] {
  const a = Array.isArray(data?.shiftRequirements) ? data.shiftRequirements : [];
  const b = Array.isArray(data?.shift_requirements) ? data.shift_requirements : [];
  const c = Array.isArray(data?.requirements) ? data.requirements : [];
  const d = Array.isArray(data?.demands) ? data.demands : [];

  return [...a, ...b, ...c, ...d];
}

function buildShiftRequirements(
  rows: GatewayShiftRequirement[] | undefined
): MasterShiftRequirement[] {
  const out: MasterShiftRequirement[] = [];
  const seen = new Set<string>();

  if (!Array.isArray(rows)) return out;

  for (const row of rows) {
    const restaurantId =
      asString(row.restaurant_id) ||
      asString(row.restaurantId) ||
      asString(row.outlet_id) ||
      asString(row.outletId) ||
      asString(row.location_id) ||
      asString(row.locationId);

    const date = asString(row.date);

    let shift = asString(row.shift);
    if (!shift) {
      const start = asString(row.start);
      const end = asString(row.end);
      if (start && end) {
        shift = `${start}-${end}`;
      }
    }

    const requiredWorkers =
      asPositiveInt(row.required_workers, 0) ||
      asPositiveInt(row.requiredWorkers, 0) ||
      asPositiveInt(row.count, 0) ||
      asPositiveInt(row.slots, 0);

    const requiredSkill =
      asString(row.required_skill) ||
      asString(row.requiredSkill) ||
      asString(row.skill) ||
      asString(row.position_name) ||
      asString(row.positionName);

    if (!restaurantId || !date || !shift || requiredWorkers <= 0) {
      continue;
    }

    const key = [
      restaurantId,
      date,
      shift,
      requiredWorkers,
      requiredSkill || "",
    ].join("::");

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);

    out.push({
      restaurant_id: restaurantId,
      date,
      shift,
      required_workers: requiredWorkers,
      required_skill: requiredSkill,
    });
  }

  out.sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;

    const restaurantCompare = a.restaurant_id.localeCompare(b.restaurant_id);
    if (restaurantCompare !== 0) return restaurantCompare;

    return a.shift.localeCompare(b.shift);
  });

  return out;
}

function mapGatewayToLegacyPayload(
  data: GatewayMasterData | undefined
): MasterPayload {
  const locations = Array.isArray(data?.locations) ? data.locations : [];
  const workers = Array.isArray(data?.workers) ? data.workers : [];
  const workerLocations = Array.isArray(data?.workerLocations)
    ? data.workerLocations
    : [];
  const workerPositions = Array.isArray(data?.workerPositions)
    ? data.workerPositions
    : [];

  const preferredLocationMap = collectWorkerLocationMap(workerLocations);
  const workerSkillsMap = collectWorkerSkillsMap(workerPositions);
  const shiftRequirementRows = collectShiftRequirementRows(data);

  return {
    restaurants: buildRestaurants(locations),
    workers: buildWorkers(workers, preferredLocationMap, workerSkillsMap),
    availability: [],
    shift_requirements: buildShiftRequirements(shiftRequirementRows),
  };
}

async function fetchGatewayMaster(
  gatewayBase: string,
  tenantId: string,
  scheduleDate: string
): Promise<{
  ok: boolean;
  status: number;
  data: GatewayMasterResponse | null;
  upstreamUrl: string;
}> {
  const attempts: Array<{
    path: string;
    params: URLSearchParams;
  }> = [];

  const paramsPrimary = new URLSearchParams();
  paramsPrimary.set("tenant_id", tenantId);
  if (scheduleDate) paramsPrimary.set("schedule_date", scheduleDate);

  attempts.push({
    path: "/scheduler/master",
    params: paramsPrimary,
  });

  const paramsFallback1 = new URLSearchParams();
  paramsFallback1.set("tenant", tenantId);
  if (scheduleDate) paramsFallback1.set("schedule_date", scheduleDate);

  attempts.push({
    path: "/scheduler/master",
    params: paramsFallback1,
  });

  const paramsFallback2 = new URLSearchParams();
  paramsFallback2.set("tenant_id", tenantId);
  if (scheduleDate) paramsFallback2.set("schedule_date", scheduleDate);

  attempts.push({
    path: "/master",
    params: paramsFallback2,
  });

  const paramsFallback3 = new URLSearchParams();
  paramsFallback3.set("tenant", tenantId);
  if (scheduleDate) paramsFallback3.set("schedule_date", scheduleDate);

  attempts.push({
    path: "/master",
    params: paramsFallback3,
  });

  let lastStatus = 500;
  let lastData: GatewayMasterResponse | null = null;
  let lastUrl = "";

  for (const attempt of attempts) {
    const upstreamUrl = `${gatewayBase}${attempt.path}?${attempt.params.toString()}`;

    console.log("[scheduler/master proxy] trying upstream =", upstreamUrl);

    const res = await fetch(upstreamUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const data = (await parseJsonSafe(res)) as GatewayMasterResponse | null;

    console.log("[scheduler/master proxy] upstream status =", res.status);
    console.log(
      "[scheduler/master proxy] upstream data keys =",
      data && typeof data === "object" ? Object.keys(data) : "(non-object)"
    );

    lastStatus = res.status;
    lastData = data;
    lastUrl = upstreamUrl;

    if (res.ok) {
      return {
        ok: true,
        status: res.status,
        data,
        upstreamUrl,
      };
    }

    if (res.status !== 404) {
      return {
        ok: false,
        status: res.status,
        data,
        upstreamUrl,
      };
    }
  }

  return {
    ok: false,
    status: lastStatus,
    data: lastData,
    upstreamUrl: lastUrl,
  };
}

function resolveTenantFromHost(req: Request): string | null {
  const requestHost = getRequestHost(req);
  const devHost = getDevHostFromRequest(req);

  const effectiveHost =
    isLocalHost(requestHost) && devHost ? devHost : requestHost;

  const host = normalizeHost(effectiveHost);

  // staging-xxx.axtrace.ai → xxx
  const stagingMatch = host.match(/^staging-([a-z0-9-]+)\.axtrace\.ai$/);
  if (
    stagingMatch &&
    stagingMatch[1] !== "app" &&
    stagingMatch[1] !== "demo"
  ) {
    return stagingMatch[1];
  }

  // xxx.axtrace.ai → xxx
  const prodMatch = host.match(/^([a-z0-9-]+)\.axtrace\.ai$/);
  if (prodMatch && prodMatch[1] !== "app" && prodMatch[1] !== "demo") {
    return prodMatch[1];
  }

  return null;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);

    const tenantFromHost = resolveTenantFromHost(req);

    const tenantFromQuery = asString(
      url.searchParams.get("tenant_id") || url.searchParams.get("tenant")
    );

    const tenantId = (tenantFromQuery || tenantFromHost || "").toLowerCase();
    const scheduleDate = asString(url.searchParams.get("schedule_date"));
    let weekLabel = asString(url.searchParams.get("week_label"));

    const requestHost = getRequestHost(req);
    const devHost = getDevHostFromRequest(req);
    const effectiveHost = getEffectiveHost(req);

    if (!tenantId) {
      return NextResponse.json(
        {
          ok: false,
          reason: "tenant_id is required",
        } satisfies MasterApiResponse,
        { status: 400 }
      );
    }

    if (!weekLabel && scheduleDate) {
      weekLabel = deriveWeekLabel(scheduleDate);
    }

    if (shouldUseLocalMockMaster(req)) {
      console.log("[scheduler/master proxy] using local mock master data");
      console.log("[scheduler/master proxy] effective host =", effectiveHost);
      console.log("[scheduler/master proxy] raw request host =", requestHost);
      console.log("[scheduler/master proxy] dev_host =", devHost);
      console.log("[scheduler/master proxy] tenantId =", tenantId);
      console.log("[scheduler/master proxy] scheduleDate =", scheduleDate);
      console.log("[scheduler/master proxy] weekLabel =", weekLabel);

      return NextResponse.json(
        {
          ok: true,
          tenant_id: tenantId,
          week_label: weekLabel || undefined,
          payload: buildLocalMockPayload(),
          reason: "Demo host using local mock scheduler master data.",
        } satisfies MasterApiResponse,
        { status: 200 }
      );
    }

    const gatewayBase = resolveGatewayBaseFromHost(req);

    if (!gatewayBase) {
      return NextResponse.json(
        {
          ok: false,
          reason: "AXTRACE_API_BASE is not configured",
        } satisfies MasterApiResponse,
        { status: 500 }
      );
    }

    console.log("[scheduler/master proxy] raw request host =", requestHost);
    console.log("[scheduler/master proxy] dev_host =", devHost);
    console.log("[scheduler/master proxy] effective host =", effectiveHost);
    console.log("[scheduler/master proxy] tenantId =", tenantId);
    console.log("[scheduler/master proxy] scheduleDate =", scheduleDate);
    console.log("[scheduler/master proxy] weekLabel =", weekLabel);
    console.log("[scheduler/master proxy] gatewayBase =", gatewayBase);

    const upstream = await fetchGatewayMaster(
      gatewayBase,
      tenantId,
      scheduleDate
    );

    console.log(
      "[scheduler/master proxy] final upstream url =",
      upstream.upstreamUrl
    );
    console.log(
      "[scheduler/master proxy] final upstream status =",
      upstream.status
    );
    console.log(
      "[scheduler/master proxy] final upstream keys =",
      upstream.data && typeof upstream.data === "object"
        ? Object.keys(upstream.data)
        : "(non-object)"
    );

    if (!upstream.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: extractErrorMessage(
            upstream.data,
            "Failed to load scheduler master data."
          ),
        } satisfies MasterApiResponse,
        { status: upstream.status || 500 }
      );
    }

    const sourceData =
      upstream.data?.data || upstream.data?.payload || undefined;
    const payload = mapGatewayToLegacyPayload(sourceData);

    return NextResponse.json(
      {
        ok: true,
        tenant_id: tenantId,
        week_label: weekLabel || undefined,
        payload,
      } satisfies MasterApiResponse,
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to load scheduler master data.";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      } satisfies MasterApiResponse,
      { status: 500 }
    );
  }
}