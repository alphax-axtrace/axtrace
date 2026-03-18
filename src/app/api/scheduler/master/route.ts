/* ======================================================================
   src/app/api/scheduler/master/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler master endpoint proxy.

   This route NO LONGER reads DynamoDB directly.
   It forwards the request to the shared AxTrace API Gateway.

   It maps the scheduler gateway response into the legacy UI contract:

   {
     ok: true,
     tenant_id: "infinix",
     payload: {
       restaurants: [...],
       workers: [...],
       availability: [...],
       shift_requirements: [...]
     }
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-18
   - ✅ FIX: align upstream route to gateway-first /master endpoint
   - ✅ FIX: support tenant_id first, with tenant fallback
   - ✅ FIX: add compatibility fallback to /scheduler/master if needed
   - ✅ KEEP: legacy UI payload mapping for SchedulerAdminPage
   - ✅ KEEP: fail-fast debug logs for upstream status / payload shape
   ====================================================================== */

import { NextResponse } from "next/server";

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
};

type GatewayMasterData = {
  locations?: GatewayLocation[];
  workers?: GatewayWorker[];
  workerLocations?: unknown[];
  workerPositions?: unknown[];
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

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function asBoolean(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "true" || s === "1" || s === "yes" || s === "y" || s === "active";
  }
  return false;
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

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;

  const obj = payload as Record<string, unknown>;

  if (typeof obj.reason === "string" && obj.reason.trim()) return obj.reason;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error;

  return fallback;
}

function mapGatewayToLegacyPayload(
  data: GatewayMasterData | undefined
): MasterPayload {
  const locations = Array.isArray(data?.locations) ? data.locations : [];
  const workers = Array.isArray(data?.workers) ? data.workers : [];

  const restaurants: MasterRestaurant[] = locations.map((item) => ({
    restaurant_id: asString(item.locationId),
    name: asString(item.locationName),
    location: asString(item.countryCode) || asString(item.timeZone),
    priority: asString(item.status),
    active: !asString(item.status) || asString(item.status).toUpperCase() === "ACTIVE",
  }));

  const mappedWorkers: MasterWorker[] = workers.map((item) => ({
    worker_id: asString(item.workerId),
    name: asString(item.name) || asString(item.label),
    worker_type: asString(item.employmentType) || "part_time",
    skills: [],
    preferred_locations: asString(item.preferredLocation)
      ? [asString(item.preferredLocation)]
      : [],
    phone: "",
    active: asBoolean(item.eligible) || asBoolean(item.active),
  }));

  return {
    restaurants,
    workers: mappedWorkers,
    availability: [],
    shift_requirements: [],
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
    path: "/master",
    params: paramsPrimary,
  });

  const paramsFallback1 = new URLSearchParams();
  paramsFallback1.set("tenant", tenantId);
  if (scheduleDate) paramsFallback1.set("schedule_date", scheduleDate);

  attempts.push({
    path: "/master",
    params: paramsFallback1,
  });

  const paramsFallback2 = new URLSearchParams();
  paramsFallback2.set("tenant_id", tenantId);
  if (scheduleDate) paramsFallback2.set("schedule_date", scheduleDate);

  attempts.push({
    path: "/scheduler/master",
    params: paramsFallback2,
  });

  const paramsFallback3 = new URLSearchParams();
  paramsFallback3.set("tenant", tenantId);
  if (scheduleDate) paramsFallback3.set("schedule_date", scheduleDate);

  attempts.push({
    path: "/scheduler/master",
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

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const tenantId = (url.searchParams.get("tenant_id") || "").trim().toLowerCase();
    const scheduleDate =
      (url.searchParams.get("schedule_date") ||
        url.searchParams.get("start_date") ||
        "").trim();

    if (!tenantId) {
      return NextResponse.json(
        {
          ok: false,
          reason: "tenant_id is required",
        } satisfies MasterApiResponse,
        { status: 400 }
      );
    }

    const gatewayBase = getGatewayBase();

    if (!gatewayBase) {
      return NextResponse.json(
        {
          ok: false,
          reason: "AXTRACE_API_BASE is not configured",
        } satisfies MasterApiResponse,
        { status: 500 }
      );
    }

    console.log("[scheduler/master proxy] tenantId =", tenantId);
    console.log("[scheduler/master proxy] gatewayBase =", gatewayBase);

    const upstream = await fetchGatewayMaster(gatewayBase, tenantId, scheduleDate);

    console.log("[scheduler/master proxy] resolved upstream =", upstream.upstreamUrl);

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
      upstream.data?.data ||
      upstream.data?.payload ||
      undefined;

    const payload = mapGatewayToLegacyPayload(sourceData);

    return NextResponse.json(
      {
        ok: true,
        tenant_id: tenantId,
        payload,
      } satisfies MasterApiResponse,
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to load scheduler master data.";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      } satisfies MasterApiResponse,
      { status: 500 }
    );
  }
}