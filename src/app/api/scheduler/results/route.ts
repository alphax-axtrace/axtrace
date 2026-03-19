/* ======================================================================
   src/app/api/scheduler/results/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler results endpoint proxy.

   This route does NOT read DynamoDB directly.
   It forwards the request to the shared AxTrace API Gateway:

     GET {AXTRACE_API_BASE}/scheduler/list

   This keeps scheduler aligned with the claims gateway-first architecture
   and removes direct DynamoDB dependency from Next.js server routes.

   Returned payload shape is preserved for backward compatibility:
   {
     ok: true,
     source: "gateway_results",
     tenant_id: "demo" | "infinix",
     schedule_date: "2026-03-10",
     start_date: "2026-03-10",
     end_date: "2026-03-16",
     schedule_rows: [...]
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-18
   - ✅ BREAKING CHANGE: remove direct DynamoDB read from Next.js route
   - ✅ BREAKING CHANGE: remove local demo/data branching from this route
   - ✅ ADD: gateway-first proxy to shared /scheduler/list API
   - ✅ ADD: preserve legacy SchedulerResultsApiResponse contract for UI compatibility
   - ✅ ADD: map gateway items into flat schedule_rows payload
   - ✅ ADD: fail-fast behavior if gateway base URL is missing

   2026-03-19
   - ✅ ADD: block live scheduler results on demo hosts
   - ✅ ADD: demo-safe empty results response for localhost demo host simulation and demo domains
   - ✅ ADD: safer gateway JSON parsing with lambda body unwrapping
   - ✅ ADD: richer upstream debug logging
   - ✅ FIX: localhost dev_host simulation now respects effective host resolution
   - ✅ FIX: allow staging-<tenant>.axtrace.ai simulation without false demo blocking
   - ✅ FIX: dev_host is now resolved from both request query and referer fallback
   - ✅ KEEP: only demo.axtrace.ai and staging-demo.axtrace.ai are blocked from live scheduler data
   - ✅ FIX: bare localhost is blocked by default unless dev_host simulates a non-demo staging host
   ====================================================================== */

import { NextResponse } from "next/server";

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

type GatewaySchedulerItem = {
  id?: string;
  workerId?: string;
  workerName?: string;
  location?: string;
  locationId?: string;
  locationName?: string;
  restaurant_id?: string;
  restaurant_name?: string;
  date?: string;
  shift?: string;
  status?: string;
  workerPhone?: string;
  worker_phone?: string;
  tenant_id?: string;
  workspace?: string;
};

type GatewaySchedulerListResponse = {
  ok?: boolean;
  items?: GatewaySchedulerItem[];
  count?: number;
  workspace?: string;
  tenant?: string;
  tenant_id?: string;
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

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;

  const obj = payload as Record<string, unknown>;

  if (typeof obj.reason === "string" && obj.reason.trim()) return obj.reason;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error;

  return fallback;
}

function isDateWithinInclusiveRange(
  value: string,
  startDate: string,
  endDate: string
): boolean {
  if (!value) return false;
  return value >= startDate && value <= endDate;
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

function shouldBlockDemoLiveData(req: Request): boolean {
  const requestHost = getRequestHost(req);
  const devHost = getDevHostFromRequest(req);
  const effectiveHost = getEffectiveHost(req);

  if (isDemoHost(effectiveHost)) {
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

function normalizeScheduleRow(
  item: GatewaySchedulerItem,
  fallbackTenantId: string
): SchedulerResultsRow {
  const restaurantId =
    asString(item.restaurant_id) ||
    asString(item.locationId) ||
    asString(item.location);

  const restaurantName =
    asString(item.restaurant_name) ||
    asString(item.locationName) ||
    asString(item.location);

  return {
    tenant_id: asString(item.tenant_id) || fallbackTenantId,
    restaurant_id: restaurantId,
    restaurant_name: restaurantName,
    date: asString(item.date),
    shift: asString(item.shift),
    worker_id: asString(item.workerId),
    worker_name: asString(item.workerName),
    worker_phone: asString(item.workerPhone) || asString(item.worker_phone),
    status: asString(item.status) || "assigned",
  };
}

async function fetchGatewayResults(
  gatewayBase: string,
  tenantId: string,
  startDate: string,
  endDate: string
): Promise<{
  ok: boolean;
  status: number;
  data: GatewaySchedulerListResponse | null;
  upstreamUrl: string;
}> {
  const attempts: Array<{
    path: string;
    params: URLSearchParams;
  }> = [];

  const paramsPrimary = new URLSearchParams();
  paramsPrimary.set("tenant_id", tenantId);
  paramsPrimary.set("start_date", startDate);
  paramsPrimary.set("end_date", endDate);

  attempts.push({
    path: "/list",
    params: paramsPrimary,
  });

  const paramsFallback1 = new URLSearchParams();
  paramsFallback1.set("tenant", tenantId);
  paramsFallback1.set("start_date", startDate);
  paramsFallback1.set("end_date", endDate);

  attempts.push({
    path: "/list",
    params: paramsFallback1,
  });

  const paramsFallback2 = new URLSearchParams();
  paramsFallback2.set("tenant_id", tenantId);
  paramsFallback2.set("start_date", startDate);
  paramsFallback2.set("end_date", endDate);

  attempts.push({
    path: "/scheduler/list",
    params: paramsFallback2,
  });

  const paramsFallback3 = new URLSearchParams();
  paramsFallback3.set("tenant", tenantId);
  paramsFallback3.set("start_date", startDate);
  paramsFallback3.set("end_date", endDate);

  attempts.push({
    path: "/scheduler/list",
    params: paramsFallback3,
  });

  let lastStatus = 500;
  let lastData: GatewaySchedulerListResponse | null = null;
  let lastUrl = "";

  for (const attempt of attempts) {
    const upstreamUrl = `${gatewayBase}${attempt.path}?${attempt.params.toString()}`;

    console.log("[scheduler/results proxy] trying upstream =", upstreamUrl);

    const res = await fetch(upstreamUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const data = (await parseJsonSafe(res)) as GatewaySchedulerListResponse | null;

    console.log("[scheduler/results proxy] upstream status =", res.status);
    console.log(
      "[scheduler/results proxy] upstream data keys =",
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

    const tenantId = asString(url.searchParams.get("tenant_id")).toLowerCase();
    const scheduleDate = asString(url.searchParams.get("schedule_date"));
    const startDate = asString(url.searchParams.get("start_date"));
    const endDate = asString(url.searchParams.get("end_date"));
    const requestHost = getRequestHost(req);
    const devHost = getDevHostFromRequest(req);
    const effectiveHost = getEffectiveHost(req);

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

    if (shouldBlockDemoLiveData(req)) {
      console.log("[scheduler/results proxy] demo host blocked =", effectiveHost);
      console.log("[scheduler/results proxy] raw request host =", requestHost);
      console.log("[scheduler/results proxy] dev_host =", devHost);
      console.log("[scheduler/results proxy] tenantId =", tenantId);
      console.log(
        "[scheduler/results proxy] startDate =",
        resolvedRange.startDate
      );
      console.log("[scheduler/results proxy] endDate =", resolvedRange.endDate);

      return NextResponse.json(
        {
          ok: true,
          source: "demo_blocked",
          tenant_id: tenantId,
          schedule_date: resolvedRange.scheduleDate,
          start_date: resolvedRange.startDate,
          end_date: resolvedRange.endDate,
          schedule_rows: [],
          reason: "Demo host blocked from live scheduler results data.",
        } satisfies SchedulerResultsApiResponse,
        { status: 200 }
      );
    }

    const gatewayBase = getGatewayBase();

    if (!gatewayBase) {
      return NextResponse.json(
        {
          ok: false,
          reason: "AXTRACE_API_BASE is not configured",
        } satisfies SchedulerResultsApiResponse,
        { status: 500 }
      );
    }

    const upstreamParams = new URLSearchParams();
    upstreamParams.set("tenant", tenantId);
    upstreamParams.set("start_date", resolvedRange.startDate);
    upstreamParams.set("end_date", resolvedRange.endDate);

    const upstreamUrl = `${gatewayBase}/scheduler/list?${upstreamParams.toString()}`;

    console.log("[scheduler/results proxy] raw request host =", requestHost);
    console.log("[scheduler/results proxy] dev_host =", devHost);
    console.log("[scheduler/results proxy] effective host =", effectiveHost);
    console.log("[scheduler/results proxy] tenantId =", tenantId);
    console.log("[scheduler/results proxy] gatewayBase =", gatewayBase);

    const upstream = await fetchGatewayResults(
      gatewayBase,
      tenantId,
      resolvedRange.startDate,
      resolvedRange.endDate
    );

    const data = (await parseJsonSafe(res)) as GatewaySchedulerListResponse | null;

    console.log("[scheduler/results proxy] upstream status =", res.status);
    console.log(
      "[scheduler/results proxy] upstream keys =",
      data && typeof data === "object" ? Object.keys(data) : "(non-object)"
    );

    if (!upstream.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: extractErrorMessage(
            upstream.data,
            "Failed to load scheduler results."
          ),
        } satisfies SchedulerResultsApiResponse,
        { status: upstream.status || 500 }
      );
    }

    const items = Array.isArray(upstream.data?.items) ? upstream.data.items : [];

    const normalizedRows: SchedulerResultsRow[] = [];
    for (const item of items) {
      const row = normalizeScheduleRow(item, tenantId);

      if (
        isDateWithinInclusiveRange(
          row.date,
          resolvedRange.startDate,
          resolvedRange.endDate
        )
      ) {
        normalizedRows.push(row);
      }
    }

    normalizedRows.sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;

      const restaurantCompare = a.restaurant_name.localeCompare(
        b.restaurant_name
      );
      if (restaurantCompare !== 0) return restaurantCompare;

      const shiftCompare = a.shift.localeCompare(b.shift);
      if (shiftCompare !== 0) return shiftCompare;

      return a.worker_name.localeCompare(b.worker_name);
    });

    return NextResponse.json(
      {
        ok: true,
        source: "gateway_results",
        tenant_id: tenantId,
        schedule_date: resolvedRange.scheduleDate,
        start_date: resolvedRange.startDate,
        end_date: resolvedRange.endDate,
        schedule_rows: normalizedRows,
      } satisfies SchedulerResultsApiResponse,
      { status: 200 }
    );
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