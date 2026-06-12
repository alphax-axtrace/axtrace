/* ======================================================================
   src/lib/scheduler/getSchedulerWorkerList.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler worker list loader for Master Data Workers tab.

   This module:
   - resolves tenant from query / host
   - returns demo worker list for demo tenant / demo hosts
   - calls AxTrace API Gateway for live tenant worker list
   - normalizes gateway response into SchedulerWorkersTab contract

   This module does NOT:
   - read DynamoDB directly
   - use AWS SDK
   - contain NextResponse logic
   - change the existing frontend API contract

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - AXTRACE_API_BASE / AUTH_GATEWAY_BASE_URL / NEXT_PUBLIC_AXTRACE_API_BASE
     are the primary gateway source
   - host mapping is fallback only
   - supports staging/prod shared hosts and tenant subdomain hosts
   - route delegates all logic here
   - response shape stays stable

   Demo host rule:
   - localhost:3000            -> demo payload
   - 127.0.0.1:3000           -> demo payload
   - staging-demo.axtrace.ai  -> demo payload
   - demo.axtrace.ai          -> demo payload

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-05
   - REFACTOR: replace direct DynamoDB worker list read with gateway-first proxy
   - REMOVE: AWS SDK / DynamoDB dependency from Next.js layer
   - KEEP: demo tenant fallback
   - KEEP: normalized worker list response contract
   - ALIGN: host/env gateway resolution pattern with getSchedulerMaster

   2026-04-05 (route contract fix)
   - FIX: align upstream worker list path with backend route contract
   - FIX: support both custom-domain /scheduler base path and direct /workers fallback
   - KEEP: tenant_id / tenant query fallback

   2026-04-05 (tenant propagation fix)
   - FIX: remove unsupported tenant header forwarding
   - KEEP: tenant propagated via query param only, matching backend contract
   ====================================================================== */
type AssignmentDay =
  | "MON"
  | "TUE"
  | "WED"
  | "THU"
  | "FRI"
  | "SAT"
  | "SUN"
  | "PH"
  | "EPH";

type FixedAssignmentSlot = {
  locationId: string;
  locationLabel?: string;
  startTime: string;
  endTime: string;
  days: AssignmentDay[];
  skill?: string;
};

type GatewayWorker = {
  worker_id?: string;
  workerId?: string;

  worker_code?: string;
  workerCode?: string;

  name?: string;
  workerName?: string;
  worker_person_name?: string;

  worker_type?: string;
  employmentType?: string;
  employment_type?: string;

  assignment_mode?: string;
  working_package?: string;

  assignmentMode?: string;
  workingPackage?: string;

  preferred_location?: string;
  preferredLocation?: string;

  preferred_locations?: string[];
  preferredLocations?: string[];

  skills?: string[];

  phone?: string;
  active?: boolean | string;

  employer?: string;
  permit_type?: string;
  permitType?: string;

  payment_type?: string;
  paymentType?: string;

  gender?: string;
  preferred_language?: string;
  preferredLanguage?: string;
  join_date?: string;
  joinDate?: string;
  end_date?: string;
  endDate?: string;
  remark?: string;
  school?: string;
  address?: string;
  referral?: string;
  planning_label?: string;
  worker_display_label?: string;
  workerDisplayLabel?: string;
  fixed_assignment_slots?: FixedAssignmentSlot[];
  fixedAssignmentSlots?: FixedAssignmentSlot[];
  pay_type?: string;
  payType?: string;
  hourly_rate?: number;
  hourlyRate?: number;
  daily_rate?: number;
  dailyRate?: number;
  monthly_salary?: number;
  monthlySalary?: number;
  annual_leave_entitlement_days?: number;
  annualLeaveEntitlementDays?: number;
  medical_leave_entitlement_days?: number;
  medicalLeaveEntitlementDays?: number;
  salary_effective_date?: string;
  salaryEffectiveDate?: string;
};

type GatewayWorkerListResponse = {
  ok?: boolean;
  tenant_id?: string;
  tenant?: string;
  count?: number;
  items?: GatewayWorker[];
  payload?: {
    items?: GatewayWorker[];
  };
  data?: {
    items?: GatewayWorker[];
  };
  reason?: string;
  message?: string;
  error?: string;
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

  gender: string;
  preferred_language: string;
  preferredLanguage: string;
  join_date: string;
  joinDate: string;
  end_date: string;
  endDate: string;

  remark: string;
  school: string;
  address: string;
  referral: string;
  planning_label: string;
  worker_display_label: string;
  workerId: string;
  workerCode: string;
  workerName: string;
  employmentType: string;
  assignment_mode: string;
  working_package: string;
  assignmentMode: string;
  workingPackage: string;
  preferredLocation: string;
  preferredLocations: string[];
  workerDisplayLabel: string;

  fixed_assignment_slots: FixedAssignmentSlot[];
  fixedAssignmentSlots: FixedAssignmentSlot[];

  pay_type?: string;
  payType?: string;
  hourly_rate?: number;
  hourlyRate?: number;
  daily_rate?: number;
  dailyRate?: number;
  monthly_salary?: number;
  monthlySalary?: number;
  annual_leave_entitlement_days?: number;
  annualLeaveEntitlementDays?: number;
  medical_leave_entitlement_days?: number;
  medicalLeaveEntitlementDays?: number;
  salary_effective_date?: string;
  salaryEffectiveDate?: string;
};

export type WorkerListApiResponse = {
  ok: boolean;
  tenant_id?: string;
  count?: number;
  items?: WorkerListResponseItem[];
  reason?: string;
};

type ParsedOuterBody = {
  body?: unknown;
};

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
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
  return host === "localhost:3000" || host === "127.0.0.1:3000";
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
  return (
    host === "localhost:3000" ||
    host === "127.0.0.1:3000" ||
    host === "staging-demo.axtrace.ai" ||
    host === "demo.axtrace.ai"
  );
}

function shouldUseDemoWorkers(req: Request, tenantId: string): boolean {
  if (tenantId === "demo") {
    return true;
  }

  const host = getEffectiveHost(req);
  return isDemoHost(host);
}

function isTenantStagingHost(host: string): boolean {
  return /^staging-[a-z0-9-]+\.axtrace\.ai$/.test(host);
}

function isTenantProdHost(host: string): boolean {
  return /^[a-z0-9-]+\.axtrace\.ai$/.test(host);
}

function isSharedOrDemoHost(host: string): boolean {
  return (
    host === "staging-app.axtrace.ai" ||
    host === "app.axtrace.ai" ||
    host === "staging-demo.axtrace.ai" ||
    host === "demo.axtrace.ai"
  );
}

function resolveGatewayBaseFromRequest(req: Request): string {
  const envOverride = trimTrailingSlash(
    asString(
      process.env.AXTRACE_API_BASE ||
      process.env.AUTH_GATEWAY_BASE_URL ||
      process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
      process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL
    )
  );

  if (envOverride) {
    return envOverride;
  }

  const host = getEffectiveHost(req);

  if (!host) {
    throw new Error(
      "[scheduler/worker/list] Missing request host for API mapping"
    );
  }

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

  if (isTenantStagingHost(host)) {
    return "https://staging-api.axtrace.ai";
  }

  if (isTenantProdHost(host) && !isSharedOrDemoHost(host)) {
    return "https://api.axtrace.ai";
  }

  throw new Error(
    `[scheduler/worker/list] Unsupported host → API mapping: ${host}`
  );
}

function parseJsonString(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function isParsedOuterBody(value: unknown): value is ParsedOuterBody {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();

  if (!text) {
    return null;
  }

  const parsed = parseJsonString(text);

  if (isParsedOuterBody(parsed) && typeof parsed.body === "string") {
    const bodyParsed = parseJsonString(parsed.body);
    return bodyParsed ?? parsed;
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

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    if (
      normalized === "true" ||
      normalized === "1" ||
      normalized === "yes" ||
      normalized === "y" ||
      normalized === "active" ||
      normalized === "eligible"
    ) {
      return true;
    }

    if (
      normalized === "false" ||
      normalized === "0" ||
      normalized === "no" ||
      normalized === "n" ||
      normalized === "inactive" ||
      normalized === "disabled"
    ) {
      return false;
    }
  }

  return fallback;
}

function normalizeFixedAssignmentSlots(
  value: unknown
): FixedAssignmentSlot[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const slot = item as Record<string, unknown>;

      const locationId =
        asString(slot.location_id) ||
        asString(slot.locationId);

      const startTime =
        asString(slot.start_time) ||
        asString(slot.startTime);

      const endTime =
        asString(slot.end_time) ||
        asString(slot.endTime);

      if (!locationId || !startTime || !endTime) {
        return null;
      }

      return {
        locationId,
        locationLabel:
          asString(slot.location_label) ||
          asString(slot.locationLabel),

        startTime,
        endTime,

        days: toStringArray(slot.days) as AssignmentDay[],

        skill: asString(slot.skill),
      };
    })
    .filter(Boolean) as FixedAssignmentSlot[];
}

function normalizeWorkerItem(
  item: GatewayWorker
): WorkerListResponseItem | null {
  const workerId = asString(item.worker_id) || asString(item.workerId);
  const workerCode = asString(item.worker_code) || asString(item.workerCode);

  const workerName =
    asString(item.workerName) ||
    asString(item.name) ||
    asString(item.worker_person_name) ||
    workerId;

  const workerType =
    asString(item.worker_type) ||
    asString(item.employmentType) ||
    asString(item.employment_type);

  if (!workerId) {
    return null;
  }

  const preferredLocation =
    asString(item.preferred_location) || asString(item.preferredLocation);

  const preferredLocations = Array.from(
    new Set([
      ...toStringArray(item.preferred_locations),
      ...toStringArray(item.preferredLocations),
      ...(preferredLocation ? [preferredLocation] : []),
    ])
  );
  const fixedAssignmentSlots =
    normalizeFixedAssignmentSlots(
      item.fixed_assignment_slots ??
      item.fixedAssignmentSlots
    );
  const skills = toStringArray(item.skills);
  const active = normalizeBoolean(item.active, true);

  const employer = asString(item.employer);
  const permitType = asString(item.permit_type) || asString(item.permitType);
  const paymentType = asString(item.payment_type) || asString(item.paymentType);
  const payType = asString(item.pay_type) || asString(item.payType);

  const hourlyRate = item.hourly_rate ?? item.hourlyRate;
  const dailyRate = item.daily_rate ?? item.dailyRate;
  const monthlySalary = item.monthly_salary ?? item.monthlySalary;
  const annualLeaveEntitlementDays =
    item.annual_leave_entitlement_days ?? item.annualLeaveEntitlementDays;
  const medicalLeaveEntitlementDays =
    item.medical_leave_entitlement_days ?? item.medicalLeaveEntitlementDays;
  const salaryEffectiveDate =
    asString(item.salary_effective_date) || asString(item.salaryEffectiveDate);
  const gender = asString(item.gender);
  const preferredLanguage =
    asString(item.preferred_language) || asString(item.preferredLanguage);
  const joinDate = asString(item.join_date) || asString(item.joinDate);
  const endDate = asString(item.end_date) || asString(item.endDate);

  const remark = asString(item.remark);
  const school = asString(item.school);
  const address = asString(item.address);
  const referral = asString(item.referral);
  const planningLabel = asString(item.planning_label);
  const workerDisplayLabel =
    asString(item.worker_display_label) ||
    asString(item.workerDisplayLabel) ||
    planningLabel ||
    workerName ||
    workerId;

  const phone = asString(item.phone);

  return {
    worker_id: workerId,
    worker_code: workerCode,
    name: workerName,
    worker_type: workerType,

    assignment_mode:
      asString(item.assignment_mode) ||
      asString(item.assignmentMode) ||
      "FIXED",

    working_package:
      asString(item.working_package) ||
      asString(item.workingPackage) ||
      "5_DAY",

    assignmentMode:
      asString(item.assignmentMode) ||
      asString(item.assignment_mode) ||
      "FIXED",

    workingPackage:
      asString(item.workingPackage) ||
      asString(item.working_package) ||
      "5_DAY",
    preferred_location: preferredLocation,
    preferred_locations: preferredLocations,
    skills,
    phone,
    active,
    employer,
    permit_type: permitType,
    payment_type: paymentType,
    pay_type: payType,
    payType,

    hourly_rate: hourlyRate,
    hourlyRate,

    daily_rate: dailyRate,
    dailyRate,

    monthly_salary: monthlySalary,
    monthlySalary,

    annual_leave_entitlement_days: annualLeaveEntitlementDays,
    annualLeaveEntitlementDays,

    medical_leave_entitlement_days: medicalLeaveEntitlementDays,
    medicalLeaveEntitlementDays,

    salary_effective_date: salaryEffectiveDate,
    salaryEffectiveDate,

    gender,
    preferred_language: preferredLanguage,
    preferredLanguage,
    join_date: joinDate,
    joinDate,
    end_date: endDate,
    endDate,
    remark,
    school,
    address,
    referral,
    planning_label: planningLabel,
    worker_display_label: workerDisplayLabel,

    workerId,
    workerCode: workerCode,
    workerName: workerName,
    employmentType: normalizeWorkerTypeForUi(workerType),
    preferredLocation: preferredLocation,
    preferredLocations: preferredLocations,
    workerDisplayLabel: workerDisplayLabel,
    fixed_assignment_slots: fixedAssignmentSlots,
    fixedAssignmentSlots,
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
      assignment_mode: "FIXED",
      working_package: "5_DAY",
      assignmentMode: "FIXED",
      workingPackage: "5_DAY",
      preferred_location: "TAMPINES",
      preferred_locations: ["TAMPINES"],
      skills: ["Cashier", "Service"],
      phone: "90000001",
      active: true,
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Monthly",
      gender: "",
      preferred_language: "",
      preferredLanguage: "",
      join_date: "",
      joinDate: "",
      end_date: "",
      endDate: "",
      remark: "",
      school: "",
      address: "",
      referral: "",
      salary_effective_date: "",
      salaryEffectiveDate: "",
      planning_label: "",
      worker_display_label: "John Demo",
      workerId: "w001",
      workerCode: "W001",
      workerName: "John Demo",
      employmentType: "FT",
      preferredLocation: "TAMPINES",
      preferredLocations: ["TAMPINES"],
      workerDisplayLabel: "John Demo",
      fixed_assignment_slots: [],
      fixedAssignmentSlots: [],
    },
    {
      worker_id: "w002",
      worker_code: "W002",
      name: "Mary Demo",
      worker_type: "part_time",
      assignment_mode: "FIXED",
      working_package: "5_DAY",
      assignmentMode: "FIXED",
      workingPackage: "5_DAY",
      preferred_location: "PASIR RIS",
      preferred_locations: ["PASIR RIS"],
      skills: ["Kitchen", "Service"],
      phone: "90000002",
      active: true,
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Hourly",
      gender: "",
      preferred_language: "",
      preferredLanguage: "",
      join_date: "",
      joinDate: "",
      end_date: "",
      endDate: "",
      remark: "",
      school: "",
      address: "",
      referral: "",
      salary_effective_date: "",
      salaryEffectiveDate: "",
      planning_label: "",
      worker_display_label: "Mary Demo",
      workerId: "w002",
      workerCode: "W002",
      workerName: "Mary Demo",
      employmentType: "PT",
      preferredLocation: "PASIR RIS",
      preferredLocations: ["PASIR RIS"],
      workerDisplayLabel: "Mary Demo",
      fixed_assignment_slots: [],
      fixedAssignmentSlots: [],
    },
    {
      worker_id: "w003",
      worker_code: "W003",
      name: "Ali Demo",
      worker_type: "part_time",
      assignment_mode: "FIXED",
      working_package: "5_DAY",
      assignmentMode: "FIXED",
      workingPackage: "5_DAY",
      preferred_location: "TAMPINES",
      preferred_locations: ["TAMPINES"],
      skills: ["Kitchen"],
      phone: "90000003",
      active: true,
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Hourly",
      gender: "",
      preferred_language: "",
      preferredLanguage: "",
      join_date: "",
      joinDate: "",
      end_date: "",
      endDate: "",
      remark: "",
      school: "",
      address: "",
      referral: "",
      salary_effective_date: "",
      salaryEffectiveDate: "",
      planning_label: "",
      worker_display_label: "Ali Demo",
      workerId: "w003",
      workerCode: "W003",
      workerName: "Ali Demo",
      employmentType: "PT",
      preferredLocation: "TAMPINES",
      preferredLocations: ["TAMPINES"],
      workerDisplayLabel: "Ali Demo",
      fixed_assignment_slots: [],
      fixedAssignmentSlots: [],
    },
    {
      worker_id: "w004",
      worker_code: "W004",
      name: "Siti Demo",
      worker_type: "full_time",
      assignment_mode: "FLOATER",
      working_package: "5_DAY",
      assignmentMode: "FLOATER",
      workingPackage: "5_DAY",
      preferred_location: "TAMPINES",
      preferred_locations: ["TAMPINES", "PASIR RIS"],
      skills: ["Service", "Supervisor"],
      phone: "90000004",
      active: true,
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Monthly",
      gender: "",
      preferred_language: "",
      preferredLanguage: "",
      join_date: "",
      joinDate: "",
      end_date: "",
      endDate: "",
      remark: "",
      school: "",
      address: "",
      referral: "",
      salary_effective_date: "",
      salaryEffectiveDate: "",
      planning_label: "",
      worker_display_label: "Siti Demo",
      workerId: "w004",
      workerCode: "W004",
      workerName: "Siti Demo",
      employmentType: "FT",
      preferredLocation: "TAMPINES",
      preferredLocations: ["TAMPINES", "PASIR RIS"],
      workerDisplayLabel: "Siti Demo",
      fixed_assignment_slots: [],
      fixedAssignmentSlots: [],
    },
  ].sort((a, b) => a.name.localeCompare(b.name));
}

async function fetchGatewayWorkerList(
  gatewayBase: string,
  tenantId: string
): Promise<{
  ok: boolean;
  status: number;
  data: GatewayWorkerListResponse | null;
  upstreamUrl: string;
}> {
  const attempts: Array<{
    path: string;
    params: URLSearchParams;
  }> = [
      {
        path: "/scheduler/workers",
        params: new URLSearchParams({
          tenant_id: tenantId,
        }),
      },
      {
        path: "/scheduler/workers",
        params: new URLSearchParams({
          tenant: tenantId,
        }),
      },
      {
        path: "/workers",
        params: new URLSearchParams({
          tenant_id: tenantId,
        }),
      },
      {
        path: "/workers",
        params: new URLSearchParams({
          tenant: tenantId,
        }),
      },
    ];

  let lastStatus = 500;
  let lastData: GatewayWorkerListResponse | null = null;
  let lastUrl = "";

  for (const attempt of attempts) {
    const upstreamUrl = `${gatewayBase}${attempt.path}?${attempt.params.toString()}`;

    const res = await fetch(upstreamUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const parsed = await parseJsonSafe(res);
    const data =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as GatewayWorkerListResponse)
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

    if (res.status !== 404 && res.status !== 403) {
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

function extractGatewayWorkerItems(
  payload: GatewayWorkerListResponse | null
): GatewayWorker[] {
  if (!payload) {
    return [];
  }

  if (Array.isArray(payload.items)) {
    return payload.items;
  }

  if (Array.isArray(payload.payload?.items)) {
    return payload.payload.items;
  }

  if (Array.isArray(payload.data?.items)) {
    return payload.data.items;
  }

  return [];
}

export async function getSchedulerWorkerList(
  req: Request
): Promise<{ status: number; body: WorkerListApiResponse }> {
  const url = new URL(req.url);

  const tenantId = asString(
    url.searchParams.get("tenant_id") || url.searchParams.get("tenant")
  ).toLowerCase();

  if (!tenantId) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "tenant_id is required.",
      },
    };
  }

  if (shouldUseDemoWorkers(req, tenantId)) {
    const items = buildDemoWorkerItems();

    return {
      status: 200,
      body: {
        ok: true,
        tenant_id: "demo",
        count: items.length,
        items,
      },
    };
  }

  const gatewayBase = resolveGatewayBaseFromRequest(req);
  const upstream = await fetchGatewayWorkerList(gatewayBase, tenantId);

  if (!upstream.ok) {
    return {
      status: upstream.status || 500,
      body: {
        ok: false,
        reason: extractErrorMessage(
          upstream.data,
          "Failed to load worker list."
        ),
      },
    };
  }

  const rawItems = extractGatewayWorkerItems(upstream.data);

  const dedupedMap = new Map<string, WorkerListResponseItem>();

  for (const raw of rawItems) {
    const normalized = normalizeWorkerItem(raw);

    if (!normalized) {
      continue;
    }

    const existing = dedupedMap.get(normalized.worker_id);

    if (!existing) {
      dedupedMap.set(normalized.worker_id, normalized);
      continue;
    }

    if (
      scoreWorkerCompleteness(normalized) >= scoreWorkerCompleteness(existing)
    ) {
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