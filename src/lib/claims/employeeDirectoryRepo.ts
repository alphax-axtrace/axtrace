/* ======================================================================
   src/lib/claims/employeeDirectoryRepo.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Employee Directory proxy and response normalizer.

   This module:
   - parses employee directory request body
   - resolves runtime host context
   - resolves tenant / env from headers, body, query, and host fallback
   - forwards requests to AxTrace API Gateway
   - normalizes employee directory responses for Claims workspace contract

   This module does NOT:
   - read DynamoDB directly
   - use AWS SDK
   - depend on Lambda-style event contracts

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - tenant is resolved in lib
   - env-configured gateway base is preferred
   - host mapping is fallback only

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-07
   - REFACTOR: align Employee Directory to Scheduler thin-route pattern
   - REMOVE: direct DynamoDB access from Next.js layer
   - KEEP: gateway-first design
   - ADD: tenant resolution from x-ax-tenant, body, query, and demo host fallback
   ====================================================================== */

type AxEnv = "prod" | "staging";

export type EmployeeDirectoryItem = {
  phone: string;
  employeeId?: string | null;
  employeeName?: string | null;
  active?: boolean | null;
  updatedAt?: number | null;
};

type EmployeeDirectoryListResponse = {
  ok?: boolean;
  items?: unknown[];
  reason?: string;
  message?: string;
  error?: string;
};

type EmployeeDirectoryUpsertResponse = {
  ok?: boolean;
  item?: unknown;
  reason?: string;
  message?: string;
  error?: string;
};

type EmployeeDirectoryRouteResponse =
  | {
      ok: true;
      items: EmployeeDirectoryItem[];
    }
  | {
      ok: false;
      items: EmployeeDirectoryItem[];
      reason: string;
    };

type EmployeeDirectoryUpsertRouteResponse =
  | {
      ok: true;
      item: EmployeeDirectoryItem;
    }
  | {
      ok: false;
      reason: string;
    };

type UpsertEmployeeDirectoryBody = {
  tenant_id?: string;
  tenant?: string;
  phone?: string;
  employeeId?: string;
  employeeName?: string;
  active?: boolean;
  dev_host?: string;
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

type ParsedOuterBody = {
  body?: unknown;
};

/* =========================================================
   PUBLIC API
========================================================= */

export async function listEmployeeDirectory(
  req: Request
): Promise<{ status: number; body: EmployeeDirectoryRouteResponse }> {
  const runtime = resolveRuntimeContext(req);
  const tenantId = resolveTenantId(req, runtime);
  const env = resolveEnv(req, runtime);

  if (!tenantId) {
    return {
      status: 400,
      body: {
        ok: false,
        items: [],
        reason: "tenant_id missing",
      },
    };
  }

const gatewayBase = resolveGatewayBaseFromRuntime(runtime);
const params = new URLSearchParams({
  tenant_id: tenantId,
});
const upstreamUrl = `${gatewayBase}/claims/employees?${params.toString()}`;

const res = await fetch(upstreamUrl, {
  method: "GET",
  headers: {
    Accept: "application/json",
    "x-ax-tenant": tenantId,
    "x-ax-env": env,
  },
  cache: "no-store",
});

  const parsed = await parseJsonSafe(res);
  const data =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as EmployeeDirectoryListResponse)
      : null;

  if (!res.ok) {
    return {
      status: res.status,
      body: {
        ok: false,
        items: [],
        reason: extractErrorMessage(data, "Failed to list employee directory"),
      },
    };
  }

  const items = Array.isArray(data?.items) ? data.items : [];

  return {
    status: 200,
    body: {
      ok: true,
      items: items
        .map((item) => mapItem(item))
        .filter((item): item is EmployeeDirectoryItem => !!item)
        .sort((a, b) => {
          const an = a.employeeName?.toLowerCase() ?? "";
          const bn = b.employeeName?.toLowerCase() ?? "";
          if (an !== bn) return an.localeCompare(bn);
          return a.phone.localeCompare(b.phone);
        }),
    },
  };
}

export async function upsertEmployeeDirectory(
  req: Request
): Promise<{ status: number; body: EmployeeDirectoryUpsertRouteResponse }> {
  const rawBody = (await req.json()) as unknown;
  const body = normalizeRequestBody(rawBody);

  const runtime = resolveRuntimeContext(req, body);
  const tenantId = resolveTenantId(req, runtime, body);
  const env = resolveEnv(req, runtime);

  if (!tenantId) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "tenant_id missing",
      },
    };
  }

  const phone = normalizePhone(body.phone);
  const employeeId = asString(body.employeeId);
  const employeeName = asString(body.employeeName);
  const active = typeof body.active === "boolean" ? body.active : true;

  if (!phone) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "phone is required",
      },
    };
  }

  if (!employeeId) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "employeeId is required",
      },
    };
  }

  if (!employeeName) {
    return {
      status: 400,
      body: {
        ok: false,
        reason: "employeeName is required",
      },
    };
  }

  const gatewayBase = resolveGatewayBaseFromRuntime(runtime);
  const upstreamUrl = `${gatewayBase}/claims/employees`;

  const upstreamBody = {
    tenant_id: tenantId,
    tenant: tenantId,
    phone,
    employeeId,
    employeeName,
    active,
  };

  const res = await fetch(upstreamUrl, {
    method: "POST",
    headers: buildHeaders(tenantId, env),
    body: JSON.stringify(upstreamBody),
    cache: "no-store",
  });

  const parsed = await parseJsonSafe(res);
  const data =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as EmployeeDirectoryUpsertResponse)
      : null;

  if (!res.ok) {
    return {
      status: res.status,
      body: {
        ok: false,
        reason: extractErrorMessage(data, "Failed to upsert employee directory"),
      },
    };
  }

  const item = mapItem(data?.item);

  if (!item) {
    return {
      status: 500,
      body: {
        ok: false,
        reason: "Invalid employee directory response",
      },
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      item,
    },
  };
}

/* =========================================================
   NORMALIZERS
========================================================= */

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;

  if (typeof value === "string") {
    const s = value.trim().toLowerCase();
    if (s === "true") return true;
    if (s === "false") return false;
  }

  return null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string") {
    const s = value.trim();
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}

function normalizePhone(value: unknown): string {
  return asString(value).toLowerCase();
}

function normalizeHost(host: string): string {
  return host.trim().toLowerCase();
}

function normalizeEnv(value: unknown): AxEnv {
  return asString(value).toLowerCase() === "staging" ? "staging" : "prod";
}

function mapItem(raw: unknown): EmployeeDirectoryItem | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const item = raw as Record<string, unknown>;
  const phone = normalizePhone(item.phone);

  if (!phone) return null;

  return {
    phone,
    employeeId: asString(item.employeeId) || null,
    employeeName: asString(item.employeeName) || null,
    active: asBoolean(item.active) ?? true,
    updatedAt: asNumber(item.updatedAt),
  };
}

function normalizeRequestBody(value: unknown): UpsertEmployeeDirectoryBody {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const obj = value as Record<string, unknown>;

  return {
    tenant_id: asString(obj.tenant_id),
    tenant: asString(obj.tenant),
    phone: asString(obj.phone),
    employeeId: asString(obj.employeeId),
    employeeName: asString(obj.employeeName),
    active: typeof obj.active === "boolean" ? obj.active : undefined,
    dev_host: asString(obj.dev_host),
  };
}

/* =========================================================
   REQUEST / RESPONSE HELPERS
========================================================= */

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

/* =========================================================
   RUNTIME RESOLUTION
========================================================= */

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
  body?: UpsertEmployeeDirectoryBody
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

function resolveTenantId(
  req: Request,
  runtime: RuntimeContext,
  body?: UpsertEmployeeDirectoryBody
): string {
  const requestUrl = new URL(req.url);

  const headerTenant = asString(req.headers.get("x-ax-tenant")).toLowerCase();
  const queryTenant = asString(
    requestUrl.searchParams.get("tenant_id") ||
      requestUrl.searchParams.get("tenant")
  ).toLowerCase();
  const bodyTenant = asString(body?.tenant_id || body?.tenant).toLowerCase();

  if (headerTenant) return headerTenant;
  if (queryTenant) return queryTenant;
  if (bodyTenant) return bodyTenant;

  if (runtime.isLocal || runtime.isDemo) {
    return "demo";
  }

  return "";
}

function resolveEnv(req: Request, runtime: RuntimeContext): AxEnv {
  const headerEnv = normalizeEnv(req.headers.get("x-ax-env"));
  if (headerEnv) return headerEnv;

  return runtime.isStaging ? "staging" : "prod";
}

/* =========================================================
   GATEWAY
========================================================= */

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function resolveGatewayBaseFromRuntime(runtime: RuntimeContext): string {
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

  throw new Error(
    `[claims/employee-directory] Unsupported host → API mapping: ${host}`
  );
}

function buildHeaders(tenantId: string, env: AxEnv): HeadersInit {
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-ax-tenant": tenantId,
    "x-ax-env": env,
  };
}