/* ======================================================================
   src/lib/auth/resolveHostPolicy.ts

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-09
   FIX: DynamoDB boolean parsing bug

   Problem
   -------
   DynamoDB items sometimes store booleans as strings:

       requireLogin = "false"

   Previous code used:

       Boolean("false") === true

   which incorrectly forced login for public tenants like demo.

   Solution
   --------
   Introduced safe boolean parser `toBoolean()` supporting:

       true / false
       "true" / "false"
       1 / 0
       "1" / "0"
       yes / no

   This ensures DynamoDB configuration behaves correctly.

   ----------------------------------------------------------------------

   ADD: staging-demo.axtrace.ai fallback host

   The fallback policy previously handled:

       demo.axtrace.ai
       alphaxtec.axtrace.ai
       staging-app.axtrace.ai

   but was missing:

       staging-demo.axtrace.ai

   which could incorrectly trigger login.

   ----------------------------------------------------------------------

   No behavioral change for:
   - Alphaxtec tenant (Microsoft login)
   - Shared portals
   - Existing DynamoDB host policies

   ====================================================================== */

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
  sharedPortal?: boolean | string | number;
  requireLogin?: boolean | string | number;
  authProvider?: string;
};

const REGION = process.env.AX_AWS_REGION || "ap-southeast-1";
const TABLE_NAME = (
  process.env.AXTRACE_HOST_POLICIES_TABLE || "AXTRACE_HOST_POLICIES"
).trim();

const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: REGION })
);

/* =========================================================
   Helpers
========================================================= */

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

/* =========================================================
   Safe boolean parsing
========================================================= */

function toBoolean(value: unknown, defaultValue = false): boolean {
  if (typeof value === "boolean") return value;

  if (typeof value === "number") {
    return value !== 0;
  }

  if (typeof value === "string") {
    const v = value.trim().toLowerCase();

    if (v === "true" || v === "1" || v === "yes" || v === "y") {
      return true;
    }

    if (v === "false" || v === "0" || v === "no" || v === "n" || v === "") {
      return false;
    }
  }

  return defaultValue;
}

/* =========================================================
   Normalize DynamoDB item
========================================================= */

function normalizeDbPolicy(host: string, item: HostPolicyItem): HostPolicy {
  const tenantId = String(item.tenantId || "").trim().toLowerCase();

  return {
    host,
    env: toEnv(host, item.env),
    ...(tenantId ? { tenantId } : {}),
    sharedPortal: toBoolean(item.sharedPortal, false),
    requireLogin: toBoolean(item.requireLogin, false),
    authProvider: toAuthProvider(item.authProvider),
  };
}

/* =========================================================
   Fallback policy (safety net)
========================================================= */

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

  if (host === "staging-demo.axtrace.ai") {
    return {
      host,
      env: "staging",
      tenantId: "demo",
      sharedPortal: false,
      requireLogin: false,
      authProvider: "none",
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

/* =========================================================
   Resolver
========================================================= */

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

    console.warn(
      "[resolveHostPolicy] policy not found in DynamoDB, using fallback",
      {
        table: TABLE_NAME,
        host,
      }
    );

    return resolveHostPolicyFallback(host);
  } catch (error: unknown) {
    console.error(
      "[resolveHostPolicy] DynamoDB lookup failed, using fallback",
      {
        table: TABLE_NAME,
        host,
        error: error instanceof Error ? error.message : String(error),
      }
    );

    return resolveHostPolicyFallback(host);
  }
}