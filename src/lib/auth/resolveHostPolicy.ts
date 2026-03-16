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

   2026-03-16
   ADD: gateway-auth aware staging fallback support

   Problem
   -------
   During staging login migration, auth resolution may still pass through
   resolveHostPolicy(). When running in staging without direct AWS runtime
   credentials, DynamoDB lookup can fail before the app applies its safe
   fallback host behavior.

   Solution
   --------
   Added additive, non-breaking host policy fields:

       useGatewayAuth?: boolean
       loginEnabled?: boolean
       loginPath?: string

   Also added guarded fast-path fallback for known staging gateway hosts:

       staging-app.axtrace.ai
       staging-alphaxtec.axtrace.ai

   Compatibility
   -------------
   - Existing fields remain unchanged
   - Existing callers using the previous HostPolicy fields continue to work
   - New fields are optional and additive only

   ----------------------------------------------------------------------

   2026-03-16
   FIX: bypass DynamoDB host-policy lookup for staging login hosts even
   before API Gateway / Lambda is ready

   Problem
   -------
   Current staging login can already fail with credential-provider errors.
   Waiting for gateway mode to be enabled is too late because the resolver
   itself may already attempt a DynamoDB lookup during request bootstrap.

   Solution
   --------
   Always bypass DynamoDB for these staging login hosts:

       staging-app.axtrace.ai
       staging-alphaxtec.axtrace.ai

   and use safe fallback policy instead.

   This gives an immediate non-breaking staging fix while preserving DynamoDB
   host-policy lookup for other hosts.

   ----------------------------------------------------------------------

   No behavioral change for:
   - Production demo fallback
   - Production alphaxtec fallback
   - Existing DynamoDB host policies for non-staging-login hosts
   - Existing consumers of host/env/tenantId/sharedPortal/requireLogin/authProvider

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

  /* additive / non-breaking */
  useGatewayAuth?: boolean;
  loginEnabled?: boolean;
  loginPath?: string;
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
  useGatewayAuth?: boolean | string | number;
  loginEnabled?: boolean | string | number;
  loginPath?: string;
};

const REGION = process.env.AX_AWS_REGION || "ap-southeast-1";
const TABLE_NAME = (
  process.env.AXTRACE_HOST_POLICIES_TABLE || "AXTRACE_HOST_POLICIES"
).trim();

const AUTH_USE_GATEWAY = process.env.AUTH_USE_GATEWAY === "true";
const NEXT_PUBLIC_USE_AUTH_GATEWAY =
  process.env.NEXT_PUBLIC_USE_AUTH_GATEWAY === "true";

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

function isGatewayFlagEnabled(): boolean {
  return AUTH_USE_GATEWAY || NEXT_PUBLIC_USE_AUTH_GATEWAY;
}

function isKnownStagingLoginHost(host: string): boolean {
  return (
    host === "staging-app.axtrace.ai" ||
    host === "staging-alphaxtec.axtrace.ai"
  );
}

function shouldPreferFallbackWithoutDdb(host: string): boolean {
  return isKnownStagingLoginHost(host);
}

function normalizeLoginPath(raw?: string): string {
  const value = String(raw || "").trim();
  if (!value) return "/login";
  return value.startsWith("/") ? value : `/${value}`;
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
  const requireLogin = toBoolean(item.requireLogin, false);

  return {
    host,
    env: toEnv(host, item.env),
    ...(tenantId ? { tenantId } : {}),
    sharedPortal: toBoolean(item.sharedPortal, false),
    requireLogin,
    authProvider: toAuthProvider(item.authProvider),

    /* additive / non-breaking */
    useGatewayAuth: toBoolean(
      item.useGatewayAuth,
      isGatewayFlagEnabled() && isKnownStagingLoginHost(host)
    ),
    loginEnabled: toBoolean(item.loginEnabled, requireLogin),
    loginPath: normalizeLoginPath(item.loginPath),
  };
}

/* =========================================================
   Fallback policy (safety net)
========================================================= */

function resolveHostPolicyFallback(hostname: string): HostPolicy {
  const host = normalizeHost(hostname);
  const gatewayEnabled = isGatewayFlagEnabled();

  // ===== Production =====

  if (host === "alphaxtec.axtrace.ai") {
    return {
      host,
      env: "prod",
      tenantId: "alphaxtec",
      sharedPortal: false,
      requireLogin: true,
      authProvider: "microsoft",
      useGatewayAuth: false,
      loginEnabled: true,
      loginPath: "/login",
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
      useGatewayAuth: false,
      loginEnabled: false,
      loginPath: "/login",
    };
  }

  if (host === "app.axtrace.ai") {
    return {
      host,
      env: "prod",
      sharedPortal: true,
      requireLogin: false,
      authProvider: "none",
      useGatewayAuth: false,
      loginEnabled: false,
      loginPath: "/login",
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
      useGatewayAuth: gatewayEnabled,
      loginEnabled: true,
      loginPath: "/login",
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
      useGatewayAuth: false,
      loginEnabled: false,
      loginPath: "/login",
    };
  }

  if (host === "staging-app.axtrace.ai") {
    return {
      host,
      env: "staging",
      sharedPortal: true,
      requireLogin: true,
      authProvider: gatewayEnabled ? "cognito" : "none",
      useGatewayAuth: gatewayEnabled,
      loginEnabled: true,
      loginPath: "/login",
    };
  }

  // ===== Default / local / dev =====

  return {
    host,
    env: host.startsWith("staging-") ? "staging" : "prod",
    sharedPortal: true,
    requireLogin: false,
    authProvider: "none",
    useGatewayAuth: false,
    loginEnabled: false,
    loginPath: "/login",
  };
}

/* =========================================================
   Resolver
========================================================= */

export async function resolveHostPolicy(hostname: string): Promise<HostPolicy> {
  const host = normalizeHost(hostname);

  /*
    IMPORTANT:
    Staging login hosts must not depend on local / SSR AWS credentials just
    to resolve basic host policy. We therefore short-circuit to fallback
    policy for those hosts before any DynamoDB lookup.
  */
  if (shouldPreferFallbackWithoutDdb(host)) {
    return resolveHostPolicyFallback(host);
  }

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