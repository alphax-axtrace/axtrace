import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";

export type AuthProvider = "none" | "microsoft" | "cognito";

export type HostPolicy = {
  host: string;
  env: "staging" | "prod";
  tenantId?: string;
  sharedPortal: boolean;
  requireLogin: boolean;
  authProvider: AuthProvider;
};

type HostPolicyItem = {
  pk?: string;
  sk?: string;
  host?: string;
  env?: string;
  tenantId?: string;
  sharedPortal?: boolean;
  requireLogin?: boolean;
  authProvider?: string;
};

const REGION = process.env.AX_AWS_REGION || "ap-southeast-1";
const TABLE_NAME = (process.env.AXTRACE_HOST_POLICIES_TABLE || "AXTRACE_HOST_POLICIES").trim();

const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: REGION })
);

function normalizeHost(hostname: string): string {
  const s = (hostname || "").toLowerCase().trim();
  return s.split(":")[0];
}

function toEnv(host: string, raw?: string): "staging" | "prod" {
  const v = String(raw || "").trim().toLowerCase();
  if (v === "staging") return "staging";
  if (v === "prod" || v === "production") return "prod";
  return host.startsWith("staging-") ? "staging" : "prod";
}

function toAuthProvider(raw?: string): AuthProvider {
  const v = String(raw || "").trim().toLowerCase();
  if (v === "microsoft") return "microsoft";
  if (v === "cognito") return "cognito";
  return "none";
}

function normalizeDbPolicy(host: string, item: HostPolicyItem): HostPolicy {
  const tenantId = String(item.tenantId || "").trim().toLowerCase();

  return {
    host,
    env: toEnv(host, item.env),
    ...(tenantId ? { tenantId } : {}),
    sharedPortal: Boolean(item.sharedPortal),
    requireLogin: Boolean(item.requireLogin),
    authProvider: toAuthProvider(item.authProvider),
  };
}

/**
 * Minimal-risk fallback:
 * - Keeps current working behavior if DynamoDB item is missing
 * - Preserves existing local/dev and rollout safety
 */
function resolveHostPolicyFallback(hostname: string): HostPolicy {
  const host = normalizeHost(hostname);

  // ===== Production =====
  if (host === "alphaxtec.axtrace.ai") {
    return {
      host,
      env: "prod",
      tenantId: "alphaxtec",
      sharedPortal: false,
      requireLogin: true,
      authProvider: "microsoft",
    };
  }

  if (host === "demo.axtrace.ai") {
    return {
      host,
      env: "prod",
      tenantId: "demo",
      sharedPortal: false,
      requireLogin: false,
      authProvider: "none",
    };
  }

  if (host === "app.axtrace.ai") {
    return {
      host,
      env: "prod",
      sharedPortal: true,
      requireLogin: false,
      authProvider: "none",
    };
  }

  // ===== Staging =====
  if (host === "staging-alphaxtec.axtrace.ai") {
    return {
      host,
      env: "staging",
      tenantId: "alphaxtec",
      sharedPortal: false,
      requireLogin: true,
      authProvider: "microsoft",
    };
  }

  if (host === "staging-app.axtrace.ai") {
    return {
      host,
      env: "staging",
      sharedPortal: true,
      requireLogin: false,
      authProvider: "none",
    };
  }

  // ===== Default / local / dev =====
  return {
    host,
    env: host.startsWith("staging-") ? "staging" : "prod",
    sharedPortal: true,
    requireLogin: false,
    authProvider: "none",
  };
}

export async function resolveHostPolicy(hostname: string): Promise<HostPolicy> {
  const host = normalizeHost(hostname);
  const pk = `HOST#${host}`;
  const sk = "POLICY";

  try {
    const resp = await ddb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          pk,
          sk,
        },
      })
    );

    if (resp.Item) {
      return normalizeDbPolicy(host, resp.Item as HostPolicyItem);
    }

    console.warn("[resolveHostPolicy] policy not found in DynamoDB, using fallback", {
      table: TABLE_NAME,
      host,
    });

    return resolveHostPolicyFallback(host);
  } catch (error: unknown) {
    console.error("[resolveHostPolicy] DynamoDB lookup failed, using fallback", {
      table: TABLE_NAME,
      host,
      error: error instanceof Error ? error.message : String(error),
    });

    return resolveHostPolicyFallback(host);
  }
}