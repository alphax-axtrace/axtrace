/* ======================================================================
   src/app/api/scheduler/run/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler run endpoint adapter for Scheduler Workspace.

   This route is responsible for:

   - forwarding Scheduler week-load requests to the shared AxTrace API Gateway
   - preserving the legacy frontend response contract for Scheduler workspace
   - normalizing backend scheduler run payloads into workspace-safe output_json
   - converting unified scheduler lambda payload.schedule responses into
     SchedulerWorkspaceView-compatible shape
   - providing safe demo fallback when:
       • tenant_id=demo
       • demo/live-data host blocking applies
       • upstream scheduler run fails

   This route does NOT:
   - read DynamoDB directly
   - execute scheduling rules locally
   - own scheduling engine logic
   - own publish / notification logic

   Architecture role:
   - Application / API adapter layer
   - backend response normalization boundary
   - frontend contract stabilizer for Scheduler Workspace

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ✅ ADD: supports mode passthrough for upstream scheduler lambda
   - ✅ ADD: mode=init / mode=auto_assign request normalization
   - ✅ KEEP: host-aware gateway routing
   - ✅ KEEP: legacy frontend output_json contract

   2026-03-24
   - ✅ ADD: propagate required_skill from gateway run payload into slot model
   - ✅ ADD: preserve required_skill on both assigned and unassigned mapped slots
   - ✅ KEEP: no direct DynamoDB reads
   - ✅ KEEP: no local scheduling logic ownership
   ====================================================================== */

import { NextResponse } from "next/server";

import { assignSchedulerV1 } from "@/components/scheduler/engine/assignSchedulerV1";

type SchedulerRunMode = "init" | "auto_assign";

type SchedulerRunRequest = {
  tenant_id?: string;
  tenant?: string;
  schedule_date?: string;
  date?: string;
  week_label?: string;
  workspace?: string;
  start_date?: string;
  end_date?: string;
  mode?: SchedulerRunMode | string;
  dev_host?: string;
};

type SchedulerRunApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  week_label?: string;
  output_json?: unknown;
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
  payload?: GatewayRunPayload | unknown;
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
  dow: number;
  outlet_id: string;
  outlet_name: string;
  shift: string;
  required_skill?: string;
  start: string;
  end: string;
  status: string;
  assigned_worker_id?: string;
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

type EngineCompatibleOutputJson = {
  kind: "scheduler_demo_v1" | "scheduler_gateway_v1";
  state: {
    week: {
      label: string;
      week_start: string;
    };
    workers: any[];
    outlets: any[];
    slots: any[];
    assignedHoursByWorker: Record<string, number>;
    insights: unknown;
  };
  policy: any;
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
};

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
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
    normalized === "demo.axtrace.ai" ||
    normalized === "staging-demo.axtrace.ai"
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
  body?: SchedulerRunRequest
): RuntimeContext {
  const requestHost = getRequestHost(req);

  const bodyDevHost = normalizeHost(asString(body?.dev_host));
  const requestDevHost = getDevHostFromRequest(req);

  const devHost = bodyDevHost || requestDevHost;
  const effectiveHost =
    isLocalHost(requestHost) && devHost ? devHost : requestHost;

  return {
    requestHost,
    devHost,
    effectiveHost,
    isLocal: isLocalHost(requestHost),
    isDemo: isDemoHost(effectiveHost),
    isStaging: isStagingHost(effectiveHost),
  };
}

function shouldBlockDemoLiveData(
  req: Request,
  body?: SchedulerRunRequest
): boolean {
  const runtime = resolveRuntimeContext(req, body);

  if (runtime.isDemo) {
    return true;
  }

  if (runtime.isLocal && !runtime.devHost) {
    return true;
  }

  return false;
}

function resolveGatewayBaseFromRuntime(runtime: RuntimeContext): string {
  const host = normalizeHost(runtime.effectiveHost);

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
        `[scheduler/run] Unsupported host → API mapping: ${host}`
      );
  }
}

function runSchedulerDemo(
  _mode: string,
  scheduleDate: string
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
    addDays(baseDate, index)
  );

  const slots: DemoSlot[] = [
    {
      id: `slot-${dates[0]}-r001-1`,
      date: dates[0],
      dow: 0,
      outlet_id: "r001",
      outlet_name: "Demo Orchard",
      shift: "Morning",
      required_skill: undefined,
      start: "09:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: "w001",
      assigned_worker_label: "w001 — John Demo",
      flags: [],
    },
    {
      id: `slot-${dates[0]}-r002-1`,
      date: dates[0],
      dow: 0,
      outlet_id: "r002",
      outlet_name: "Demo Tampines",
      shift: "Evening",
      required_skill: undefined,
      start: "16:00",
      end: "22:00",
      status: "ASSIGNED",
      assigned_worker_id: "w002",
      assigned_worker_label: "w002 — Mary Demo",
      flags: [],
    },
    {
      id: `slot-${dates[1]}-r003-1`,
      date: dates[1],
      dow: 1,
      outlet_id: "r003",
      outlet_name: "Demo Somerset",
      shift: "Morning",
      required_skill: undefined,
      start: "10:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: "w003",
      assigned_worker_label: "w003 — Ali Demo",
      flags: [],
    },
    {
      id: `slot-${dates[2]}-r001-1`,
      date: dates[2],
      dow: 2,
      outlet_id: "r001",
      outlet_name: "Demo Orchard",
      shift: "Morning",
      required_skill: undefined,
      start: "09:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: "w004",
      assigned_worker_label: "w004 — Siti Demo",
      flags: [],
    },
    {
      id: `slot-${dates[3]}-r002-1`,
      date: dates[3],
      dow: 3,
      outlet_id: "r002",
      outlet_name: "Demo Tampines",
      shift: "Evening",
      required_skill: undefined,
      start: "16:00",
      end: "22:00",
      status: "UNASSIGNED",
      flags: [],
    },
    {
      id: `slot-${dates[4]}-r003-1`,
      date: dates[4],
      dow: 4,
      outlet_id: "r003",
      outlet_name: "Demo Somerset",
      shift: "Morning",
      required_skill: undefined,
      start: "09:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: "w001",
      assigned_worker_label: "w001 — John Demo",
      flags: [],
    },
    {
      id: `slot-${dates[5]}-r001-1`,
      date: dates[5],
      dow: 5,
      outlet_id: "r001",
      outlet_name: "Demo Orchard",
      shift: "Morning",
      required_skill: undefined,
      start: "10:00",
      end: "18:00",
      status: "ASSIGNED",
      assigned_worker_id: "w002",
      assigned_worker_label: "w002 — Mary Demo",
      flags: [],
    },
    {
      id: `slot-${dates[6]}-r002-1`,
      date: dates[6],
      dow: 6,
      outlet_id: "r002",
      outlet_name: "Demo Tampines",
      shift: "Evening",
      required_skill: undefined,
      start: "16:00",
      end: "22:00",
      status: "ASSIGNED",
      assigned_worker_id: "w003",
      assigned_worker_label: "w003 — Ali Demo",
      flags: [],
    },
  ];

  const assignedSlots = slots.filter(
    (slot) => asString(slot.assigned_worker_id) && slot.status !== "UNASSIGNED"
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
          confidence: 0.82,
        },
        meta: {
          weekLabel,
          confidencePct: 82,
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
  weekLabel: string
): SchedulerRunApiResponse {
  const demo = runSchedulerDemo("init", scheduleDate);

  return {
    ok: true,
    source: "demo",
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
  weekLabel: string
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

function normalizeShiftTimeParts(shift: string): { start: string; end: string } {
  const normalized = asString(shift);
  if (!normalized.includes("-")) {
    return { start: "", end: "" };
  }

  const [start, end] = normalized.split("-", 2).map((v) => v.trim());
  return {
    start,
    end,
  };
}

function getDowFromDate(dateText: string): number {
  if (!isIsoDate(dateText)) return 0;

  const [year, month, day] = dateText.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const utcDay = date.getUTCDay();

  return utcDay === 0 ? 6 : utcDay - 1;
}

function mapGatewayPayloadToOutputJson(args: {
  tenantId: string;
  scheduleDate: string;
  weekLabel: string;
  payload: GatewayRunPayload | unknown;
}): SchedulerDemoOutputJson | null {
  const payload = args.payload;

  if (!payload || typeof payload !== "object") {
    return null;
  }

  const schedule = Array.isArray((payload as GatewayRunPayload).schedule)
    ? ((payload as GatewayRunPayload).schedule as GatewayScheduleItem[])
    : [];

  const workerMap = new Map<string, DemoWorker>();
  const outletMap = new Map<string, DemoOutlet>();
  const slots: DemoSlot[] = [];

  for (const item of schedule) {
    const date = asString(item.date) || args.scheduleDate;
    const outletId =
      asString(item.outlet_id) ||
      asString(item.restaurant_id) ||
      "outlet_unknown";

    const outletName =
      asString(item.outlet_name) ||
      asString(item.restaurant_name) ||
      outletId;

    const shiftLabel = asString(item.shift) || "Shift";
    const requiredSkill = asString(item.required_skill);
    const explicitStart = asString(item.start);
    const explicitEnd = asString(item.end);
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

    const requiredWorkersRaw = (item as Record<string, unknown>)["required_workers"];
    const requiredWorkers =
      typeof requiredWorkersRaw === "number" && requiredWorkersRaw > 0
        ? requiredWorkersRaw
        : 1;

    const assignedCount = assignedWorkers.length;
    const unassignedCount = Math.max(requiredWorkers - assignedCount, 0);

    // 1️⃣ ASSIGNED slots（已有逻辑保留）
    assignedWorkers.forEach((worker, index) => {
      const workerId = asString(worker.worker_id) || `worker_${index + 1}`;
      const workerName = asString(worker.worker_name) || workerId;

      if (!workerMap.has(workerId)) {
        workerMap.set(workerId, {
          id: workerId,
          name: workerName,
        });
      }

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
        status: "ASSIGNED",
        assigned_worker_id: workerId,
        assigned_worker_label: `${workerId} — ${workerName}`,
        flags: [],
      });
    });

    for (let i = 0; i < unassignedCount; i++) {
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

    assignedWorkers.forEach((worker, index) => {
      const workerId = asString(worker.worker_id) || `worker_${index + 1}`;
      const workerName = asString(worker.worker_name) || workerId;

      if (!workerMap.has(workerId)) {
        workerMap.set(workerId, {
          id: workerId,
          name: workerName,
        });
      }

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
        status: "ASSIGNED",
        assigned_worker_id: workerId,
        assigned_worker_label: `${workerId} — ${workerName}`,
        flags: [],
      });
    });
  }

  const assignedSlots = slots.filter(
    (slot) => slot.status === "ASSIGNED"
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
  weekLabel: string
): SchedulerRunApiResponse {
  const resolvedTenantId =
    asString(data?.tenant_id) || asString(data?.tenant) || tenantId;

  const resolvedScheduleDate = asString(data?.schedule_date) || scheduleDate;
  const resolvedWeekLabel = asString(data?.week_label) || weekLabel;

  const directOutputJson =
    typeof data?.output_json !== "undefined" ? data.output_json : undefined;

  const mappedPayloadOutput = null;

  if (!directOutputJson) {
    throw new Error("Missing output_json from scheduler run");
  }

  return {
    ok: true,
    source: "gateway_run",
    tenant_id: resolvedTenantId,
    schedule_date: resolvedScheduleDate,
    week_label: resolvedWeekLabel,
    output_json: directOutputJson,
  };
}

function buildDemoBlockedRunResponse(
  tenantId: string,
  scheduleDate: string,
  weekLabel: string
): SchedulerRunApiResponse {
  const demo = buildDemoRunResponse(tenantId, scheduleDate, weekLabel);

  return {
    ...demo,
    source: "demo_blocked",
    reason: "Demo host blocked from live scheduler run data. Showing demo calendar.",
  };
}

async function fetchGatewayRun(
  gatewayBase: string,
  upstreamBody: SchedulerRunRequest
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

    console.log("[scheduler/run proxy] trying upstream =", upstreamUrl);

    const res = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(upstreamBody),
      cache: "no-store",
    });

    const data = (await parseJsonSafe(res)) as GatewayRunResponse | null;

    console.log("[scheduler/run proxy] upstream status =", res.status);
    console.log(
      "[scheduler/run proxy] upstream keys =",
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

export async function POST(req: Request) {
  try {
    const rawBody = (await req.json()) as unknown;
    const body = normalizeRequestBody(rawBody);

    const tenantId =
      asString(body.tenant_id || body.tenant).toLowerCase() || "infinix";
    const scheduleDate = asString(body.schedule_date || body.date);
    let weekLabel = asString(body.week_label);

    const runtime = resolveRuntimeContext(req, body);

    if (!scheduleDate) {
      return NextResponse.json(
        {
          ok: false,
          reason: "schedule_date is required",
        } satisfies SchedulerRunApiResponse,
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

    if (shouldBlockDemoLiveData(req, body)) {
      console.log(
        "[scheduler/run proxy] demo host blocked =",
        runtime.effectiveHost
      );
      console.log(
        "[scheduler/run proxy] raw request host =",
        runtime.requestHost
      );
      console.log("[scheduler/run proxy] dev_host =", runtime.devHost);
      console.log("[scheduler/run proxy] tenantId =", tenantId);
      console.log("[scheduler/run proxy] scheduleDate =", scheduleDate);
      console.log("[scheduler/run proxy] weekLabel =", weekLabel);
      console.log("[scheduler/run proxy] mode =", body.mode);

      return NextResponse.json(
        buildDemoBlockedRunResponse(tenantId, scheduleDate, weekLabel),
        { status: 200 }
      );
    }

    const gatewayBase = resolveGatewayBaseFromRuntime(runtime);

    console.log("[scheduler/run proxy] raw request host =", runtime.requestHost);
    console.log("[scheduler/run proxy] dev_host =", runtime.devHost);
    console.log(
      "[scheduler/run proxy] effective host =",
      runtime.effectiveHost
    );
    console.log("[scheduler/run proxy] runtime.isLocal =", runtime.isLocal);
    console.log("[scheduler/run proxy] runtime.isDemo =", runtime.isDemo);
    console.log("[scheduler/run proxy] runtime.isStaging =", runtime.isStaging);
    console.log("[scheduler/run proxy] resolved gatewayBase =", gatewayBase);

    if (!gatewayBase) {
      return NextResponse.json(
        {
          ok: false,
          reason: "AXTRACE API base is not configured",
        } satisfies SchedulerRunApiResponse,
        { status: 500 }
      );
    }

    const upstreamBody = buildGatewayRequestBody(
      body,
      tenantId,
      scheduleDate,
      weekLabel
    );

    console.log("[scheduler/run proxy] tenantId =", tenantId);
    console.log("[scheduler/run proxy] scheduleDate =", scheduleDate);
    console.log("[scheduler/run proxy] weekLabel =", weekLabel);
    console.log("[scheduler/run proxy] mode =", upstreamBody.mode);
    console.log(
      "[scheduler/run proxy] upstreamBody =",
      JSON.stringify(upstreamBody)
    );

    const upstream = await fetchGatewayRun(gatewayBase, upstreamBody);

    console.log(
      "[scheduler/run proxy] final upstream url =",
      upstream.upstreamUrl
    );
    console.log(
      "[scheduler/run proxy] final upstream status =",
      upstream.status
    );
    console.log(
      "[scheduler/run proxy] final upstream keys =",
      upstream.data && typeof upstream.data === "object"
        ? Object.keys(upstream.data)
        : "(non-object)"
    );

    if (!upstream.ok) {
      const fallback = buildDemoRunResponse(tenantId, scheduleDate, weekLabel);

      return NextResponse.json(
        {
          ...fallback,
          source: "gateway_fallback_demo",
          reason: extractErrorMessage(
            upstream.data,
            "Scheduler run failed. Falling back to demo calendar."
          ),
        } satisfies SchedulerRunApiResponse,
        { status: 200 }
      );
    }

    const mapped = mapGatewayRunResponse(
      upstream.data,
      tenantId,
      scheduleDate,
      weekLabel
    );

    /* =========================================================
       AUTO ASSIGN INJECTION (ONLY WHEN mode=auto_assign)
    ========================================================= */

    if (body.mode === "auto_assign") {
      try {
        const output = mapped.output_json as EngineCompatibleOutputJson | undefined;

        if (!output) return;

        if (
          output.state &&
          Array.isArray(output.state.slots)
        ) {
          const assigned = assignSchedulerV1({
            weekLabel: output.state.week.label,
            weekStart: output.state.week.week_start,
            outlets: output.state.outlets || [],
            workers: output.state.workers || [],
            slots: output.state.slots || [],
            policy: output.policy,
          });

          output.state.slots = assigned.slots;
          output.state.assignedHoursByWorker = assigned.assignedHoursByWorker;
          output.state.insights = assigned.insights;

          output.insights = {
            total_slots: assigned.slots.length,
            assigned_slots: assigned.slots.filter(s => s.status === "ASSIGNED").length,
            unassigned_slots: assigned.slots.filter(s => s.status !== "ASSIGNED").length,
          };

          output.meta = {
            ...output.meta,
            unassignedSlots: output.insights.unassigned_slots,
          };
        }
      } catch (err) {
        console.error("[scheduler/run] auto assign failed", err);
      }
    }

    /* ========================================================= */

    return NextResponse.json(mapped, { status: 200 });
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