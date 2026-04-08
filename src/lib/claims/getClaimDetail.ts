/* ======================================================================
   src/lib/claims/getClaimDetail.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Claims detail proxy and response normalizer.

   - NO DynamoDB access
   - NO S3 access
   - Forward to API Gateway
   - Preserve route contract: { status, body }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-07
   - FIX: use path-based gateway detail route /claims/{id}
   - FIX: normalize wrapped Lambda response shape { ok, data: { ... } }
   - KEEP: tenant/env resolution in lib
   - KEEP: thin route compatibility
   ====================================================================== */

type UnknownRecord = Record<string, unknown>;

type RuntimeContext = {
  requestHost: string;
  effectiveHost: string;
  isLocal: boolean;
  isDemo: boolean;
  isStaging: boolean;
};

type ParsedOuterBody = {
  body?: unknown;
};

type ClaimDetailData = {
  claim: unknown;
  receipt: unknown;
  audit: unknown[];
};

type ClaimDetailRouteResponse =
  | {
      ok: true;
      data: ClaimDetailData;
    }
  | {
      ok: false;
      data: null;
      reason: string;
    };

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function isRecord(v: unknown): v is UnknownRecord {
  return typeof v === "object" && v !== null && !Array.isArray(v);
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

function isDemoHost(host: string): boolean {
  return (
    host === "localhost:3000" ||
    host === "127.0.0.1:3000" ||
    host === "staging-demo.axtrace.ai" ||
    host === "demo.axtrace.ai"
  );
}

function isStagingHost(host: string): boolean {
  return (
    host === "staging-api.axtrace.ai" ||
    host === "staging-demo.axtrace.ai" ||
    host.startsWith("staging-") ||
    /^staging\./.test(host)
  );
}

function resolveRuntimeContext(req: Request): RuntimeContext {
  const requestHost = getRequestHost(req);
  const effectiveHost = requestHost;

  return {
    requestHost,
    effectiveHost,
    isLocal: isLocalHost(requestHost),
    isDemo: isDemoHost(effectiveHost),
    isStaging: isStagingHost(effectiveHost),
  };
}

function resolveGatewayBase(runtime: RuntimeContext): string {
  const override = asString(
    process.env.AXTRACE_API_BASE ||
      process.env.AUTH_GATEWAY_BASE_URL ||
      process.env.NEXT_PUBLIC_AXTRACE_API_BASE ||
      process.env.NEXT_PUBLIC_AUTH_GATEWAY_BASE_URL
  ).replace(/\/+$/, "");

  if (override) return override;

  if (runtime.isStaging) {
    return "https://staging-api.axtrace.ai";
  }

  return "https://api.axtrace.ai";
}

function resolveTenant(req: Request, runtime: RuntimeContext): string {
  const url = new URL(req.url);

  const header = asString(req.headers.get("x-ax-tenant")).toLowerCase();
  const query = asString(
    url.searchParams.get("tenant_id") ||
      url.searchParams.get("tenant") ||
      url.searchParams.get("workspace")
  ).toLowerCase();

  if (header) return header;
  if (query) return query;
  if (runtime.isLocal || runtime.isDemo) return "demo";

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
  if (!text) return null;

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

function extractErrorMessage(payload: unknown): string {
  if (!isRecord(payload)) return "Failed to get claim detail";

  return (
    asString(payload.reason) ||
    asString(payload.message) ||
    asString(payload.error) ||
    "Failed to get claim detail"
  );
}

function normalizeClaimDetailData(payload: unknown): ClaimDetailData {
  if (!isRecord(payload)) {
    return {
      claim: null,
      receipt: null,
      audit: [],
    };
  }

  const wrappedData = isRecord(payload.data) ? payload.data : null;
  const source = wrappedData ?? payload;

  return {
    claim: source.claim ?? null,
    receipt: source.receipt ?? null,
    audit: Array.isArray(source.audit) ? source.audit : [],
  };
}

export async function getClaimDetail(
  req: Request
): Promise<{ status: number; body: ClaimDetailRouteResponse }> {
  const url = new URL(req.url);
  const id = asString(url.searchParams.get("id"));

  if (!id) {
    return {
      status: 400,
      body: {
        ok: false,
        data: null,
        reason: "Missing claim id",
      },
    };
  }

  const runtime = resolveRuntimeContext(req);
  const tenant = resolveTenant(req, runtime);

  if (!tenant) {
    return {
      status: 400,
      body: {
        ok: false,
        data: null,
        reason: "tenant_id missing",
      },
    };
  }

  const gateway = resolveGatewayBase(runtime);
  const upstreamUrl = `${gateway}/claims/${encodeURIComponent(
    id
  )}?tenant_id=${encodeURIComponent(tenant)}`;

  const res = await fetch(upstreamUrl, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "x-ax-tenant": tenant,
      "x-ax-env": runtime.isStaging ? "staging" : "prod",
    },
    cache: "no-store",
  });

  const parsed = await parseJsonSafe(res);

  if (!res.ok) {
    return {
      status: res.status,
      body: {
        ok: false,
        data: null,
        reason: extractErrorMessage(parsed),
      },
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      data: normalizeClaimDetailData(parsed),
    },
  };
}