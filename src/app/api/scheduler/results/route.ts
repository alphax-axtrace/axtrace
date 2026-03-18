/* ======================================================================
   src/app/api/scheduler/results/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler results endpoint proxy.

   This route NO LONGER reads DynamoDB directly.
   It forwards the request to the shared AxTrace API Gateway.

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
   - ✅ FIX: align upstream route to gateway-first /list endpoint
   - ✅ FIX: support tenant_id first, with tenant fallback
   - ✅ FIX: add compatibility fallback to /scheduler/list if needed
   - ✅ KEEP: preserve legacy SchedulerResultsApiResponse contract
   - ✅ KEEP: map gateway items into flat schedule_rows payload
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

function isDateWithinInclusiveRange(
  value: string,
  startDate: string,
  endDate: string
): boolean {
  if (!value) return false;
  return value >= startDate && value <= endDate;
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

    console.log("[scheduler/results proxy] tenantId =", tenantId);
    console.log("[scheduler/results proxy] gatewayBase =", gatewayBase);

    const upstream = await fetchGatewayResults(
      gatewayBase,
      tenantId,
      resolvedRange.startDate,
      resolvedRange.endDate
    );

    console.log("[scheduler/results proxy] resolved upstream =", upstream.upstreamUrl);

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

    const scheduleRows = items
      .map((item) => normalizeScheduleRow(item, tenantId))
      .filter((row) =>
        isDateWithinInclusiveRange(
          row.date,
          resolvedRange.startDate,
          resolvedRange.endDate
        )
      )
      .sort((a, b) => {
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
        schedule_rows: scheduleRows,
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