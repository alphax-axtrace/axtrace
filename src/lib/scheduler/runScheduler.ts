/* ======================================================================
   src/lib/scheduler/runScheduler.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler run proxy and response normalizer.

   This module:
   - parses scheduler run request body
   - resolves runtime host context
   - returns demo data for demo hosts
   - forwards live requests to AxTrace API Gateway
   - normalizes scheduler gateway response to Scheduler workspace contract

   This module does NOT:
   - read DynamoDB directly
   - use AWS SDK
   - depend on Lambda-style event contracts

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - demo hosts always return demo data
   - non-demo hosts call API Gateway
   - env-configured gateway base is preferred
   - host mapping is fallback only

   Demo hosts:
   - localhost:3000
   - 127.0.0.1:3000
   - staging-demo.axtrace.ai
   - demo.axtrace.ai

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-25
   - REFACTOR: extract Scheduler run logic from route.ts into lib
   - ALIGN: Claims thin-route pattern
   - KEEP: gateway-first design
   - KEEP: no direct DynamoDB reads
   - KEEP: legacy Scheduler run response contract

   2026-03-25 (append)
   - FIX: ensure demo data is always shown for demo hosts
   - FIX: localhost is treated as demo host
   - CHANGE: prefer env-configured gateway base before host fallback
   - KEEP: scheduler/run and run fallback upstream attempts

   2026-03-25 (append 2)
   - FIX: force localhost to remain demo even when dev_host is present
   - FIX: force demo tenant on demo hosts for deterministic demo behavior
   - KEEP: live tenant hosts remain gateway-first

   2026-03-25 (append 3)
   - ADD: demo rerun variation so repeated rerun shows visible change
   - KEEP: no direct DB access

   2026-03-25 (append 4)
   - FIX: local dev with dev_host=staging-app/app now follows simulated host
   - FIX: localhost no longer forces demo when simulating non-demo tenant host
   - KEEP: pure localhost without dev_host still uses demo data
   ====================================================================== */

type SchedulerRunMode = "init" | "auto_assign";

type SchedulerRunRequest = {
  tenant_id?: string;
  tenant?: string;
  action?: string;
  payload?: unknown;
  schedule_date?: string;
  date?: string;
  week_label?: string;
  workspace?: string;
  start_date?: string;
  end_date?: string;
  mode?: SchedulerRunMode | string;
  dev_host?: string;
};

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
type JsonObject = { [key: string]: JsonValue };

type SchedulerRunApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  week_label?: string;
  output_json?:
    | SchedulerDemoOutputJson
    | JsonObject
    | JsonValue[]
    | JsonPrimitive;
  reason?: string;
};

type GatewayAssignedWorker = {
  worker_id?: string;
  worker_name?: string;
};

type GatewayScheduleItem = {
  restaurant_id?: string;
  restaurant_name?: string;
  outlet_id?: string;
  outlet_name?: string;
  date?: string;
  shift?: string;
  required_skill?: string;
  start?: string;
  end?: string;
  assigned_workers?: GatewayAssignedWorker[];
  required_workers?: number | string;
};

type GatewayRunPayload = {
  schedule?: GatewayScheduleItem[];
};

type GatewayRunResponse = {
  ok?: boolean;
  tenant?: string;
  tenant_id?: string;
  schedule_date?: string;
  week_label?: string;
  scheduler_mode?: string;
  run_mode?: string;
  payload?: GatewayRunPayload | JsonObject | JsonValue[] | JsonPrimitive;
  output_json?:
    | SchedulerDemoOutputJson
    | JsonObject
    | JsonValue[]
    | JsonPrimitive;
  reason?: string;
  message?: string;
  error?: string;
};

type ParsedOuterBody = {
  body?: unknown;
};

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
  dow: number;
  outlet_id: string;
  outlet_name: string;
  shift: string;
  required_skill?: string;
  start: string;
  end: string;
  status: string;
  assigned_worker_id?: string;
  assigned_worker_name?: string; // ✅ ADD THIS
  assigned_worker_label?: string;
  flags: string[];
};

type SchedulerPolicyLike = {
  min_rest_hours_between_shifts: number;
  max_consecutive_days: number;
  enforce_trained_outlet: boolean;
  enforce_banned_outlet: boolean;
  enforce_halal_rule: boolean;
  enforce_student_cap: boolean;
  fairness_weight: number;
  distance_weight: number;
  discipline_weight: number;
};

type SchedulerDemoOutputJson = {
  kind: "scheduler_demo_v1" | "scheduler_gateway_v1";
  state: {
    week: {
      label: string;
      week_start: string;
    };
    workers: DemoWorker[];
    outlets: DemoOutlet[];
    slots: DemoSlot[];
    assignedHoursByWorker: Record<string, number>;
    insights: null;
  };
  policy: SchedulerPolicyLike;
  insights: {
    total_slots: number;
    assigned_slots: number;
    unassigned_slots: number;
    confidence?: number;
  };
  meta: {
    weekLabel: string;
    confidencePct: number;
    unassignedSlots: number;
  };
};

type SchedulerDemoRunResult = {
  outputs: {
    output_json: SchedulerDemoOutputJson;
  };
};

type RuntimeContext = {
  requestHost: string;
  devHost: string;
  effectiveHost: string;
  isLocal: boolean;
  isDemo: boolean;
  isStaging: boolean;
  isSimulatedHost: boolean;
};

export async function runScheduler(
  req: Request,
): Promise<{ status: number; body: SchedulerRunApiResponse }> {
  const rawBody = (await req.json()) as unknown;
  const body = normalizeRequestBody(rawBody);

  const runtime = resolveRuntimeContext(req, body);

  let tenantId = asString(body.tenant_id || body.tenant).toLowerCase();

  if (runtime.isDemo) {
    tenantId = "demo";
  }

  if (!tenantId) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "tenant_id is required",
      },
    };
  }

  const scheduleDate = asString(body.schedule_date || body.date);
  let weekLabel = asString(body.week_label);

  if (body.action === "location.upsert") {
    const gatewayBase = resolveGatewayBaseFromRuntime(runtime);
    const upstream = await fetchGatewayRun(gatewayBase, {
      ...body,
      tenant_id: tenantId,
      tenant: tenantId,
      payload:
        body.payload &&
        typeof body.payload === "object" &&
        !Array.isArray(body.payload)
          ? {
              ...body.payload,
              tenant_id: tenantId,
              tenant: tenantId,
            }
          : body.payload,
    });

    return {
      status: upstream.status,
      body: (upstream.data ?? {
        ok: false,
        reason: "Location upsert failed",
      }) as SchedulerRunApiResponse,
    };
  }

  if (!scheduleDate) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "schedule_date is required",
      },
    };
  }

  if (!weekLabel) {
    weekLabel = deriveWeekLabel(scheduleDate);
  }

  if (shouldUseDemoData(runtime, tenantId)) {
    return {
      status: 200,
      body: buildDemoRunResponse(
        tenantId,
        scheduleDate,
        weekLabel,
        normalizeMode(body.mode),
      ),
    };
  }

  const gatewayBase = resolveGatewayBaseFromRuntime(runtime);
  const upstreamBody = buildGatewayRequestBody(
    body,
    tenantId,
    scheduleDate,
    weekLabel,
  );

  const upstream = await fetchGatewayRun(gatewayBase, upstreamBody);

  if (!upstream.ok) {
    const fallback = buildDemoRunResponse(
      tenantId,
      scheduleDate,
      weekLabel,
      normalizeMode(body.mode),
    );

    return {
      status: 200,
      body: {
        ...fallback,
        source: "gateway_fallback_demo",
        reason: extractErrorMessage(
          upstream.data,
          "Scheduler run failed. Falling back to demo calendar.",
        ),
      },
    };
  }

  const mapped = mapGatewayRunResponse(
    upstream.data,
    tenantId,
    scheduleDate,
    weekLabel,
  );

  return {
    status: 200,
    body: mapped,
  };
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
function asDdbString(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;

    if (typeof record.S === "string") {
      return record.S.trim();
    }
  }

  return "";
}
function isParsedOuterBody(value: unknown): value is ParsedOuterBody {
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

  if (!text) {
    return null;
  }

  const parsed = parseJsonString(text);

  if (!isParsedOuterBody(parsed)) {
    return parsed;
  }

  if (typeof parsed.body === "string") {
    const parsedBody = parseJsonString(parsed.body);
    return parsedBody ?? parsed;
  }

  return parsed;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") {
    return fallback;
  }

  const obj = payload as Record<string, unknown>;

  if (typeof obj.reason === "string" && obj.reason.trim()) {
    return obj.reason;
  }

  if (typeof obj.message === "string" && obj.message.trim()) {
    return obj.message;
  }

  if (typeof obj.error === "string" && obj.error.trim()) {
    return obj.error;
  }

  return fallback;
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function addDays(dateText: string, days: number): string {
  if (!isIsoDate(dateText)) {
    return dateText;
  }

  const [year, month, day] = dateText.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);

  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(
    date.getUTCDate(),
  )}`;
}

function deriveWeekLabel(dateStr: string): string {
  if (!isIsoDate(dateStr)) {
    return "";
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  const utcDay = date.getUTCDay();
  const daysFromMonday = utcDay === 0 ? 6 : utcDay - 1;

  date.setUTCDate(date.getUTCDate() - daysFromMonday);

  const mondayIso = date.toISOString().slice(0, 10);
  return `Schedule ${mondayIso}`;
}

function normalizeMode(value: unknown): SchedulerRunMode {
  const mode = asString(value).toLowerCase();

  if (mode === "auto_assign") {
    return "auto_assign";
  }

  return "init";
}

function normalizeRequestBody(value: unknown): SchedulerRunRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const obj = value as Record<string, unknown>;

  return {
    tenant_id: asString(obj.tenant_id),
    tenant: asString(obj.tenant),
    action: asString(obj.action),
    payload: obj.payload,
    schedule_date: asString(obj.schedule_date),
    date: asString(obj.date),
    week_label: asString(obj.week_label),
    workspace: asString(obj.workspace),
    start_date: asString(obj.start_date),
    end_date: asString(obj.end_date),
    mode: normalizeMode(obj.mode),
    dev_host: asString(obj.dev_host),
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

function getDevHostFromRequest(req: Request): string {
  const requestUrl = new URL(req.url);
  const directDevHost = normalizeHost(
    asString(requestUrl.searchParams.get("dev_host")),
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

function isDemoHost(host: string): boolean {
  const normalized = normalizeHost(host);

  return (
    normalized === "localhost:3000" ||
    normalized === "127.0.0.1:3000" ||
    normalized === "staging-demo.axtrace.ai" ||
    normalized === "demo.axtrace.ai"
  );
}

function isStagingHost(host: string): boolean {
  const normalized = normalizeHost(host);

  return (
    normalized === "staging-api.axtrace.ai" ||
    normalized === "staging-demo.axtrace.ai" ||
    normalized.startsWith("staging-") ||
    /^staging\./.test(normalized)
  );
}

function resolveRuntimeContext(
  req: Request,
  body?: SchedulerRunRequest,
): RuntimeContext {
  const requestHost = getRequestHost(req);
  const bodyDevHost = normalizeHost(asString(body?.dev_host));
  const requestDevHost = getDevHostFromRequest(req);
  const devHost = bodyDevHost || requestDevHost;

  const isLocal = isLocalHost(requestHost);
  const isSimulatedHost = isLocal && !!devHost;

  const effectiveHost = isSimulatedHost ? devHost : requestHost;
  const hostForFlags = effectiveHost;

  return {
    requestHost,
    devHost,
    effectiveHost,
    isLocal,
    isDemo: isDemoHost(hostForFlags),
    isStaging: isStagingHost(hostForFlags),
    isSimulatedHost,
  };
}

function shouldUseDemoData(runtime: RuntimeContext, tenantId: string): boolean {
  if (runtime.isDemo) {
    return true;
  }

  if (tenantId === "demo") {
    return true;
  }

  return false;
}

function resolveGatewayBaseFromRuntime(runtime: RuntimeContext): string {
  const envOverride = trimTrailingSlash(
    asString(
      process.env.AXTRACE_API_BASE ||
        process.env.AUTH_GATEWAY_BASE_URL ||
        process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
        process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL,
    ),
  );

  if (envOverride) {
    return envOverride;
  }

  const host = normalizeHost(runtime.effectiveHost);

  if (host === "staging-app.axtrace.ai") {
    return "https://staging-api.axtrace.ai";
  }

  if (host === "app.axtrace.ai") {
    return "https://api.axtrace.ai";
  }

  if (host === "staging-demo.axtrace.ai") {
    return "https://staging-api.axtrace.ai";
  }

  if (host === "demo.axtrace.ai") {
    return "https://api.axtrace.ai";
  }

  if (host.startsWith("staging-")) {
    return "https://staging-api.axtrace.ai";
  }

  if (host.endsWith(".axtrace.ai")) {
    return "https://api.axtrace.ai";
  }

  throw new Error(`[scheduler/run] Unsupported host → API mapping: ${host}`);
}

function runSchedulerDemo(
  mode: SchedulerRunMode,
  scheduleDate: string,
): SchedulerDemoRunResult {
  const baseDate = isIsoDate(scheduleDate) ? scheduleDate : "2026-03-16";
  const weekLabel = deriveWeekLabel(baseDate);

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
    addDays(baseDate, index),
  );

  const autoAssigned = mode === "auto_assign";

  const slots: DemoSlot[] = [
    {
      id: `slot-${dates[0]}-r001-1`,
      date: dates[0],
      dow: 0,
      outlet_id: "r001",
      outlet_name: "Demo Orchard",
      shift: "Morning",
      required_skill: "Service",
      start: "09:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: autoAssigned ? "w004" : "w001",
      assigned_worker_label: autoAssigned
        ? "w004 — Siti Demo"
        : "w001 — John Demo",
      flags: autoAssigned ? ["AUTO_ASSIGNED"] : [],
    },
    {
      id: `slot-${dates[0]}-r002-1`,
      date: dates[0],
      dow: 0,
      outlet_id: "r002",
      outlet_name: "Demo Tampines",
      shift: "Evening",
      required_skill: "Kitchen",
      start: "16:00",
      end: "22:00",
      status: "ASSIGNED",
      assigned_worker_id: autoAssigned ? "w003" : "w002",
      assigned_worker_label: autoAssigned
        ? "w003 — Ali Demo"
        : "w002 — Mary Demo",
      flags: autoAssigned ? ["AUTO_ASSIGNED"] : [],
    },
    {
      id: `slot-${dates[1]}-r003-1`,
      date: dates[1],
      dow: 1,
      outlet_id: "r003",
      outlet_name: "Demo Somerset",
      shift: "Morning",
      required_skill: "Kitchen",
      start: "10:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: "w003",
      assigned_worker_label: "w003 — Ali Demo",
      flags: autoAssigned ? ["AUTO_ASSIGNED"] : [],
    },
    {
      id: `slot-${dates[2]}-r001-1`,
      date: dates[2],
      dow: 2,
      outlet_id: "r001",
      outlet_name: "Demo Orchard",
      shift: "Morning",
      required_skill: "Supervisor",
      start: "09:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: "w004",
      assigned_worker_label: "w004 — Siti Demo",
      flags: autoAssigned ? ["AUTO_ASSIGNED"] : [],
    },
    {
      id: `slot-${dates[3]}-r002-1`,
      date: dates[3],
      dow: 3,
      outlet_id: "r002",
      outlet_name: "Demo Tampines",
      shift: "Evening",
      required_skill: "Service",
      start: "16:00",
      end: "22:00",
      status: autoAssigned ? "ASSIGNED" : "UNASSIGNED",
      assigned_worker_id: autoAssigned ? "w002" : undefined,
      assigned_worker_label: autoAssigned ? "w002 — Mary Demo" : undefined,
      flags: autoAssigned ? ["AUTO_ASSIGNED"] : [],
    },
    {
      id: `slot-${dates[4]}-r003-1`,
      date: dates[4],
      dow: 4,
      outlet_id: "r003",
      outlet_name: "Demo Somerset",
      shift: "Morning",
      required_skill: "Service",
      start: "09:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: "w001",
      assigned_worker_label: "w001 — John Demo",
      flags: autoAssigned ? ["AUTO_ASSIGNED"] : [],
    },
    {
      id: `slot-${dates[5]}-r001-1`,
      date: dates[5],
      dow: 5,
      outlet_id: "r001",
      outlet_name: "Demo Orchard",
      shift: "Morning",
      required_skill: "Service",
      start: "10:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: "w002",
      assigned_worker_label: "w002 — Mary Demo",
      flags: autoAssigned ? ["AUTO_ASSIGNED"] : [],
    },
    {
      id: `slot-${dates[6]}-r002-1`,
      date: dates[6],
      dow: 6,
      outlet_id: "r002",
      outlet_name: "Demo Tampines",
      shift: "Evening",
      required_skill: "Kitchen",
      start: "16:00",
      end: "22:00",
      status: "ASSIGNED",
      assigned_worker_id: "w003",
      assigned_worker_label: "w003 — Ali Demo",
      flags: autoAssigned ? ["AUTO_ASSIGNED"] : [],
    },
  ];

  const assignedSlots = slots.filter(
    (slot) => asString(slot.assigned_worker_id) && slot.status !== "UNASSIGNED",
  ).length;

  return {
    outputs: {
      output_json: {
        kind: "scheduler_demo_v1",
        state: {
          week: {
            label: weekLabel,
            week_start: baseDate,
          },
          workers,
          outlets,
          slots,
          assignedHoursByWorker: {},
          insights: null,
        },
        policy: buildDefaultPolicy(),
        insights: {
          total_slots: slots.length,
          assigned_slots: assignedSlots,
          unassigned_slots: slots.length - assignedSlots,
          confidence: autoAssigned ? 0.9 : 0.82,
        },
        meta: {
          weekLabel,
          confidencePct: autoAssigned ? 90 : 82,
          unassignedSlots: slots.length - assignedSlots,
        },
      },
    },
  };
}

function buildDefaultPolicy(): SchedulerPolicyLike {
  return {
    min_rest_hours_between_shifts: 10,
    max_consecutive_days: 6,
    enforce_trained_outlet: true,
    enforce_banned_outlet: true,
    enforce_halal_rule: false,
    enforce_student_cap: true,
    fairness_weight: 0.5,
    distance_weight: 0.3,
    discipline_weight: 0.2,
  };
}

function buildDemoRunResponse(
  tenantId: string,
  scheduleDate: string,
  weekLabel: string,
  mode: SchedulerRunMode,
): SchedulerRunApiResponse {
  const demo = runSchedulerDemo(mode, scheduleDate);

  return {
    ok: true,
    source: mode === "auto_assign" ? "demo_auto_assign" : "demo",
    tenant_id: tenantId,
    schedule_date: scheduleDate,
    week_label: weekLabel,
    output_json: demo.outputs.output_json,
  };
}

function buildGatewayRequestBody(
  body: SchedulerRunRequest,
  tenantId: string,
  scheduleDate: string,
  weekLabel: string,
): SchedulerRunRequest {
  return {
    ...body,
    tenant_id: tenantId,
    tenant: tenantId,
    schedule_date: scheduleDate,
    date: scheduleDate,
    week_label: weekLabel,
    mode: normalizeMode(body.mode),
  };
}

function normalizeShiftTimeParts(shift: string): {
  start: string;
  end: string;
} {
  const normalized = asString(shift);

  if (!normalized.includes("-")) {
    return { start: "", end: "" };
  }

  const [start, end] = normalized.split("-", 2).map((value) => value.trim());

  return {
    start,
    end,
  };
}

function getDowFromDate(dateText: string): number {
  if (!isIsoDate(dateText)) {
    return 0;
  }

  const [year, month, day] = dateText.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const utcDay = date.getUTCDay();

  return utcDay === 0 ? 6 : utcDay - 1;
}

function toPositiveInt(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.floor(value);
  }

  if (typeof value === "string") {
    const parsed = Number(value.trim());

    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.floor(parsed);
    }
  }

  return fallback;
}

function mapGatewayPayloadToOutputJson(args: {
  tenantId: string;
  scheduleDate: string;
  weekLabel: string;
  payload:
    | GatewayRunPayload
    | JsonObject
    | JsonValue[]
    | JsonPrimitive
    | unknown;
}): SchedulerDemoOutputJson | null {
  const payload = args.payload;

  if (!payload || typeof payload !== "object") {
    return null;
  }

  let schedule: GatewayScheduleItem[] | null = null;

  if (Array.isArray(payload)) {
    // FLOWCONTROL_IMPORT style: payload is already an array
    schedule = payload as GatewayScheduleItem[];
  } else if (Array.isArray((payload as GatewayRunPayload).schedule)) {
    // gateway style: payload.schedule
    schedule = (payload as GatewayRunPayload).schedule as GatewayScheduleItem[];
  }

  if (!schedule || schedule.length === 0) {
    return null;
  }

  const workerMap = new Map<string, DemoWorker>();
  const outletMap = new Map<string, DemoOutlet>();
  const slots: DemoSlot[] = [];

  for (const item of schedule) {
    const itemRecord = item as Record<string, unknown>;

    const date = asDdbString(itemRecord["date"]) || args.scheduleDate;
    const outletId =
      asDdbString(itemRecord["outlet_id"]) ||
      asDdbString(itemRecord["restaurant_id"]) ||
      "outlet_unknown";

    const outletName =
      asDdbString(itemRecord["outlet_name"]) ||
      asDdbString(itemRecord["restaurant_name"]) ||
      outletId;

    const shiftLabel = asDdbString(itemRecord["shift"]) || "Shift";
    const requiredSkill = asDdbString(itemRecord["required_skill"]);
    const explicitStart = asDdbString(itemRecord["start"]);
    const explicitEnd = asDdbString(itemRecord["end"]);

    const shiftParts = normalizeShiftTimeParts(shiftLabel);

    const start = explicitStart || shiftParts.start;
    const end = explicitEnd || shiftParts.end;

    if (!outletMap.has(outletId)) {
      outletMap.set(outletId, {
        id: outletId,
        name: outletName,
      });
    }

    const assignedWorkers = Array.isArray(item.assigned_workers)
      ? item.assigned_workers
      : [];

    // 🔥 NEW: support FLOWCONTROL_IMPORT style (single worker)
    const fallbackWorkerId = asDdbString(itemRecord["worker_id"]);
    const fallbackWorkerName = asDdbString(itemRecord["worker_name"]);

    if (assignedWorkers.length === 0 && fallbackWorkerId) {
      assignedWorkers.push({
        worker_id: fallbackWorkerId,
        worker_name: fallbackWorkerName || fallbackWorkerId,
      });
    }

    const requiredWorkers = toPositiveInt(item.required_workers, 1);
    const assignedCount = assignedWorkers.length;
    const unassignedCount = Math.max(requiredWorkers - assignedCount, 0);

    assignedWorkers.forEach((worker, index) => {
      const workerId = asString(worker.worker_id) || `worker_${index + 1}`;
      const workerName = asString(worker.worker_name) || workerId;

      if (!workerMap.has(workerId)) {
        workerMap.set(workerId, {
          id: workerId,
          name: workerName,
        });
      }

      const rawStatus = asDdbString(itemRecord["status"]).toLowerCase();

      const isOff =
        rawStatus === "off" ||
        shiftLabel.toUpperCase() === "OFF" ||
        outletId.toUpperCase() === "OFF";

      slots.push({
        id: `slot-${date}-${outletId}-${shiftLabel}-${workerId}`,
        date,
        dow: getDowFromDate(date),
        outlet_id: outletId,
        outlet_name: outletName,
        shift: shiftLabel,
        required_skill: requiredSkill || undefined,
        start,
        end,
        status: isOff ? "OFF" : "ASSIGNED", // ✅ FIXED
        assigned_worker_id: workerId,
        assigned_worker_name: workerName, // ✅ add this (important)
        assigned_worker_label: `${workerId} — ${workerName}`,
        flags: [],
      });
    });

    for (let i = 0; i < unassignedCount; i += 1) {
      slots.push({
        id: `slot-${date}-${outletId}-${shiftLabel}-open-${i}`,
        date,
        dow: getDowFromDate(date),
        outlet_id: outletId,
        outlet_name: outletName,
        shift: shiftLabel,
        required_skill: requiredSkill || undefined,
        start,
        end,
        status: "UNASSIGNED",
        flags: [],
      });
    }
  }

  const assignedSlots = slots.filter(
    (slot) => slot.status === "ASSIGNED" || slot.status === "OFF",
  ).length;

  return {
    kind: "scheduler_gateway_v1",
    state: {
      week: {
        label: args.weekLabel,
        week_start: args.scheduleDate,
      },
      workers: Array.from(workerMap.values()),
      outlets: Array.from(outletMap.values()),
      slots,
      assignedHoursByWorker: {},
      insights: null,
    },
    policy: buildDefaultPolicy(),
    insights: {
      total_slots: slots.length,
      assigned_slots: assignedSlots,
      unassigned_slots: slots.length - assignedSlots,
    },
    meta: {
      weekLabel: args.weekLabel,
      confidencePct: 0,
      unassignedSlots: slots.length - assignedSlots,
    },
  };
}

function mapGatewayRunResponse(
  data: GatewayRunResponse | null,
  tenantId: string,
  scheduleDate: string,
  weekLabel: string,
): SchedulerRunApiResponse {
  const resolvedTenantId =
    asString(data?.tenant_id) || asString(data?.tenant) || tenantId;

  const resolvedScheduleDate = asString(data?.schedule_date) || scheduleDate;
  const resolvedWeekLabel = asString(data?.week_label) || weekLabel;

  const directOutputJson =
    typeof data?.output_json !== "undefined" ? data.output_json : undefined;

  const mappedPayloadOutput = mapGatewayPayloadToOutputJson({
    tenantId: resolvedTenantId,
    scheduleDate: resolvedScheduleDate,
    weekLabel: resolvedWeekLabel,
    payload: data?.payload,
  });

  // ✅ FIX: Always prefer upstream output_json (source of truth)
  // Only fallback to payload mapping if upstream does NOT provide output_json
  const finalOutputJson = directOutputJson ?? mappedPayloadOutput;

  if (!finalOutputJson) {
    throw new Error("Missing output_json from scheduler run");
  }

  return {
    ok: true,
    source: "gateway_run",
    tenant_id: resolvedTenantId,
    schedule_date: resolvedScheduleDate,
    week_label: resolvedWeekLabel,
    output_json: finalOutputJson,
  };
}

async function fetchGatewayRun(
  gatewayBase: string,
  upstreamBody: SchedulerRunRequest,
): Promise<{
  ok: boolean;
  status: number;
  data: GatewayRunResponse | null;
  upstreamUrl: string;
}> {
  const attempts: Array<{ path: string }> = [
    { path: "/scheduler/run" },
    { path: "/run" },
  ];

  let lastStatus = 500;
  let lastData: GatewayRunResponse | null = null;
  let lastUrl = "";

  for (const attempt of attempts) {
    const upstreamUrl = `${gatewayBase}${attempt.path}`;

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
    const data =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as GatewayRunResponse)
        : null;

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
