/* ======================================================================
   src/lib/scheduler/getSchedulerMaster.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Scheduler master proxy and response normalizer.

   This module:
   - resolves tenant from host/query
   - resolves gateway base from env first, host fallback second
   - returns demo master data for demo hosts
   - calls AxTrace API Gateway for scheduler master data on live hosts
   - normalizes gateway response into legacy Scheduler workspace contract

   This module does NOT:
   - read DynamoDB directly
   - use AWS SDK
   - execute scheduler engine logic
   - depend on Lambda-style event contracts

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - AXTRACE_API_BASE / AUTH_GATEWAY_BASE_URL / NEXT_PUBLIC_AXTRACE_API_BASE
     are the primary gateway source
   - host mapping is fallback only
   - supports staging/prod shared hosts and tenant subdomain hosts

   Demo host rule:
   - localhost:3000            -> demo payload
   - 127.0.0.1:3000           -> demo payload
   - staging-demo.axtrace.ai  -> demo payload
   - demo.axtrace.ai          -> demo payload

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-25
   - REFACTOR: extract Scheduler master logic from route.ts into lib
   - ALIGN: Claims thin-route pattern
   - KEEP: gateway-first proxy design
   - KEEP: no direct DynamoDB reads
   - KEEP: legacy Scheduler master response contract

   2026-03-25 (append)
   - CHANGE: prefer env-configured gateway base before host-based fallback
   - KEEP: host fallback for staging/prod tenant subdomains when env missing
   - KEEP: no `any`
   - KEEP: scheduler/master and master fallback upstream attempts

   2026-03-25 (demo host fix)
   - FIX: ensure demo hosts always return demo master payload
   - FIX: localhost is treated as demo host
   - KEEP: live hosts remain gateway-first

   2026-03-25 (worker display label)
   - ADD: normalize worker_display_label / workerDisplayLabel from gateway
   - ADD: preserve worker_display_label in legacy worker payload
   - KEEP: existing scheduler logic and response shape

   2026-03-25 (inactive worker calendar filter)
   - FIX: filter inactive workers from scheduler calendar master payload
   - KEEP: demo payload unchanged
   - KEEP: gateway-first proxy design unchanged
   - KEEP: response shape unchanged for active workers
   ====================================================================== */

type MasterRestaurant = {
  restaurant_id: string;
  name: string;
  location: string;
  priority: string;
  active: boolean;

  // ADDITIVE
  service_start_date?: string;
  service_end_date?: string;
  serviceStartDate?: string;
  serviceEndDate?: string;
};

type MasterWorker = {
  worker_id: string;
  name: string;
  worker_type: string;
  assignment_mode?: string;
  skills: string[];
  preferred_locations: string[];
  preferred_language?: string;
  preferredLanguage?: string;
  phone: string;
  active: boolean;
  worker_code?: string;
  employer?: string;
  permit_type?: string;
  payment_type?: string;
  remark?: string;
  worker_display_label?: string;
  school?: string;
  address?: string;
  referral?: string;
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

  // ADDITIVE
  serviceStartDate?: string;
  serviceEndDate?: string;
  service_start_date?: string;
  service_end_date?: string;
};
type GatewayWorker = {
  workerId?: string;
  worker_id?: string;
  assignmentMode?: string;
  assignment_mode?: string;
  name?: string;
  label?: string;
  workerName?: string;
  worker_name?: string;
  employmentType?: string;
  worker_type?: string;
  status?: string;
  active?: boolean | string;
  eligible?: boolean | string;
  preferredLocation?: string;
  preferred_location?: string;
  preferredLocations?: string[];
  preferred_locations?: string[];

  preferred_language?: string;
  preferredLanguage?: string;
  phone?: string;
  workerCode?: string;
  worker_code?: string;
  employer?: string;
  permitType?: string;
  permit_type?: string;
  paymentType?: string;
  payment_type?: string;
  remark?: string;
  workerDisplayLabel?: string;
  worker_display_label?: string;
  planning_label?: string;
  school?: string;
  address?: string;
  referral?: string;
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

function shouldUseDemoMaster(req: Request, tenantId: string): boolean {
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
      process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL,
    ),
  );

  if (envOverride) {
    return envOverride;
  }

  const host = getEffectiveHost(req);

  if (!host) {
    throw new Error("[scheduler/master] Missing request host for API mapping");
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

  throw new Error(`[scheduler/master] Unsupported host → API mapping: ${host}`);
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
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

  return `Schedule ${date.toISOString().slice(0, 10)}`;
}

function asBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return (
      normalized === "true" ||
      normalized === "1" ||
      normalized === "yes" ||
      normalized === "y" ||
      normalized === "active" ||
      normalized === "eligible"
    );
  }

  return false;
}

function asPositiveInt(value: unknown, fallback = 0): number {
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

function collectWorkerLocationMap(
  rows: GatewayWorkerLocation[] | undefined,
): Map<string, string[]> {
  const out = new Map<string, string[]>();

  if (!Array.isArray(rows)) {
    return out;
  }

  for (const row of rows) {
    const workerId = asString(row.workerId);
    const locationId = asString(row.locationId) || asString(row.locationName);
    const isActive =
      typeof row.active === "undefined" ? true : asBoolean(row.active);

    if (!workerId || !locationId || !isActive) {
      continue;
    }

    const existing = out.get(workerId) ?? [];

    if (!existing.includes(locationId)) {
      existing.push(locationId);
      out.set(workerId, existing);
    }
  }

  return out;
}

function collectWorkerSkillsMap(
  rows: GatewayWorkerPosition[] | undefined,
): Map<string, string[]> {
  const out = new Map<string, string[]>();

  if (!Array.isArray(rows)) {
    return out;
  }

  for (const row of rows) {
    const workerId = asString(row.workerId);
    const skill = asString(row.positionName) || asString(row.positionId);
    const isActive =
      typeof row.active === "undefined" ? true : asBoolean(row.active);

    if (!workerId || !skill || !isActive) {
      continue;
    }

    const existing = out.get(workerId) ?? [];

    if (!existing.includes(skill)) {
      existing.push(skill);
      out.set(workerId, existing);
    }
  }

  return out;
}

function buildRestaurants(locations: GatewayLocation[]): MasterRestaurant[] {
  return locations
    .map((item): MasterRestaurant | null => {
      const restaurantId = asString(item.locationId);

      if (!restaurantId) {
        return null;
      }

      const status = asString(item.status);

      return {
        restaurant_id: restaurantId,
        name: asString(item.locationName) || restaurantId,
        location: asString(item.countryCode) || asString(item.timeZone),
        priority: status,
        active: !status || status.toUpperCase() === "ACTIVE",

        // ADDITIVE
        service_start_date:
          asString(item.service_start_date) ||
          asString(item.serviceStartDate),

        service_end_date:
          asString(item.service_end_date) ||
          asString(item.serviceEndDate),

        // Backward compatibility
        serviceStartDate:
          asString(item.serviceStartDate) ||
          asString(item.service_start_date),

        serviceEndDate:
          asString(item.serviceEndDate) ||
          asString(item.service_end_date),
      };
    })
    .filter((value): value is MasterRestaurant => value !== null);
}

function buildWorkers(
  workers: GatewayWorker[],
  preferredLocationMap: Map<string, string[]>,
  workerSkillsMap: Map<string, string[]>,
): MasterWorker[] {
  return workers
    .map((item) => {
      const workerId = asString(item.workerId) || asString(item.worker_id);

      if (!workerId) {
        return null;
      }

      const explicitPreferredLocations = Array.isArray(item.preferredLocations)
        ? item.preferredLocations.map(asString).filter(Boolean)
        : Array.isArray(item.preferred_locations)
          ? item.preferred_locations.map(asString).filter(Boolean)
          : [];

      const singlePreferredLocation =
        asString(item.preferredLocation) || asString(item.preferred_location);

      const mappedPreferredLocations = preferredLocationMap.get(workerId) ?? [];

      const preferredLocations = Array.from(
        new Set(
          [
            ...mappedPreferredLocations,
            ...explicitPreferredLocations,
            ...(singlePreferredLocation ? [singlePreferredLocation] : []),
          ].filter(Boolean),
        ),
      );

      const resolvedName =
        asString(item.name) ||
        asString(item.workerName) ||
        asString(item.worker_name) ||
        asString(item.label);

      const resolvedWorkerType =
        asString(item.employmentType) ||
        asString(item.worker_type) ||
        "part_time";
      const resolvedAssignmentMode =
        asString(item.assignmentMode) || asString(item.assignment_mode);
      const resolvedSchool = asString(item.school);
      const resolvedAddress = asString(item.address);
      const resolvedReferral = asString(item.referral);
      const resolvedEmployer = asString(item.employer);
      const resolvedPermitType =
        asString(item.permitType) || asString(item.permit_type);
      const resolvedPaymentType =
        asString(item.paymentType) || asString(item.payment_type);
      const resolvedRemark = asString(item.remark);
      const resolvedWorkerCode =
        asString(item.workerCode) || asString(item.worker_code);

      const resolvedWorkerDisplayLabel = resolvedName || workerId;
      const resolvedPreferredLanguage =
        asString(item.preferredLanguage) || asString(item.preferred_language);

      const isActive =
        typeof item.active !== "undefined"
          ? asBoolean(item.active)
          : asBoolean(item.eligible) || asBoolean(item.status);

      if (!isActive) {
        return null;
      }

      const out: MasterWorker = {
        worker_id: workerId,
        name: resolvedName,
        worker_type: resolvedWorkerType,
        skills: workerSkillsMap.get(workerId) ?? [],
        preferred_locations: preferredLocations,
        phone: asString(item.phone),
        active: true,
        assignment_mode: resolvedAssignmentMode,
        preferred_language: resolvedPreferredLanguage,
        preferredLanguage: resolvedPreferredLanguage,
        worker_display_label: resolvedWorkerDisplayLabel,
        school: resolvedSchool,
        address: resolvedAddress,
        referral: resolvedReferral,
      };

      if (resolvedWorkerCode) {
        out.worker_code = resolvedWorkerCode;
      }

      if (resolvedEmployer) {
        out.employer = resolvedEmployer;
      }

      if (resolvedPermitType) {
        out.permit_type = resolvedPermitType;
      }

      if (resolvedPaymentType) {
        out.payment_type = resolvedPaymentType;
      }

      if (resolvedRemark) {
        out.remark = resolvedRemark;
      }

      return out;
    })
    .filter((value): value is MasterWorker => Boolean(value));
}

function collectShiftRequirementRows(
  data: GatewayMasterData | undefined,
): GatewayShiftRequirement[] {
  const a = Array.isArray(data?.shiftRequirements)
    ? data.shiftRequirements
    : [];
  const b = Array.isArray(data?.shift_requirements)
    ? data.shift_requirements
    : [];
  const c = Array.isArray(data?.requirements) ? data.requirements : [];
  const d = Array.isArray(data?.demands) ? data.demands : [];

  return [...a, ...b, ...c, ...d];
}

function buildShiftRequirements(
  rows: GatewayShiftRequirement[] | undefined,
): MasterShiftRequirement[] {
  const out: MasterShiftRequirement[] = [];
  const seen = new Set<string>();

  if (!Array.isArray(rows)) {
    return out;
  }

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
      String(requiredWorkers),
      requiredSkill,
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

  return out.sort((a, b) => {
    return (
      a.date.localeCompare(b.date) ||
      a.restaurant_id.localeCompare(b.restaurant_id) ||
      a.shift.localeCompare(b.shift)
    );
  });
}

function mapGatewayToLegacyPayload(
  data: GatewayMasterData | undefined,
): MasterPayload {
  const locations = Array.isArray(data?.locations) ? data.locations : [];
  const workers = Array.isArray(data?.workers) ? data.workers : [];
  const workerLocations = Array.isArray(data?.workerLocations)
    ? data.workerLocations
    : [];
  const workerPositions = Array.isArray(data?.workerPositions)
    ? data.workerPositions
    : [];

  return {
    restaurants: buildRestaurants(locations),
    workers: buildWorkers(
      workers,
      collectWorkerLocationMap(workerLocations),
      collectWorkerSkillsMap(workerPositions),
    ),
    availability: [],
    shift_requirements: buildShiftRequirements(
      collectShiftRequirementRows(data),
    ),
  };
}

function buildDemoMasterPayload(): MasterPayload {
  const workers: MasterWorker[] = [
    {
      worker_id: "w001",
      name: "John Demo",
      worker_type: "full_time",
      skills: ["Cashier", "Service"],
      preferred_locations: ["r001"],
      phone: "90000001",
      active: true,
      worker_code: "W001",
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Monthly",
      remark: "",
      worker_display_label: "FULL_TIME - JOHN DEMO - DEMO OPS - CITIZEN - R001",
    },
    {
      worker_id: "w002",
      name: "Mary Demo",
      worker_type: "part_time",
      skills: ["Kitchen", "Service"],
      preferred_locations: ["r002"],
      phone: "90000002",
      active: true,
      worker_code: "W002",
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Hourly",
      remark: "",
      worker_display_label: "PART_TIME - MARY DEMO - DEMO OPS - CITIZEN - R002",
    },
    {
      worker_id: "w003",
      name: "Ali Demo",
      worker_type: "part_time",
      skills: ["Kitchen"],
      preferred_locations: ["r003"],
      phone: "90000003",
      active: true,
      worker_code: "W003",
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Hourly",
      remark: "",
      worker_display_label: "PART_TIME - ALI DEMO - DEMO OPS - CITIZEN - R003",
    },
    {
      worker_id: "w004",
      name: "Siti Demo",
      worker_type: "full_time",
      skills: ["Service", "Supervisor"],
      preferred_locations: ["r001", "r002"],
      phone: "90000004",
      active: true,
      worker_code: "W004",
      employer: "Demo Ops",
      permit_type: "Citizen",
      payment_type: "Monthly",
      remark: "",
      worker_display_label: "FULL_TIME - SITI DEMO - DEMO OPS - CITIZEN - R001",
    },
  ];

  const restaurants: MasterRestaurant[] = [
    {
      restaurant_id: "r001",
      name: "Demo Orchard",
      location: "Singapore",
      priority: "ACTIVE",
      active: true,
      service_start_date: "",
      service_end_date: "",
      serviceStartDate: "",
      serviceEndDate: "",
    },
    {
      restaurant_id: "r002",
      name: "Demo Tampines",
      location: "Singapore",
      priority: "ACTIVE",
      active: true,
      service_start_date: "",
      service_end_date: "",
      serviceStartDate: "",
      serviceEndDate: "",
    },
    {
      restaurant_id: "r003",
      name: "Demo Somerset",
      location: "Singapore",
      priority: "ACTIVE",
      active: true,
      service_start_date: "",
      service_end_date: "",
      serviceStartDate: "",
      serviceEndDate: "",
    },
  ];

  const availability: MasterAvailability[] = [
    {
      worker_id: "w001",
      date: "2026-03-23",
      available: true,
      preferred_shift: "Morning",
    },
    {
      worker_id: "w002",
      date: "2026-03-23",
      available: true,
      preferred_shift: "Evening",
    },
    {
      worker_id: "w003",
      date: "2026-03-24",
      available: true,
      preferred_shift: "Morning",
    },
    {
      worker_id: "w004",
      date: "2026-03-25",
      available: true,
      preferred_shift: "Morning",
    },
  ];

  const shiftRequirements: MasterShiftRequirement[] = [
    {
      restaurant_id: "r001",
      date: "2026-03-23",
      shift: "09:00-18:00",
      required_workers: 1,
      required_skill: "Service",
    },
    {
      restaurant_id: "r002",
      date: "2026-03-23",
      shift: "16:00-22:00",
      required_workers: 1,
      required_skill: "Kitchen",
    },
    {
      restaurant_id: "r003",
      date: "2026-03-24",
      shift: "10:00-18:00",
      required_workers: 1,
      required_skill: "Kitchen",
    },
  ];

  return {
    restaurants,
    workers,
    availability,
    shift_requirements: shiftRequirements,
  };
}

async function fetchGatewayMaster(
  gatewayBase: string,
  tenantId: string,
  scheduleDate: string,
): Promise<{
  ok: boolean;
  status: number;
  data: GatewayMasterResponse | null;
  upstreamUrl: string;
}> {
  const attempts: Array<{
    path: string;
    params: URLSearchParams;
  }> = [
      {
        path: "/scheduler/master",
        params: new URLSearchParams({
          tenant_id: tenantId,
          ...(scheduleDate ? { schedule_date: scheduleDate } : {}),
        }),
      },
      {
        path: "/scheduler/master",
        params: new URLSearchParams({
          tenant: tenantId,
          ...(scheduleDate ? { schedule_date: scheduleDate } : {}),
        }),
      },
      {
        path: "/master",
        params: new URLSearchParams({
          tenant_id: tenantId,
          ...(scheduleDate ? { schedule_date: scheduleDate } : {}),
        }),
      },
      {
        path: "/master",
        params: new URLSearchParams({
          tenant: tenantId,
          ...(scheduleDate ? { schedule_date: scheduleDate } : {}),
        }),
      },
    ];

  let lastStatus = 500;
  let lastData: GatewayMasterResponse | null = null;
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
        ? (parsed as GatewayMasterResponse)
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

function resolveTenantFromHost(req: Request): string | null {
  const host = getEffectiveHost(req);

  const stagingMatch = host.match(/^staging-([a-z0-9-]+)\.axtrace\.ai$/);

  if (stagingMatch && stagingMatch[1] !== "app" && stagingMatch[1] !== "demo") {
    return stagingMatch[1];
  }

  const prodMatch = host.match(/^([a-z0-9-]+)\.axtrace\.ai$/);

  if (prodMatch && prodMatch[1] !== "app" && prodMatch[1] !== "demo") {
    return prodMatch[1];
  }

  return null;
}

export async function getSchedulerMaster(
  req: Request,
): Promise<{ status: number; body: MasterApiResponse }> {
  const url = new URL(req.url);

  const tenantFromHost = resolveTenantFromHost(req);
  const tenantFromQuery = asString(
    url.searchParams.get("tenant_id") || url.searchParams.get("tenant"),
  );
  const requestedTenantId = (
    tenantFromQuery ||
    tenantFromHost ||
    ""
  ).toLowerCase();
  const tenantId = requestedTenantId || "demo";
  const scheduleDate = asString(url.searchParams.get("schedule_date"));
  let weekLabel = asString(url.searchParams.get("week_label"));

  if (!weekLabel && scheduleDate) {
    weekLabel = deriveWeekLabel(scheduleDate);
  }

  if (shouldUseDemoMaster(req, tenantId)) {
    return {
      status: 200,
      body: {
        ok: true,
        tenant_id: "demo",
        week_label: weekLabel || undefined,
        payload: buildDemoMasterPayload(),
      },
    };
  }

  if (!requestedTenantId) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "tenant_id is required",
      },
    };
  }

  const gatewayBase = resolveGatewayBaseFromRequest(req);
  const upstream = await fetchGatewayMaster(
    gatewayBase,
    tenantId,
    scheduleDate,
  );

  if (!upstream.ok) {
    return {
      status: upstream.status || 500,
      body: {
        ok: false,
        reason: extractErrorMessage(
          upstream.data,
          "Failed to load scheduler master data.",
        ),
      },
    };
  }

  const sourceData = upstream.data?.data || upstream.data?.payload || undefined;
  const payload = mapGatewayToLegacyPayload(sourceData);

  return {
    status: 200,
    body: {
      ok: true,
      tenant_id: tenantId,
      week_label: weekLabel || undefined,
      payload,
    },
  };
}
