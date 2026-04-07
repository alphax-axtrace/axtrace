/* ======================================================================
   src/lib/claims/listClaims.ts

   PURPOSE
   ----------------------------------------------------------------------
   Gateway-first Claims list proxy (STRICT TYPES, NO any)

   - NO AWS SDK
   - NO DynamoDB access
   - Fully typed
   ====================================================================== */

import type { ClaimCase } from "@/components/claims/types";

type AxEnv = "prod" | "staging";

type RawRecord = Record<string, unknown>;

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

type GatewayListClaimsResponse = {
  ok?: boolean;
  items?: unknown[];
  nextToken?: unknown;
  reason?: unknown;
  message?: unknown;
  error?: unknown;
};

type ListClaimsRouteResponse =
  | {
      ok: true;
      items: ClaimCase[];
      nextToken: string;
    }
  | {
      ok: false;
      items: ClaimCase[];
      nextToken: string;
      reason: string;
    };

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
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

function isRecord(value: unknown): value is RawRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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
  const devHost = getDevHostFromRequest(req);

  const isLocal = isLocalHost(requestHost);
  const isSimulatedHost = isLocal && !!devHost;
  const effectiveHost = isSimulatedHost ? devHost : requestHost;

  return {
    requestHost,
    devHost,
    effectiveHost,
    isLocal,
    isDemo: isDemoHost(effectiveHost),
    isStaging: isStagingHost(effectiveHost),
    isSimulatedHost,
  };
}

function resolveEnv(req: Request, runtime: RuntimeContext): AxEnv {
  const headerEnv = asString(req.headers.get("x-ax-env")).toLowerCase();
  if (headerEnv === "staging") return "staging";
  return runtime.isStaging ? "staging" : "prod";
}

function resolveTenantId(req: Request, runtime: RuntimeContext): string {
  const url = new URL(req.url);

  const headerTenant = asString(req.headers.get("x-ax-tenant")).toLowerCase();
  const queryTenant = asString(
    url.searchParams.get("tenant_id") ||
      url.searchParams.get("tenant") ||
      url.searchParams.get("workspace")
  ).toLowerCase();

  if (headerTenant) return headerTenant;
  if (queryTenant) return queryTenant;
  if (runtime.isLocal || runtime.isDemo) return "demo";

  return "";
}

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

  throw new Error(`[claims/list] Unsupported host → API mapping: ${host}`);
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
  if (!isRecord(payload)) return "Failed to list claims";

  const reason = asString(payload.reason);
  if (reason) return reason;

  const message = asString(payload.message);
  if (message) return message;

  const error = asString(payload.error);
  if (error) return error;

  return "Failed to list claims";
}

function mapClaim(raw: unknown): ClaimCase | null {
  if (!isRecord(raw)) return null;

  const submittedBy =
    asString(raw["submittedBy"]) || asString(raw["whatsappFrom"]);

  return {
    id: asString(raw["id"]),
    workspace: asString(raw["workspace"]) || null,
    status: asString(raw["status"]) as ClaimCase["status"],

    employeeId: asString(raw["employeeId"]) || null,
    employeeName: asString(raw["employeeName"]) || null,
    submittedBy,

    submittedAt: asNumber(raw["submittedAt"]),
    submittedAtLocalIso: asString(raw["submittedAtLocalIso"]) || null,
    tz: asString(raw["tz"]) || null,

    categoryId: asString(raw["categoryId"]) || null,
    categoryLabel: asString(raw["categoryLabel"]) || null,
    categoryRemark: asString(raw["categoryRemark"]) || null,

    clientName: asString(raw["clientName"]) || null,
    description: asString(raw["description"]) || null,

    amount: asNumber(raw["amount"]),
    currency: asString(raw["currency"]) || null,

    receiptBucket: asString(raw["receiptBucket"]) || null,
    receiptS3Key: asString(raw["receiptS3Key"]) || null,

    approvalSnapshot: isRecord(raw["approvalSnapshot"])
      ? {
          ruleId: asString(raw["approvalSnapshot"]["ruleId"]) || null,
          requiredStages: Array.isArray(
            raw["approvalSnapshot"]["requiredStages"]
          )
            ? (raw["approvalSnapshot"]["requiredStages"]
                .map((x) => asString(x))
                .filter(Boolean) as NonNullable<
                NonNullable<ClaimCase["approvalSnapshot"]>["requiredStages"]
              >)
            : null,
          amountThresholdPath:
            asString(raw["approvalSnapshot"]["amountThresholdPath"]) || null,
        }
      : null,

    approvalState: isRecord(raw["approvalState"])
      ? {
          currentStage: (asString(
            raw["approvalState"]["currentStage"]
          ) || null) as NonNullable<
            NonNullable<ClaimCase["approvalState"]>["currentStage"]
          >,
          completedStages: Array.isArray(
            raw["approvalState"]["completedStages"]
          )
            ? (raw["approvalState"]["completedStages"]
                .map((x) => asString(x))
                .filter(Boolean) as NonNullable<
                NonNullable<ClaimCase["approvalState"]>["completedStages"]
              >)
            : null,
          rejectedAtStage: (asString(
            raw["approvalState"]["rejectedAtStage"]
          ) || null) as NonNullable<
            NonNullable<ClaimCase["approvalState"]>["rejectedAtStage"]
          >,
        }
      : null,

    updatedAt: asNumber(raw["updatedAt"]),
  };
}

export async function listClaims(
  req: Request
): Promise<{ status: number; body: ListClaimsRouteResponse }> {
  const runtime = resolveRuntimeContext(req);
  const tenantId = resolveTenantId(req, runtime);
  const env = resolveEnv(req, runtime);

  if (!tenantId) {
    return {
      status: 400,
      body: {
        ok: false,
        items: [],
        nextToken: "",
        reason: "tenant_id missing",
      },
    };
  }

  const url = new URL(req.url);

  const limitRaw = Number(url.searchParams.get("limit") ?? 20);
  const limit = Math.max(
    1,
    Math.min(Number.isFinite(limitRaw) ? limitRaw : 20, 50)
  );

  const nextToken = asString(url.searchParams.get("nextToken"));

  const params = new URLSearchParams({
    tenant_id: tenantId,
    workspace: tenantId,
    limit: String(limit),
  });

  if (nextToken) {
    params.set("nextToken", nextToken);
  }

  const gatewayBase = resolveGatewayBaseFromRuntime(runtime);
  const upstreamUrl = `${gatewayBase}/claims/list?${params.toString()}`;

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
  const data: GatewayListClaimsResponse =
    isRecord(parsed) ? (parsed as GatewayListClaimsResponse) : {};

  if (!res.ok) {
    return {
      status: res.status,
      body: {
        ok: false,
        items: [],
        nextToken: "",
        reason: extractErrorMessage(data),
      },
    };
  }

  const itemsRaw = Array.isArray(data.items) ? data.items : [];

  return {
    status: 200,
    body: {
      ok: true,
      items: itemsRaw
        .map((item) => mapClaim(item))
        .filter((x): x is ClaimCase => !!x && !!x.id),
      nextToken: asString(data.nextToken),
    },
  };
}