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
   - ✅ ADD: gateway-first proxy to shared /scheduler/run API
   - ✅ ADD: preserve legacy SchedulerRunApiResponse contract for UI compatibility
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

   2026-03-19
   - ✅ FIX: align staging custom-domain path to /scheduler/run
   - ✅ ADD: fallback compatibility to /run for non-prefixed gateway deployments
   - ✅ KEEP: real tenant upstream remains gateway-first under scheduler base path

   2026-03-20
- ✅ ADD: gateway payload.schedule → workspace output_json normalization
- ✅ ADD: unified scheduler lambda response adapter for SchedulerWorkspaceView
- ✅ ADD: default workspace-safe policy/meta/week fields for mapped run output
- ✅ FIX: demo-blocked response now returns valid calendar output_json
- ✅ FIX: upstream scheduler run failure now falls back to demo calendar
- ✅ FIX: preserve stable Scheduler frontend contract even when backend returns
         payload.schedule instead of output_json
- ✅ KEEP: gateway-first architecture
- ✅ KEEP: no direct DynamoDB reads from Next.js route
- ✅ KEEP: tenant_id=demo local demo path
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
  kind: "scheduler_demo_v1";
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

    if (assignedWorkers.length === 0) {
      slots.push({
        id: `slot-${date}-${outletId}-${shiftLabel}-open`,
        date,
        dow: getDowFromDate(date),
        outlet_id: outletId,
        outlet_name: outletName,
        shift: shiftLabel,
        start,
        end,
        status: "UNASSIGNED",
        flags: [],
      });
      continue;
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
        start,
        end,
        status: "ASSIGNED",
        assigned_worker_id: workerId,
        assigned_worker_label: `${workerId} — ${workerName}`,
        flags: [],
      });
    });
  }

  const assignedSlots = slots.filter((slot) => slot.status === "ASSIGNED").length;

  return {
    kind: "scheduler_demo_v1",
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
      confidence: 0.8,
    },
    meta: {
      weekLabel: args.weekLabel,
      confidencePct: 80,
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

  const resolvedScheduleDate =
    asString(data?.schedule_date) || scheduleDate;

  const resolvedWeekLabel =
    asString(data?.week_label) || weekLabel;

  const directOutputJson =
    typeof data?.output_json !== "undefined" ? data.output_json : undefined;

  const mappedPayloadOutput =
    typeof directOutputJson === "undefined"
      ? mapGatewayPayloadToOutputJson({
        tenantId: resolvedTenantId,
        scheduleDate: resolvedScheduleDate,
        weekLabel: resolvedWeekLabel,
        payload: data?.payload,
      })
      : null;

  return {
    ok: true,
    source: "gateway_run",
    tenant_id: resolvedTenantId,
    schedule_date: resolvedScheduleDate,
    week_label: resolvedWeekLabel,
    output_json: directOutputJson ?? mappedPayloadOutput ?? runSchedulerDemo("init", resolvedScheduleDate).outputs.output_json,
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

    const requestHost = getRequestHost(req);
    const devHost = getDevHostFromRequest(req);
    const effectiveHost = getEffectiveHost(req);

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

    if (shouldBlockDemoLiveData(req)) {
      console.log("[scheduler/run proxy] demo host blocked =", effectiveHost);
      console.log("[scheduler/run proxy] raw request host =", requestHost);
      console.log("[scheduler/run proxy] dev_host =", devHost);
      console.log("[scheduler/run proxy] tenantId =", tenantId);
      console.log("[scheduler/run proxy] scheduleDate =", scheduleDate);
      console.log("[scheduler/run proxy] weekLabel =", weekLabel);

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

    console.log("[scheduler/run proxy] raw request host =", requestHost);
    console.log("[scheduler/run proxy] dev_host =", devHost);
    console.log("[scheduler/run proxy] effective host =", effectiveHost);
    console.log("[scheduler/run proxy] tenantId =", tenantId);
    console.log("[scheduler/run proxy] scheduleDate =", scheduleDate);
    console.log("[scheduler/run proxy] weekLabel =", weekLabel);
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

    return NextResponse.json(
      mapGatewayRunResponse(
        upstream.data,
        tenantId,
        scheduleDate,
        weekLabel
      ),
      { status: 200 }
    );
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