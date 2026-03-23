/* ======================================================================
   src/app/api/scheduler/publish/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler run endpoint proxy.

   This route does NOT read DynamoDB directly.
   It forwards the request to the shared AxTrace API Gateway:

     POST {AXTRACE_API_BASE}/scheduler/publish

   This keeps scheduler aligned with the claims gateway-first architecture
   and removes direct DynamoDB dependency from Next.js server routes.

   Returned payload shape is preserved for backward compatibility:
   {
     ok: true,
     source: "gateway_publish",
     tenant_id: "demo" | "infinix",
     schedule_date: "2026-03-16",
     week_label: "Schedule 2026-03-16",
     output_json: {...}
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ ADD: /api/scheduler/publish endpoint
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
   - ✅ ADD: merge persisted published ASSIGNMENT entities back into generated slots
   - ✅ FIX: refresh / rerun now preserves published worker assignment placement

   2026-03-11 (Weekly Generation)
   - ✅ FIX: scheduler run now treats schedule_date as anchor date, not single-day only
   - ✅ ADD: derive full Mon-Sun week range from schedule_date
   - ✅ FIX: SHIFT_REQUIREMENT filtering now includes the full selected week
   - ✅ FIX: persisted ASSIGNMENT loading now includes the full selected week
   - ✅ KEEP: existing output_json contract and slot merge behavior unchanged

   2026-03-11 (Assignment Key Stability)
   - ✅ FIX: merge now supports both legacy ASSIGNMENT key and slot-id-aware key
   - ✅ FIX: prevents same-signature sibling slots from collapsing into one persisted key
   - ✅ FIX: real tenant run no longer defaults into mock mode unless explicitly enabled

   2026-03-11 (Schedules Table Migration)
   - ✅ FIX: published assignments are now loaded from AX_SCHEDULES instead of AX_SCHEDULER_MASTER
   - ✅ KEEP: AX_SCHEDULER_MASTER is now used for master data only
   - ✅ KEEP: existing output_json response contract unchanged

   2026-03-11 (Assignment Merge Hardening)
   - ✅ FIX: published assignment merge now matches by slot_id only
   - ✅ REMOVE: legacy signature fallback during run merge to prevent duplicate restored slots
   - ✅ FIX: publish + rerun no longer duplicates same worker/day/time cards on weekly board

   2026-03-16
   - ✅ UPDATE: keep demo tenant on local demo flow
   - ✅ ADD: infinix tenant reads master data from AX_SCHEDULER_MASTER_STAGING
   - ✅ KEEP: other real tenants default to AX_SCHEDULER_MASTER
   - ✅ ADD: LOCATION entity support in normalizeMasterItems
   - ✅ ADD: DynamoDB typed-attribute support for S / N / BOOL / L parsing
   - ✅ FIX: real tenant master-data query now uses uppercase TENANT#<ID> pk
   - ✅ ADD: richer debug logs for worker/location sample inspection
   - ✅ ADD: FT / Full Time fallback availability generation when no AVAILABILITY rows exist in master data
   - ✅ ADD: default shift requirement fallback generation when no SHIFT_REQUIREMENT rows exist
   - ✅ ADD: fallback creates 3 standard daily shifts per outlet across selected week
   - ✅ FIX: fallback shift requirement headcount updated from 1 to 2 workers per shift
   - ✅ ADD: duplicate SHIFT_REQUIREMENT rows are now merged by outlet + date + shift + skill
   - ✅ FIX: real tenant /run now restores FT fallback availability before hydration

   2026-03-18
   - ✅ BREAKING CHANGE: remove direct DynamoDB read from Next.js route
   - ✅ BREAKING CHANGE: remove local run-generation logic from this route
   - ✅ ADD: gateway-first proxy to shared /scheduler/publish API
   - ✅ ADD: preserve legacy SchedulerPublishApiResponse contract for UI compatibility
   - ✅ ADD: fail-fast behavior if gateway base URL is missing
   - ✅ FIX: remove fake hook naming pattern by eliminating local useMockMode helper

   2026-03-19
   - ✅ FIX: derive week_label from schedule_date when frontend does not send it
   - ✅ ADD: safer request-body validation without assuming req.json() shape
   - ✅ ADD: normalize gateway response into stable legacy output_json contract
   - ✅ ADD: preserve source="gateway_run" for UI compatibility
   - ✅ ADD: richer debug logs for upstream status and response keys
   - ✅ ADD: block live scheduler run on demo hosts
   - ✅ ADD: demo-safe empty run response for localhost demo host simulation and demo domains
   - ✅ KEEP: no live scheduler generation on demo hosts
   - ✅ FIX: localhost dev_host simulation now respects effective host resolution
   - ✅ FIX: allow staging-<tenant>.axtrace.ai simulation without false demo blocking
   - ✅ FIX: dev_host is now resolved from both request query and referer fallback
   - ✅ KEEP: only demo.axtrace.ai and staging-demo.axtrace.ai are blocked from live scheduler data
   - ✅ FIX: bare localhost is blocked by default unless dev_host simulates a non-demo staging host

   2026-03-19
   - ✅ FIX: remove stray merge artifact in deriveWeekLabel causing compile failure
   - ✅ FIX: restore self-contained demo helpers so tenant_id=demo still works
   - ✅ FIX: remove dead direct-DynamoDB leftovers from gateway-first route
   - ✅ FIX: preserve gateway-first behavior for real tenants while keeping demo branch
   - ✅ FIX: remove undefined references such as useMockMode and getMasterTableByTenant

   2026-03-19
   - ✅ REFACTOR: isolate demo-response builder and gateway payload builder for safer merge recovery
   - ✅ REFACTOR: keep host-blocking logic, demo logic, and gateway proxy logic clearly separated
   - ✅ FIX: preserve legacy response contract while reducing duplicate response assembly
   - ✅ KEEP: tenant_id=demo always uses local demo generation and never calls gateway
   ====================================================================== */

import { NextResponse } from "next/server";

type SchedulerRunRequest = {
  tenant_id?: string;
  tenant?: string;
  schedule_date?: string;
  date?: string;
  week_label?: string;
  workspace?: string;
  start_date?: string;
  end_date?: string;
};

type SchedulerPublishApiResponse = {
  ok: boolean;
  published?: boolean;
  tenantId?: string;
  weekLabel?: string;

  summary?: {
    totalAssignments: number;
    assignedSlots: number;
    unassignedSlots: number;
  };

  notificationCandidates?: Array<{
    workerId: string;
    workerLabel: string;
    phone?: string;
    slotIds: string[];
  }>;

  reason?: string;
};

type GatewayRunResponse = {
  ok?: boolean;
  tenant?: string;
  tenant_id?: string;
  schedule_date?: string;
  week_label?: string;
  payload?: unknown;
  output_json?: unknown;
  reason?: string;
  message?: string;
  error?: string;
};

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
type JsonObject = { [key: string]: JsonValue };

type DemoWorker = {
  id: string;
  name: string;
  phone?: string;
};

type DemoOutlet = {
  id: string;
  name: string;
};

type DemoSlot = {
  id: string;
  date: string;
  outlet_id: string;
  outlet_name: string;
  shift: string;
  status: string;
  assigned_worker_id: string;
  assigned_worker_label: string;
};

type SchedulerDemoOutputJson = {
  state: {
    workers: DemoWorker[];
    outlets: DemoOutlet[];
    slots: DemoSlot[];
  };
  insights: {
    total_slots: number;
    assigned_slots: number;
    unassigned_slots: number;
  };
};

type SchedulerDemoRunResult = {
  outputs: {
    output_json: SchedulerDemoOutputJson;
  };
};

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function getGatewayBase(): string {
  const base =
    process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
    process.env.AXTRACE_API_BASE ||
    "";

  return trimTrailingSlash(base);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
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

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function addDays(dateText: string, days: number): string {
  if (!isIsoDate(dateText)) return dateText;

  const [year, month, day] = dateText.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);

  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(
    date.getUTCDate()
  )}`;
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

function normalizeRequestBody(value: unknown): SchedulerRunRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const obj = value as Record<string, unknown>;

  return {
    tenant_id: asString(obj.tenant_id),
    tenant: asString(obj.tenant),
    schedule_date: asString(obj.schedule_date),
    date: asString(obj.date),
    week_label: asString(obj.week_label),
    workspace: asString(obj.workspace),
    start_date: asString(obj.start_date),
    end_date: asString(obj.end_date),
  };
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

function runSchedulerDemo(
  _mode: string,
  scheduleDate: string
): SchedulerDemoRunResult {
  const baseDate = isIsoDate(scheduleDate) ? scheduleDate : "2026-03-16";

  const workers: DemoWorker[] = [
    { id: "w001", name: "John Demo", phone: "90000001" },
    { id: "w002", name: "Mary Demo", phone: "90000002" },
    { id: "w003", name: "Ali Demo", phone: "90000003" },
    { id: "w004", name: "Siti Demo", phone: "90000004" },
  ];

  const outlets: DemoOutlet[] = [
    { id: "r001", name: "Demo Orchard" },
    { id: "r002", name: "Demo Tampines" },
    { id: "r003", name: "Demo Somerset" },
  ];

  const dates = Array.from({ length: 7 }, (_, index) =>
    addDays(baseDate, index)
  );

  const slots: DemoSlot[] = [
    {
      id: `slot-${dates[0]}-r001-1`,
      date: dates[0],
      outlet_id: "r001",
      outlet_name: "Demo Orchard",
      shift: "09:00-18:00",
      status: "assigned",
      assigned_worker_id: "w001",
      assigned_worker_label: "John Demo",
    },
    {
      id: `slot-${dates[0]}-r002-1`,
      date: dates[0],
      outlet_id: "r002",
      outlet_name: "Demo Tampines",
      shift: "16:00-22:00",
      status: "assigned",
      assigned_worker_id: "w002",
      assigned_worker_label: "Mary Demo",
    },
    {
      id: `slot-${dates[1]}-r003-1`,
      date: dates[1],
      outlet_id: "r003",
      outlet_name: "Demo Somerset",
      shift: "10:00-18:00",
      status: "assigned",
      assigned_worker_id: "w003",
      assigned_worker_label: "Ali Demo",
    },
    {
      id: `slot-${dates[2]}-r001-1`,
      date: dates[2],
      outlet_id: "r001",
      outlet_name: "Demo Orchard",
      shift: "09:00-18:00",
      status: "assigned",
      assigned_worker_id: "w004",
      assigned_worker_label: "Siti Demo",
    },
    {
      id: `slot-${dates[3]}-r002-1`,
      date: dates[3],
      outlet_id: "r002",
      outlet_name: "Demo Tampines",
      shift: "16:00-22:00",
      status: "open",
      assigned_worker_id: "",
      assigned_worker_label: "",
    },
    {
      id: `slot-${dates[4]}-r003-1`,
      date: dates[4],
      outlet_id: "r003",
      outlet_name: "Demo Somerset",
      shift: "09:00-18:00",
      status: "assigned",
      assigned_worker_id: "w001",
      assigned_worker_label: "John Demo",
    },
    {
      id: `slot-${dates[5]}-r001-1`,
      date: dates[5],
      outlet_id: "r001",
      outlet_name: "Demo Orchard",
      shift: "10:00-18:00",
      status: "assigned",
      assigned_worker_id: "w002",
      assigned_worker_label: "Mary Demo",
    },
    {
      id: `slot-${dates[6]}-r002-1`,
      date: dates[6],
      outlet_id: "r002",
      outlet_name: "Demo Tampines",
      shift: "16:00-22:00",
      status: "assigned",
      assigned_worker_id: "w003",
      assigned_worker_label: "Ali Demo",
    },
  ];

  const assignedSlots = slots.filter(
    (slot) => asString(slot.assigned_worker_id) && slot.status !== "open"
  ).length;

  return {
    outputs: {
      output_json: {
        state: {
          workers,
          outlets,
          slots,
        },
        insights: {
          total_slots: slots.length,
          assigned_slots: assignedSlots,
          unassigned_slots: slots.length - assignedSlots,
        },
      },
    },
  };
}

function buildNotificationCandidates(args: {
  workers: Array<{ id?: string; workerId?: string; name?: string; phone?: string }>;
  slots: Array<{
    id: string;
    status?: string;
    assigned_worker_id?: string;
    assigned_worker_label?: string;
  }>;
}): Array<{
  workerId: string;
  workerLabel: string;
  phone?: string;
  slotIds: string[];
}> {
  const workerPhoneMap = new Map<string, string>();
  const workerNameMap = new Map<string, string>();

  for (const worker of args.workers) {
    const workerId = asString(worker.workerId ?? worker.id);
    if (!workerId) continue;

    const phone = asString(worker.phone);
    const name = asString(worker.name);

    if (phone) {
      workerPhoneMap.set(workerId, phone);
    }

    if (name) {
      workerNameMap.set(workerId, name);
    }
  }

  const workerMap = new Map<
    string,
    {
      workerId: string;
      workerLabel: string;
      phone?: string;
      slotIds: string[];
    }
  >();

  for (const slot of args.slots) {
    const workerId = asString(slot.assigned_worker_id);
    const status = asString(slot.status).toLowerCase();

    if (!workerId || status === "open") {
      continue;
    }

    if (!workerMap.has(workerId)) {
      const fallbackName = workerNameMap.get(workerId);
      const assignedLabel = asString(slot.assigned_worker_label);

      workerMap.set(workerId, {
        workerId,
        workerLabel: assignedLabel || fallbackName || workerId,
        phone: workerPhoneMap.get(workerId) || "",
        slotIds: [],
      });
    }

    workerMap.get(workerId)?.slotIds.push(slot.id);
  }

  return Array.from(workerMap.values());
}

function buildDemoRunResponse(
  tenantId: string,
  scheduleDate: string,
  weekLabel: string
): SchedulerPublishApiResponse {
  const demo = runSchedulerDemo("init", scheduleDate);
  const slots = demo.outputs.output_json.state.slots;
  const workers = demo.outputs.output_json.state.workers;

  const assignedSlots = slots.filter(
    (s) => s.assigned_worker_id && s.status !== "open"
  );

  const notificationCandidates = buildNotificationCandidates({
    workers,
    slots,
  });

  return {
    ok: true,
    published: true,
    tenantId,
    weekLabel,

    summary: {
      totalAssignments: slots.length,
      assignedSlots: assignedSlots.length,
      unassignedSlots: slots.length - assignedSlots.length,
    },

    notificationCandidates,
  };
}

function buildGatewayRequestBody(
  body: SchedulerRunRequest,
  tenantId: string,
  scheduleDate: string,
  weekLabel: string
): SchedulerRunRequest {
  return {
    ...body,
    tenant_id: tenantId,
    tenant: tenantId,
    schedule_date: scheduleDate,
    date: scheduleDate,
    week_label: weekLabel,
  };
}

function mapGatewayPublishResponse(
  data: GatewayRunResponse | null,
  tenantId: string,
  weekLabel: string
): SchedulerPublishApiResponse {
  const payload = (data?.payload || data?.output_json || {}) as {
    state?: {
      workers?: Array<{
        id?: string;
        workerId?: string;
        name?: string;
        phone?: string;
      }>;
      slots?: Array<{
        id: string;
        status?: string;
        assigned_worker_id?: string;
        assigned_worker_label?: string;
      }>;
    };
  };

  const workers = Array.isArray(payload?.state?.workers)
    ? payload.state.workers
    : [];

  const slots = Array.isArray(payload?.state?.slots)
    ? payload.state.slots
    : [];

  const assignedSlots = slots.filter(
    (s) => s.assigned_worker_id && s.status !== "open"
  );

  const notificationCandidates = buildNotificationCandidates({
    workers,
    slots,
  });

  return {
    ok: true,
    published: true,
    tenantId,
    weekLabel,

    summary: {
      totalAssignments: slots.length,
      assignedSlots: assignedSlots.length,
      unassignedSlots: slots.length - assignedSlots.length,
    },

    notificationCandidates,
  };
}

function buildDemoBlockedRunResponse(
  tenantId: string,
  scheduleDate: string,
  weekLabel: string
): SchedulerPublishApiResponse {
  return {
    ok: true,
    published: false,
    tenantId,
    weekLabel,

    summary: {
      totalAssignments: 0,
      assignedSlots: 0,
      unassignedSlots: 0,
    },

    notificationCandidates: [],
  };
}

export async function POST(req: Request) {
  try {
    const rawBody = (await req.json()) as unknown;
    const body = normalizeRequestBody(rawBody);

    const tenantId =
      asString(body.tenant_id || body.tenant).toLowerCase() || "infinix";
    const scheduleDate = asString(body.schedule_date || body.date);
    let weekLabel = asString(body.week_label);

    const requestHost = getRequestHost(req);
    const devHost = getDevHostFromRequest(req);
    const effectiveHost = getEffectiveHost(req);

    if (!scheduleDate) {
      return NextResponse.json(
        {
          ok: false,
          reason: "schedule_date is required",
        } satisfies SchedulerPublishApiResponse,
        { status: 400 }
      );
    }

    if (!weekLabel) {
      weekLabel = deriveWeekLabel(scheduleDate);
    }

    if (tenantId === "demo") {
      return NextResponse.json(
        buildDemoRunResponse(tenantId, scheduleDate, weekLabel),
        { status: 200 }
      );
    }

    if (shouldBlockDemoLiveData(req)) {
      console.log("[scheduler/publish proxy] demo host blocked =", effectiveHost);
      console.log("[scheduler/publish proxy] raw request host =", requestHost);
      console.log("[scheduler/publish proxy] dev_host =", devHost);
      console.log("[scheduler/publish proxy] tenantId =", tenantId);
      console.log("[scheduler/publish proxy] scheduleDate =", scheduleDate);
      console.log("[scheduler/publish proxy] weekLabel =", weekLabel);

      return NextResponse.json(
        buildDemoBlockedRunResponse(tenantId, scheduleDate, weekLabel),
        { status: 200 }
      );
    }

    const gatewayBase = getGatewayBase();

    if (!gatewayBase) {
      return NextResponse.json(
        {
          ok: false,
          reason: "AXTRACE API base is not configured",
        } satisfies SchedulerPublishApiResponse,
        { status: 500 }
      );
    }

    const upstreamUrl = `${gatewayBase}/scheduler/publish`;
    const upstreamBody = buildGatewayRequestBody(
      body,
      tenantId,
      scheduleDate,
      weekLabel
    );

    console.log("[scheduler/publish proxy] raw request host =", requestHost);
    console.log("[scheduler/publish proxy] dev_host =", devHost);
    console.log("[scheduler/publish proxy] effective host =", effectiveHost);
    console.log("[scheduler/publish proxy] tenantId =", tenantId);
    console.log("[scheduler/publish proxy] scheduleDate =", scheduleDate);
    console.log("[scheduler/publish proxy] weekLabel =", weekLabel);
    console.log("[scheduler/publish proxy] upstreamUrl =", upstreamUrl);
    console.log(
      "[scheduler/publish proxy] upstreamBody =",
      JSON.stringify(upstreamBody)
    );

    const res = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(upstreamBody),
      cache: "no-store",
    });

    const parsed = await parseJsonSafe(res);
    const data = parsed as GatewayRunResponse | null;

    console.log("[scheduler/publish proxy] upstream status =", res.status);
    console.log(
      "[scheduler/publish proxy] upstream keys =",
      data && typeof data === "object" ? Object.keys(data) : "(non-object)"
    );

    if (!res.ok) {
      return NextResponse.json(
        {
          ok: false,
          reason: extractErrorMessage(data, "Scheduler publish failed"),
        } satisfies SchedulerPublishApiResponse,
        { status: res.status }
      );
    }

    return NextResponse.json(
      mapGatewayPublishResponse(data, tenantId, weekLabel),
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Scheduler publish failed";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      } satisfies SchedulerPublishApiResponse,
      { status: 500 }
    );
  }
}